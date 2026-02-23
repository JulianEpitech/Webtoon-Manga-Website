import { NextRequest, NextResponse } from 'next/server';
import { getChapterReactions, updateChapterReaction } from '@/lib/db-prisma';
import { ReactionType } from '@/types';

// GET: Get reactions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mangaSlug = searchParams.get('mangaSlug');
    const chapterNumber = searchParams.get('chapterNumber');

    if (!mangaSlug) {
      return NextResponse.json(
        { error: 'mangaSlug requis' },
        { status: 400 }
      );
    }

    if (!chapterNumber) {
      return NextResponse.json(
        { error: 'chapterNumber requis' },
        { status: 400 }
      );
    }

    const reactionData = await getChapterReactions(mangaSlug, parseInt(chapterNumber));

    return NextResponse.json({
      success: true,
      data: {
        mangaSlug,
        chapterNumber: parseInt(chapterNumber),
        reactions: reactionData ? {
          upvote: reactionData.upvote,
          funny: reactionData.funny,
          love: reactionData.love,
          surprised: reactionData.surprised,
          angry: reactionData.angry,
          sad: reactionData.sad,
        } : {
          upvote: 0,
          funny: 0,
          love: 0,
          surprised: 0,
          angry: 0,
          sad: 0,
        },
      },
    });
  } catch (error) {
    console.error('[Reactions] GET error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST: Add a reaction
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangaSlug, chapterNumber, reactionType, oldReactionType } = body;

    if (!mangaSlug || chapterNumber === undefined || !reactionType) {
      return NextResponse.json(
        { error: 'mangaSlug, chapterNumber et reactionType requis' },
        { status: 400 }
      );
    }

    // Validate reaction type
    const validTypes: ReactionType[] = ['upvote', 'funny', 'love', 'surprised', 'angry', 'sad'];
    if (!validTypes.includes(reactionType)) {
      return NextResponse.json(
        { error: 'Type de réaction invalide' },
        { status: 400 }
      );
    }

    // If old reaction provided, decrement it
    if (oldReactionType && validTypes.includes(oldReactionType)) {
      await updateChapterReaction(mangaSlug, parseInt(chapterNumber), oldReactionType, -1);
    }

    // Increment new reaction
    await updateChapterReaction(mangaSlug, parseInt(chapterNumber), reactionType, 1);

    // Get updated reactions
    const reactionData = await getChapterReactions(mangaSlug, parseInt(chapterNumber));

    return NextResponse.json({
      success: true,
      data: {
        mangaSlug,
        chapterNumber: parseInt(chapterNumber),
        reactions: reactionData ? {
          upvote: reactionData.upvote,
          funny: reactionData.funny,
          love: reactionData.love,
          surprised: reactionData.surprised,
          angry: reactionData.angry,
          sad: reactionData.sad,
        } : {
          upvote: 0,
          funny: 0,
          love: 0,
          surprised: 0,
          angry: 0,
          sad: 0,
        },
      },
    });
  } catch (error) {
    console.error('[Reactions] POST error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// DELETE: Remove a reaction
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangaSlug, chapterNumber, reactionType } = body;

    if (!mangaSlug || chapterNumber === undefined || !reactionType) {
      return NextResponse.json(
        { error: 'mangaSlug, chapterNumber et reactionType requis' },
        { status: 400 }
      );
    }

    // Validate reaction type
    const validTypes: ReactionType[] = ['upvote', 'funny', 'love', 'surprised', 'angry', 'sad'];
    if (!validTypes.includes(reactionType)) {
      return NextResponse.json(
        { error: 'Type de réaction invalide' },
        { status: 400 }
      );
    }

    // Decrement reaction
    await updateChapterReaction(mangaSlug, parseInt(chapterNumber), reactionType, -1);

    // Get updated reactions
    const reactionData = await getChapterReactions(mangaSlug, parseInt(chapterNumber));

    return NextResponse.json({
      success: true,
      data: reactionData ? {
        mangaSlug,
        chapterNumber: parseInt(chapterNumber),
        reactions: {
          upvote: reactionData.upvote,
          funny: reactionData.funny,
          love: reactionData.love,
          surprised: reactionData.surprised,
          angry: reactionData.angry,
          sad: reactionData.sad,
        },
      } : null,
    });
  } catch (error) {
    console.error('[Reactions] DELETE error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
