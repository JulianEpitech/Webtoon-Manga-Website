import { NextRequest, NextResponse } from 'next/server';
import { getMangaRating, setMangaRating } from '@/lib/db-prisma';

// GET - Get manga rating
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mangaSlug = searchParams.get('mangaSlug');

  if (!mangaSlug) {
    return NextResponse.json({ error: 'mangaSlug est requis' }, { status: 400 });
  }

  const mangaRating = await getMangaRating(mangaSlug);

  return NextResponse.json({
    rating: {
      total: mangaRating.total,
      count: mangaRating.count,
      average: Math.round(mangaRating.average * 10) / 10,
    },
    average: Math.round(mangaRating.average * 10) / 10,
  });
}

// POST - Add or update a manga rating
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangaSlug, rating, userId } = body;

    if (!mangaSlug || rating === undefined) {
      return NextResponse.json(
        { error: 'mangaSlug et rating sont requis' },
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
      await setMangaRating(mangaSlug, userId, rating);
    } else {
      // For anonymous ratings, use a random user ID
      const anonymousId = `anon-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await setMangaRating(mangaSlug, anonymousId, rating);
    }

    // Get updated rating
    const mangaRating = await getMangaRating(mangaSlug);

    return NextResponse.json({
      success: true,
      rating: {
        total: mangaRating.total,
        count: mangaRating.count,
        average: Math.round(mangaRating.average * 10) / 10,
      },
      average: Math.round(mangaRating.average * 10) / 10,
    });
  } catch (error) {
    console.error('Error in POST /api/manga-rating:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
