import { NextRequest, NextResponse } from 'next/server';
import { getMangasPaginated, getMangaBySlug, getMangasMinimal } from '@/lib/db-prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Single manga by slug - full details with all chapters
    const slug = searchParams.get('slug');
    if (slug) {
      const manga = await getMangaBySlug(slug);
      if (!manga) {
        return NextResponse.json({ error: 'Manga non trouvé' }, { status: 404 });
      }
      return NextResponse.json({ manga });
    }

    // Minimal list for dropdowns/selects
    const minimal = searchParams.get('minimal');
    if (minimal === 'true') {
      const mangas = await getMangasMinimal();
      return NextResponse.json({ success: true, mangas });
    }

    // Paginated list with filters (default)
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 50); // Max 50
    const search = searchParams.get('search') || undefined;
    const genre = searchParams.get('genre') || undefined;
    const status = searchParams.get('status') || undefined;
    const type = searchParams.get('type') || undefined;
    const sortBy = (searchParams.get('sortBy') as 'latest' | 'title' | 'views' | 'updated') || 'latest';
    // Skip count query by default for faster loads (only get count if explicitly requested)
    const skipCount = searchParams.get('count') !== 'true';

    const result = await getMangasPaginated({
      page,
      limit,
      search,
      genre,
      status,
      type,
      sortBy,
      skipCount,
    });

    return NextResponse.json({
      success: true,
      mangas: result.mangas,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching mangas:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
