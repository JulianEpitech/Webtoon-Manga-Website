import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/api-auth';

interface KakaoChapter {
  number: number;
  title: string;
  thumbnail: string;
  date: string;
}

interface KakaoEpisode {
  id: number;
  no: number;
  title: string;
  serialStartDateTime: string;
  asset: {
    thumbnailImage?: string;
  };
}

interface KakaoApiResponse {
  data: {
    episodes: KakaoEpisode[];
  };
  meta: {
    pagination: {
      offset: number;
      limit: number;
      totalCount: number;
      last: boolean;
    };
  };
}

// Download an image from a URL
async function downloadImage(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
      'Referer': 'https://webtoon.kakao.com/',
      'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to download image: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// Save thumbnail locally
async function saveThumbnailLocally(
  thumbnailUrl: string,
  mangaSlug: string,
  chapterNumber: number
): Promise<string> {
  const thumbnailsDir = path.join(
    process.cwd(),
    'public',
    'uploads',
    'mangas',
    mangaSlug,
    'thumbnails'
  );

  // Create directory if needed
  if (!fs.existsSync(thumbnailsDir)) {
    fs.mkdirSync(thumbnailsDir, { recursive: true });
  }

  // Kakao thumbnails usually don't have extensions in the URL, default to .jpg
  const filename = `${String(chapterNumber).padStart(3, '0')}.jpg`;
  const filePath = path.join(thumbnailsDir, filename);

  // Download and save
  const buffer = await downloadImage(thumbnailUrl);
  fs.writeFileSync(filePath, buffer);

  // Return relative path
  return `/uploads/mangas/${mangaSlug}/thumbnails/${filename}`;
}

// Fetch thumbnails from Kakao Webtoon API
async function fetchKakaoThumbnails(contentId: string): Promise<KakaoChapter[]> {
  const allChapters: KakaoChapter[] = [];
  let offset = 0;
  const limit = 30;
  let hasMore = true;

  console.log(`[Kakao] Fetching thumbnails for contentId: ${contentId}`);

  while (hasMore) {
    const apiUrl = `https://gateway-kw.kakao.com/episode/v2/views/content-home/contents/${contentId}/episodes?sort=-NO&offset=${offset}&limit=${limit}`;

    console.log(`[Kakao] Fetching offset ${offset}...`);

    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'ko',
        'Origin': 'https://webtoon.kakao.com',
        'Referer': 'https://webtoon.kakao.com/',
      },
    });

    if (!response.ok) {
      throw new Error(`Kakao API error: ${response.status}`);
    }

    const data: KakaoApiResponse = await response.json();

    if (data.data?.episodes && data.data.episodes.length > 0) {
      for (const episode of data.data.episodes) {
        if (episode.asset?.thumbnailImage) {
          allChapters.push({
            number: episode.no,
            title: episode.title || `Chapter ${episode.no}`,
            thumbnail: episode.asset.thumbnailImage,
            date: episode.serialStartDateTime || '',
          });
        }
      }
      console.log(`[Kakao] Offset ${offset}: Found ${data.data.episodes.length} episodes`);
    }

    // Check if there are more pages
    hasMore = !data.meta?.pagination?.last;
    offset += limit;

    // Safety limit to avoid infinite loops
    if (offset > 10000) {
      console.warn('[Kakao] Safety limit reached, stopping pagination');
      break;
    }
  }

  // Sort by chapter number ascending
  allChapters.sort((a, b) => a.number - b.number);

  console.log(`[Kakao] Total: ${allChapters.length} thumbnails retrieved`);
  return allChapters;
}

// Extract contentId from Kakao URL
// Format: https://webtoon.kakao.com/content/{title}/{contentId}?tab=episode
function extractContentId(kakaoUrl: string): string | null {
  try {
    const url = new URL(kakaoUrl);
    const pathParts = url.pathname.split('/').filter(Boolean);
    
    // URL format: /content/{title}/{contentId}
    if (pathParts.length >= 3 && pathParts[0] === 'content') {
      const contentId = pathParts[2];
      // Verify it's a number
      if (/^\d+$/.test(contentId)) {
        return contentId;
      }
    }
    
    return null;
  } catch {
    // Try regex extraction if URL parsing fails
    const match = kakaoUrl.match(/\/content\/[^/]+\/(\d+)/);
    return match ? match[1] : null;
  }
}

// Apply thumbnails to a manga
async function applyThumbnailsToManga(mangaSlug: string, thumbnails: KakaoChapter[]) {
  const manga = await prisma.manga.findUnique({
    where: { slug: mangaSlug },
    include: { chapters: true },
  });

  if (!manga) {
    throw new Error('Manga not found');
  }

  // Create a map of thumbnails by chapter number
  const thumbnailMap = new Map(thumbnails.map(t => [t.number, t.thumbnail]));

  // Apply thumbnails to existing chapters
  let appliedCount = 0;

  for (const chapter of manga.chapters) {
    const thumbnail = thumbnailMap.get(chapter.number);
    if (thumbnail) {
      await prisma.chapter.update({
        where: { id: chapter.id },
        data: { thumbnail },
      });
      appliedCount++;
    }
  }

  return { appliedCount, totalChapters: manga.chapters.length };
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action, kakaoUrl, mangaSlug } = body;

    if (action === 'scrape') {
      // Fetch thumbnails from Kakao API
      if (!kakaoUrl) {
        return NextResponse.json({ error: 'URL Kakao requise' }, { status: 400 });
      }

      const contentId = extractContentId(kakaoUrl);
      if (!contentId) {
        return NextResponse.json({ 
          error: 'contentId non trouvé dans l\'URL. Format attendu: https://webtoon.kakao.com/content/{title}/{contentId}?tab=episode' 
        }, { status: 400 });
      }

      const thumbnails = await fetchKakaoThumbnails(contentId);

      return NextResponse.json({
        success: true,
        thumbnails,
        count: thumbnails.length,
      });
    }

    if (action === 'apply') {
      // Apply scraped thumbnails to a manga
      if (!mangaSlug || !body.thumbnails) {
        return NextResponse.json({ error: 'mangaSlug et thumbnails requis' }, { status: 400 });
      }

      const result = await applyThumbnailsToManga(mangaSlug, body.thumbnails);

      return NextResponse.json({
        success: true,
        message: `${result.appliedCount} thumbnails appliquées sur ${result.totalChapters} chapitres`,
        ...result,
      });
    }

    if (action === 'fetch-single') {
      // Fetch and download thumbnail for a single chapter
      if (!kakaoUrl || !body.chapterNumber || !mangaSlug) {
        return NextResponse.json({ error: 'kakaoUrl, chapterNumber et mangaSlug requis' }, { status: 400 });
      }

      const contentId = extractContentId(kakaoUrl);
      if (!contentId) {
        return NextResponse.json({ error: 'contentId non trouvé dans l\'URL' }, { status: 400 });
      }

      const chapterNumber = parseInt(body.chapterNumber);

      // Fetch all episodes and find the matching chapter
      const thumbnails = await fetchKakaoThumbnails(contentId);
      const found = thumbnails.find(t => t.number === chapterNumber);

      if (!found) {
        return NextResponse.json({ 
          error: `Thumbnail non trouvée pour le chapitre ${chapterNumber}` 
        }, { status: 404 });
      }

      // Download and save locally
      try {
        console.log(`[Kakao] Downloading thumbnail for ${mangaSlug} chapter ${chapterNumber}...`);
        const localPath = await saveThumbnailLocally(found.thumbnail, mangaSlug, chapterNumber);
        console.log(`[Kakao] Thumbnail saved to: ${localPath}`);

        return NextResponse.json({
          success: true,
          thumbnail: localPath,
          chapterNumber,
        });
      } catch (downloadError) {
        console.error('[Kakao] Error downloading thumbnail:', downloadError);
        // On error, return the remote URL
        return NextResponse.json({
          success: true,
          thumbnail: found.thumbnail,
          chapterNumber,
          warning: 'Thumbnail non téléchargée localement',
        });
      }
    }

    return NextResponse.json({ error: 'Action non reconnue' }, { status: 400 });
  } catch (error) {
    console.error('[Kakao] API Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
