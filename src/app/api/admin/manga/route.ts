import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { requireAdmin } from '@/lib/api-auth';
import {
  getMangas,
  getMangaBySlug,
  createManga,
  updateManga,
  deleteManga,
} from '@/lib/db-prisma';

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');

    // If a slug is specified, return only that manga
    if (slug) {
      // Admin can see all chapters including scheduled ones
      const manga = await getMangaBySlug(slug, true);
      if (!manga) {
        return NextResponse.json({ success: false, error: 'Manga non trouvé' }, { status: 404 });
      }

      // getMangaBySlug already returns transformed data
      return NextResponse.json({
        success: true,
        manga,
      });
    }

    // getMangas already returns transformed data
    const mangas = await getMangas();

    return NextResponse.json({ success: true, mangas });
  } catch (error) {
    console.error('Get mangas error:', error);
    return NextResponse.json({ success: false, error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { title, alternativeTitles, slug, description, cover, banner, type, status, author, artist, genres, themeColor, isAdult } = body;

    // Seuls title, slug, cover et type/status sont vraiment requis
    if (!title || !slug || !cover || !type || !status) {
      return NextResponse.json({ error: 'Titre, slug, cover, type et statut sont requis' }, { status: 400 });
    }

    const existing = await getMangaBySlug(slug);
    if (existing) {
      return NextResponse.json({ error: 'Un manga avec ce slug existe deja' }, { status: 400 });
    }

    const newManga = await createManga({
      slug,
      title,
      alternativeTitles: alternativeTitles || [],
      description: description || '',
      cover,
      banner,
      type,
      status,
      author: author || '',
      artist: artist || '',
      genres: genres || [],
      themeColor,
      isAdult: isAdult || false,
    });

    return NextResponse.json({
      manga: {
        id: newManga.id,
        slug: newManga.slug,
        title: newManga.title,
        alternativeTitles: newManga.alternativeTitles,
        description: newManga.description,
        cover: newManga.cover,
        banner: newManga.banner,
        type: newManga.type,
        status: newManga.status,
        author: newManga.author,
        artist: newManga.artist,
        genres: newManga.genres,
        views: newManga.views,
        themeColor: newManga.themeColor,
        isAdult: newManga.isAdult,
        createdAt: newManga.createdAt.toISOString(),
        updatedAt: newManga.updatedAt.toISOString(),
        chapters: [],
      },
    });
  } catch (error) {
    console.error('Add manga error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { title, alternativeTitles, slug, description, cover, banner, type, status, author, artist, genres, originalSlug, naverSourceUrl, themeColor, isAdult } = body;

    // Seuls title, slug, cover et type/status sont vraiment requis
    if (!title || !slug || !cover || !type || !status) {
      return NextResponse.json({ error: 'Titre, slug, cover, type et statut sont requis' }, { status: 400 });
    }

    const existing = await getMangaBySlug(originalSlug);
    if (!existing) {
      return NextResponse.json({ error: 'Manga non trouve' }, { status: 404 });
    }

    // Check if new slug already exists (except for current manga)
    if (slug !== originalSlug) {
      const slugExists = await getMangaBySlug(slug);
      if (slugExists) {
        return NextResponse.json({ error: 'Un manga avec ce slug existe deja' }, { status: 400 });
      }
    }

    const updatedManga = await updateManga(originalSlug, {
      title,
      alternativeTitles: alternativeTitles || [],
      description: description || '',
      cover,
      banner,
      type,
      status,
      author: author || '',
      artist: artist || '',
      genres: genres || [],
      naverSourceUrl,
      themeColor,
      isAdult: isAdult || false,
    });

    return NextResponse.json({
      manga: {
        id: updatedManga.id,
        slug: updatedManga.slug,
        title: updatedManga.title,
        alternativeTitles: updatedManga.alternativeTitles,
        description: updatedManga.description,
        cover: updatedManga.cover,
        banner: updatedManga.banner,
        type: updatedManga.type,
        status: updatedManga.status,
        author: updatedManga.author,
        artist: updatedManga.artist,
        genres: updatedManga.genres,
        views: updatedManga.views,
        naverSourceUrl: updatedManga.naverSourceUrl,
        themeColor: updatedManga.themeColor,
        isAdult: updatedManga.isAdult,
        createdAt: updatedManga.createdAt.toISOString(),
        updatedAt: updatedManga.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Update manga error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// Delete folder recursively
function deleteFolderRecursive(folderPath: string): void {
  if (fs.existsSync(folderPath)) {
    fs.readdirSync(folderPath).forEach((file) => {
      const curPath = path.join(folderPath, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        deleteFolderRecursive(curPath);
      } else {
        fs.unlinkSync(curPath);
      }
    });
    fs.rmdirSync(folderPath);
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');

    if (!slug) {
      return NextResponse.json({ error: 'Slug requis' }, { status: 400 });
    }

    const existing = await getMangaBySlug(slug);
    if (!existing) {
      return NextResponse.json({ error: 'Manga non trouve' }, { status: 404 });
    }

    // Delete physical files (manga folder with cover and chapters)
    const mangaPath = path.join(process.cwd(), 'public', 'uploads', 'mangas', slug);
    let filesDeleted = false;

    if (fs.existsSync(mangaPath)) {
      console.log(`[Manga] Deleting folder: ${mangaPath}`);
      deleteFolderRecursive(mangaPath);
      filesDeleted = true;
    }

    // Delete from database (cascade will delete chapters, images, etc.)
    await deleteManga(slug);

    return NextResponse.json({
      success: true,
      message: `Manga "${existing.title}" supprimé${filesDeleted ? ' (fichiers supprimés)' : ''}`,
    });
  } catch (error) {
    console.error('Delete manga error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
