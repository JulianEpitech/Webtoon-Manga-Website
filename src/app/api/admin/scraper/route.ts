import { NextRequest, NextResponse } from 'next/server';
import { getScraper, getRimuScraper, closeScraper, convertToManga, convertToMangaWithDownload, ScrapedManga } from '@/lib/scraper';
import { getMangas, createManga, getMangaBySlug } from '@/lib/db-prisma';
import prisma from '@/lib/prisma';
import { checkAdminAuth, unauthorizedResponse, forbiddenResponse } from '@/lib/admin-auth';

// Helper pour déterminer quel scraper utiliser
function getScraperType(url: string): 'poseidon' | 'rimu' | null {
  if (url.includes('poseidon-scans.com')) return 'poseidon';
  if (url.includes('rimuscans.com')) return 'rimu';
  return null;
}

export async function POST(request: NextRequest) {
  try {
    // SÉCURITÉ: Vérifier l'authentification admin
    const auth = await checkAdminAuth();
    if (!auth.isAuthenticated) return unauthorizedResponse(auth.error);
    if (!auth.isAdmin) return forbiddenResponse(auth.error);

    const body = await request.json();
    const { action, slug, url } = body;

    switch (action) {
      case 'list': {
        // Liste des séries - uniquement Poseidon pour l'instant
        const scraper = await getScraper();
        const result = await scraper.scrapeSeriesList();

        if (!result.success) {
          return NextResponse.json(
            { error: result.error || 'Failed to scrape series list' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          data: result.data,
          count: Array.isArray(result.data) ? result.data.length : 1,
        });
      }

      case 'details': {
        if (!slug) {
          return NextResponse.json(
            { error: 'Slug is required for details action' },
            { status: 400 }
          );
        }

        const scraper = await getScraper();
        const result = await scraper.scrapeMangaDetails(slug);

        if (!result.success) {
          return NextResponse.json(
            { error: result.error || 'Failed to scrape manga details' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          data: result.data,
        });
      }

      case 'scrape-url': {
        if (!url) {
          return NextResponse.json(
            { error: 'URL is required for scrape-url action' },
            { status: 400 }
          );
        }

        const scraperType = getScraperType(url);
        if (!scraperType) {
          return NextResponse.json(
            { error: 'URL must be from poseidon-scans.com or rimuscans.com' },
            { status: 400 }
          );
        }

        const scraper = scraperType === 'rimu' ? await getRimuScraper() : await getScraper();
        const result = await scraper.scrapeMangaFromUrl(url);

        if (!result.success) {
          return NextResponse.json(
            { error: result.error || 'Failed to scrape manga from URL' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          data: result.data,
        });
      }

      case 'scrape-full': {
        if (!url) {
          return NextResponse.json(
            { error: 'URL is required for scrape-full action' },
            { status: 400 }
          );
        }

        const scraperType = getScraperType(url);
        if (!scraperType) {
          return NextResponse.json(
            { error: 'URL must be from poseidon-scans.com or rimuscans.com' },
            { status: 400 }
          );
        }

        const scraper = scraperType === 'rimu' ? await getRimuScraper() : await getScraper();
        const result = await scraper.scrapeMangaWithChapters(url);

        if (!result.success) {
          return NextResponse.json(
            { error: result.error || 'Failed to scrape manga with chapters' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          data: result.data,
        });
      }

      case 'chapter-images': {
        if (!url) {
          return NextResponse.json(
            { error: 'URL is required for chapter-images action' },
            { status: 400 }
          );
        }

        const scraperType = getScraperType(url);
        const scraper = scraperType === 'rimu' ? await getRimuScraper() : await getScraper();
        const result = await scraper.scrapeChapterImageUrls(url);

        if (!result.success) {
          return NextResponse.json(
            { error: result.error || 'Failed to scrape chapter images' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          images: result.images,
          count: result.images?.length || 0,
        });
      }

      case 'import': {
        if (!body.manga) {
          return NextResponse.json(
            { error: 'Manga data is required for import action' },
            { status: 400 }
          );
        }

        const scrapedManga = body.manga as ScrapedManga;
        const downloadImages = body.downloadImages === true;

        // Check if manga already exists
        const existingManga = await getMangaBySlug(scrapedManga.slug);
        if (existingManga) {
          return NextResponse.json(
            { error: 'Ce manga existe déjà dans la base de données' },
            { status: 400 }
          );
        }

        // Also check by title
        const existingByTitle = await prisma.manga.findFirst({
          where: { title: { equals: scrapedManga.title, mode: 'insensitive' } },
        });
        if (existingByTitle) {
          return NextResponse.json(
            { error: 'Ce manga existe déjà dans la base de données' },
            { status: 400 }
          );
        }

        // Convert and import manga
        let mangaData;
        if (downloadImages) {
          console.log(`[Import] Téléchargement des images pour ${scrapedManga.title}...`);
          mangaData = await convertToMangaWithDownload(scrapedManga);
          console.log(`[Import] Images téléchargées avec succès`);
        } else {
          mangaData = convertToManga(scrapedManga);
        }

        // Create manga in database
        const newManga = await createManga({
          slug: mangaData.slug,
          title: mangaData.title,
          description: mangaData.description || '',
          cover: mangaData.cover,
          banner: mangaData.banner,
          type: mangaData.type as 'manga' | 'webtoon',
          status: mangaData.status as 'ongoing' | 'completed' | 'hiatus',
          author: mangaData.author || '',
          artist: mangaData.artist || '',
          genres: mangaData.genres || [],
        });

        // Add chapters
        for (const chapter of mangaData.chapters) {
          await prisma.chapter.create({
            data: {
              mangaId: newManga.id,
              number: chapter.number,
              title: chapter.title,
              releaseDate: new Date(chapter.releaseDate),
              thumbnail: chapter.thumbnail,
              images: {
                create: chapter.images.map(img => ({
                  order: img.order,
                  url: img.url,
                })),
              },
            },
          });
        }

        return NextResponse.json({
          success: true,
          message: downloadImages
            ? 'Manga importé avec images téléchargées localement'
            : 'Manga importé avec succès',
          manga: newManga,
        });
      }

      case 'import-all': {
        if (!body.mangas || !Array.isArray(body.mangas)) {
          return NextResponse.json(
            { error: 'Mangas array is required for import-all action' },
            { status: 400 }
          );
        }

        const downloadImagesAll = body.downloadImages === true;
        const imported: string[] = [];
        const skipped: string[] = [];

        for (const scrapedManga of body.mangas as ScrapedManga[]) {
          // Check if exists
          const existingManga = await getMangaBySlug(scrapedManga.slug);
          const existingByTitle = await prisma.manga.findFirst({
            where: { title: { equals: scrapedManga.title, mode: 'insensitive' } },
          });

          if (existingManga || existingByTitle) {
            skipped.push(scrapedManga.title);
          } else {
            let mangaData;
            if (downloadImagesAll) {
              console.log(`[Import-All] Téléchargement des images pour ${scrapedManga.title}...`);
              mangaData = await convertToMangaWithDownload(scrapedManga);
            } else {
              mangaData = convertToManga(scrapedManga);
            }

            const newManga = await createManga({
              slug: mangaData.slug,
              title: mangaData.title,
              description: mangaData.description || '',
              cover: mangaData.cover,
              banner: mangaData.banner,
              type: mangaData.type as 'manga' | 'webtoon',
              status: mangaData.status as 'ongoing' | 'completed' | 'hiatus',
              author: mangaData.author || '',
              artist: mangaData.artist || '',
              genres: mangaData.genres || [],
            });

            // Add chapters
            for (const chapter of mangaData.chapters) {
              await prisma.chapter.create({
                data: {
                  mangaId: newManga.id,
                  number: chapter.number,
                  title: chapter.title,
                  releaseDate: new Date(chapter.releaseDate),
                  thumbnail: chapter.thumbnail,
                  images: {
                    create: chapter.images.map(img => ({
                      order: img.order,
                      url: img.url,
                    })),
                  },
                },
              });
            }

            imported.push(mangaData.title);
          }
        }

        return NextResponse.json({
          success: true,
          message: downloadImagesAll
            ? `${imported.length} manga(s) importé(s) avec images locales, ${skipped.length} ignoré(s)`
            : `${imported.length} manga(s) importé(s), ${skipped.length} ignoré(s)`,
          imported,
          skipped,
        });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: list, details, chapter-images, import, import-all' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Scraper error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    // SÉCURITÉ: Vérifier l'authentification admin
    const auth = await checkAdminAuth();
    if (!auth.isAuthenticated) return unauthorizedResponse(auth.error);
    if (!auth.isAdmin) return forbiddenResponse(auth.error);

    await closeScraper();
    return NextResponse.json({ success: true, message: 'Scraper fermé' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to close scraper' },
      { status: 500 }
    );
  }
}
