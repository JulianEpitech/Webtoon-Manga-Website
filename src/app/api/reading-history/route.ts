import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { getReadingHistory, updateReadingHistory } from '@/lib/db-prisma';
import prisma from '@/lib/prisma';

// Helper: Verify JWT and get user ID
async function verifyUser(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return null;
    const user = verifyToken(token);
    return user?.id || null;
  } catch {
    return null;
  }
}

// GET: Get reading history
export async function GET(request: NextRequest) {
  try {
    const userId = await verifyUser();

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const mangaSlug = searchParams.get('mangaSlug');
    const limit = parseInt(searchParams.get('limit') || '20');

    const userHistory = await getReadingHistory(userId);

    // If a specific manga is requested
    if (mangaSlug) {
      const mangaHistory = userHistory.find(h => h.mangaSlug === mangaSlug);
      return NextResponse.json({
        success: true,
        history: mangaHistory ? {
          mangaSlug: mangaHistory.mangaSlug,
          chapters: mangaHistory.chapters.map(ch => ({
            chapterNumber: ch.chapterNumber,
            readAt: ch.readAt.toISOString(),
            lastPage: ch.lastPage,
            progress: ch.progress,
            completed: ch.completed,
          })),
          lastReadAt: mangaHistory.lastReadAt.toISOString(),
        } : null,
        chapters: mangaHistory?.chapters.map(ch => ({
          chapterNumber: ch.chapterNumber,
          readAt: ch.readAt.toISOString(),
          lastPage: ch.lastPage,
          progress: ch.progress,
          completed: ch.completed,
        })) || [],
      });
    }

    // Return all history sorted by last read date
    const allHistory = userHistory
      .slice(0, limit)
      .map(h => ({
        mangaSlug: h.mangaSlug,
        chapters: h.chapters.map(ch => ({
          chapterNumber: ch.chapterNumber,
          readAt: ch.readAt.toISOString(),
          lastPage: ch.lastPage,
          progress: ch.progress,
          completed: ch.completed,
        })),
        lastReadAt: h.lastReadAt.toISOString(),
      }));

    return NextResponse.json({
      success: true,
      history: allHistory,
      totalMangas: userHistory.length,
    });
  } catch (error) {
    console.error('[ReadingHistory] GET error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// POST: Add/update a history entry
export async function POST(request: NextRequest) {
  try {
    const userId = await verifyUser();

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaSlug, chapterNumber, lastPage, progress, completed } = body;

    if (!mangaSlug || chapterNumber === undefined) {
      return NextResponse.json(
        { error: 'mangaSlug et chapterNumber requis' },
        { status: 400 }
      );
    }

    await updateReadingHistory(userId, mangaSlug, parseInt(chapterNumber), {
      lastPage: lastPage || 1,
      progress: progress || 0,
      completed: completed || false,
    });

    // Get updated history
    const userHistory = await getReadingHistory(userId);
    const mangaHistory = userHistory.find(h => h.mangaSlug === mangaSlug);

    return NextResponse.json({
      success: true,
      message: 'Historique mis à jour',
      mangaHistory: mangaHistory ? {
        mangaSlug: mangaHistory.mangaSlug,
        chapters: mangaHistory.chapters.map(ch => ({
          chapterNumber: ch.chapterNumber,
          readAt: ch.readAt.toISOString(),
          lastPage: ch.lastPage,
          progress: ch.progress,
          completed: ch.completed,
        })),
        lastReadAt: mangaHistory.lastReadAt.toISOString(),
      } : null,
    });
  } catch (error) {
    console.error('[ReadingHistory] POST error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE: Remove from history
export async function DELETE(request: NextRequest) {
  try {
    const userId = await verifyUser();

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaSlug, chapterNumber, clearAll } = body;

    // Clear all history
    if (clearAll) {
      await prisma.readingHistory.deleteMany({
        where: { userId },
      });
      return NextResponse.json({
        success: true,
        message: 'Tout l\'historique a été supprimé',
      });
    }

    // Delete a specific manga
    if (mangaSlug && chapterNumber === undefined) {
      await prisma.readingHistory.deleteMany({
        where: { userId, mangaSlug },
      });
      return NextResponse.json({
        success: true,
        message: `Historique de ${mangaSlug} supprimé`,
      });
    }

    // Delete a specific chapter
    if (mangaSlug && chapterNumber !== undefined) {
      const history = await prisma.readingHistory.findUnique({
        where: { userId_mangaSlug: { userId, mangaSlug } },
      });

      if (history) {
        await prisma.readingHistoryChapter.deleteMany({
          where: {
            readingHistoryId: history.id,
            chapterNumber: parseInt(chapterNumber),
          },
        });

        // Check if any chapters remain
        const remainingChapters = await prisma.readingHistoryChapter.count({
          where: { readingHistoryId: history.id },
        });

        // Delete the history entry if no chapters remain
        if (remainingChapters === 0) {
          await prisma.readingHistory.delete({
            where: { id: history.id },
          });
        }
      }

      return NextResponse.json({
        success: true,
        message: `Chapitre ${chapterNumber} supprimé de l'historique`,
      });
    }

    return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 });
  } catch (error) {
    console.error('[ReadingHistory] DELETE error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
