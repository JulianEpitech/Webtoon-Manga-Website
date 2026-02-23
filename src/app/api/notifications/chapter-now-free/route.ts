import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Verify admin access
async function verifyAdminAccess(request: NextRequest): Promise<boolean> {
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

    if (!token) return false;

    const user = verifyToken(token);
    if (!user?.id) return false;

    // Check if user is admin
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { role: true },
    });

    return dbUser?.role === 'ADMIN';
  } catch {
    return false;
  }
}

// POST: Create "chapter now free" notifications for all users who have this manga in favorites
export async function POST(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminAccess(request);

    if (!isAdmin) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }

    const body = await request.json();
    const { mangaSlug, chapterNumber, mangaTitle, mangaCover, chapterTitle } = body;

    if (!mangaSlug || chapterNumber === undefined) {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 });
    }

    // Get all users who have this manga in favorites
    const favorites = await prisma.favorite.findMany({
      where: { mangaSlug },
      select: { userId: true },
    });

    if (favorites.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Aucun utilisateur avec ce manga en favoris',
        notificationsCreated: 0,
      });
    }

    const userIds = favorites.map(f => f.userId);

    // Get users who have already read this chapter (don't notify them)
    const readingHistories = await prisma.readingHistory.findMany({
      where: {
        userId: { in: userIds },
        mangaSlug,
      },
      include: {
        chapters: {
          where: { chapterNumber: Number(chapterNumber) },
          select: { chapterNumber: true },
        },
      },
    });

    const usersWhoReadChapter = new Set(
      readingHistories
        .filter(h => h.chapters.length > 0)
        .map(h => h.userId)
    );

    // Filter users to notify (only exclude those who already read the chapter)
    // We DON'T exclude users who dismissed the Premium notification - they should get the "now free" one
    const usersToNotify = userIds.filter(
      userId => !usersWhoReadChapter.has(userId)
    );

    if (usersToNotify.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Tous les utilisateurs ont déjà lu ce chapitre',
        notificationsCreated: 0,
      });
    }

    // Delete dismissed notifications for this chapter (so the new notification goes through)
    await prisma.dismissedNotification.deleteMany({
      where: {
        userId: { in: usersToNotify },
        mangaSlug,
        chapterNumber: Number(chapterNumber),
      },
    });

    // Delete any existing notifications for this chapter (Premium ones)
    await prisma.notification.deleteMany({
      where: {
        userId: { in: usersToNotify },
        mangaSlug,
        chapterNumber: Number(chapterNumber),
      },
    });

    // Create "now free" notifications
    const notificationsData = usersToNotify.map(userId => ({
      userId,
      type: 'CHAPTER_NOW_FREE' as const,
      mangaSlug,
      mangaTitle: mangaTitle || mangaSlug,
      mangaCover: mangaCover || '',
      chapterNumber: Number(chapterNumber),
      chapterTitle: chapterTitle || null,
      isPremium: false,
      patreonUrl: null,
      read: false,
    }));

    await prisma.notification.createMany({
      data: notificationsData,
      skipDuplicates: true,
    });

    return NextResponse.json({
      success: true,
      message: `Notifications créées pour ${usersToNotify.length} utilisateurs`,
      notificationsCreated: usersToNotify.length,
    });
  } catch (error) {
    console.error('[Notifications] Chapter now free error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
