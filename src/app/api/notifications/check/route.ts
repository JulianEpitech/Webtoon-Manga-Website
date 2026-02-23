import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Get userId from request
async function getUserIdFromRequest(request: NextRequest): Promise<string | null> {
  try {
    const authHeader = request.headers.get('authorization');
    let token: string | undefined;

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    if (!token) {
      const cookieStore = await cookies();
      token = cookieStore.get('auth-token')?.value;
    }

    if (!token) return null;

    const user = verifyToken(token);
    return user?.id || null;
  } catch {
    return null;
  }
}

// Helper: Process scheduled free chapters and send notifications
// This is called when users check notifications to ensure timely delivery
async function processScheduledFreeChapters() {
  const now = new Date();

  // Find premium chapters where scheduledFreeAt has passed but notification not sent
  const chaptersToNotify = await prisma.chapter.findMany({
    where: {
      type: 'PREMIUM',
      scheduledFreeAt: { lte: now },
      scheduledFreeNotificationSent: false,
    },
    include: {
      manga: {
        select: {
          slug: true,
          title: true,
          cover: true,
        },
      },
    },
  });

  for (const chapter of chaptersToNotify) {
    // Get all users who have this manga in favorites
    const favorites = await prisma.favorite.findMany({
      where: { mangaSlug: chapter.manga.slug },
      select: { userId: true },
    });

    if (favorites.length === 0) {
      // No users to notify, but still mark as sent
      await prisma.chapter.update({
        where: { id: chapter.id },
        data: { scheduledFreeNotificationSent: true },
      });
      continue;
    }

    const userIds = favorites.map(f => f.userId);

    // Get users who have already read this chapter
    const readingHistories = await prisma.readingHistory.findMany({
      where: {
        userId: { in: userIds },
        mangaSlug: chapter.manga.slug,
      },
      include: {
        chapters: {
          where: { chapterNumber: Math.floor(chapter.number) },
          select: { chapterNumber: true },
        },
      },
    });

    const usersWhoReadChapter = new Set(
      readingHistories
        .filter(h => h.chapters.length > 0)
        .map(h => h.userId)
    );

    const usersToNotify = userIds.filter(
      userId => !usersWhoReadChapter.has(userId)
    );

    if (usersToNotify.length > 0) {
      // Delete dismissed notifications for this chapter
      await prisma.dismissedNotification.deleteMany({
        where: {
          userId: { in: usersToNotify },
          mangaSlug: chapter.manga.slug,
          chapterNumber: chapter.number,
        },
      });

      // Delete any existing notifications for this chapter (Premium ones)
      await prisma.notification.deleteMany({
        where: {
          userId: { in: usersToNotify },
          mangaSlug: chapter.manga.slug,
          chapterNumber: chapter.number,
        },
      });

      // Create "now free" notifications
      const notificationsData = usersToNotify.map(userId => ({
        userId,
        type: 'CHAPTER_NOW_FREE' as const,
        mangaSlug: chapter.manga.slug,
        mangaTitle: chapter.manga.title,
        mangaCover: chapter.manga.cover,
        chapterNumber: chapter.number,
        chapterTitle: chapter.title,
        isPremium: false,
        patreonUrl: null,
        read: false,
      }));

      await prisma.notification.createMany({
        data: notificationsData,
        skipDuplicates: true,
      });
    }

    // Mark chapter as notification sent
    await prisma.chapter.update({
      where: { id: chapter.id },
      data: { scheduledFreeNotificationSent: true },
    });
  }
}

// GET: Check for new chapters from favorites and create notifications
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // Process scheduled free chapters first (creates CHAPTER_NOW_FREE notifications)
    await processScheduledFreeChapters();

    // Get the 'since' parameter to detect new notifications (including CHAPTER_NOW_FREE)
    const { searchParams } = new URL(request.url);
    const sinceParam = searchParams.get('since');
    const sinceDate = sinceParam ? new Date(sinceParam) : null;

    // Get existing notification IDs before creating new ones
    const existingNotificationIds = new Set(
      (await prisma.notification.findMany({
        where: { userId },
        select: { id: true },
      })).map(n => n.id)
    );

    // Get user's favorites WITH the date they were added
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      select: {
        mangaSlug: true,
        createdAt: true, // When the manga was added to favorites
      },
    });

    if (favorites.length === 0) {
      // Return existing notifications even if no favorites
      const allNotifications = await prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      // Check for new notifications created since last check (like CHAPTER_NOW_FREE)
      const newNotifications = sinceDate
        ? allNotifications.filter(n => new Date(n.createdAt) > sinceDate)
        : [];

      return NextResponse.json({
        success: true,
        newNotifications: newNotifications.map(n => ({
          type: n.type,
          mangaSlug: n.mangaSlug,
          mangaTitle: n.mangaTitle,
          mangaCover: n.mangaCover,
          chapterNumber: n.chapterNumber,
          chapterTitle: n.chapterTitle,
          isPremium: n.isPremium,
          patreonUrl: n.patreonUrl,
        })),
        notifications: allNotifications,
        unreadCount: allNotifications.filter(n => !n.read).length,
      });
    }

    // Create a map of mangaSlug -> favoriteAddedDate
    const favoriteAddedDates = new Map<string, Date>();
    for (const fav of favorites) {
      favoriteAddedDates.set(fav.mangaSlug, fav.createdAt);
    }

    const mangaSlugs = favorites.map(f => f.mangaSlug);

    // Get ALL existing notifications for this user (to check for duplicates)
    const allExistingNotifications = await prisma.notification.findMany({
      where: { userId },
      select: {
        mangaSlug: true,
        chapterNumber: true,
      },
    });

    const existingNotificationSet = new Set(
      allExistingNotifications.map(n => `${n.mangaSlug}-${Number(n.chapterNumber)}`)
    );

    // Get dismissed notifications (notifications user has deleted - don't recreate them)
    const dismissedNotifications = await prisma.dismissedNotification.findMany({
      where: { userId },
      select: {
        mangaSlug: true,
        chapterNumber: true,
      },
    });

    const dismissedSet = new Set(
      dismissedNotifications.map(n => `${n.mangaSlug}-${Number(n.chapterNumber)}`)
    );

    // Get user's reading history to know which chapters have been read
    const readingHistory = await prisma.readingHistory.findMany({
      where: {
        userId,
        mangaSlug: { in: mangaSlugs }
      },
      include: {
        chapters: {
          select: {
            chapterNumber: true,
          },
        },
      },
    });

    // Create a set of all read chapters (use Number to normalize Float vs Int)
    const readChaptersSet = new Set<string>();
    for (const history of readingHistory) {
      for (const chapter of history.chapters) {
        readChaptersSet.add(`${history.mangaSlug}-${Number(chapter.chapterNumber)}`);
      }
    }

    // Find new chapters from favorite mangas (both NORMAL and PREMIUM)
    const newChapters = await prisma.chapter.findMany({
      where: {
        manga: { slug: { in: mangaSlugs } },
        status: 'PUBLISHED',
      },
      include: {
        manga: {
          select: {
            slug: true,
            title: true,
            cover: true,
          },
        },
      },
      orderBy: { releaseDate: 'desc' },
    });

    // Filter out chapters that:
    // 1. Were released BEFORE the manga was added to favorites
    // 2. Already have notifications
    // 3. Have already been read by the user
    // 4. Have been dismissed by the user
    const notificationsToCreate = newChapters
      .filter(chapter => {
        const key = `${chapter.manga.slug}-${Number(chapter.number)}`;
        const favoriteAddedDate = favoriteAddedDates.get(chapter.manga.slug);

        // Skip if we don't have a favorite date (shouldn't happen)
        if (!favoriteAddedDate) return false;

        // Skip if chapter was released BEFORE manga was added to favorites
        if (chapter.releaseDate && chapter.releaseDate < favoriteAddedDate) {
          return false;
        }

        // Skip if notification already exists, chapter already read, or was dismissed
        return !existingNotificationSet.has(key) &&
               !readChaptersSet.has(key) &&
               !dismissedSet.has(key);
      })
      .map(chapter => {
        // Check if premium chapter should be treated as normal (scheduledFreeAt has passed)
        const now = new Date();
        const shouldBeNormal = chapter.type === 'PREMIUM' &&
          chapter.scheduledFreeAt &&
          new Date(chapter.scheduledFreeAt) <= now;

        return {
          userId,
          type: 'NEW_CHAPTER' as const,
          mangaSlug: chapter.manga.slug,
          mangaTitle: chapter.manga.title,
          mangaCover: chapter.manga.cover,
          chapterNumber: chapter.number,
          chapterTitle: chapter.title,
          isPremium: shouldBeNormal ? false : chapter.type === 'PREMIUM',
          patreonUrl: shouldBeNormal ? null : chapter.patreonUrl,
          read: false,
        };
      });

    if (notificationsToCreate.length > 0) {
      await prisma.notification.createMany({
        data: notificationsToCreate,
        skipDuplicates: true, // Extra safety against duplicates
      });
    }

    // Get ALL notifications - ordered by date
    const allNotifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Detect ALL new notifications (including CHAPTER_NOW_FREE created by admin)
    // A notification is "new" if:
    // 1. It was just created by us (not in existingNotificationIds), OR
    // 2. It was created since the last check (sinceDate) - catches CHAPTER_NOW_FREE
    const allNewNotifications = allNotifications.filter(n => {
      const isNewlyCreated = !existingNotificationIds.has(n.id);
      const isCreatedSinceLastCheck = sinceDate && new Date(n.createdAt) > sinceDate;
      return isNewlyCreated || isCreatedSinceLastCheck;
    });

    const unreadCount = allNotifications.filter(n => !n.read).length;

    return NextResponse.json({
      success: true,
      newNotifications: allNewNotifications.map(n => ({
        type: n.type,
        mangaSlug: n.mangaSlug,
        mangaTitle: n.mangaTitle,
        mangaCover: n.mangaCover,
        chapterNumber: n.chapterNumber,
        chapterTitle: n.chapterTitle,
        isPremium: n.isPremium,
        patreonUrl: n.patreonUrl,
      })),
      notifications: allNotifications,
      unreadCount,
    });
  } catch (error) {
    console.error('[Notifications] Check error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
