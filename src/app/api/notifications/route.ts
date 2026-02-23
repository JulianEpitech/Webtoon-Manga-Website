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

// GET: Get user notifications
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
    const limit = parseInt(searchParams.get('limit') || '50');

    // Get notifications
    const notifications = await prisma.notification.findMany({
      where: {
        userId,
        ...(unreadOnly ? { read: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    // Get unread count
    const unreadCount = await prisma.notification.count({
      where: { userId, read: false },
    });

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('[Notifications] GET error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// PUT: Mark notifications as read
export async function PUT(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const { notificationIds, markAll, markAllAsRead } = body;

    if (markAll || markAllAsRead) {
      // Mark all notifications as read
      await prisma.notification.updateMany({
        where: { userId, read: false },
        data: { read: true },
      });
    } else if (notificationIds && Array.isArray(notificationIds)) {
      // Mark specific notifications as read
      await prisma.notification.updateMany({
        where: {
          id: { in: notificationIds },
          userId,
        },
        data: { read: true },
      });
    }

    const unreadCount = await prisma.notification.count({
      where: { userId, read: false },
    });

    return NextResponse.json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    console.error('[Notifications] PUT error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE: Delete notifications (and remember them so they don't come back)
export async function DELETE(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { notificationIds, deleteAll } = body;

    // Get notifications to be deleted first (to save them as dismissed)
    let notificationsToDelete: { mangaSlug: string; chapterNumber: number }[] = [];

    if (deleteAll) {
      notificationsToDelete = await prisma.notification.findMany({
        where: { userId },
        select: { mangaSlug: true, chapterNumber: true },
      });
    } else if (notificationIds && Array.isArray(notificationIds)) {
      notificationsToDelete = await prisma.notification.findMany({
        where: {
          id: { in: notificationIds },
          userId,
        },
        select: { mangaSlug: true, chapterNumber: true },
      });
    }

    // Save as dismissed so they don't come back
    if (notificationsToDelete.length > 0) {
      await prisma.dismissedNotification.createMany({
        data: notificationsToDelete.map(n => ({
          userId,
          mangaSlug: n.mangaSlug,
          chapterNumber: n.chapterNumber,
        })),
        skipDuplicates: true,
      });
    }

    // Now delete the notifications
    if (deleteAll) {
      await prisma.notification.deleteMany({
        where: { userId },
      });
    } else if (notificationIds && Array.isArray(notificationIds)) {
      await prisma.notification.deleteMany({
        where: {
          id: { in: notificationIds },
          userId,
        },
      });
    }

    const unreadCount = await prisma.notification.count({
      where: { userId },
    });

    return NextResponse.json({ success: true, unreadCount });
  } catch (error) {
    console.error('[Notifications] DELETE error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
