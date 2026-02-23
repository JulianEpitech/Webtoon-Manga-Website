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

// POST: Delete notification for a specific chapter (when reading it)
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaSlug, chapterNumber } = body;

    if (!mangaSlug || chapterNumber === undefined) {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 });
    }

    const chapterNum = Number(chapterNumber);

    // Save as dismissed so it doesn't come back
    await prisma.dismissedNotification.upsert({
      where: {
        userId_mangaSlug_chapterNumber: {
          userId,
          mangaSlug,
          chapterNumber: chapterNum,
        },
      },
      update: {},
      create: {
        userId,
        mangaSlug,
        chapterNumber: chapterNum,
      },
    });

    // Delete the notification for this specific chapter
    await prisma.notification.deleteMany({
      where: {
        userId,
        mangaSlug,
        chapterNumber: chapterNum,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Notifications] Clean error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
