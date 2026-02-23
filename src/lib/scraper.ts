import * as cheerio from 'cheerio';
import { Manga } from '@/types';
import { generateId } from './auth';
import fs from 'fs';
import path from 'path';

const FLARESOLVERR_URL = 'http://localhost:8191/v1';

// Structure des dossiers:
// public/uploads/mangas/[slug]/
//   ├── cover.jpg
//   └── chapters/
//       ├── 1/
//       │   ├── 001.jpg
//       │   ├── 002.jpg
//       └── 2/
//           └── ...

export interface ScrapedManga {
  title: string;
  slug: string;
  cover: string;
  description: string;
  author: string;
  artist: string;
  status: 'ongoing' | 'completed' | 'hiatus';
  type: 'manga' | 'webtoon';
  genres: string[];
  chapters: ScrapedChapter[];
  sourceUrl: string;
}

export interface ScrapedChapter {
  number: number;
  title: string;
  url: string;
  releaseDate: string;
  pages?: string[];  // Chemins locaux des images
}

export interface ScrapeResult {
  success: boolean;
  data?: ScrapedManga | ScrapedManga[];
  error?: string;
}

interface FlareSolverrResponse {
  status: string;
  message: string;
  solution?: {
    url: string;
    status: number;
    headers: Record<string, string>;
    response: string;
    cookies: Array<{
      name: string;
      value: string;
      domain: string;
    }>;
    userAgent: string;
  };
}

// Fonction pour télécharger une image depuis une URL
async function downloadImage(url: string, destPath: string): Promise<boolean> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': new URL(url).origin,
      },
    });

    if (!response.ok) {
      console.error(`Failed to download image: ${response.status} - ${url}`);
      return false;
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Créer le dossier si nécessaire
    const dir = path.dirname(destPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(destPath, buffer);
    return true;
  } catch (error) {
    console.error(`Error downloading image ${url}:`, error);
    return false;
  }
}

// Fonction pour obtenir l'extension d'une URL
function getExtensionFromUrl(url: string): string {
  try {
    const urlPath = new URL(url).pathname;
    const ext = path.extname(urlPath).toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) {
      return ext;
    }
  } catch (e) {}
  return '.jpg';
}

// Obtenir le chemin de base pour les uploads d'un manga
function getMangaBasePath(slug: string): string {
  return path.join(process.cwd(), 'public', 'uploads', 'mangas', slug);
}

// Obtenir le chemin relatif (pour stocker dans la DB)
function getMangaRelativePath(slug: string): string {
  return `/uploads/mangas/${slug}`;
}

class PoseidonScraper {
  private readonly baseUrl = 'https://poseidon-scans.com';
  private sessionId: string | null = null;

  private async fetchWithFlareSolverr(url: string): Promise<string> {
    console.log(`[Scraper] Fetching URL: ${url}`);

    const payload = {
      cmd: 'request.get',
      url: url,
      maxTimeout: 60000,
      session: this.sessionId,
    };

    try {
      const response = await fetch(FLARESOLVERR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`FlareSolverr request failed: ${response.status}`);
      }

      const data: FlareSolverrResponse = await response.json();

      if (data.status !== 'ok') {
        throw new Error(data.message || 'FlareSolverr failed');
      }

      if (!data.solution) {
        throw new Error('No solution from FlareSolverr');
      }

      return data.solution.response;
    } catch (error) {
      console.error('[Scraper] FlareSolverr error:', error);
      throw error;
    }
  }

  async createSession(): Promise<void> {
    if (this.sessionId) return;

    try {
      const response = await fetch(FLARESOLVERR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cmd: 'sessions.create',
        }),
      });

      const data = await response.json();
      if (data.status === 'ok' && data.session) {
        this.sessionId = data.session;
        console.log('[Scraper] Created FlareSolverr session:', this.sessionId);
      }
    } catch (error) {
      console.log('[Scraper] Could not create session, will use sessionless mode');
    }
  }

  async destroySession(): Promise<void> {
    if (!this.sessionId) return;

    try {
      await fetch(FLARESOLVERR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cmd: 'sessions.destroy',
          session: this.sessionId,
        }),
      });
      console.log('[Scraper] Destroyed FlareSolverr session');
    } catch (error) {
      console.log('[Scraper] Error destroying session:', error);
    }
    this.sessionId = null;
  }

  async close(): Promise<void> {
    await this.destroySession();
  }

  async scrapeMangaFromUrl(mangaUrl: string): Promise<ScrapeResult> {
    console.log('[Scraper] === Starting scrapeMangaFromUrl ===');
    console.log('[Scraper] URL:', mangaUrl);

    try {
      // Extract slug from URL
      const urlMatch = mangaUrl.match(/\/serie\/([^\/\?]+)/);
      const slug = urlMatch ? urlMatch[1] : mangaUrl.split('/').pop() || 'unknown';
      console.log('[Scraper] Extracted slug:', slug);

      // Fetch page with FlareSolverr
      const html = await this.fetchWithFlareSolverr(mangaUrl);
      const $ = cheerio.load(html);

      // Debug
      const pageTitle = $('title').text();

      // Check if still on Cloudflare
      if (pageTitle.toLowerCase().includes('cloudflare') ||
          pageTitle.toLowerCase().includes('just a moment') ||
          pageTitle.toLowerCase().includes('verify')) {
        return {
          success: false,
          error: 'FlareSolverr n\'a pas pu bypass Cloudflare. Réessayez.',
        };
      }

      // Extract title - sélecteur précis
      let title = $('h1.text-4xl').first().text().trim();
      if (!title || title.length < 2) {
        title = $('h1').first().text().trim();
      }
      if (!title || title.length < 2) {
        title = slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      }

      console.log('[Scraper] Extracted title:', title);

      // Extract cover
      let cover = '';
      $('img').each((_, el) => {
        const src = $(el).attr('src') || '';
        const alt = $(el).attr('alt') || '';
        if (
          src.includes('cover') ||
          src.includes('poster') ||
          src.includes('thumbnail') ||
          src.includes('uploads') ||
          (alt && title && alt.toLowerCase().includes(title.toLowerCase().substring(0, 5)))
        ) {
          cover = src;
          return false;
        }
      });

      if (!cover) {
        $('img').each((_, el) => {
          const src = $(el).attr('src') || '';
          if (src &&
              !src.includes('logo') &&
              !src.includes('icon') &&
              !src.includes('avatar') &&
              !src.includes('cloudflare') &&
              !src.includes('data:image') &&
              (src.includes('http') || src.startsWith('/'))) {
            cover = src;
            return false;
          }
        });
      }

      // Handle Next.js image URLs
      if (cover && cover.includes('/_next/image')) {
        try {
          const urlParam = new URLSearchParams(cover.split('?')[1]).get('url');
          if (urlParam) {
            cover = decodeURIComponent(urlParam);
          }
        } catch (e) {
          console.log('[Scraper] Error parsing Next.js image URL');
        }
      }

      // Extract description - sélecteur précis
      let description = $('div.relative.pb-6 p.text-gray-300').first().text().trim();
      if (!description || description.length < 50) {
        $('p').each((_, el) => {
          const text = $(el).text().trim();
          if (text.length > 50 &&
              !text.includes('©') &&
              !text.includes('Chapter') &&
              !text.includes('Chapitre') &&
              !text.toLowerCase().includes('cloudflare') &&
              !text.toLowerCase().includes('verify')) {
            description = text;
            return false;
          }
        });
      }

      // Extract genres - sélecteur précis
      const genres: string[] = [];
      $('div.flex.flex-wrap.gap-2 a[href*="/series?tags="]').each((_, el) => {
        const genre = $(el).text().trim();
        if (genre && genre.length > 1 && genre.length < 30 && !genres.includes(genre)) {
          genres.push(genre);
        }
      });

      // Fallback si aucun genre trouvé
      if (genres.length === 0) {
        $('a[href*="genre"], a[href*="tag"], span.genre, .tag, .badge, .genre').each((_, el) => {
          const genre = $(el).text().trim();
          if (genre && genre.length > 1 && genre.length < 30 && !genres.includes(genre)) {
            genres.push(genre);
          }
        });
      }

      // Extract chapters
      const chapters: ScrapedChapter[] = [];
      $('a[href*="/chapter/"]').each((_, el) => {
        const href = $(el).attr('href') || '';
        const chapterMatch = href.match(/chapter\/(\d+(?:\.\d+)?)/);
        if (chapterMatch) {
          const number = parseFloat(chapterMatch[1]);
          let chapterTitle = $(el).text().trim();

          if (!chapterTitle || chapterTitle.length > 100) {
            chapterTitle = `Chapitre ${number}`;
          }

          if (!chapters.find(c => c.number === number)) {
            chapters.push({
              number,
              title: chapterTitle,
              url: href.startsWith('http') ? href : `${this.baseUrl}${href}`,
              releaseDate: new Date().toISOString(),
            });
          }
        }
      });

      chapters.sort((a, b) => a.number - b.number);
      console.log(`[Scraper] Found ${chapters.length} chapters`);

      // Determine type - sélecteur précis
      let type: 'manga' | 'webtoon' = 'manga';
      const typeSpan = $('span.px-3.py-1.rounded-full.text-xs.font-bold.bg-purple-500\\/10').text().trim().toLowerCase();
      if (typeSpan.includes('manhwa') || typeSpan.includes('webtoon') || typeSpan.includes('manhua')) {
        type = 'webtoon';
      } else {
        const pageText = $.text().toLowerCase();
        type = pageText.includes('manhwa') || pageText.includes('webtoon') || pageText.includes('manhua')
          ? 'webtoon'
          : 'manga';
      }

      // Determine status - sélecteur précis
      let status: 'ongoing' | 'completed' | 'hiatus' = 'ongoing';
      const statusSpan = $('span.px-3.py-1.rounded-full.text-xs.font-bold.border').text().trim().toLowerCase();
      if (statusSpan.includes('en cours') || statusSpan.includes('ongoing')) {
        status = 'ongoing';
      } else if (statusSpan.includes('terminé') || statusSpan.includes('completed') || statusSpan.includes('end') || statusSpan.includes('fini')) {
        status = 'completed';
      } else if (statusSpan.includes('hiatus') || statusSpan.includes('pause')) {
        status = 'hiatus';
      } else {
        const pageText = $.text().toLowerCase();
        if (pageText.includes('terminé') || pageText.includes('completed') || pageText.includes('end') || pageText.includes('fini')) {
          status = 'completed';
        } else if (pageText.includes('hiatus') || pageText.includes('pause')) {
          status = 'hiatus';
        }
      }

      // Extract author/artist - sélecteur précis
      let author = '';
      let artist = '';
      const authorArtistSpans = $('span.text-white.font-bold.truncate.max-w-\\[150px\\]');
      if (authorArtistSpans.length >= 1) {
        author = authorArtistSpans.eq(0).text().trim();
      }
      if (authorArtistSpans.length >= 2) {
        artist = authorArtistSpans.eq(1).text().trim();
      }

      // Fallback si non trouvé
      if (!author || !artist) {
        $('*').each((_, el) => {
          const text = $(el).text().toLowerCase();
          if ((text.includes('auteur') || text.includes('author')) && !author) {
            const nextText = $(el).next().text().trim();
            if (nextText && nextText.length < 50 && nextText.length > 1) {
              author = nextText;
            }
          }
          if ((text.includes('artiste') || text.includes('artist')) && !artist) {
            const nextText = $(el).next().text().trim();
            if (nextText && nextText.length < 50 && nextText.length > 1) {
              artist = nextText;
            }
          }
        });
      }

      const manga: ScrapedManga = {
        title,
        slug,
        cover: cover && cover.startsWith('http') ? cover : cover ? `${this.baseUrl}${cover}` : '',
        description,
        author,
        artist,
        status,
        type,
        genres,
        chapters,
        sourceUrl: mangaUrl,
      };

      return {
        success: true,
        data: manga,
      };
    } catch (error) {
      console.error('[Scraper] Scraping error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async scrapeSeriesList(): Promise<ScrapeResult> {
    try {
      const html = await this.fetchWithFlareSolverr(`${this.baseUrl}/series`);
      const $ = cheerio.load(html);

      const mangas: ScrapedManga[] = [];

      $('a[href*="/serie/"]').each((_, element) => {
        const href = $(element).attr('href');
        if (href && !href.includes('/chapter/')) {
          const slug = href.replace('/serie/', '').replace(/\/$/, '');
          const title = $(element).find('h3, h2, span').first().text().trim() ||
                       $(element).text().trim().split('\n')[0];
          const img = $(element).find('img').first();
          let cover = img.attr('src') || img.attr('data-src') || '';

          if (cover.includes('/_next/image')) {
            try {
              const urlParam = new URLSearchParams(cover.split('?')[1]).get('url');
              if (urlParam) {
                cover = decodeURIComponent(urlParam);
              }
            } catch (e) {}
          }

          if (slug && title && title.length > 1 && !mangas.find(m => m.slug === slug)) {
            mangas.push({
              title,
              slug,
              cover: cover.startsWith('http') ? cover : `${this.baseUrl}${cover}`,
              description: '',
              author: '',
              artist: '',
              status: 'ongoing',
              type: 'webtoon',
              genres: [],
              chapters: [],
              sourceUrl: `${this.baseUrl}/serie/${slug}`,
            });
          }
        }
      });

      return {
        success: true,
        data: mangas,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async scrapeMangaDetails(slug: string): Promise<ScrapeResult> {
    return this.scrapeMangaFromUrl(`${this.baseUrl}/serie/${slug}`);
  }

  // Scrape les URLs des images d'un chapitre (sans télécharger)
  async scrapeChapterImageUrls(chapterUrl: string): Promise<{ success: boolean; images?: string[]; error?: string }> {
    try {
      const html = await this.fetchWithFlareSolverr(chapterUrl);
      const $ = cheerio.load(html);

      const images: string[] = [];

      // Liste de patterns à exclure (UI, emojis, logos, etc.)
      const excludePatterns = [
        'logo', 'icon', 'avatar', 'emoji', 'banner', 'premium',
        'data:image', 'cloudflare', 'discord', 'twitter', 'facebook',
        'pepe', 'kekw', 'boolie', 'boohoo', 'friends', 'crythumbsup',
        'favicon', 'button', 'arrow', 'nav', 'header', 'footer',
        'advertisement', 'ad-', 'sponsor', 'placeholder', 'cover'
      ];

      const chapterImages: { url: string; position: number }[] = [];

      $('img').each((index, el) => {
        let src = $(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-lazy-src') || '';

        // Décoder les URLs Next.js
        if (src.includes('/_next/image')) {
          try {
            const urlParam = new URLSearchParams(src.split('?')[1]).get('url');
            if (urlParam) {
              src = decodeURIComponent(urlParam);
            }
          } catch (e) {}
        }

        const srcLower = src.toLowerCase();
        const isExcluded = excludePatterns.some(pattern => srcLower.includes(pattern));

        const isPoseidonChapterImage = src.includes('/api/chapters/') && !isExcluded;
        const isChapterImage = !isExcluded && (
          src.includes('/chapter/') ||
          src.includes('/scan/') ||
          src.includes('/page/') ||
          src.includes('/uploads/manga/') ||
          src.includes('/uploads/chapter/') ||
          src.includes('/content/') ||
          /\/\d{1,3}\.(jpg|jpeg|png|webp)$/i.test(src) ||
          /page[-_]?\d+/i.test(src)
        );

        if (src && (isPoseidonChapterImage || isChapterImage)) {
          const fullUrl = src.startsWith('http') ? src : `${this.baseUrl}${src}`;

          let position = -1;
          const dataIndex = $(el).attr('data-index') || $(el).attr('data-page') || $(el).attr('data-order');
          if (dataIndex) {
            position = parseInt(dataIndex, 10);
          }
          if (position === -1) {
            position = index;
          }

          if (!chapterImages.find(img => img.url === fullUrl)) {
            chapterImages.push({ url: fullUrl, position });
          }
        }
      });

      chapterImages.sort((a, b) => a.position - b.position);

      for (const img of chapterImages) {
        images.push(img.url);
      }

      return {
        success: true,
        images,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Scrape un manga avec téléchargement de toutes les images localement
  async scrapeMangaWithDownload(
    mangaUrl: string,
    onProgress?: (message: string, current: number, total: number) => void
  ): Promise<ScrapeResult> {
    // D'abord scraper les infos du manga
    const mangaResult = await this.scrapeMangaFromUrl(mangaUrl);

    if (!mangaResult.success || !mangaResult.data) {
      return mangaResult;
    }

    const manga = mangaResult.data as ScrapedManga;
    const basePath = getMangaBasePath(manga.slug);
    const relativePath = getMangaRelativePath(manga.slug);

    console.log(`[Scraper] Downloading manga: ${manga.title}`);
    console.log(`[Scraper] Storage path: ${basePath}`);

    // Créer le dossier de base du manga
    if (!fs.existsSync(basePath)) {
      fs.mkdirSync(basePath, { recursive: true });
    }

    // Créer le dossier chapters
    const chaptersDir = path.join(basePath, 'chapters');
    if (!fs.existsSync(chaptersDir)) {
      fs.mkdirSync(chaptersDir, { recursive: true });
    }

    // Calculer le total pour la progression
    let totalImages = 1; // cover
    const totalChapters = manga.chapters.length;

    // Télécharger la cover
    if (manga.cover && manga.cover.startsWith('http')) {
      onProgress?.('Téléchargement de la couverture...', 0, 100);
      const ext = getExtensionFromUrl(manga.cover);
      const coverPath = path.join(basePath, `cover${ext}`);

      const success = await downloadImage(manga.cover, coverPath);
      if (success) {
        manga.cover = `${relativePath}/cover${ext}`;
        console.log(`[Scraper] Downloaded cover: ${manga.cover}`);
      }
    }

    // Fonction pour traiter un chapitre
    const processChapter = async (chapter: ScrapedChapter, chapterIndex: number) => {
      const chapterNum = String(chapter.number).replace('.', '-');
      const chapterDir = path.join(chaptersDir, chapterNum);

      console.log(`[Scraper] Processing chapter ${chapter.number} (${chapterIndex + 1}/${totalChapters})...`);
      onProgress?.(
        `Chapitre ${chapter.number}: récupération des images...`,
        Math.round((chapterIndex / totalChapters) * 100),
        100
      );

      // Scraper les URLs des images du chapitre
      const imagesResult = await this.scrapeChapterImageUrls(chapter.url);

      if (!imagesResult.success || !imagesResult.images || imagesResult.images.length === 0) {
        console.log(`[Scraper] No images found for chapter ${chapter.number}`);
        chapter.pages = [];
        return;
      }

      // Créer le dossier du chapitre
      if (!fs.existsSync(chapterDir)) {
        fs.mkdirSync(chapterDir, { recursive: true });
      }

      const totalPages = imagesResult.images.length;

      // Télécharger toutes les images en parallèle (par batch de 30 pour vitesse maximale)
      const batchSize = 30;
      const downloadedPages: Array<{ index: number; path: string }> = [];

      for (let batchStart = 0; batchStart < totalPages; batchStart += batchSize) {
        const batchEnd = Math.min(batchStart + batchSize, totalPages);
        const batchPromises = [];

        for (let j = batchStart; j < batchEnd; j++) {
          const imageUrl = imagesResult.images[j];
          const ext = getExtensionFromUrl(imageUrl);
          const filename = `${String(j + 1).padStart(3, '0')}${ext}`;
          const imagePath = path.join(chapterDir, filename);
          const imageRelativePath = `${relativePath}/chapters/${chapterNum}/${filename}`;

          onProgress?.(
            `Chapitre ${chapter.number}: page ${j + 1}/${totalPages}`,
            Math.round(((chapterIndex + (j / totalPages)) / totalChapters) * 100),
            100
          );

          batchPromises.push(
            downloadImage(imageUrl, imagePath).then(success => ({
              index: j,
              path: success ? imageRelativePath : '',
              success
            }))
          );
        }

        const results = await Promise.all(batchPromises);
        for (const result of results) {
          if (result.success && result.path) {
            downloadedPages.push({ index: result.index, path: result.path });
          } else {
            console.error(`[Scraper] Failed to download image at index ${result.index}`);
          }
        }
      }

      // Trier par index et extraire les chemins
      downloadedPages.sort((a, b) => a.index - b.index);
      chapter.pages = downloadedPages.map(p => p.path);
      console.log(`[Scraper] Chapter ${chapter.number}: ${downloadedPages.length}/${totalPages} pages downloaded`);
    };

    // Télécharger les chapitres par batch de 5 en parallèle pour vitesse maximale
    const chapterBatchSize = 5;
    for (let i = 0; i < manga.chapters.length; i += chapterBatchSize) {
      const batchEnd = Math.min(i + chapterBatchSize, manga.chapters.length);
      const chapterPromises = [];

      for (let j = i; j < batchEnd; j++) {
        chapterPromises.push(processChapter(manga.chapters[j], j));
      }

      await Promise.all(chapterPromises);
    }

    onProgress?.('Terminé!', 100, 100);

    return {
      success: true,
      data: manga,
    };
  }

  // Ancien nom pour compatibilité
  async scrapeChapterImages(chapterUrl: string): Promise<{ success: boolean; images?: string[]; error?: string }> {
    return this.scrapeChapterImageUrls(chapterUrl);
  }

  // Ancien nom pour compatibilité
  async scrapeMangaWithChapters(
    mangaUrl: string,
    onProgress?: (current: number, total: number, chapterTitle: string) => void
  ): Promise<ScrapeResult> {
    // Wrapper pour utiliser la nouvelle fonction avec téléchargement
    return this.scrapeMangaWithDownload(mangaUrl, (message, current, total) => {
      // Adapter le callback
      const match = message.match(/Chapitre (\d+)/);
      if (match && onProgress) {
        onProgress(current, total, `Chapitre ${match[1]}`);
      }
    });
  }
}

// Convert scraped manga to our Manga type (images déjà en local)
export function convertToManga(scraped: ScrapedManga): Manga {
  return {
    id: generateId(),
    title: scraped.title,
    slug: scraped.slug,
    cover: scraped.cover,
    banner: scraped.cover,
    description: scraped.description || `Description de ${scraped.title}`,
    author: scraped.author || 'Inconnu',
    artist: scraped.artist || 'Inconnu',
    status: scraped.status,
    type: scraped.type,
    genres: scraped.genres.length > 0 ? scraped.genres : ['Action'],
    views: 0,
    chapters: scraped.chapters.map((ch) => ({
      id: generateId(),
      number: ch.number,
      title: ch.title,
      releaseDate: ch.releaseDate,
      images: (ch.pages || []).map((localPath, index) => ({
        order: index + 1,
        url: localPath,
      })),
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Pour compatibilité - maintenant identique à convertToManga car les images sont déjà téléchargées
export async function convertToMangaWithDownload(
  scraped: ScrapedManga,
  onProgress?: (message: string, current: number, total: number) => void
): Promise<Manga> {
  return convertToManga(scraped);
}

// Fonction utilitaire pour télécharger les images d'un manga déjà scrapé
export async function downloadScrapedImages(
  scraped: ScrapedManga,
  onProgress?: (message: string, current: number, total: number) => void
): Promise<ScrapedManga> {
  const basePath = getMangaBasePath(scraped.slug);
  const relativePath = getMangaRelativePath(scraped.slug);
  const result = { ...scraped, chapters: [...scraped.chapters] };

  // Créer les dossiers
  const chaptersDir = path.join(basePath, 'chapters');
  if (!fs.existsSync(chaptersDir)) {
    fs.mkdirSync(chaptersDir, { recursive: true });
  }

  // Télécharger la cover si c'est une URL
  if (scraped.cover && scraped.cover.startsWith('http')) {
    const ext = getExtensionFromUrl(scraped.cover);
    const coverPath = path.join(basePath, `cover${ext}`);

    onProgress?.('Téléchargement de la couverture...', 0, 100);
    const success = await downloadImage(scraped.cover, coverPath);
    if (success) {
      result.cover = `${relativePath}/cover${ext}`;
    }
  }

  // Télécharger les images des chapitres
  const totalChapters = result.chapters.length;

  for (let i = 0; i < totalChapters; i++) {
    const chapter = result.chapters[i];
    if (!chapter.pages || chapter.pages.length === 0) continue;

    // Vérifier si les pages sont des URLs ou déjà des chemins locaux
    const hasRemoteImages = chapter.pages.some(p => p.startsWith('http'));
    if (!hasRemoteImages) continue;

    const chapterNum = String(chapter.number).replace('.', '-');
    const chapterDir = path.join(chaptersDir, chapterNum);

    if (!fs.existsSync(chapterDir)) {
      fs.mkdirSync(chapterDir, { recursive: true });
    }

    const totalPages = chapter.pages.length;
    const downloadedPages: Array<{ index: number; path: string }> = [];

    // Télécharger en parallèle par batch de 30 pour vitesse maximale
    const batchSize = 30;
    for (let batchStart = 0; batchStart < totalPages; batchStart += batchSize) {
      const batchEnd = Math.min(batchStart + batchSize, totalPages);
      const batchPromises = [];

      for (let j = batchStart; j < batchEnd; j++) {
        const pageUrl = chapter.pages[j];

        // Si c'est déjà un chemin local, le garder
        if (!pageUrl.startsWith('http')) {
          downloadedPages.push({ index: j, path: pageUrl });
          continue;
        }

        const ext = getExtensionFromUrl(pageUrl);
        const filename = `${String(j + 1).padStart(3, '0')}${ext}`;
        const imagePath = path.join(chapterDir, filename);
        const imageRelativePath = `${relativePath}/chapters/${chapterNum}/${filename}`;

        onProgress?.(
          `Chapitre ${chapter.number}: page ${j + 1}/${totalPages}`,
          Math.round(((i + (j / totalPages)) / totalChapters) * 100),
          100
        );

        batchPromises.push(
          downloadImage(pageUrl, imagePath).then(success => ({
            index: j,
            path: success ? imageRelativePath : pageUrl
          }))
        );
      }

      const results = await Promise.all(batchPromises);
      downloadedPages.push(...results);
    }

    // Trier par index et extraire les chemins
    downloadedPages.sort((a, b) => a.index - b.index);
    chapter.pages = downloadedPages.map(p => p.path);
  }

  return result;
}

// ==================== RIMU SCRAPER ====================

class RimuScraper {
  private readonly baseUrl = 'https://rimuscans.com';
  private sessionId: string | null = null;

  private async fetchWithFlareSolverr(url: string): Promise<string> {
    console.log(`[RimuScraper] Fetching URL: ${url}`);

    const payload = {
      cmd: 'request.get',
      url: url,
      maxTimeout: 60000,
      session: this.sessionId,
    };

    try {
      const response = await fetch(FLARESOLVERR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`FlareSolverr request failed: ${response.status}`);
      }

      const data: FlareSolverrResponse = await response.json();

      if (data.status !== 'ok') {
        throw new Error(data.message || 'FlareSolverr failed');
      }

      if (!data.solution) {
        throw new Error('No solution from FlareSolverr');
      }

      return data.solution.response;
    } catch (error) {
      console.error('[RimuScraper] FlareSolverr error:', error);
      throw error;
    }
  }

  async createSession(): Promise<void> {
    if (this.sessionId) return;

    try {
      const response = await fetch(FLARESOLVERR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cmd: 'sessions.create',
        }),
      });

      const data = await response.json();
      if (data.status === 'ok' && data.session) {
        this.sessionId = data.session;
        console.log('[RimuScraper] Created FlareSolverr session:', this.sessionId);
      }
    } catch (error) {
      console.log('[RimuScraper] Could not create session, will use sessionless mode');
    }
  }

  async destroySession(): Promise<void> {
    if (!this.sessionId) return;

    try {
      await fetch(FLARESOLVERR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cmd: 'sessions.destroy',
          session: this.sessionId,
        }),
      });
      console.log('[RimuScraper] Destroyed FlareSolverr session');
    } catch (error) {
      console.log('[RimuScraper] Error destroying session:', error);
    }
    this.sessionId = null;
  }

  async close(): Promise<void> {
    await this.destroySession();
  }

  // Parser pour les dates françaises et relatives
  private parseFrenchDate(dateStr: string): Date {
    const now = new Date();
    const lowerStr = dateStr.toLowerCase().trim();

    // Dates relatives (il y a X jours/heures/etc.)
    if (lowerStr.includes('il y a') || lowerStr.includes('ago')) {
      const match = lowerStr.match(/(\d+)\s*(jour|jours|day|days|heure|heures|hour|hours|semaine|semaines|week|weeks|mois|month|months|an|ans|year|years|minute|minutes|min)/);
      if (match) {
        const value = parseInt(match[1]);
        const unit = match[2];

        if (unit.includes('minute') || unit.includes('min')) {
          return new Date(now.getTime() - value * 60 * 1000);
        } else if (unit.includes('heure') || unit.includes('hour')) {
          return new Date(now.getTime() - value * 60 * 60 * 1000);
        } else if (unit.includes('jour') || unit.includes('day')) {
          return new Date(now.getTime() - value * 24 * 60 * 60 * 1000);
        } else if (unit.includes('semaine') || unit.includes('week')) {
          return new Date(now.getTime() - value * 7 * 24 * 60 * 60 * 1000);
        } else if (unit.includes('mois') || unit.includes('month')) {
          return new Date(now.getTime() - value * 30 * 24 * 60 * 60 * 1000);
        } else if (unit.includes('an') || unit.includes('year')) {
          return new Date(now.getTime() - value * 365 * 24 * 60 * 60 * 1000);
        }
      }
      return now;
    }

    // Dates françaises (ex: "24 décembre 2024", "15 janvier 2025")
    const frenchMonths: { [key: string]: number } = {
      'janvier': 0, 'février': 1, 'mars': 2, 'avril': 3, 'mai': 4, 'juin': 5,
      'juillet': 6, 'août': 7, 'septembre': 8, 'octobre': 9, 'novembre': 10, 'décembre': 11,
      'jan': 0, 'fév': 1, 'mar': 2, 'avr': 3, 'jui': 5, 'juil': 6,
      'aoû': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'déc': 11
    };

    const frenchDateMatch = lowerStr.match(/(\d{1,2})\s+(\w+)\s+(\d{4})/);
    if (frenchDateMatch) {
      const day = parseInt(frenchDateMatch[1]);
      const monthStr = frenchDateMatch[2];
      const year = parseInt(frenchDateMatch[3]);

      for (const [monthName, monthIndex] of Object.entries(frenchMonths)) {
        if (monthStr.includes(monthName)) {
          return new Date(year, monthIndex, day);
        }
      }
    }

    // Essayer le format standard (ISO, etc.)
    const standardDate = new Date(dateStr);
    if (!isNaN(standardDate.getTime())) {
      return standardDate;
    }

    // Fallback à aujourd'hui
    return now;
  }

  async scrapeMangaFromUrl(mangaUrl: string): Promise<ScrapeResult> {
    console.log('[RimuScraper] === Starting scrapeMangaFromUrl ===');
    console.log('[RimuScraper] URL:', mangaUrl);

    try {
      // Extract slug from URL - format: /manga/slug/
      const urlMatch = mangaUrl.match(/\/manga\/([^\/\?]+)/);
      const slug = urlMatch ? urlMatch[1] : mangaUrl.split('/').filter(s => s).pop() || 'unknown';
      console.log('[RimuScraper] Extracted slug:', slug);

      // Fetch page with FlareSolverr
      const html = await this.fetchWithFlareSolverr(mangaUrl);
      const $ = cheerio.load(html);

      // Debug
      const pageTitle = $('title').text();
      console.log('[RimuScraper] Page title:', pageTitle);

      // Check if still on Cloudflare
      if (pageTitle.toLowerCase().includes('cloudflare') ||
          pageTitle.toLowerCase().includes('just a moment') ||
          pageTitle.toLowerCase().includes('verify')) {
        return {
          success: false,
          error: 'FlareSolverr n\'a pas pu bypass Cloudflare. Réessayez.',
        };
      }

      // Extract title - sélecteur précis pour Rimu
      let title = $('h1.entry-title').text().trim();
      if (!title || title.length < 2) {
        title = $('h1[itemprop="name"]').text().trim();
      }
      if (!title || title.length < 2) {
        title = slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      }
      console.log('[RimuScraper] Extracted title:', title);

      // Extract cover - sélecteur précis pour Rimu
      let cover = $('img.wp-post-image').attr('src') || '';
      if (!cover) {
        // Fallback: chercher l'image avec itemprop="image"
        cover = $('img[itemprop="image"]').attr('src') || '';
      }
      if (!cover) {
        // Fallback: première image dans le contenu
        $('img').each((_, el) => {
          const src = $(el).attr('src') || '';
          if (src && src.includes('wp-content/uploads') && !src.includes('logo')) {
            cover = src;
            return false;
          }
        });
      }
      console.log('[RimuScraper] Extracted cover:', cover);

      // Extract description - sélecteur précis pour Rimu
      let description = $('div.entry-content-single[itemprop="description"]').text().trim();
      if (!description || description.length < 10) {
        description = $('div.entry-content p').first().text().trim();
      }
      if (!description || description.length < 10) {
        description = $('[itemprop="description"]').text().trim();
      }
      console.log('[RimuScraper] Extracted description:', description?.substring(0, 100) + '...');

      // Extract genres - sélecteur précis pour Rimu
      const genres: string[] = [];
      $('span.mgen a[rel="tag"]').each((_, el) => {
        const genre = $(el).text().trim();
        if (genre && genre.length > 1 && genre.length < 30 && !genres.includes(genre)) {
          genres.push(genre);
        }
      });
      // Fallback
      if (genres.length === 0) {
        $('a[href*="/genres/"]').each((_, el) => {
          const genre = $(el).text().trim();
          if (genre && genre.length > 1 && genre.length < 30 && !genres.includes(genre)) {
            genres.push(genre);
          }
        });
      }
      console.log('[RimuScraper] Extracted genres:', genres);

      // Extract chapters - format WordPress manga
      const chapters: ScrapedChapter[] = [];

      // Chercher les liens de chapitres
      $('a[href*="/chapitre-"], a[href*="/chapter-"], .eph-num a, .chbox a, li[data-num] a').each((_, el) => {
        const href = $(el).attr('href') || '';

        // Extraire le numéro du chapitre
        const chapterMatch = href.match(/(?:chapitre|chapter)-?(\d+(?:[.-]\d+)?)/i) ||
                            href.match(/\/(\d+(?:[.-]\d+)?)\/?$/);

        if (chapterMatch) {
          const numberStr = chapterMatch[1].replace('-', '.');
          const number = parseFloat(numberStr);

          // Extraire le titre du chapitre
          let chapterTitle = $(el).find('.chapternum').text().trim() ||
                            $(el).text().trim();

          // Nettoyer le titre
          chapterTitle = chapterTitle.replace(/\s+/g, ' ').trim();
          if (!chapterTitle || chapterTitle.length > 100) {
            chapterTitle = `Chapitre ${number}`;
          }

          // Extraire la date si disponible
          const dateEl = $(el).closest('li').find('.chapterdate').text().trim() ||
                        $(el).parent().find('span.chapter-date').text().trim();

          // Parser la date avec fallback
          let releaseDate: string;
          try {
            if (dateEl) {
              // Essayer de parser la date française ou relative
              const parsedDate = this.parseFrenchDate(dateEl);
              releaseDate = parsedDate.toISOString();
            } else {
              releaseDate = new Date().toISOString();
            }
          } catch {
            releaseDate = new Date().toISOString();
          }

          if (!chapters.find(c => c.number === number)) {
            chapters.push({
              number,
              title: chapterTitle,
              url: href.startsWith('http') ? href : `${this.baseUrl}${href}`,
              releaseDate,
            });
          }
        }
      });

      // Trier les chapitres par numéro
      chapters.sort((a, b) => a.number - b.number);
      console.log(`[RimuScraper] Found ${chapters.length} chapters`);

      // Determine type - par défaut webtoon pour Rimu
      let type: 'manga' | 'webtoon' = 'webtoon';
      const typeText = $('span.type, .imptdt:contains("Type") a, .tsinfo .imptdt:contains("Type")').text().toLowerCase();
      if (typeText.includes('manga') && !typeText.includes('manhwa') && !typeText.includes('manhua')) {
        type = 'manga';
      }

      // Determine status
      let status: 'ongoing' | 'completed' | 'hiatus' = 'ongoing';
      const statusText = $('span.status, .imptdt:contains("Status") i, .tsinfo .imptdt:contains("Statut")').text().toLowerCase();
      if (statusText.includes('terminé') || statusText.includes('completed') || statusText.includes('fini')) {
        status = 'completed';
      } else if (statusText.includes('hiatus') || statusText.includes('pause')) {
        status = 'hiatus';
      }

      // Extract author/artist
      let author = $('span.author, .imptdt:contains("Auteur") i, .tsinfo .imptdt:contains("Author") i').text().trim();
      let artist = $('span.artist, .imptdt:contains("Artiste") i, .tsinfo .imptdt:contains("Artist") i').text().trim();

      if (!author) {
        $('.infox .flex-wrap span, .tsinfo .imptdt').each((_, el) => {
          const text = $(el).text().toLowerCase();
          if (text.includes('auteur') || text.includes('author')) {
            author = $(el).find('i, a').text().trim() || $(el).next().text().trim();
          }
          if (text.includes('artiste') || text.includes('artist')) {
            artist = $(el).find('i, a').text().trim() || $(el).next().text().trim();
          }
        });
      }

      const manga: ScrapedManga = {
        title,
        slug,
        cover: cover && cover.startsWith('http') ? cover : cover ? `${this.baseUrl}${cover}` : '',
        description: description || `Description de ${title}`,
        author: author || 'Inconnu',
        artist: artist || author || 'Inconnu',
        status,
        type,
        genres: genres.length > 0 ? genres : ['Action'],
        chapters,
        sourceUrl: mangaUrl,
      };

      return {
        success: true,
        data: manga,
      };
    } catch (error) {
      console.error('[RimuScraper] Scraping error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Scrape les URLs des images d'un chapitre
  async scrapeChapterImageUrls(chapterUrl: string): Promise<{ success: boolean; images?: string[]; error?: string }> {
    try {
      console.log('[RimuScraper] Scraping chapter images:', chapterUrl);
      const html = await this.fetchWithFlareSolverr(chapterUrl);
      const $ = cheerio.load(html);

      const images: string[] = [];

      // Patterns à exclure
      const excludePatterns = [
        'logo', 'icon', 'avatar', 'emoji', 'banner', 'premium',
        'data:image', 'cloudflare', 'discord', 'twitter', 'facebook',
        'favicon', 'button', 'arrow', 'nav', 'header', 'footer',
        'advertisement', 'ad-', 'sponsor', 'placeholder', 'gravatar'
      ];

      // Chercher les images dans le reader - formats WordPress manga courants
      const selectors = [
        '#readerarea img',
        '.reader-area img',
        '.reading-content img',
        '.page-break img',
        '.wp-manga-chapter-img',
        'div[id*="reader"] img',
        '.chapter-content img'
      ];

      for (const selector of selectors) {
        $(selector).each((index, el) => {
          let src = $(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-lazy-src') || '';

          if (!src) return;

          const srcLower = src.toLowerCase();
          const isExcluded = excludePatterns.some(pattern => srcLower.includes(pattern));

          if (!isExcluded && src.includes('wp-content/uploads')) {
            const fullUrl = src.startsWith('http') ? src : `${this.baseUrl}${src}`;
            if (!images.includes(fullUrl)) {
              images.push(fullUrl);
            }
          }
        });

        if (images.length > 0) break;
      }

      // Fallback: toutes les images avec wp-content/uploads
      if (images.length === 0) {
        $('img').each((_, el) => {
          let src = $(el).attr('src') || $(el).attr('data-src') || '';

          if (src && src.includes('wp-content/uploads') && !src.includes('cover')) {
            const srcLower = src.toLowerCase();
            const isExcluded = excludePatterns.some(pattern => srcLower.includes(pattern));

            if (!isExcluded) {
              const fullUrl = src.startsWith('http') ? src : `${this.baseUrl}${src}`;
              if (!images.includes(fullUrl)) {
                images.push(fullUrl);
              }
            }
          }
        });
      }

      console.log(`[RimuScraper] Found ${images.length} chapter images`);

      return {
        success: true,
        images,
      };
    } catch (error) {
      console.error('[RimuScraper] Error scraping chapter images:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Scrape un manga avec téléchargement de toutes les images
  async scrapeMangaWithDownload(
    mangaUrl: string,
    onProgress?: (message: string, current: number, total: number) => void
  ): Promise<ScrapeResult> {
    // D'abord scraper les infos du manga
    const mangaResult = await this.scrapeMangaFromUrl(mangaUrl);

    if (!mangaResult.success || !mangaResult.data) {
      return mangaResult;
    }

    const manga = mangaResult.data as ScrapedManga;
    const basePath = getMangaBasePath(manga.slug);
    const relativePath = getMangaRelativePath(manga.slug);

    console.log(`[RimuScraper] Downloading manga: ${manga.title}`);
    console.log(`[RimuScraper] Storage path: ${basePath}`);

    // Créer le dossier de base du manga
    if (!fs.existsSync(basePath)) {
      fs.mkdirSync(basePath, { recursive: true });
    }

    // Créer le dossier chapters
    const chaptersDir = path.join(basePath, 'chapters');
    if (!fs.existsSync(chaptersDir)) {
      fs.mkdirSync(chaptersDir, { recursive: true });
    }

    const totalChapters = manga.chapters.length;

    // Télécharger la cover
    if (manga.cover && manga.cover.startsWith('http')) {
      onProgress?.('Téléchargement de la couverture...', 0, 100);
      const ext = getExtensionFromUrl(manga.cover);
      const coverPath = path.join(basePath, `cover${ext}`);

      const success = await downloadImage(manga.cover, coverPath);
      if (success) {
        manga.cover = `${relativePath}/cover${ext}`;
        console.log(`[RimuScraper] Downloaded cover: ${manga.cover}`);
      }
    }

    // Fonction pour traiter un chapitre
    const processChapter = async (chapter: ScrapedChapter, chapterIndex: number) => {
      const chapterNum = String(chapter.number).replace('.', '-');
      const chapterDir = path.join(chaptersDir, chapterNum);

      console.log(`[RimuScraper] Processing chapter ${chapter.number} (${chapterIndex + 1}/${totalChapters})...`);
      onProgress?.(
        `Chapitre ${chapter.number}: récupération des images...`,
        Math.round((chapterIndex / totalChapters) * 100),
        100
      );

      // Scraper les URLs des images du chapitre
      const imagesResult = await this.scrapeChapterImageUrls(chapter.url);

      if (!imagesResult.success || !imagesResult.images || imagesResult.images.length === 0) {
        console.log(`[RimuScraper] No images found for chapter ${chapter.number}`);
        chapter.pages = [];
        return;
      }

      // Créer le dossier du chapitre
      if (!fs.existsSync(chapterDir)) {
        fs.mkdirSync(chapterDir, { recursive: true });
      }

      const totalPages = imagesResult.images.length;
      const downloadedPages: Array<{ index: number; path: string }> = [];

      // Télécharger les images par batch de 30
      const batchSize = 30;
      for (let batchStart = 0; batchStart < totalPages; batchStart += batchSize) {
        const batchEnd = Math.min(batchStart + batchSize, totalPages);
        const batchPromises = [];

        for (let j = batchStart; j < batchEnd; j++) {
          const imageUrl = imagesResult.images[j];
          const ext = getExtensionFromUrl(imageUrl);
          const filename = `${String(j + 1).padStart(3, '0')}${ext}`;
          const imagePath = path.join(chapterDir, filename);
          const imageRelativePath = `${relativePath}/chapters/${chapterNum}/${filename}`;

          onProgress?.(
            `Chapitre ${chapter.number}: page ${j + 1}/${totalPages}`,
            Math.round(((chapterIndex + (j / totalPages)) / totalChapters) * 100),
            100
          );

          batchPromises.push(
            downloadImage(imageUrl, imagePath).then(success => ({
              index: j,
              path: success ? imageRelativePath : '',
              success
            }))
          );
        }

        const results = await Promise.all(batchPromises);
        for (const result of results) {
          if (result.success && result.path) {
            downloadedPages.push({ index: result.index, path: result.path });
          }
        }
      }

      // Trier et extraire les chemins
      downloadedPages.sort((a, b) => a.index - b.index);
      chapter.pages = downloadedPages.map(p => p.path);
      console.log(`[RimuScraper] Chapter ${chapter.number}: ${downloadedPages.length}/${totalPages} pages downloaded`);
    };

    // Télécharger les chapitres par batch de 3 (plus prudent pour éviter les bans)
    const chapterBatchSize = 3;
    for (let i = 0; i < manga.chapters.length; i += chapterBatchSize) {
      const batchEnd = Math.min(i + chapterBatchSize, manga.chapters.length);
      const chapterPromises = [];

      for (let j = i; j < batchEnd; j++) {
        chapterPromises.push(processChapter(manga.chapters[j], j));
      }

      await Promise.all(chapterPromises);
    }

    onProgress?.('Terminé!', 100, 100);

    return {
      success: true,
      data: manga,
    };
  }

  // Alias pour compatibilité
  async scrapeMangaWithChapters(
    mangaUrl: string,
    onProgress?: (current: number, total: number, chapterTitle: string) => void
  ): Promise<ScrapeResult> {
    return this.scrapeMangaWithDownload(mangaUrl, (message, current, total) => {
      const match = message.match(/Chapitre (\d+)/);
      if (match && onProgress) {
        onProgress(current, total, `Chapitre ${match[1]}`);
      }
    });
  }
}

// ==================== INSTANCES ====================

// Singleton instances
let poseidonScraperInstance: PoseidonScraper | null = null;
let rimuScraperInstance: RimuScraper | null = null;

export async function getScraper(): Promise<PoseidonScraper> {
  if (!poseidonScraperInstance) {
    poseidonScraperInstance = new PoseidonScraper();
  }
  return poseidonScraperInstance;
}

export async function getRimuScraper(): Promise<RimuScraper> {
  if (!rimuScraperInstance) {
    rimuScraperInstance = new RimuScraper();
  }
  return rimuScraperInstance;
}

export async function closeScraper(): Promise<void> {
  if (poseidonScraperInstance) {
    await poseidonScraperInstance.close();
    poseidonScraperInstance = null;
  }
  if (rimuScraperInstance) {
    await rimuScraperInstance.close();
    rimuScraperInstance = null;
  }
}

export { PoseidonScraper, RimuScraper };
