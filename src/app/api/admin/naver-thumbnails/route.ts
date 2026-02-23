import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/api-auth';

interface NaverChapter {
  number: number;
  title: string;
  thumbnail: string;
  date: string;
}

// Télécharger une image depuis une URL
async function downloadImage(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': 'https://comic.naver.com/',
    },
  });

  if (!response.ok) {
    throw new Error(`Impossible de télécharger l'image: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// Sauvegarder une thumbnail localement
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

  // Créer le dossier si nécessaire
  if (!fs.existsSync(thumbnailsDir)) {
    fs.mkdirSync(thumbnailsDir, { recursive: true });
  }

  // Déterminer l'extension depuis l'URL
  const urlPath = new URL(thumbnailUrl).pathname;
  let ext = path.extname(urlPath).toLowerCase();
  if (!ext || !['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) {
    ext = '.jpg';
  }

  const filename = `${String(chapterNumber).padStart(3, '0')}${ext}`;
  const filePath = path.join(thumbnailsDir, filename);

  // Télécharger et sauvegarder
  const buffer = await downloadImage(thumbnailUrl);
  fs.writeFileSync(filePath, buffer);

  // Retourner le chemin relatif
  return `/uploads/mangas/${mangaSlug}/thumbnails/${filename}`;
}

interface NaverApiArticle {
  no: number;
  thumbnailUrl: string;
  subtitle: string;
  serviceDateDescription: string;
}

interface NaverApiResponse {
  titleId: number;
  totalCount: number;
  articleList: NaverApiArticle[];
}

// Récupérer les thumbnails via l'API Naver directement
async function fetchNaverThumbnails(titleId: string): Promise<NaverChapter[]> {
  const allChapters: NaverChapter[] = [];
  let page = 1;
  let totalCount = 0;

  console.log(`[Naver] Fetching thumbnails for titleId: ${titleId}`);

  // First, get total count
  const firstUrl = `https://comic.naver.com/api/article/list?titleId=${titleId}&page=1&sort=ASC`;
  const firstResponse = await fetch(firstUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json',
      'Referer': 'https://comic.naver.com/',
    },
  });

  if (!firstResponse.ok) {
    throw new Error(`Erreur API Naver: ${firstResponse.status}`);
  }

  const firstData: NaverApiResponse = await firstResponse.json();
  totalCount = firstData.totalCount || 0;

  console.log(`[Naver] Total chapters on Naver: ${totalCount}`);

  // Process first page
  if (firstData.articleList && firstData.articleList.length > 0) {
    for (const article of firstData.articleList) {
      allChapters.push({
        number: article.no,
        title: article.subtitle || `Chapitre ${article.no}`,
        thumbnail: article.thumbnailUrl,
        date: article.serviceDateDescription || '',
      });
    }
    console.log(`[Naver] Page 1: Found ${firstData.articleList.length} chapters`);
  }

  // Calculate total pages (Naver returns 20 items per page)
  const itemsPerPage = 20;
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  console.log(`[Naver] Total pages to fetch: ${totalPages}`);

  // Fetch remaining pages
  for (page = 2; page <= totalPages; page++) {
    const apiUrl = `https://comic.naver.com/api/article/list?titleId=${titleId}&page=${page}&sort=ASC`;
    console.log(`[Naver] Fetching page ${page}/${totalPages}...`);

    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Referer': 'https://comic.naver.com/',
      },
    });

    if (!response.ok) {
      console.error(`[Naver] Error fetching page ${page}: ${response.status}`);
      continue;
    }

    const data: NaverApiResponse = await response.json();

    if (data.articleList && data.articleList.length > 0) {
      for (const article of data.articleList) {
        allChapters.push({
          number: article.no,
          title: article.subtitle || `Chapitre ${article.no}`,
          thumbnail: article.thumbnailUrl,
          date: article.serviceDateDescription || '',
        });
      }
      console.log(`[Naver] Page ${page}: Found ${data.articleList.length} chapters`);
    }
  }

  console.log(`[Naver] Total: ${allChapters.length} thumbnails récupérées`);
  return allChapters;
}

// Extraire le titleId de l'URL Naver
function extractTitleId(naverUrl: string): string | null {
  try {
    const url = new URL(naverUrl);
    return url.searchParams.get('titleId');
  } catch {
    // Essayer d'extraire via regex si ce n'est pas une URL valide
    const match = naverUrl.match(/titleId=(\d+)/);
    return match ? match[1] : null;
  }
}

// Appliquer les thumbnails à un manga (utilise Prisma)
async function applyThumbnailsToManga(mangaSlug: string, thumbnails: NaverChapter[]) {
  // Trouver le manga avec ses chapitres
  const manga = await prisma.manga.findUnique({
    where: { slug: mangaSlug },
    include: { chapters: true },
  });

  if (!manga) {
    throw new Error('Manga non trouvé');
  }

  // Créer un map des thumbnails par numéro de chapitre
  const thumbnailMap = new Map(thumbnails.map(t => [t.number, t.thumbnail]));

  // Appliquer les thumbnails aux chapitres existants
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
    const { action, naverUrl, mangaSlug } = body;

    if (action === 'scrape') {
      // Récupérer les thumbnails depuis l'API Naver
      if (!naverUrl) {
        return NextResponse.json({ error: 'URL Naver requise' }, { status: 400 });
      }

      const titleId = extractTitleId(naverUrl);
      if (!titleId) {
        return NextResponse.json({ error: 'titleId non trouvé dans l\'URL. Format attendu: https://comic.naver.com/webtoon/list?titleId=XXXXX' }, { status: 400 });
      }

      const thumbnails = await fetchNaverThumbnails(titleId);

      return NextResponse.json({
        success: true,
        thumbnails,
        count: thumbnails.length,
      });
    }

    if (action === 'apply') {
      // Appliquer les thumbnails scrapés à un manga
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
      // Récupérer et télécharger la thumbnail d'un seul chapitre
      if (!naverUrl || !body.chapterNumber || !mangaSlug) {
        return NextResponse.json({ error: 'naverUrl, chapterNumber et mangaSlug requis' }, { status: 400 });
      }

      const titleId = extractTitleId(naverUrl);
      if (!titleId) {
        return NextResponse.json({ error: 'titleId non trouvé dans l\'URL' }, { status: 400 });
      }

      const chapterNumber = parseInt(body.chapterNumber);

      // Appeler l'API Naver pour récupérer la liste et trouver le bon chapitre
      const apiUrl = `https://comic.naver.com/api/article/list?titleId=${titleId}&page=1&sort=ASC`;

      const response = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          'Referer': 'https://comic.naver.com/',
        },
      });

      if (!response.ok) {
        return NextResponse.json({ error: 'Erreur lors de la récupération Naver' }, { status: 500 });
      }

      const data: NaverApiResponse = await response.json();

      // Chercher le chapitre correspondant
      let thumbnailUrl: string | null = null;
      const article = data.articleList?.find(a => a.no === chapterNumber);

      if (article && article.thumbnailUrl) {
        thumbnailUrl = article.thumbnailUrl;
      } else {
        // Si pas trouvé sur la première page, essayer de paginer
        const totalPages = Math.ceil(data.totalCount / 20);
        for (let page = 2; page <= totalPages; page++) {
          const pageUrl = `https://comic.naver.com/api/article/list?titleId=${titleId}&page=${page}&sort=ASC`;
          const pageResponse = await fetch(pageUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
              'Accept': 'application/json',
              'Referer': 'https://comic.naver.com/',
            },
          });

          if (pageResponse.ok) {
            const pageData: NaverApiResponse = await pageResponse.json();
            const foundArticle = pageData.articleList?.find(a => a.no === chapterNumber);

            if (foundArticle && foundArticle.thumbnailUrl) {
              thumbnailUrl = foundArticle.thumbnailUrl;
              break;
            }
          }
        }
      }

      if (!thumbnailUrl) {
        return NextResponse.json({ error: `Thumbnail non trouvée pour le chapitre ${chapterNumber}` }, { status: 404 });
      }

      // Télécharger et sauvegarder localement
      try {
        console.log(`[Naver] Downloading thumbnail for ${mangaSlug} chapter ${chapterNumber}...`);
        const localPath = await saveThumbnailLocally(thumbnailUrl, mangaSlug, chapterNumber);
        console.log(`[Naver] Thumbnail saved to: ${localPath}`);

        return NextResponse.json({
          success: true,
          thumbnail: localPath,
          chapterNumber,
        });
      } catch (downloadError) {
        console.error('[Naver] Error downloading thumbnail:', downloadError);
        // En cas d'erreur, retourner l'URL distante
        return NextResponse.json({
          success: true,
          thumbnail: thumbnailUrl,
          chapterNumber,
          warning: 'Thumbnail non téléchargée localement',
        });
      }
    }

    return NextResponse.json({ error: 'Action non reconnue' }, { status: 400 });
  } catch (error) {
    console.error('[Naver] Erreur API:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
