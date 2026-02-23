import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/api-auth';

const DEFAULT_GENRES = [
  'Action', 'Aventure', 'Comedie', 'Drame', 'Fantasy',
  'Horreur', 'Mystere', 'Romance', 'Sci-Fi', 'Slice of Life',
  'Sports', 'Surnaturel', 'Thriller', 'Isekai', 'Martial Arts',
  'School Life', 'Psychological', 'Historical', 'Mecha', 'Ecchi'
];

// GET - Fetch all genres (custom + available defaults)
export async function GET() {
  try {
    // Get custom genres
    const customGenres = await prisma.genre.findMany({
      orderBy: { name: 'asc' },
    });

    // Get hidden default genres
    const hiddenDefaults = await prisma.hiddenDefaultGenre.findMany();
    const hiddenNames = hiddenDefaults.map(h => h.name);

    // Filter out hidden defaults
    const availableDefaults = DEFAULT_GENRES.filter(g => !hiddenNames.includes(g));

    return NextResponse.json({
      success: true,
      genres: customGenres.map(g => g.name),
      availableDefaults,
      hiddenDefaults: hiddenNames,
      allDefaults: DEFAULT_GENRES,
    });
  } catch (error) {
    console.error('Get genres error:', error);
    return NextResponse.json({ success: false, error: 'Erreur serveur' }, { status: 500 });
  }
}

// POST - Add a new custom genre
export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Nom du genre requis' }, { status: 400 });
    }

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      return NextResponse.json({ error: 'Le nom du genre doit avoir au moins 2 caracteres' }, { status: 400 });
    }

    // Check if it's a default genre
    if (DEFAULT_GENRES.includes(trimmedName)) {
      return NextResponse.json({ error: 'Ce genre est un genre par défaut' }, { status: 400 });
    }

    // Check if genre already exists
    const existing = await prisma.genre.findUnique({
      where: { name: trimmedName },
    });

    if (existing) {
      return NextResponse.json({ error: 'Ce genre existe deja' }, { status: 400 });
    }

    const genre = await prisma.genre.create({
      data: { name: trimmedName },
    });

    return NextResponse.json({
      success: true,
      genre: genre.name,
    });
  } catch (error) {
    console.error('Add genre error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE - Delete any genre (custom or default)
export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name');

    if (!name) {
      return NextResponse.json({ error: 'Nom du genre requis' }, { status: 400 });
    }

    // Check if it's a default genre
    const isDefault = DEFAULT_GENRES.includes(name);

    if (isDefault) {
      // Check if already hidden
      const alreadyHidden = await prisma.hiddenDefaultGenre.findUnique({
        where: { name },
      });

      if (alreadyHidden) {
        return NextResponse.json({ error: 'Ce genre est deja supprime' }, { status: 400 });
      }

      // Hide the default genre
      await prisma.hiddenDefaultGenre.create({
        data: { name },
      });

      return NextResponse.json({
        success: true,
        message: `Genre par défaut "${name}" supprime`,
        type: 'default',
      });
    } else {
      // Check if custom genre exists
      const existing = await prisma.genre.findUnique({
        where: { name },
      });

      if (!existing) {
        return NextResponse.json({ error: 'Genre non trouve' }, { status: 404 });
      }

      // Delete the custom genre
      await prisma.genre.delete({
        where: { name },
      });

      return NextResponse.json({
        success: true,
        message: `Genre custom "${name}" supprime`,
        type: 'custom',
      });
    }
  } catch (error) {
    console.error('Delete genre error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// PUT - Restore a hidden default genre
export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Nom du genre requis' }, { status: 400 });
    }

    // Check if it's a hidden default genre
    const hidden = await prisma.hiddenDefaultGenre.findUnique({
      where: { name },
    });

    if (!hidden) {
      return NextResponse.json({ error: 'Genre non trouve dans les genres supprimes' }, { status: 404 });
    }

    // Restore the genre
    await prisma.hiddenDefaultGenre.delete({
      where: { name },
    });

    return NextResponse.json({
      success: true,
      message: `Genre "${name}" restaure`,
    });
  } catch (error) {
    console.error('Restore genre error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
