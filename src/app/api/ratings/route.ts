import { NextRequest, NextResponse } from 'next/server';
import { getChapterRating, setChapterRating } from '@/lib/db-prisma';
import prisma from '@/lib/prisma';

// GET - Get chapter ratings
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mangaSlug = searchParams.get('mangaSlug');
  const chapterNumber = searchParams.get('chapterNumber');

  if (!mangaSlug) {
    return NextResponse.json({ error: 'mangaSlug est requis' }, { status: 400 });
  }

  // If chapterNumber specified, return that chapter's rating
  if (chapterNumber) {
    const chapterRating = await getChapterRating(mangaSlug, parseInt(chapterNumber));
    return NextResponse.json({
      rating: {
        total: chapterRating.total,
        count: chapterRating.count,
        average: Math.round(chapterRating.average * 10) / 10,
      },
    });
  }

  // Otherwise return all chapter ratings for this manga
  const ratings = await prisma.chapterRating.findMany({
    where: { mangaSlug },
  });

  // Group by chapter
  const chapterRatings: Record<string, { total: number; count: number; average: number }> = {};

  // Calculate aggregates per chapter
  const grouped = ratings.reduce((acc, r) => {
    const key = String(r.chapterNumber);
    if (!acc[key]) {
      acc[key] = { total: 0, count: 0 };
    }
    acc[key].total += r.rating;
    acc[key].count += 1;
    return acc;
  }, {} as Record<string, { total: number; count: number }>);

  for (const [chapter, data] of Object.entries(grouped)) {
    chapterRatings[chapter] = {
      total: data.total,
      count: data.count,
      average: Math.round((data.total / data.count) * 10) / 10,
    };
  }

  return NextResponse.json({ ratings: chapterRatings });
}

// POST - Add or update a chapter rating
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangaSlug, chapterNumber, rating, userId } = body;

    if (!mangaSlug || chapterNumber === undefined || rating === undefined) {
      return NextResponse.json(
        { error: 'mangaSlug, chapterNumber et rating sont requis' },
        { status: 400 }
      );
    }

    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'La note doit être entre 1 et 5' },
        { status: 400 }
      );
    }

    // If userId provided, save user-specific rating
    if (userId) {
      await setChapterRating(mangaSlug, parseInt(chapterNumber), userId, rating);
    } else {
      // For anonymous ratings, use a random user ID
      const anonymousId = `anon-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await setChapterRating(mangaSlug, parseInt(chapterNumber), anonymousId, rating);
    }

    // Get updated rating
    const chapterRating = await getChapterRating(mangaSlug, parseInt(chapterNumber));

    return NextResponse.json({
      success: true,
      rating: {
        total: chapterRating.total,
        count: chapterRating.count,
        average: Math.round(chapterRating.average * 10) / 10,
      },
    });
  } catch (error) {
    console.error('Error in POST /api/ratings:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
