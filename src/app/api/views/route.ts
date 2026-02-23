import { NextRequest, NextResponse } from 'next/server';
import { incrementChapterView, getChapterViews } from '@/lib/db-prisma';
import prisma from '@/lib/prisma';

// GET - Get views
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mangaSlug = searchParams.get('mangaSlug');
    const chapterNumber = searchParams.get('chapterNumber');
    const period = searchParams.get('period'); // day, week, month
    const limit = parseInt(searchParams.get('limit') || '6');

    // If period is specified, return top mangas by views for that period
    if (period) {
      const now = new Date();
      let startDate: Date;

      switch (period) {
        case 'day':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }

      // Get views count per manga for the time period
      const viewsData = await prisma.mangaViewLog.groupBy({
        by: ['mangaSlug'],
        where: {
          viewedAt: {
            gte: startDate,
          },
        },
        _count: {
          mangaSlug: true,
        },
        orderBy: {
          _count: {
            mangaSlug: 'desc',
          },
        },
        take: limit,
      });

      // Get manga details for the top viewed
      const mangaSlugs = viewsData.map(v => v.mangaSlug);
      const mangas = await prisma.manga.findMany({
        where: {
          slug: {
            in: mangaSlugs,
          },
        },
        select: {
          id: true,
          slug: true,
          title: true,
          cover: true,
          type: true,
          status: true,
          views: true,
        },
      });

      // Combine manga data with view counts, maintaining order
      const result = viewsData.map(v => {
        const manga = mangas.find(m => m.slug === v.mangaSlug);
        return manga ? {
          ...manga,
          periodViews: v._count.mangaSlug,
        } : null;
      }).filter(Boolean);

      return NextResponse.json({ success: true, mangas: result, period });
    }

    // If mangaSlug specified
    if (mangaSlug) {
      const mangaViews = await getChapterViews(mangaSlug);

      // If chapterNumber specified, return that chapter's views
      if (chapterNumber) {
        return NextResponse.json({
          views: mangaViews[parseInt(chapterNumber)] || 0,
        });
      }

      // Otherwise return all chapter views for this manga
      const total = Object.values(mangaViews).reduce((sum, v) => sum + v, 0);
      return NextResponse.json({
        views: mangaViews,
        total,
      });
    }

    // Return all views (grouped by manga)
    const allViews = await prisma.chapterView.findMany();
    const viewsByManga: Record<string, Record<string, number>> = {};

    allViews.forEach(v => {
      if (!viewsByManga[v.mangaSlug]) {
        viewsByManga[v.mangaSlug] = {};
      }
      viewsByManga[v.mangaSlug][String(v.chapterNumber)] = v.count;
    });

    return NextResponse.json({ views: viewsByManga });
  } catch (error) {
    console.error('[Views] GET error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST - Increment views
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangaSlug, chapterNumber } = body;

    if (!mangaSlug) {
      return NextResponse.json(
        { error: 'mangaSlug est requis' },
        { status: 400 }
      );
    }

    // Log the view with timestamp for time-based tracking
    await prisma.mangaViewLog.create({
      data: {
        mangaSlug,
      },
    });

    // Update total manga views
    await prisma.manga.update({
      where: { slug: mangaSlug },
      data: {
        views: {
          increment: 1,
        },
      },
    });

    // If chapterNumber is provided, also increment chapter-specific views
    let chapterViews = 0;
    if (chapterNumber !== undefined) {
      const result = await incrementChapterView(mangaSlug, parseInt(chapterNumber));
      chapterViews = result.count;
    }

    return NextResponse.json({
      success: true,
      views: chapterViews,
    });
  } catch (error) {
    console.error('[Views] POST error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
