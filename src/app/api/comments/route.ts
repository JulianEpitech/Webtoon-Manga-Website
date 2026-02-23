import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin, requireUser } from '@/lib/api-auth';
import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
  toggleCommentLike,
  getOrCreateUserXP,
  updateUserXP,
  getLevelsConfig,
  updateDailyXPAction,
  getDailyXPAction,
} from '@/lib/db-prisma';

const DAILY_XP_LIMIT = 3;

// Helper: Get today's date in YYYY-MM-DD format
function getTodayDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper: Get milliseconds until midnight
function getTimeUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now.getTime();
}

interface XPResult {
  xpGained: number;
  leveledUp: boolean;
  newLevel?: number;
  newTitle?: string;
  alreadyRewarded: boolean;
  dailyLimitReached: boolean;
  dailyCount: number;
  resetInMs: number;
}

// Helper: Award XP for posting a comment
async function awardCommentXP(userId: string, mangaSlug: string, chapterNumber?: number): Promise<XPResult> {
  try {
    const config = await getLevelsConfig();
    const userXP = await getOrCreateUserXP(userId);

    const today = getTodayDate();
    const resetInMs = getTimeUntilMidnight();

    // Get daily action
    const dailyAction = await getDailyXPAction(userId, 'COMMENTS');
    let dailyCount = 0;

    if (dailyAction && dailyAction.date === today) {
      dailyCount = dailyAction.count;
    } else if (dailyAction && dailyAction.date !== today) {
      // Reset for new day
      await updateDailyXPAction(userId, 'COMMENTS', today, 0);
    }

    // Create unique key for this manga/chapter
    const commentKey = chapterNumber !== undefined ? `${mangaSlug}-${chapterNumber}` : mangaSlug;

    // Check 1: Already rewarded for this manga/chapter (permanent)
    if (userXP.commentedXP?.includes(commentKey)) {
      return {
        xpGained: 0,
        leveledUp: false,
        alreadyRewarded: true,
        dailyLimitReached: false,
        dailyCount,
        resetInMs,
      };
    }

    // Check 2: Daily limit reached
    if (dailyCount >= DAILY_XP_LIMIT) {
      return {
        xpGained: 0,
        leveledUp: false,
        alreadyRewarded: false,
        dailyLimitReached: true,
        dailyCount,
        resetInMs,
      };
    }

    // Award XP
    const xpGained = config.xpRewards.postComment;
    const previousLevel = userXP.currentLevel;
    let newTotalXP = userXP.totalXP + xpGained;
    let newLevelXP = (userXP.levelXP || 0) + xpGained;
    let newLevel = userXP.currentLevel;

    // Get XP required for current level (to advance to next)
    const getXPForLevel = (level: number) => {
      const nextLevelConfig = config.levels.find(l => l.level === level + 1);
      return nextLevelConfig?.xpRequired || 0;
    };

    // Check for level up (can level up multiple times)
    let xpRequired = getXPForLevel(newLevel);
    while (xpRequired > 0 && newLevelXP >= xpRequired) {
      newLevelXP -= xpRequired; // Reset levelXP, carry over excess
      newLevel++;
      xpRequired = getXPForLevel(newLevel);
    }

    const newLevelInfo = config.levels.find(l => l.level === newLevel) || config.levels[0];

    // Update user XP
    const newCommentedXP = [...(userXP.commentedXP || []), commentKey];
    await updateUserXP(userId, {
      totalXP: newTotalXP,
      levelXP: newLevelXP,
      currentLevel: newLevel,
      commentedXP: newCommentedXP,
    });

    // Update daily count
    await updateDailyXPAction(userId, 'COMMENTS', today, dailyCount + 1);

    const leveledUp = newLevelInfo.level > previousLevel;
    return {
      xpGained,
      leveledUp,
      newLevel: leveledUp ? newLevelInfo.level : undefined,
      newTitle: leveledUp ? newLevelInfo.title : undefined,
      alreadyRewarded: false,
      dailyLimitReached: false,
      dailyCount: dailyCount + 1,
      resetInMs,
    };
  } catch (error) {
    console.error('[Comments] XP award error:', error);
    return { xpGained: 0, leveledUp: false, alreadyRewarded: false, dailyLimitReached: false, dailyCount: 0, resetInMs: 0 };
  }
}

// Format comments for response - now includes role, level, and title
function formatComment(comment: any, levelsConfig?: { levels: { level: number; title: string }[] }): any {
  // Get user's level title from config
  const userLevel = comment.user?.xpData?.currentLevel || 1;
  let userTitle = 'Debutant';
  if (levelsConfig?.levels) {
    const levelConfig = levelsConfig.levels.find(l => l.level === userLevel);
    if (levelConfig) {
      userTitle = levelConfig.title;
    }
  }

  return {
    id: comment.id,
    userId: comment.userId,
    mangaSlug: comment.mangaSlug,
    chapterNumber: comment.chapterNumber,
    content: comment.content,
    parentId: comment.parentId,
    likes: comment.likes?.map((l: any) => l.userId) || [],
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
    user: comment.user ? {
      id: comment.user.id,
      username: comment.user.username,
      avatar: comment.user.avatar,
      customAvatar: comment.user.customAvatar || comment.user.selectedProfileAvatar?.imageUrl,
      role: comment.user.role,
      xpData: comment.user.xpData,
      title: userTitle,
    } : {
      id: comment.userId,
      username: 'Utilisateur supprimé',
      avatar: undefined,
      customAvatar: undefined,
      role: 'user',
      xpData: null,
      title: 'Debutant',
    },
    replies: comment.replies?.map((reply: any) => formatComment(reply, levelsConfig)) || [],
  };
}

// Build comment tree
function buildCommentsTree(comments: any[], levelsConfig?: { levels: { level: number; title: string }[] }): any[] {
  const commentMap = new Map<string, any>();
  const rootComments: any[] = [];

  // First pass: format all comments
  comments.forEach(comment => {
    const formatted = formatComment(comment, levelsConfig);
    formatted.replies = [];
    commentMap.set(comment.id, formatted);
  });

  // Second pass: organize into tree
  commentMap.forEach(comment => {
    if (comment.parentId) {
      const parent = commentMap.get(comment.parentId);
      if (parent) {
        parent.replies.push(comment);
      } else {
        rootComments.push(comment);
      }
    } else {
      rootComments.push(comment);
    }
  });

  // Sort: newest first for root, oldest first for replies
  rootComments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const sortReplies = (comments: any[]) => {
    comments.forEach(comment => {
      if (comment.replies && comment.replies.length > 0) {
        comment.replies.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        sortReplies(comment.replies);
      }
    });
  };
  sortReplies(rootComments);

  return rootComments;
}

// GET: Get comments
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mangaSlug = searchParams.get('mangaSlug');
    const chapterNumber = searchParams.get('chapterNumber');
    const countOnly = searchParams.get('countOnly') === 'true';

    const comments = await getComments(
      mangaSlug || undefined,
      chapterNumber ? parseInt(chapterNumber) : undefined
    );

    // If countOnly, return count by chapter
    if (countOnly && mangaSlug) {
      const countByChapter: { [key: number]: number } = {};

      comments.forEach((comment: any) => {
        if (comment.chapterNumber !== null && comment.chapterNumber !== undefined) {
          countByChapter[comment.chapterNumber] = (countByChapter[comment.chapterNumber] || 0) + 1;
        }
      });

      return NextResponse.json({
        success: true,
        countByChapter,
        total: comments.length,
      });
    }

    // Get levels config to include user titles
    const levelsConfig = await getLevelsConfig();

    // Build comment tree with levels config for titles
    const commentsTree = buildCommentsTree(comments, levelsConfig);

    return NextResponse.json({
      success: true,
      comments: commentsTree,
      count: comments.length,
    });
  } catch (error) {
    console.error('[Comments] GET error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST: Add comment or like
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    // Action: like/unlike
    if (action === 'like') {
      const { commentId } = body;

      if (!commentId) {
        return NextResponse.json(
          { error: 'commentId est requis' },
          { status: 400 }
        );
      }

      const liked = await toggleCommentLike(commentId, user.id);

      // Get updated likes count
      const comment = await prisma.comment.findUnique({
        where: { id: commentId },
        include: { likes: true },
      });

      return NextResponse.json({
        success: true,
        liked,
        likesCount: comment?.likes.length || 0,
      });
    }

    // Action: create comment
    const { mangaSlug, chapterNumber, content, parentId } = body;

    if (!mangaSlug || !content) {
      return NextResponse.json(
        { error: 'mangaSlug et content sont requis' },
        { status: 400 }
      );
    }

    if (content.length > 2000) {
      return NextResponse.json(
        { error: 'Le commentaire est trop long (max 2000 caracteres)' },
        { status: 400 }
      );
    }

    // If reply, check parent exists
    if (parentId) {
      const parentComment = await prisma.comment.findUnique({ where: { id: parentId } });
      if (!parentComment) {
        return NextResponse.json(
          { error: 'Commentaire parent non trouve' },
          { status: 404 }
        );
      }
    }

    const newComment = await createComment({
      userId: user.id,
      mangaSlug,
      chapterNumber: chapterNumber ? parseInt(chapterNumber) : undefined,
      content: content.trim(),
      parentId: parentId || undefined,
    });

    // Award XP
    const xpResult = await awardCommentXP(user.id, mangaSlug, newComment.chapterNumber || undefined);

    // Get full user info with role and xpData
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        selectedProfileAvatar: { select: { imageUrl: true } },
        xpData: { select: { currentLevel: true } },
      },
    });

    // Get levels config for title
    const levelsConfig = await getLevelsConfig();
    const userLevel = dbUser?.xpData?.currentLevel || 1;
    let userTitle = 'Debutant';
    if (levelsConfig?.levels) {
      const levelConfig = levelsConfig.levels.find(l => l.level === userLevel);
      if (levelConfig) {
        userTitle = levelConfig.title;
      }
    }

    return NextResponse.json({
      success: true,
      comment: {
        ...formatComment(newComment, levelsConfig),
        user: dbUser ? {
          id: dbUser.id,
          username: dbUser.username,
          avatar: dbUser.avatar,
          customAvatar: dbUser.customAvatar || dbUser.selectedProfileAvatar?.imageUrl,
          role: dbUser.role,
          xpData: dbUser.xpData,
          title: userTitle,
        } : {
          id: user.id,
          username: 'Utilisateur',
          avatar: undefined,
          customAvatar: undefined,
          role: 'USER',
          xpData: null,
          title: 'Debutant',
        },
      },
      xpGained: xpResult.xpGained,
      leveledUp: xpResult.leveledUp,
      newLevel: xpResult.newLevel,
      newTitle: xpResult.newTitle,
      alreadyRewarded: xpResult.alreadyRewarded,
      dailyLimitReached: xpResult.dailyLimitReached,
      dailyCount: xpResult.dailyCount,
      dailyLimit: DAILY_XP_LIMIT,
      resetInMs: xpResult.resetInMs,
    });
  } catch (error) {
    console.error('[Comments] POST error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// PUT: Update comment
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { commentId, content } = body;

    const user = await requireUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!commentId || !content) {
      return NextResponse.json(
        { error: 'commentId et content sont requis' },
        { status: 400 }
      );
    }

    const comment = await prisma.comment.findUnique({ where: { id: commentId } });

    if (!comment) {
      return NextResponse.json(
        { error: 'Commentaire non trouve' },
        { status: 404 }
      );
    }

    if (comment.userId !== user.id) {
      return NextResponse.json(
        { error: 'Non autorise' },
        { status: 403 }
      );
    }

    const updated = await updateComment(commentId, content.trim());

    return NextResponse.json({
      success: true,
      comment: {
        id: updated.id,
        content: updated.content,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('[Comments] PUT error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// DELETE: Delete comment
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('id');

    const user = await requireUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const admin = await requireAdmin(request);
    const isAdmin = Boolean(admin);

    if (!commentId) {
      return NextResponse.json(
        { error: 'ID du commentaire requis' },
        { status: 400 }
      );
    }

    const comment = await prisma.comment.findUnique({ where: { id: commentId } });

    if (!comment) {
      return NextResponse.json(
        { error: 'Commentaire non trouve' },
        { status: 404 }
      );
    }

    if (!isAdmin && comment.userId !== user.id) {
      return NextResponse.json(
        { error: 'Non autorise' },
        { status: 403 }
      );
    }

    // Delete comment (cascade will handle replies)
    await deleteComment(commentId);

    return NextResponse.json({
      success: true,
      message: 'Commentaire supprime',
    });
  } catch (error) {
    console.error('[Comments] DELETE error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
