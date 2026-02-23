import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import fs from 'fs';
import path from 'path';
import {
  getMangaBySlug,
  createChapter,
  updateChapter,
  deleteChapter,
  getChapter,
  publishChapterNow,
} from '@/lib/db-prisma';
import prisma from '@/lib/prisma';
import { ChapterStatus, ChapterType } from '@prisma/client';
import { requireAdmin } from '@/lib/api-auth';

// Force dynamic to ensure no caching
export const dynamic = 'force-dynamic';

// Helper to invalidate cache for manga/chapter pages
function invalidateChapterCache(mangaSlug: string, chapterNumber?: number) {
  try {
    // Invalidate the manga page
    revalidatePath(`/manga/${mangaSlug}`);
    // Invalidate all read pages for this manga
    revalidatePath(`/read/${mangaSlug}`, 'layout');
    // Invalidate specific chapter page if provided
    if (chapterNumber !== undefined) {
      revalidatePath(`/read/${mangaSlug}/${chapterNumber}`);
    }
    // Invalidate homepage (shows latest chapters)
    revalidatePath('/');
    // Invalidate catalogue
    revalidatePath('/catalogue');
  } catch (error) {
    console.error('[Chapters] Cache invalidation error:', error);
  }
}

interface NaverApiArticle {
  no: number;
  thumbnailUrl: string;
  subtitle: string;
}

interface NaverApiResponse {
  articleList: NaverApiArticle[];
  totalCount: number;
}

// Fetch thumbnail from Naver with pagination support
async function fetchNaverThumbnail(titleId: string, chapterNumber: number): Promise<string | null> {
  try {
    const pageSize = 20; // Naver returns 20 items per page
    let page = 1;
    let totalCount = 0;

    // First request to get total count
    const firstUrl = `https://comic.naver.com/api/article/list?titleId=${titleId}&page=1&sort=ASC`;
    const firstResponse = await fetch(firstUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
        'Referer': 'https://comic.naver.com/',
      },
    });

    if (!firstResponse.ok) return null;

    const firstData: NaverApiResponse = await firstResponse.json();
    totalCount = firstData.totalCount || 0;

    // Check first page
    const article = firstData.articleList?.find(a => a.no === chapterNumber);
    if (article?.thumbnailUrl) {
      return article.thumbnailUrl;
    }

    // If not found on first page, paginate through all pages
    const totalPages = Math.ceil(totalCount / pageSize);

    for (page = 2; page <= totalPages; page++) {
      const apiUrl = `https://comic.naver.com/api/article/list?titleId=${titleId}&page=${page}&sort=ASC`;

      const response = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          'Referer': 'https://comic.naver.com/',
        },
      });

      if (!response.ok) continue;

      const data: NaverApiResponse = await response.json();
      const foundArticle = data.articleList?.find(a => a.no === chapterNumber);

      if (foundArticle?.thumbnailUrl) {
        console.log(`[Chapters] Found thumbnail on page ${page} for chapter ${chapterNumber}`);
        return foundArticle.thumbnailUrl;
      }
    }

    return null;
  } catch (error) {
    console.error('[Chapters] Error fetching Naver thumbnail:', error);
    return null;
  }
}

// Extract titleId from Naver URL
function extractTitleId(naverUrl: string): string | null {
  try {
    const url = new URL(naverUrl);
    return url.searchParams.get('titleId');
  } catch {
    const match = naverUrl.match(/titleId=(\d+)/);
    return match ? match[1] : null;
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      mangaSlug,
      chapterNumber,
      chapterTitle,
      images,
      thumbnail: providedThumbnail,
      scheduledAt,
      scheduledFreeAt,
      type: chapterType = 'NORMAL',
      patreonUrl
    } = body;

    // For PREMIUM chapters, images are not required (unless scheduledFreeAt is set)
    const isPremium = chapterType === 'PREMIUM';
    const hasScheduledFreeAt = isPremium && scheduledFreeAt;

    if (!mangaSlug || chapterNumber === undefined || chapterNumber === null) {
      return NextResponse.json(
        { error: 'mangaSlug et chapterNumber sont requis' },
        { status: 400 }
      );
    }

    // Images required for normal chapters, OR for premium chapters with scheduled free release
    if (!isPremium && (!images || !Array.isArray(images) || images.length === 0)) {
      return NextResponse.json(
        { error: 'Les images sont requises pour les chapitres normaux' },
        { status: 400 }
      );
    }

    if (hasScheduledFreeAt && (!images || !Array.isArray(images) || images.length === 0)) {
      return NextResponse.json(
        { error: 'Les images sont requises pour planifier le passage en gratuit d\'un chapitre premium' },
        { status: 400 }
      );
    }

    if (isPremium && !patreonUrl) {
      return NextResponse.json(
        { error: 'L\'URL Patreon est requise pour les chapitres premium' },
        { status: 400 }
      );
    }

    const manga = await getMangaBySlug(mangaSlug);

    if (!manga) {
      return NextResponse.json({ error: 'Manga non trouvé' }, { status: 404 });
    }

    // Check if chapter already exists
    const existingChapter = await getChapter(mangaSlug, chapterNumber);
    let wasReplacingPremium = false;

    // If chapter exists and is PREMIUM, and we're creating a NORMAL chapter, replace it
    if (existingChapter) {
      if (existingChapter.type === 'PREMIUM' && !isPremium) {
        // Replace PREMIUM chapter with NORMAL chapter
        console.log(`[Chapters] Replacing premium chapter ${chapterNumber} with normal chapter`);
        wasReplacingPremium = true;

        // Delete the premium chapter first
        await deleteChapter(mangaSlug, chapterNumber);
      } else {
        // Chapter exists and can't be replaced
        return NextResponse.json(
          { error: `Le chapitre ${chapterNumber} existe déjà` },
          { status: 400 }
        );
      }
    }

    // Use provided thumbnail or fetch from Naver (only for normal chapters)
    let thumbnail: string | undefined = providedThumbnail;
    let thumbnailSource = '';

    if (!isPremium && !thumbnail && manga.naverSourceUrl) {
      const titleId = extractTitleId(manga.naverSourceUrl);
      if (titleId) {
        console.log(`[Chapters] Fetching Naver thumbnail for chapter ${chapterNumber}...`);
        const naverThumbnail = await fetchNaverThumbnail(titleId, chapterNumber);
        if (naverThumbnail) {
          thumbnail = naverThumbnail;
          thumbnailSource = 'Naver';
          console.log(`[Chapters] Found Naver thumbnail: ${thumbnail}`);
        }
      }
    }

    // Determine status and dates based on scheduling (only for normal chapters)
    const isScheduled = !isPremium && scheduledAt && new Date(scheduledAt) > new Date();
    const status = isScheduled ? ChapterStatus.SCHEDULED : ChapterStatus.PUBLISHED;
    const releaseDate = isScheduled ? new Date(scheduledAt) : new Date();
    const scheduledAtDate = isScheduled ? new Date(scheduledAt) : null;

    // Parse scheduledFreeAt for premium chapters
    const scheduledFreeAtDate = isPremium && scheduledFreeAt ? new Date(scheduledFreeAt) : null;

    // Create new chapter
    // Include images for: normal chapters OR premium chapters with scheduled free release
    const shouldIncludeImages = !isPremium || hasScheduledFreeAt;
    const newChapter = await createChapter(mangaSlug, {
      number: chapterNumber,
      title: chapterTitle || `Chapitre ${chapterNumber}`,
      releaseDate,
      thumbnail,
      status,
      scheduledAt: scheduledAtDate,
      scheduledFreeAt: scheduledFreeAtDate,
      type: isPremium ? 'PREMIUM' : 'NORMAL',
      patreonUrl: isPremium ? patreonUrl : undefined,
      images: shouldIncludeImages ? images.map((url: string, index: number) => ({
        order: index + 1,
        url,
      })) : [],
    });

    let statusMessage: string;
    if (isPremium) {
      if (scheduledFreeAtDate) {
        statusMessage = `Chapitre ${chapterNumber} premium ajouté - passage en gratuit prévu le ${scheduledFreeAtDate.toLocaleString('fr-FR')}`;
      } else {
        statusMessage = `Chapitre ${chapterNumber} premium ajouté avec succès`;
      }
    } else if (isScheduled) {
      statusMessage = `Chapitre ${chapterNumber} planifié pour le ${new Date(scheduledAt).toLocaleString('fr-FR')}`;
    } else {
      statusMessage = `Chapitre ${chapterNumber} publié avec succès`;
    }

    // Invalidate cache so changes appear immediately
    invalidateChapterCache(mangaSlug, chapterNumber);

    // If we replaced a premium chapter with a normal one, send "now free" notifications
    if (wasReplacingPremium) {
      try {
        const notificationResponse = await fetch(new URL('/api/notifications/chapter-now-free', request.url).toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': request.headers.get('authorization') || '',
            'Cookie': request.headers.get('cookie') || '',
          },
          body: JSON.stringify({
            mangaSlug,
            chapterNumber,
            mangaTitle: manga.title,
            mangaCover: manga.cover,
            chapterTitle: newChapter.title,
          }),
        });

        if (notificationResponse.ok) {
          const notifData = await notificationResponse.json();
          console.log(`[Chapters] Sent "now free" notifications: ${notifData.notificationsCreated} users notified`);
        }
      } catch (notifError) {
        console.error('[Chapters] Error sending "now free" notifications:', notifError);
        // Don't fail the main operation if notifications fail
      }
    }

    return NextResponse.json({
      success: true,
      message: `${statusMessage}${thumbnailSource ? ` (avec thumbnail ${thumbnailSource})` : ''}`,
      chapter: {
        number: newChapter.number,
        title: newChapter.title,
        releaseDate: newChapter.releaseDate.toISOString(),
        thumbnail: newChapter.thumbnail,
        status: newChapter.status,
        type: newChapter.type,
        patreonUrl: newChapter.patreonUrl,
        scheduledAt: newChapter.scheduledAt?.toISOString() || null,
        scheduledFreeAt: newChapter.scheduledFreeAt?.toISOString() || null,
        images: newChapter.images.map(img => ({
          order: img.order,
          url: img.url,
        })),
      },
    });
  } catch (error) {
    console.error('[Chapters] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// Modify existing chapter
export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { mangaSlug, chapterNumber, updates, action, convertToNormal } = body;

    if (!mangaSlug || chapterNumber === undefined) {
      return NextResponse.json(
        { error: 'mangaSlug et chapterNumber sont requis' },
        { status: 400 }
      );
    }

    const manga = await getMangaBySlug(mangaSlug);
    if (!manga) {
      return NextResponse.json({ error: 'Manga non trouvé' }, { status: 404 });
    }

    const chapter = await getChapter(mangaSlug, chapterNumber);
    if (!chapter) {
      return NextResponse.json({ error: 'Chapitre non trouvé' }, { status: 404 });
    }

    // Handle "publish now" action
    if (action === 'publish-now') {
      const publishedChapter = await publishChapterNow(mangaSlug, chapterNumber);
      // Invalidate cache so changes appear immediately
      invalidateChapterCache(mangaSlug, chapterNumber);
      return NextResponse.json({
        success: true,
        message: `Chapitre ${chapterNumber} publié maintenant`,
        chapter: {
          number: publishedChapter.number,
          title: publishedChapter.title,
          releaseDate: publishedChapter.releaseDate.toISOString(),
          status: publishedChapter.status,
          scheduledAt: null,
        },
      });
    }

    // Handle premium to normal conversion
    if (convertToNormal && chapter.type === 'PREMIUM') {
      // Validate that images are provided for conversion
      if (!updates.images || !Array.isArray(updates.images) || updates.images.length === 0) {
        return NextResponse.json(
          { error: 'Les images sont requises pour convertir un chapitre premium en normal' },
          { status: 400 }
        );
      }

      // Update chapter type and clear Patreon URL and scheduledFreeAt
      await prisma.chapter.update({
        where: { id: chapter.id },
        data: {
          type: ChapterType.NORMAL,
          patreonUrl: null,
          scheduledFreeAt: null,
          status: ChapterStatus.PUBLISHED,
          releaseDate: new Date(),
        },
      });

      // Delete existing images (if any) and add new ones
      await prisma.chapterImage.deleteMany({
        where: { chapterId: chapter.id },
      });

      await prisma.chapterImage.createMany({
        data: updates.images.map((url: string, index: number) => ({
          chapterId: chapter.id,
          order: index + 1,
          url,
        })),
      });

      // Update title and thumbnail if provided
      if (updates.title || updates.thumbnail) {
        await prisma.chapter.update({
          where: { id: chapter.id },
          data: {
            ...(updates.title && { title: updates.title }),
            ...(updates.thumbnail && { thumbnail: updates.thumbnail }),
          },
        });
      }

      // Get updated chapter
      const convertedChapter = await getChapter(mangaSlug, chapterNumber);

      // Invalidate cache so changes appear immediately
      invalidateChapterCache(mangaSlug, chapterNumber);

      // Send "chapter now free" notifications to users with this manga in favorites
      try {
        const notificationResponse = await fetch(new URL('/api/notifications/chapter-now-free', request.url).toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': request.headers.get('authorization') || '',
            'Cookie': request.headers.get('cookie') || '',
          },
          body: JSON.stringify({
            mangaSlug,
            chapterNumber,
            mangaTitle: manga.title,
            mangaCover: manga.cover,
            chapterTitle: convertedChapter?.title || `Chapitre ${chapterNumber}`,
          }),
        });

        if (notificationResponse.ok) {
          const notifData = await notificationResponse.json();
          console.log(`[Chapters] Sent "now free" notifications: ${notifData.notificationsCreated} users notified`);
        }
      } catch (notifError) {
        console.error('[Chapters] Error sending "now free" notifications:', notifError);
        // Don't fail the main operation if notifications fail
      }

      return NextResponse.json({
        success: true,
        message: `Chapitre ${chapterNumber} converti en chapitre normal avec succès`,
        chapter: convertedChapter ? {
          number: convertedChapter.number,
          title: convertedChapter.title,
          releaseDate: convertedChapter.releaseDate.toISOString(),
          thumbnail: convertedChapter.thumbnail,
          status: convertedChapter.status,
          type: convertedChapter.type,
          images: convertedChapter.images.map(img => ({
            order: img.order,
            url: img.url,
          })),
        } : null,
      });
    }

    // Apply updates
    const updateData: {
      title?: string;
      thumbnail?: string;
      status?: ChapterStatus;
      scheduledAt?: Date | null;
      scheduledFreeAt?: Date | null;
      releaseDate?: Date;
    } = {};

    if (updates.title !== undefined) {
      updateData.title = updates.title;
    }

    if (updates.thumbnail !== undefined) {
      updateData.thumbnail = updates.thumbnail;
    }

    // Handle scheduling updates
    if (updates.scheduledAt !== undefined) {
      if (updates.scheduledAt) {
        const scheduledDate = new Date(updates.scheduledAt);
        if (scheduledDate > new Date()) {
          updateData.status = ChapterStatus.SCHEDULED;
          updateData.scheduledAt = scheduledDate;
          updateData.releaseDate = scheduledDate;
        } else {
          // If scheduled date is in the past, publish immediately
          updateData.status = ChapterStatus.PUBLISHED;
          updateData.scheduledAt = null;
        }
      } else {
        // If scheduledAt is null, publish immediately
        updateData.status = ChapterStatus.PUBLISHED;
        updateData.scheduledAt = null;
        updateData.releaseDate = new Date();
      }
    }

    // Handle scheduledFreeAt updates for premium chapters
    if (updates.scheduledFreeAt !== undefined) {
      if (updates.scheduledFreeAt) {
        updateData.scheduledFreeAt = new Date(updates.scheduledFreeAt);
      } else {
        updateData.scheduledFreeAt = null;
      }
    }

    // Update chapter metadata
    if (Object.keys(updateData).length > 0) {
      await updateChapter(mangaSlug, chapterNumber, updateData);
    }

    // Handle image updates
    if (updates.images !== undefined) {
      // Delete existing images and add new ones
      await prisma.chapterImage.deleteMany({
        where: { chapterId: chapter.id },
      });

      await prisma.chapterImage.createMany({
        data: updates.images.map((url: string, index: number) => ({
          chapterId: chapter.id,
          order: index + 1,
          url,
        })),
      });
    }

    // Get updated chapter
    const updatedChapter = await getChapter(mangaSlug, chapterNumber);

    // Invalidate cache so changes appear immediately
    invalidateChapterCache(mangaSlug, chapterNumber);

    return NextResponse.json({
      success: true,
      message: `Chapitre ${chapterNumber} modifié avec succès`,
      chapter: updatedChapter ? {
        number: updatedChapter.number,
        title: updatedChapter.title,
        releaseDate: updatedChapter.releaseDate.toISOString(),
        thumbnail: updatedChapter.thumbnail,
        status: updatedChapter.status,
        type: updatedChapter.type,
        scheduledAt: updatedChapter.scheduledAt?.toISOString() || null,
        scheduledFreeAt: updatedChapter.scheduledFreeAt?.toISOString() || null,
        images: updatedChapter.images.map(img => ({
          order: img.order,
          url: img.url,
        })),
      } : null,
    });
  } catch (error) {
    console.error('[Chapters] Update error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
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

// Delete chapter
export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const mangaSlug = searchParams.get('mangaSlug');
    const chapterNumberParam = searchParams.get('chapterNumber');

    if (!mangaSlug || chapterNumberParam === null) {
      return NextResponse.json(
        { error: 'mangaSlug et chapterNumber sont requis' },
        { status: 400 }
      );
    }

    const chapterNumber = parseFloat(chapterNumberParam);

    const manga = await getMangaBySlug(mangaSlug);
    if (!manga) {
      return NextResponse.json({ error: 'Manga non trouvé' }, { status: 404 });
    }

    const chapter = await getChapter(mangaSlug, chapterNumber);
    if (!chapter) {
      return NextResponse.json({ error: 'Chapitre non trouvé' }, { status: 404 });
    }

    // Delete physical files if they're local files
    const chapterPaths = [
      path.join(process.cwd(), 'public', 'uploads', 'mangas', mangaSlug, 'chapters', String(chapterNumber)),
      path.join(process.cwd(), 'public', 'uploads', 'chapters', mangaSlug, String(chapterNumber)),
    ];

    let filesDeleted = false;
    for (const chapterPath of chapterPaths) {
      if (fs.existsSync(chapterPath)) {
        console.log(`[Chapters] Deleting folder: ${chapterPath}`);
        deleteFolderRecursive(chapterPath);
        filesDeleted = true;
      }
    }

    // Delete chapter from database
    await deleteChapter(mangaSlug, chapterNumber);

    // Invalidate cache so changes appear immediately
    invalidateChapterCache(mangaSlug, chapterNumber);

    return NextResponse.json({
      success: true,
      message: `Chapitre ${chapterNumber} supprimé${filesDeleted ? ' (fichiers supprimés)' : ''}`,
    });
  } catch (error) {
    console.error('[Chapters] Delete error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
