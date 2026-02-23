/**
 * Prisma Database Helper Functions
 *
 * This file contains all database operations using Prisma.
 * It replaces the JSON file-based operations in db.ts
 */

import prisma from './prisma';
import { Prisma, UserRole, MangaType, MangaStatus, ChapterStatus, DailyActionType, ReactionType, BadgeRarity } from '@prisma/client';
import type { User, Manga, Chapter, Comment, Favorite, UserXP } from '@prisma/client';

// ==================== USER FUNCTIONS ====================

export async function getUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: {
      selectedProfileAvatar: { select: { imageUrl: true } },
    },
  });
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
  });
}

export async function getUserByUsername(username: string) {
  return prisma.user.findUnique({
    where: { username },
  });
}

export async function createUser(data: {
  id?: string;
  username: string;
  email: string;
  password: string;
  avatar?: string;
  role?: 'user' | 'admin';
}) {
  return prisma.user.create({
    data: {
      id: data.id,
      username: data.username,
      email: data.email,
      password: data.password,
      avatar: data.avatar || null,
      role: data.role === 'admin' ? UserRole.ADMIN : UserRole.USER,
    },
  });
}

export async function updateUser(id: string, data: Partial<{
  username: string;
  email: string;
  password: string;
  avatar: string;
  role: 'user' | 'admin';
}>) {
  const updateData: Record<string, unknown> = { ...data };
  if (data.role) {
    updateData.role = data.role === 'admin' ? UserRole.ADMIN : UserRole.USER;
  }
  return prisma.user.update({
    where: { id },
    data: updateData,
  });
}

// ==================== MANGA FUNCTIONS ====================

// Helper to transform Prisma manga to frontend-compatible format
function transformManga(manga: any) {
  if (!manga) return null;

  const createdAt = manga.createdAt.toISOString();
  const updatedAt = manga.updatedAt.toISOString();
  const now = new Date();

  return {
    ...manga,
    type: manga.type.toLowerCase(),
    status: manga.status.toLowerCase(),
    createdAt,
    updatedAt,
    favoriteCount: manga._count?.favorites ?? 0,
    chapters: manga.chapters?.map((chapter: any) => {
      // Check if premium chapter should be treated as normal (scheduledFreeAt has passed)
      const shouldBeNormal = chapter.type === 'PREMIUM' &&
        chapter.scheduledFreeAt &&
        new Date(chapter.scheduledFreeAt) <= now;

      return {
        ...chapter,
        // If scheduledFreeAt has passed, treat as NORMAL and hide patreonUrl
        type: shouldBeNormal ? 'NORMAL' : chapter.type,
        patreonUrl: shouldBeNormal ? null : chapter.patreonUrl,
        scheduledFreeAt: chapter.scheduledFreeAt?.toISOString() || null,
        releaseDate: chapter.releaseDate.toISOString(),
        createdAt: chapter.createdAt.toISOString(),
        updatedAt: chapter.updatedAt.toISOString(),
      };
    }) || [],
  };
}

export async function getMangas(includeScheduled: boolean = false) {
  const now = new Date();
  const mangas = await prisma.manga.findMany({
    include: {
      chapters: {
        where: includeScheduled ? undefined : {
          OR: [
            { status: ChapterStatus.PUBLISHED },
            // Include scheduled chapters that have passed their scheduled time
            {
              status: ChapterStatus.SCHEDULED,
              scheduledAt: { lte: now },
            },
          ],
        },
        include: { images: true },
        orderBy: { number: 'asc' },
      },
      _count: {
        select: { favorites: true },
      },
    },
  });

  // Transform and sort by latest chapter release date (for proper ordering when scheduled chapters become visible)
  const transformed = mangas.map(transformManga);

  // Sort mangas by the release date of their latest chapter (most recent first)
  type ChapterType = { releaseDate: string; [key: string]: unknown };
  transformed.sort((a, b) => {
    const aLatestChapter = a.chapters.length > 0
      ? a.chapters.reduce((latest: ChapterType, ch: ChapterType) =>
          new Date(ch.releaseDate) > new Date(latest.releaseDate) ? ch : latest
        )
      : null;
    const bLatestChapter = b.chapters.length > 0
      ? b.chapters.reduce((latest: ChapterType, ch: ChapterType) =>
          new Date(ch.releaseDate) > new Date(latest.releaseDate) ? ch : latest
        )
      : null;

    const aDate = aLatestChapter ? new Date(aLatestChapter.releaseDate).getTime() : 0;
    const bDate = bLatestChapter ? new Date(bLatestChapter.releaseDate).getTime() : 0;

    return bDate - aDate; // Most recent first
  });

  return transformed;
}

// Optimized homepage query - no chapter images, only latest 5 chapters per manga
export async function getMangasForHomepage() {
  const now = new Date();

  const mangas = await prisma.manga.findMany({
    include: {
      chapters: {
        where: {
          OR: [
            { status: ChapterStatus.PUBLISHED },
            {
              status: ChapterStatus.SCHEDULED,
              scheduledAt: { lte: now },
            },
          ],
        },
        select: {
          id: true,
          number: true,
          title: true,
          releaseDate: true,
          thumbnail: true,
          type: true,
          status: true,
          patreonUrl: true, // Needed for premium chapter links
          scheduledFreeAt: true, // Needed to check when premium becomes free
        },
        orderBy: { number: 'desc' },
        take: 40, // Fetch more chapters to ensure free chapters show alongside premium
      },
      _count: {
        select: { chapters: true }, // Get real chapter count
      },
    },
  });

  // Transform to frontend format
  type MangaWithChapters = typeof mangas[number];
  type ChapterSelect = MangaWithChapters['chapters'][number];

  const transformed = mangas.map((manga: MangaWithChapters) => ({
    id: manga.id,
    slug: manga.slug,
    title: manga.title,
    alternativeTitles: manga.alternativeTitles,
    description: manga.description,
    cover: manga.cover,
    banner: manga.banner,
    type: manga.type.toLowerCase(),
    status: manga.status.toLowerCase(),
    author: manga.author,
    artist: manga.artist,
    genres: manga.genres,
    views: manga.views,
    pinned: manga.pinned,
    createdAt: manga.createdAt.toISOString(),
    updatedAt: manga.updatedAt.toISOString(),
    chapterCount: manga._count.chapters, // Real chapter count
    chapters: manga.chapters.map((ch: ChapterSelect) => {
      // Check if premium chapter should be treated as normal (scheduledFreeAt has passed)
      const shouldBeNormal = ch.type === 'PREMIUM' &&
        ch.scheduledFreeAt &&
        new Date(ch.scheduledFreeAt) <= now;

      return {
        id: ch.id,
        number: ch.number,
        title: ch.title,
        releaseDate: ch.releaseDate.toISOString(),
        thumbnail: ch.thumbnail,
        type: shouldBeNormal ? 'NORMAL' : ch.type,
        patreonUrl: shouldBeNormal ? null : ch.patreonUrl,
      };
    }),
  }));

  type TransformedManga = typeof transformed[number];

  // Sort by latest chapter release date
  transformed.sort((a: TransformedManga, b: TransformedManga) => {
    const aLatest = a.chapters[0];
    const bLatest = b.chapters[0];
    const aDate = aLatest ? new Date(aLatest.releaseDate).getTime() : 0;
    const bDate = bLatest ? new Date(bLatest.releaseDate).getTime() : 0;
    return bDate - aDate;
  });

  return transformed;
}

// Optimized paginated manga list - lighter query without chapter images
export async function getMangasPaginated(options: {
  page?: number;
  limit?: number;
  search?: string;
  genre?: string;
  status?: string;
  type?: string;
  sortBy?: 'latest' | 'title' | 'views' | 'updated';
  skipCount?: boolean; // Skip count query for faster initial loads
} = {}) {
  const {
    page = 1,
    limit = 20,
    search,
    genre,
    status,
    type,
    sortBy = 'latest',
    skipCount = false,
  } = options;

  const now = new Date();
  const skip = (page - 1) * limit;

  // Build where clause for filtering
  const where: Prisma.MangaWhereInput = {};

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { alternativeTitles: { hasSome: [search] } },
      { author: { contains: search, mode: 'insensitive' } },
      { artist: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (genre) {
    where.genres = { has: genre };
  }

  if (status) {
    where.status = status as MangaStatus;
  }

  if (type) {
    where.type = type as MangaType;
  }

  // Determine ordering
  let orderBy: Prisma.MangaOrderByWithRelationInput | Prisma.MangaOrderByWithRelationInput[] = { updatedAt: 'desc' };

  if (sortBy === 'title') {
    orderBy = { title: 'asc' };
  } else if (sortBy === 'views') {
    orderBy = { views: 'desc' };
  }

  // Run count and fetch in parallel (or skip count for faster loads)
  const [totalCount, mangas] = await Promise.all([
    skipCount ? Promise.resolve(-1) : prisma.manga.count({ where }),
    prisma.manga.findMany({
      where,
      skip,
      take: limit + 1, // Fetch one extra to check if there's a next page
      orderBy,
      include: {
        chapters: {
          where: {
            OR: [
              { status: ChapterStatus.PUBLISHED },
              {
                status: ChapterStatus.SCHEDULED,
                scheduledAt: { lte: now },
              },
            ],
          },
          select: {
            id: true,
            number: true,
            title: true,
            releaseDate: true,
            thumbnail: true,
            status: true,
            type: true,
            patreonUrl: true,
            scheduledFreeAt: true,
          },
          orderBy: { number: 'desc' },
          take: 3, // Only fetch last 3 chapters for preview
        },
        _count: {
          select: { chapters: true },
        },
      },
    }),
  ]);

  // Check if there's a next page by seeing if we got more than limit
  const hasNextPage = mangas.length > limit;
  const mangasToReturn = hasNextPage ? mangas.slice(0, limit) : mangas;

  // Transform for frontend
  type MangaWithChapters = typeof mangas[number];
  type ChapterSelect = MangaWithChapters['chapters'][number];

  const transformed = mangasToReturn.map((manga: MangaWithChapters) => ({
    id: manga.id,
    slug: manga.slug,
    title: manga.title,
    alternativeTitles: manga.alternativeTitles,
    description: manga.description,
    cover: manga.cover,
    banner: manga.banner,
    type: manga.type.toLowerCase(),
    status: manga.status.toLowerCase(),
    author: manga.author,
    artist: manga.artist,
    genres: manga.genres,
    views: manga.views,
    pinned: manga.pinned,
    createdAt: manga.createdAt.toISOString(),
    updatedAt: manga.updatedAt.toISOString(),
    chapterCount: manga._count.chapters,
    latestChapters: manga.chapters.map((ch: ChapterSelect) => {
      // Check if premium chapter should be treated as normal (scheduledFreeAt has passed)
      const shouldBeNormal = ch.type === 'PREMIUM' &&
        ch.scheduledFreeAt &&
        new Date(ch.scheduledFreeAt) <= now;

      return {
        id: ch.id,
        number: ch.number,
        title: ch.title,
        releaseDate: ch.releaseDate.toISOString(),
        thumbnail: ch.thumbnail,
        type: shouldBeNormal ? 'NORMAL' : ch.type,
      };
    }),
  }));

  type TransformedManga = typeof transformed[number];

  // If sorting by latest chapter, sort in memory (since we're paginating)
  if (sortBy === 'latest') {
    transformed.sort((a: TransformedManga, b: TransformedManga) => {
      const aLatest = a.latestChapters[0];
      const bLatest = b.latestChapters[0];
      const aDate = aLatest ? new Date(aLatest.releaseDate).getTime() : 0;
      const bDate = bLatest ? new Date(bLatest.releaseDate).getTime() : 0;
      return bDate - aDate;
    });
  }

  return {
    mangas: transformed,
    pagination: {
      page,
      limit,
      totalCount: totalCount === -1 ? undefined : totalCount,
      totalPages: totalCount === -1 ? undefined : Math.ceil(totalCount / limit),
      hasNextPage,
      hasPrevPage: page > 1,
    },
  };
}

// Get minimal manga list for dropdowns/selects
export async function getMangasMinimal() {
  const mangas = await prisma.manga.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      cover: true,
      type: true,
      status: true,
    },
    orderBy: { title: 'asc' },
  });

  type MinimalManga = typeof mangas[number];

  return mangas.map((m: MinimalManga) => ({
    ...m,
    type: m.type.toLowerCase(),
    status: m.status.toLowerCase(),
  }));
}

export async function getMangaBySlug(slug: string, includeScheduled: boolean = false) {
  const now = new Date();
  const manga = await prisma.manga.findUnique({
    where: { slug },
    include: {
      chapters: {
        where: includeScheduled ? undefined : {
          OR: [
            { status: ChapterStatus.PUBLISHED },
            // Include scheduled chapters that have passed their scheduled time
            {
              status: ChapterStatus.SCHEDULED,
              scheduledAt: { lte: now },
            },
          ],
        },
        include: { images: { orderBy: { order: 'asc' } } },
        orderBy: { number: 'asc' },
      },
    },
  });
  return transformManga(manga);
}

export async function getMangaById(id: string, includeScheduled: boolean = false) {
  const now = new Date();
  const manga = await prisma.manga.findUnique({
    where: { id },
    include: {
      chapters: {
        where: includeScheduled ? undefined : {
          OR: [
            { status: ChapterStatus.PUBLISHED },
            // Include scheduled chapters that have passed their scheduled time
            {
              status: ChapterStatus.SCHEDULED,
              scheduledAt: { lte: now },
            },
          ],
        },
        include: { images: { orderBy: { order: 'asc' } } },
        orderBy: { number: 'asc' },
      },
    },
  });
  return transformManga(manga);
}

export async function createManga(data: {
  slug: string;
  title: string;
  alternativeTitles?: string[];
  description: string;
  cover: string;
  banner?: string;
  type: 'manga' | 'webtoon';
  status: 'ongoing' | 'completed' | 'hiatus';
  author: string;
  artist: string;
  genres: string[];
  pinned?: boolean;
  naverSourceUrl?: string;
  themeColor?: string;
  isAdult?: boolean;
}) {
  return prisma.manga.create({
    data: {
      slug: data.slug,
      title: data.title,
      alternativeTitles: data.alternativeTitles || [],
      description: data.description,
      cover: data.cover,
      banner: data.banner || null,
      type: data.type === 'manga' ? MangaType.manga : MangaType.webtoon,
      status: data.status === 'ongoing' ? MangaStatus.ongoing : data.status === 'completed' ? MangaStatus.completed : MangaStatus.hiatus,
      author: data.author,
      artist: data.artist,
      genres: data.genres,
      pinned: data.pinned || false,
      naverSourceUrl: data.naverSourceUrl || null,
      themeColor: data.themeColor || null,
      isAdult: data.isAdult || false,
    },
  });
}

export async function updateManga(slug: string, data: Partial<{
  title: string;
  alternativeTitles: string[];
  description: string;
  cover: string;
  banner: string;
  type: 'manga' | 'webtoon';
  status: 'ongoing' | 'completed' | 'hiatus';
  author: string;
  artist: string;
  genres: string[];
  pinned: boolean;
  naverSourceUrl: string;
  themeColor: string;
  isAdult: boolean;
}>) {
  const updateData: Record<string, unknown> = { ...data };
  if (data.type) {
    updateData.type = data.type === 'manga' ? MangaType.manga : MangaType.webtoon;
  }
  if (data.status) {
    updateData.status = data.status === 'ongoing' ? MangaStatus.ongoing : data.status === 'completed' ? MangaStatus.completed : MangaStatus.hiatus;
  }
  return prisma.manga.update({
    where: { slug },
    data: updateData,
  });
}

export async function deleteManga(slug: string) {
  return prisma.manga.delete({
    where: { slug },
  });
}

// ==================== CHAPTER FUNCTIONS ====================

export async function getChapter(mangaSlug: string, chapterNumber: number) {
  const manga = await prisma.manga.findUnique({ where: { slug: mangaSlug } });
  if (!manga) return null;

  return prisma.chapter.findUnique({
    where: {
      mangaId_number: {
        mangaId: manga.id,
        number: chapterNumber,
      },
    },
    include: {
      images: { orderBy: { order: 'asc' } },
    },
  });
}

export async function createChapter(mangaSlug: string, data: {
  number: number;
  title: string;
  releaseDate: Date;
  thumbnail?: string;
  images: { order: number; url: string }[];
  status?: ChapterStatus;
  scheduledAt?: Date | null;
  scheduledFreeAt?: Date | null;
  type?: 'NORMAL' | 'PREMIUM';
  patreonUrl?: string;
}) {
  const manga = await prisma.manga.findUnique({ where: { slug: mangaSlug } });
  if (!manga) throw new Error('Manga not found');

  return prisma.chapter.create({
    data: {
      mangaId: manga.id,
      number: data.number,
      title: data.title,
      releaseDate: data.releaseDate,
      thumbnail: data.thumbnail || null,
      status: data.status || ChapterStatus.PUBLISHED,
      scheduledAt: data.scheduledAt || null,
      scheduledFreeAt: data.scheduledFreeAt || null,
      type: data.type || 'NORMAL',
      patreonUrl: data.patreonUrl || null,
      images: {
        create: data.images.map(img => ({
          order: img.order,
          url: img.url,
        })),
      },
    },
    include: {
      images: { orderBy: { order: 'asc' } },
    },
  });
}

export async function updateChapter(mangaSlug: string, chapterNumber: number, data: Partial<{
  title: string;
  releaseDate: Date;
  thumbnail: string;
  status: ChapterStatus;
  scheduledAt: Date | null;
  scheduledFreeAt: Date | null;
  type: 'NORMAL' | 'PREMIUM';
  patreonUrl: string | null;
}>) {
  const manga = await prisma.manga.findUnique({ where: { slug: mangaSlug } });
  if (!manga) throw new Error('Manga not found');

  return prisma.chapter.update({
    where: {
      mangaId_number: {
        mangaId: manga.id,
        number: chapterNumber,
      },
    },
    data,
  });
}

export async function deleteChapter(mangaSlug: string, chapterNumber: number) {
  const manga = await prisma.manga.findUnique({ where: { slug: mangaSlug } });
  if (!manga) throw new Error('Manga not found');

  return prisma.chapter.delete({
    where: {
      mangaId_number: {
        mangaId: manga.id,
        number: chapterNumber,
      },
    },
  });
}

export async function getChaptersForCalendar(year: number, month: number) {
  // Get start and end of the month
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);

  return prisma.chapter.findMany({
    where: {
      OR: [
        // Published chapters by releaseDate
        {
          status: ChapterStatus.PUBLISHED,
          releaseDate: {
            gte: startDate,
            lte: endDate,
          },
        },
        // Scheduled chapters by scheduledAt
        {
          status: ChapterStatus.SCHEDULED,
          scheduledAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      ],
    },
    include: {
      manga: {
        select: {
          slug: true,
          title: true,
          cover: true,
        },
      },
    },
    orderBy: [
      { releaseDate: 'asc' },
      { scheduledAt: 'asc' },
    ],
  });
}

export async function publishChapterNow(mangaSlug: string, chapterNumber: number) {
  const manga = await prisma.manga.findUnique({ where: { slug: mangaSlug } });
  if (!manga) throw new Error('Manga not found');

  return prisma.chapter.update({
    where: {
      mangaId_number: {
        mangaId: manga.id,
        number: chapterNumber,
      },
    },
    data: {
      status: ChapterStatus.PUBLISHED,
      scheduledAt: null,
      releaseDate: new Date(),
    },
  });
}

// ==================== COMMENT FUNCTIONS ====================

export async function getComments(mangaSlug?: string, chapterNumber?: number) {
  const where: Record<string, unknown> = {};
  if (mangaSlug) where.mangaSlug = mangaSlug;
  if (chapterNumber !== undefined) where.chapterNumber = chapterNumber;

  return prisma.comment.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          username: true,
          avatar: true,
          customAvatar: true,
          role: true,
          selectedProfileAvatar: { select: { imageUrl: true } },
          xpData: { select: { currentLevel: true } }
        },
      },
      likes: true,
      replies: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar: true,
              customAvatar: true,
              role: true,
              selectedProfileAvatar: { select: { imageUrl: true } },
              xpData: { select: { currentLevel: true } }
            }
          },
          likes: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createComment(data: {
  userId: string;
  mangaSlug: string;
  chapterNumber?: number;
  content: string;
  parentId?: string;
}) {
  return prisma.comment.create({
    data: {
      userId: data.userId,
      mangaSlug: data.mangaSlug,
      chapterNumber: data.chapterNumber || null,
      content: data.content,
      parentId: data.parentId || null,
    },
    include: {
      user: { select: { id: true, username: true, avatar: true } },
      likes: true,
    },
  });
}

export async function updateComment(id: string, content: string) {
  return prisma.comment.update({
    where: { id },
    data: { content },
  });
}

export async function deleteComment(id: string) {
  return prisma.comment.delete({
    where: { id },
  });
}

export async function toggleCommentLike(commentId: string, userId: string) {
  const existing = await prisma.commentLike.findUnique({
    where: { commentId_userId: { commentId, userId } },
  });

  if (existing) {
    await prisma.commentLike.delete({
      where: { id: existing.id },
    });
    return false;
  } else {
    await prisma.commentLike.create({
      data: { commentId, userId },
    });
    return true;
  }
}

// ==================== FAVORITE FUNCTIONS ====================

export async function getUserFavorites(userId: string) {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    select: { mangaSlug: true },
  });
  return favorites.map(f => f.mangaSlug);
}

export async function addFavorite(userId: string, mangaSlug: string) {
  return prisma.favorite.create({
    data: { userId, mangaSlug },
  });
}

export async function removeFavorite(userId: string, mangaSlug: string) {
  return prisma.favorite.delete({
    where: { userId_mangaSlug: { userId, mangaSlug } },
  });
}

export async function isFavorite(userId: string, mangaSlug: string) {
  const favorite = await prisma.favorite.findUnique({
    where: { userId_mangaSlug: { userId, mangaSlug } },
  });
  return !!favorite;
}

// ==================== XP FUNCTIONS ====================

// Helper: Recalculate level and levelXP from totalXP
// This ensures consistency when XP is manually added
async function recalculateLevelFromTotalXP(totalXP: number): Promise<{ level: number; levelXP: number }> {
  const levels = await prisma.levelConfig.findMany({ orderBy: { level: 'asc' } });

  if (levels.length === 0) {
    return { level: 1, levelXP: totalXP };
  }

  let currentLevel = 1;
  let remainingXP = totalXP;

  // Iterate through levels and "spend" XP to level up
  for (let i = 0; i < levels.length - 1; i++) {
    const nextLevelConfig = levels[i + 1];
    const xpNeededForNextLevel = nextLevelConfig.xpRequired;

    if (xpNeededForNextLevel > 0 && remainingXP >= xpNeededForNextLevel) {
      remainingXP -= xpNeededForNextLevel;
      currentLevel = nextLevelConfig.level;
    } else {
      break;
    }
  }

  return { level: currentLevel, levelXP: remainingXP };
}

export async function getOrCreateUserXP(userId: string) {
  // Use upsert to avoid race conditions where two requests try to create at the same time.
  // In production we occasionally see P2002 on userId during upsert (likely concurrent first-touch
  // requests). If that happens, safely fetch the row that won the race (or retry once).
  let userXP: (UserXP & { chaptersRead: any[]; dailyActions: any[] }) | null = null;

  try {
    userXP = await prisma.userXP.upsert({
      where: { userId },
      create: { userId },
      update: {}, // No updates needed, just fetch if exists
      include: {
        chaptersRead: true,
        dailyActions: true,
      },
    });
  } catch (error: unknown) {
    const known = error instanceof Prisma.PrismaClientKnownRequestError ? error : null;
    const target = (known?.meta as any)?.target;
    const isP2002 =
      known?.code === 'P2002' &&
      // meta.target is typically ['userId']
      Array.isArray(target) &&
      (target as unknown[]).includes('userId');

    if (!isP2002) throw error;

    // Another request likely created the row; fetch it.
    userXP = await prisma.userXP.findUnique({
      where: { userId },
      include: {
        chaptersRead: true,
        dailyActions: true,
      },
    });

    // If still not visible (rare, but possible under replication/transaction timing), retry once.
    if (!userXP) {
      userXP = await prisma.userXP.upsert({
        where: { userId },
        create: { userId },
        update: {},
        include: {
          chaptersRead: true,
          dailyActions: true,
        },
      });
    }
  }

  if (!userXP) {
    // Defensive: should never happen, but keeps callers from crashing.
    userXP = await prisma.userXP.upsert({
      where: { userId },
      create: { userId },
      update: {},
      include: {
        chaptersRead: true,
        dailyActions: true,
      },
    });
  }

  // Auto-fix: Recalculate level and levelXP if there's an inconsistency
  const { level: calculatedLevel, levelXP: calculatedLevelXP } = await recalculateLevelFromTotalXP(userXP.totalXP);

  if (userXP.currentLevel !== calculatedLevel || userXP.levelXP !== calculatedLevelXP) {
    // Fix the inconsistency
    userXP = await prisma.userXP.update({
      where: { userId },
      data: {
        currentLevel: calculatedLevel,
        levelXP: calculatedLevelXP,
      },
      include: {
        chaptersRead: true,
        dailyActions: true,
      },
    });
  }

  return userXP;
}

export async function updateUserXP(userId: string, data: Partial<{
  totalXP: number;
  levelXP: number;
  currentLevel: number;
  activeTimeMinutes: number;
  lastHeartbeat: Date | null;
  lastActiveTimeCredit: Date | null;
  accumulatedActiveSeconds: number;
  favoritedMangasXP: string[];
  commentedXP: string[];
}>) {
  return prisma.userXP.update({
    where: { userId },
    data,
  });
}

export async function addChapterRead(userId: string, chapterKey: string, xpAwarded: boolean = true) {
  const userXP = await getOrCreateUserXP(userId);

  // Use upsert to handle the case where the record already exists
  // This prevents P2002 unique constraint errors when users re-read chapters
  return prisma.chapterReadRecord.upsert({
    where: {
      userXPId_chapterKey: {
        userXPId: userXP.id,
        chapterKey,
      },
    },
    update: {
      // Update readAt timestamp and xpAwarded status if reading again
      readAt: new Date(),
      xpAwarded,
    },
    create: {
      userXPId: userXP.id,
      chapterKey,
      xpAwarded,
    },
  });
}

export async function getDailyXPAction(userId: string, actionType: 'FAVORITES' | 'COMMENTS') {
  const userXP = await getOrCreateUserXP(userId);

  return prisma.dailyXPAction.findUnique({
    where: {
      userXPId_actionType: {
        userXPId: userXP.id,
        actionType: actionType === 'FAVORITES' ? DailyActionType.FAVORITES : DailyActionType.COMMENTS,
      },
    },
  });
}

export async function updateDailyXPAction(userId: string, actionType: 'FAVORITES' | 'COMMENTS', date: string, count: number) {
  const userXP = await getOrCreateUserXP(userId);
  const type = actionType === 'FAVORITES' ? DailyActionType.FAVORITES : DailyActionType.COMMENTS;

  return prisma.dailyXPAction.upsert({
    where: {
      userXPId_actionType: {
        userXPId: userXP.id,
        actionType: type,
      },
    },
    update: { date, count },
    create: {
      userXPId: userXP.id,
      actionType: type,
      date,
      count,
    },
  });
}

// ==================== CONFIG FUNCTIONS ====================

export async function getLevelsConfig() {
  const [xpRewards, antiCheat, tiers, levels] = await Promise.all([
    prisma.xPRewardsConfig.findUnique({ where: { id: 'default' } }),
    prisma.antiCheatConfig.findUnique({ where: { id: 'default' } }),
    prisma.tier.findMany({ orderBy: { startLevel: 'asc' } }),
    prisma.levelConfig.findMany({ orderBy: { level: 'asc' } }),
  ]);

  return {
    xpRewards: xpRewards || {
      chapterRead: 15,
      activeTime30min: 50,
      addFavorite: 10,
      postComment: 20,
    },
    antiCheat: antiCheat || {
      chapterReadMinSeconds: 120,
      heartbeatIntervalSeconds: 60,
      inactivityTimeoutMinutes: 5,
      minTimeBetweenHeartbeatsSeconds: 55,
    },
    tiers: tiers.map(t => ({
      id: t.tierId,
      name: t.name,
      startLevel: t.startLevel,
      endLevel: t.endLevel,
      startXP: t.startXP,
      xpPerLevel: t.xpPerLevel,
      rewards: t.rewards,
      color: t.color,
      icon: t.icon,
    })),
    levels: levels.map(l => ({
      level: l.level,
      xpRequired: l.xpRequired,
      title: l.title,
    })),
  };
}

export async function getBadges() {
  const [badges, rarityColors] = await Promise.all([
    prisma.badge.findMany(),
    prisma.rarityColor.findMany(),
  ]);

  return {
    badges: badges.map(b => ({
      id: b.badgeId,
      name: b.name,
      description: b.description,
      icon: b.icon,
      condition: { type: b.conditionType, value: b.conditionValue },
      rarity: b.rarity,
    })),
    rarityColors: Object.fromEntries(rarityColors.map(r => [r.rarity, r.color])),
  };
}

// ==================== RATING FUNCTIONS ====================

export async function getMangaRating(mangaSlug: string) {
  const ratings = await prisma.mangaRating.aggregate({
    where: { mangaSlug },
    _sum: { rating: true },
    _count: true,
  });

  return {
    total: ratings._sum.rating || 0,
    count: ratings._count,
    average: ratings._count > 0 ? (ratings._sum.rating || 0) / ratings._count : 0,
  };
}

export async function setMangaRating(mangaSlug: string, userId: string, rating: number) {
  return prisma.mangaRating.upsert({
    where: { mangaSlug_userId: { mangaSlug, userId } },
    update: { rating },
    create: { mangaSlug, userId, rating },
  });
}

export async function getChapterRating(mangaSlug: string, chapterNumber: number) {
  const ratings = await prisma.chapterRating.aggregate({
    where: { mangaSlug, chapterNumber },
    _sum: { rating: true },
    _count: true,
  });

  return {
    total: ratings._sum.rating || 0,
    count: ratings._count,
    average: ratings._count > 0 ? (ratings._sum.rating || 0) / ratings._count : 0,
  };
}

export async function setChapterRating(mangaSlug: string, chapterNumber: number, userId: string, rating: number) {
  return prisma.chapterRating.upsert({
    where: {
      mangaSlug_chapterNumber_userId: {
        mangaSlug,
        chapterNumber,
        userId,
      },
    },
    update: { rating },
    create: { mangaSlug, chapterNumber, userId, rating },
  });
}

// ==================== REACTION FUNCTIONS ====================

export async function getChapterReactions(mangaSlug: string, chapterNumber: number) {
  return prisma.chapterReaction.findUnique({
    where: {
      mangaSlug_chapterNumber: {
        mangaSlug,
        chapterNumber,
      },
    },
  });
}

export async function updateChapterReaction(
  mangaSlug: string,
  chapterNumber: number,
  reactionType: 'upvote' | 'funny' | 'love' | 'surprised' | 'angry' | 'sad',
  increment: number
) {
  const data: Record<string, { increment: number }> = {};
  data[reactionType] = { increment };

  return prisma.chapterReaction.upsert({
    where: {
      mangaSlug_chapterNumber: {
        mangaSlug,
        chapterNumber,
      },
    },
    update: data,
    create: {
      mangaSlug,
      chapterNumber,
      [reactionType]: Math.max(0, increment),
    },
  });
}

// ==================== VIEW FUNCTIONS ====================

export async function incrementChapterView(mangaSlug: string, chapterNumber: number) {
  return prisma.chapterView.upsert({
    where: {
      mangaSlug_chapterNumber: {
        mangaSlug,
        chapterNumber,
      },
    },
    update: {
      count: { increment: 1 },
    },
    create: {
      mangaSlug,
      chapterNumber,
      count: 1,
    },
  });
}

export async function getChapterViews(mangaSlug: string) {
  const views = await prisma.chapterView.findMany({
    where: { mangaSlug },
  });

  const result: Record<number, number> = {};
  for (const v of views) {
    result[v.chapterNumber] = v.count;
  }
  return result;
}

// ==================== READING HISTORY FUNCTIONS ====================

export async function getReadingHistory(userId: string) {
  return prisma.readingHistory.findMany({
    where: { userId },
    include: {
      chapters: { orderBy: { readAt: 'desc' } },
    },
    orderBy: { lastReadAt: 'desc' },
  });
}

export async function updateReadingHistory(
  userId: string,
  mangaSlug: string,
  chapterNumber: number,
  data: {
    lastPage?: number;
    progress?: number;
    completed?: boolean;
  }
) {
  const history = await prisma.readingHistory.upsert({
    where: { userId_mangaSlug: { userId, mangaSlug } },
    update: { lastReadAt: new Date() },
    create: { userId, mangaSlug },
  });

  return prisma.readingHistoryChapter.upsert({
    where: {
      readingHistoryId_chapterNumber: {
        readingHistoryId: history.id,
        chapterNumber,
      },
    },
    update: {
      readAt: new Date(),
      ...data,
    },
    create: {
      readingHistoryId: history.id,
      chapterNumber,
      ...data,
    },
  });
}

// ==================== UI CONFIG FUNCTIONS ====================

export async function getSliders() {
  const sliders = await prisma.slider.findMany({
    include: {
      mangas: {
        include: { manga: true },
        orderBy: { order: 'asc' },
      },
    },
    orderBy: { order: 'asc' },
  });

  return {
    featuredSliders: sliders.map(s => ({
      id: s.id,
      mangaIds: s.mangas.map(m => m.mangaSlug),
      order: s.order,
    })),
  };
}

export async function getBanners() {
  const banners = await prisma.banner.findMany({
    orderBy: { order: 'asc' },
  });

  return { banners };
}

export async function getAppSettings(): Promise<Record<string, unknown>> {
  const settings = await prisma.appSettings.findUnique({
    where: { id: 'default' },
  });
  return (settings?.settings as Record<string, unknown>) || {};
}

export async function updateAppSettings(settings: object) {
  return prisma.appSettings.upsert({
    where: { id: 'default' },
    update: { settings },
    create: { id: 'default', settings },
  });
}
