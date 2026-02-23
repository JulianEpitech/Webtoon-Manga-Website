import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// This endpoint should be called by a cron job (e.g., every minute or every 5 minutes)
// It checks for premium chapters where scheduledFreeAt has passed and:
// 1. Sends "CHAPTER_NOW_FREE" notifications to users with the manga in favorites
// 2. Marks the notification as sent to avoid duplicates

// Optional: Verify cron secret for security
function verifyCronSecret(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return true; // If no secret configured, allow access (dev mode)

  const authHeader = request.headers.get('authorization');
  return authHeader === `Bearer ${cronSecret}`;
}

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret if configured
    if (!verifyCronSecret(request)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }

    const now = new Date();

    // Find all premium chapters where:
    // - scheduledFreeAt has passed (scheduledFreeAt <= now)
    // - Notification has not been sent yet (scheduledFreeNotificationSent = false)
    // - Chapter type is still PREMIUM (we update display on-the-fly, not in DB)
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

    if (chaptersToNotify.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Aucun chapitre à notifier',
        processed: 0,
      });
    }

    let totalNotificationsSent = 0;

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

      // Get users who have already read this chapter (don't notify them)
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

      // Filter users to notify
      const usersToNotify = userIds.filter(
        userId => !usersWhoReadChapter.has(userId)
      );

      if (usersToNotify.length > 0) {
        // Delete dismissed notifications for this chapter (so the new notification goes through)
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

        totalNotificationsSent += usersToNotify.length;
      }

      // Mark chapter as notification sent
      await prisma.chapter.update({
        where: { id: chapter.id },
        data: { scheduledFreeNotificationSent: true },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Traité ${chaptersToNotify.length} chapitre(s), ${totalNotificationsSent} notification(s) envoyée(s)`,
      processed: chaptersToNotify.length,
      notificationsSent: totalNotificationsSent,
    });
  } catch (error) {
    console.error('[Cron] Check scheduled free error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
