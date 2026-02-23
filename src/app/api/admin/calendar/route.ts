import { NextRequest, NextResponse } from 'next/server';
import { getChaptersForCalendar } from '@/lib/db-prisma';
import { requireAdmin } from '@/lib/api-auth';

// Helper to determine effective status (scheduled chapters become published when their time passes)
function getEffectiveStatus(chapter: { status: string; scheduledAt: Date | null }): 'SCHEDULED' | 'PUBLISHED' {
  if (chapter.status === 'PUBLISHED') return 'PUBLISHED';
  if (chapter.status === 'SCHEDULED' && chapter.scheduledAt) {
    // If scheduled time has passed, treat as published
    return new Date(chapter.scheduledAt) <= new Date() ? 'PUBLISHED' : 'SCHEDULED';
  }
  return 'PUBLISHED';
}

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const monthParam = searchParams.get('month');

    // Default to current month if not specified
    const now = new Date();
    const year = yearParam ? parseInt(yearParam) : now.getFullYear();
    const month = monthParam ? parseInt(monthParam) : now.getMonth() + 1;

    // Validate parameters
    if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
      return NextResponse.json(
        { error: 'Parametres invalides' },
        { status: 400 }
      );
    }

    const chapters = await getChaptersForCalendar(year, month);

    // Group chapters by day
    const chaptersByDay: Record<number, typeof chapters> = {};

    for (const chapter of chapters) {
      // Use scheduledAt for scheduled chapters, releaseDate for published
      const effectiveStatus = getEffectiveStatus(chapter);
      const date = effectiveStatus === 'SCHEDULED' && chapter.scheduledAt
        ? new Date(chapter.scheduledAt)
        : new Date(chapter.releaseDate);

      const day = date.getDate();

      if (!chaptersByDay[day]) {
        chaptersByDay[day] = [];
      }
      chaptersByDay[day].push(chapter);
    }

    return NextResponse.json({
      success: true,
      year,
      month,
      chapters: chapters.map(ch => ({
        id: ch.id,
        number: ch.number,
        title: ch.title,
        status: getEffectiveStatus(ch),
        type: ch.type,
        releaseDate: ch.releaseDate.toISOString(),
        scheduledAt: ch.scheduledAt?.toISOString() || null,
        manga: {
          slug: ch.manga.slug,
          title: ch.manga.title,
          cover: ch.manga.cover,
        },
      })),
      chaptersByDay: Object.fromEntries(
        Object.entries(chaptersByDay).map(([day, chs]) => [
          day,
          chs.map(ch => ({
            id: ch.id,
            number: ch.number,
            title: ch.title,
            status: getEffectiveStatus(ch),
            type: ch.type,
            releaseDate: ch.releaseDate.toISOString(),
            scheduledAt: ch.scheduledAt?.toISOString() || null,
            manga: {
              slug: ch.manga.slug,
              title: ch.manga.title,
              cover: ch.manga.cover,
            },
          })),
        ])
      ),
    });
  } catch (error) {
    console.error('[Calendar] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
