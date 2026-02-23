/**
 * Migration Script: JSON Files to PostgreSQL (Prisma)
 *
 * This script migrates all data from JSON files to the PostgreSQL database.
 * Run with: npx tsx scripts/migrate-data.ts
 */

import { PrismaClient, UserRole, MangaType, MangaStatus, BadgeRarity, DailyActionType, ReactionType } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

const DATA_DIR = path.join(process.cwd(), 'backup-json');

// Helper to read JSON files
function readJSON<T>(filename: string): T {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.log(`  [SKIP] ${filename} does not exist`);
    return {} as T;
  }
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

// ==================== MIGRATION FUNCTIONS ====================

async function migrateUsers() {
  console.log('\n[1/10] Migrating users...');

  interface UserJSON {
    id: string;
    username: string;
    email: string;
    password: string;
    avatar?: string;
    role: 'user' | 'admin';
    createdAt: string;
    updatedAt: string;
  }

  const users = readJSON<UserJSON[]>('users.json');
  if (!Array.isArray(users)) {
    console.log('  [SKIP] No users to migrate');
    return;
  }

  let count = 0;
  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {},
      create: {
        id: user.id,
        username: user.username,
        email: user.email,
        password: user.password,
        avatar: user.avatar || null,
        role: user.role === 'admin' ? UserRole.ADMIN : UserRole.USER,
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.updatedAt),
      },
    });
    count++;
  }

  console.log(`  [OK] Migrated ${count} users`);
}

async function migrateUserXP() {
  console.log('\n[2/10] Migrating user XP data...');

  interface ChapterReadRecordJSON {
    chapterKey: string;
    readAt: string;
    xpAwarded: boolean;
  }

  interface DailyXPActionJSON {
    date: string;
    count: number;
  }

  interface UserXPDataJSON {
    odysId: string;
    totalXP: number;
    currentLevel: number;
    chaptersRead: ChapterReadRecordJSON[];
    activeTimeMinutes: number;
    lastHeartbeat: string | null;
    lastActiveTimeCredit: string | null;
    accumulatedActiveSeconds: number;
    favoritedMangasXP?: string[];
    commentedXP?: string[];
    dailyFavorites?: DailyXPActionJSON;
    dailyComments?: DailyXPActionJSON;
    createdAt: string;
    updatedAt: string;
  }

  const xpData = readJSON<Record<string, UserXPDataJSON>>('user-xp.json');

  let count = 0;
  for (const [userId, data] of Object.entries(xpData)) {
    // Create UserXP record
    const userXP = await prisma.userXP.upsert({
      where: { userId },
      update: {
        totalXP: data.totalXP,
        currentLevel: data.currentLevel,
        activeTimeMinutes: data.activeTimeMinutes,
        lastHeartbeat: data.lastHeartbeat ? new Date(data.lastHeartbeat) : null,
        lastActiveTimeCredit: data.lastActiveTimeCredit ? new Date(data.lastActiveTimeCredit) : null,
        accumulatedActiveSeconds: data.accumulatedActiveSeconds || 0,
        favoritedMangasXP: data.favoritedMangasXP || [],
        commentedXP: data.commentedXP || [],
        updatedAt: new Date(data.updatedAt),
      },
      create: {
        userId,
        totalXP: data.totalXP,
        currentLevel: data.currentLevel,
        activeTimeMinutes: data.activeTimeMinutes,
        lastHeartbeat: data.lastHeartbeat ? new Date(data.lastHeartbeat) : null,
        lastActiveTimeCredit: data.lastActiveTimeCredit ? new Date(data.lastActiveTimeCredit) : null,
        accumulatedActiveSeconds: data.accumulatedActiveSeconds || 0,
        favoritedMangasXP: data.favoritedMangasXP || [],
        commentedXP: data.commentedXP || [],
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt),
      },
    });

    // Create ChapterReadRecords
    if (data.chaptersRead && data.chaptersRead.length > 0) {
      for (const record of data.chaptersRead) {
        await prisma.chapterReadRecord.upsert({
          where: {
            userXPId_chapterKey: {
              userXPId: userXP.id,
              chapterKey: record.chapterKey,
            },
          },
          update: {},
          create: {
            userXPId: userXP.id,
            chapterKey: record.chapterKey,
            readAt: new Date(record.readAt),
            xpAwarded: record.xpAwarded,
          },
        });
      }
    }

    // Create DailyXPActions
    if (data.dailyFavorites) {
      await prisma.dailyXPAction.upsert({
        where: {
          userXPId_actionType: {
            userXPId: userXP.id,
            actionType: DailyActionType.FAVORITES,
          },
        },
        update: {
          date: data.dailyFavorites.date,
          count: data.dailyFavorites.count,
        },
        create: {
          userXPId: userXP.id,
          date: data.dailyFavorites.date,
          count: data.dailyFavorites.count,
          actionType: DailyActionType.FAVORITES,
        },
      });
    }

    if (data.dailyComments) {
      await prisma.dailyXPAction.upsert({
        where: {
          userXPId_actionType: {
            userXPId: userXP.id,
            actionType: DailyActionType.COMMENTS,
          },
        },
        update: {
          date: data.dailyComments.date,
          count: data.dailyComments.count,
        },
        create: {
          userXPId: userXP.id,
          date: data.dailyComments.date,
          count: data.dailyComments.count,
          actionType: DailyActionType.COMMENTS,
        },
      });
    }

    count++;
  }

  console.log(`  [OK] Migrated ${count} user XP records`);
}

async function migrateFavorites() {
  console.log('\n[3/10] Migrating favorites...');

  const favorites = readJSON<Record<string, string[]>>('favorites.json');

  let count = 0;
  for (const [userId, mangaSlugs] of Object.entries(favorites)) {
    for (const mangaSlug of mangaSlugs) {
      try {
        await prisma.favorite.upsert({
          where: {
            userId_mangaSlug: { userId, mangaSlug },
          },
          update: {},
          create: { userId, mangaSlug },
        });
        count++;
      } catch (e) {
        // Skip if manga doesn't exist
        console.log(`  [WARN] Skipping favorite: manga ${mangaSlug} not found`);
      }
    }
  }

  console.log(`  [OK] Migrated ${count} favorites`);
}

async function migrateMangas() {
  console.log('\n[4/10] Migrating mangas...');

  interface ChapterImageJSON {
    order?: number;
    url?: string;
  }

  interface ChapterJSON {
    number: number;
    title: string;
    releaseDate: string;
    images: (string | ChapterImageJSON)[];
    thumbnail?: string;
    views?: number;
  }

  interface MangaJSON {
    id: string;
    slug: string;
    title: string;
    description: string;
    cover: string;
    banner?: string;
    type: 'manga' | 'webtoon';
    status: 'ongoing' | 'completed' | 'hiatus';
    author: string;
    artist: string;
    genres: string[];
    chapters: ChapterJSON[];
    views: number;
    createdAt: string;
    updatedAt: string;
    pinned?: boolean;
    naverSourceUrl?: string;
    themeColor?: string;
  }

  const mangas = readJSON<MangaJSON[]>('manga.json');
  if (!Array.isArray(mangas)) {
    console.log('  [SKIP] No mangas to migrate');
    return;
  }

  let mangaCount = 0;
  let chapterCount = 0;

  for (const manga of mangas) {
    // Create manga
    const createdManga = await prisma.manga.upsert({
      where: { slug: manga.slug },
      update: {
        title: manga.title,
        description: manga.description,
        cover: manga.cover,
        banner: manga.banner || null,
        type: manga.type === 'manga' ? MangaType.manga : MangaType.webtoon,
        status: manga.status === 'ongoing' ? MangaStatus.ongoing : manga.status === 'completed' ? MangaStatus.completed : MangaStatus.hiatus,
        author: manga.author,
        artist: manga.artist,
        genres: manga.genres,
        views: manga.views,
        pinned: manga.pinned || false,
        naverSourceUrl: manga.naverSourceUrl || null,
        themeColor: manga.themeColor || null,
        updatedAt: new Date(manga.updatedAt),
      },
      create: {
        id: manga.id,
        slug: manga.slug,
        title: manga.title,
        description: manga.description,
        cover: manga.cover,
        banner: manga.banner || null,
        type: manga.type === 'manga' ? MangaType.manga : MangaType.webtoon,
        status: manga.status === 'ongoing' ? MangaStatus.ongoing : manga.status === 'completed' ? MangaStatus.completed : MangaStatus.hiatus,
        author: manga.author,
        artist: manga.artist,
        genres: manga.genres,
        views: manga.views,
        pinned: manga.pinned || false,
        naverSourceUrl: manga.naverSourceUrl || null,
        themeColor: manga.themeColor || null,
        createdAt: new Date(manga.createdAt),
        updatedAt: new Date(manga.updatedAt),
      },
    });
    mangaCount++;

    // Create chapters
    for (const chapter of manga.chapters) {
      const createdChapter = await prisma.chapter.upsert({
        where: {
          mangaId_number: {
            mangaId: createdManga.id,
            number: chapter.number,
          },
        },
        update: {
          title: chapter.title,
          releaseDate: new Date(chapter.releaseDate),
          thumbnail: chapter.thumbnail || null,
          views: chapter.views || 0,
        },
        create: {
          mangaId: createdManga.id,
          number: chapter.number,
          title: chapter.title,
          releaseDate: new Date(chapter.releaseDate),
          thumbnail: chapter.thumbnail || null,
          views: chapter.views || 0,
        },
      });
      chapterCount++;

      // Create chapter images
      for (let i = 0; i < chapter.images.length; i++) {
        const img = chapter.images[i];
        let order: number;
        let url: string;

        if (typeof img === 'string') {
          order = i + 1;
          url = img;
        } else {
          order = img.order || i + 1;
          url = img.url || '';
        }

        if (url) {
          await prisma.chapterImage.upsert({
            where: {
              chapterId_order: {
                chapterId: createdChapter.id,
                order,
              },
            },
            update: { url },
            create: {
              chapterId: createdChapter.id,
              order,
              url,
            },
          });
        }
      }
    }
  }

  console.log(`  [OK] Migrated ${mangaCount} mangas with ${chapterCount} chapters`);
}

async function migrateComments() {
  console.log('\n[5/10] Migrating comments...');

  interface CommentJSON {
    id: string;
    userId: string;
    mangaSlug: string;
    chapterNumber?: number;
    content: string;
    parentId?: string;
    likes?: string[];
    createdAt: string;
    updatedAt: string;
  }

  const comments = readJSON<CommentJSON[]>('comments.json');
  if (!Array.isArray(comments)) {
    console.log('  [SKIP] No comments to migrate');
    return;
  }

  let count = 0;
  let likesCount = 0;

  // First pass: create all comments without parentId
  for (const comment of comments) {
    try {
      await prisma.comment.upsert({
        where: { id: comment.id },
        update: {},
        create: {
          id: comment.id,
          userId: comment.userId,
          mangaSlug: comment.mangaSlug,
          chapterNumber: comment.chapterNumber || null,
          content: comment.content,
          parentId: null, // Will update in second pass
          createdAt: new Date(comment.createdAt),
          updatedAt: new Date(comment.updatedAt),
        },
      });
      count++;
    } catch (e) {
      console.log(`  [WARN] Skipping comment ${comment.id}: ${e}`);
    }
  }

  // Second pass: update parentIds
  for (const comment of comments) {
    if (comment.parentId) {
      try {
        await prisma.comment.update({
          where: { id: comment.id },
          data: { parentId: comment.parentId },
        });
      } catch (e) {
        // Parent might not exist
      }
    }

    // Create likes
    if (comment.likes && comment.likes.length > 0) {
      for (const likeUserId of comment.likes) {
        try {
          await prisma.commentLike.upsert({
            where: {
              commentId_userId: {
                commentId: comment.id,
                userId: likeUserId,
              },
            },
            update: {},
            create: {
              commentId: comment.id,
              userId: likeUserId,
            },
          });
          likesCount++;
        } catch (e) {
          // Skip if user doesn't exist
        }
      }
    }
  }

  console.log(`  [OK] Migrated ${count} comments with ${likesCount} likes`);
}

async function migrateRatings() {
  console.log('\n[6/10] Migrating ratings...');

  // Manga ratings (aggregated - we'll store as a single admin rating for now)
  interface MangaRatingJSON {
    total: number;
    count: number;
    average: number;
  }

  const mangaRatings = readJSON<Record<string, MangaRatingJSON>>('manga-ratings.json');
  console.log(`  [INFO] Found ${Object.keys(mangaRatings).length} manga ratings (aggregated data)`);

  // Chapter ratings
  interface ChapterRatingJSON {
    total: number;
    count: number;
    average: number;
  }

  const chapterRatings = readJSON<Record<string, Record<string, ChapterRatingJSON>>>('ratings.json');
  console.log(`  [INFO] Found ${Object.keys(chapterRatings).length} chapter rating entries (aggregated data)`);

  console.log(`  [OK] Ratings data noted (aggregated format - individual ratings not available)`);
}

async function migrateReactions() {
  console.log('\n[7/10] Migrating reactions...');

  interface ReactionJSON {
    mangaSlug: string;
    chapterNumber: number;
    reactions: {
      upvote: number;
      funny: number;
      love: number;
      surprised: number;
      angry: number;
      sad: number;
    };
  }

  const reactions = readJSON<Record<string, ReactionJSON>>('reactions.json');

  let count = 0;
  for (const [, data] of Object.entries(reactions)) {
    // Check if manga exists
    const manga = await prisma.manga.findUnique({
      where: { slug: data.mangaSlug },
    });

    if (!manga) {
      console.log(`  [WARN] Skipping reaction: manga ${data.mangaSlug} not found`);
      continue;
    }

    await prisma.chapterReaction.upsert({
      where: {
        mangaSlug_chapterNumber: {
          mangaSlug: data.mangaSlug,
          chapterNumber: data.chapterNumber,
        },
      },
      update: {
        upvote: data.reactions.upvote,
        funny: data.reactions.funny,
        love: data.reactions.love,
        surprised: data.reactions.surprised,
        angry: data.reactions.angry,
        sad: data.reactions.sad,
      },
      create: {
        mangaSlug: data.mangaSlug,
        chapterNumber: data.chapterNumber,
        upvote: data.reactions.upvote,
        funny: data.reactions.funny,
        love: data.reactions.love,
        surprised: data.reactions.surprised,
        angry: data.reactions.angry,
        sad: data.reactions.sad,
      },
    });
    count++;
  }

  console.log(`  [OK] Migrated ${count} chapter reactions`);
}

async function migrateViews() {
  console.log('\n[8/10] Migrating views...');

  const views = readJSON<Record<string, Record<string, number>>>('views.json');

  let count = 0;
  for (const [mangaSlug, chapters] of Object.entries(views)) {
    // Check if manga exists
    const manga = await prisma.manga.findUnique({
      where: { slug: mangaSlug },
    });

    if (!manga) {
      continue;
    }

    for (const [chapterNum, viewCount] of Object.entries(chapters)) {
      await prisma.chapterView.upsert({
        where: {
          mangaSlug_chapterNumber: {
            mangaSlug,
            chapterNumber: parseInt(chapterNum),
          },
        },
        update: { count: viewCount },
        create: {
          mangaSlug,
          chapterNumber: parseInt(chapterNum),
          count: viewCount,
        },
      });
      count++;
    }
  }

  console.log(`  [OK] Migrated ${count} chapter views`);
}

async function migrateReadingHistory() {
  console.log('\n[9/10] Migrating reading history...');

  interface ReadingHistoryChapterJSON {
    chapterNumber: number;
    readAt: string;
    lastPage: number;
    progress: number;
    completed: boolean;
  }

  interface ReadingHistoryEntryJSON {
    mangaSlug: string;
    chapters: ReadingHistoryChapterJSON[];
    lastReadAt: string;
  }

  const history = readJSON<Record<string, Record<string, ReadingHistoryEntryJSON>>>('reading-history.json');

  let historyCount = 0;
  let chapterCount = 0;

  for (const [userId, mangas] of Object.entries(history)) {
    for (const [, data] of Object.entries(mangas)) {
      const readingHistory = await prisma.readingHistory.upsert({
        where: {
          userId_mangaSlug: {
            userId,
            mangaSlug: data.mangaSlug,
          },
        },
        update: {
          lastReadAt: new Date(data.lastReadAt),
        },
        create: {
          userId,
          mangaSlug: data.mangaSlug,
          lastReadAt: new Date(data.lastReadAt),
        },
      });
      historyCount++;

      for (const chapter of data.chapters) {
        await prisma.readingHistoryChapter.upsert({
          where: {
            readingHistoryId_chapterNumber: {
              readingHistoryId: readingHistory.id,
              chapterNumber: chapter.chapterNumber,
            },
          },
          update: {
            readAt: new Date(chapter.readAt),
            lastPage: chapter.lastPage,
            progress: chapter.progress,
            completed: chapter.completed,
          },
          create: {
            readingHistoryId: readingHistory.id,
            chapterNumber: chapter.chapterNumber,
            readAt: new Date(chapter.readAt),
            lastPage: chapter.lastPage,
            progress: chapter.progress,
            completed: chapter.completed,
          },
        });
        chapterCount++;
      }
    }
  }

  console.log(`  [OK] Migrated ${historyCount} reading histories with ${chapterCount} chapters`);
}

async function migrateConfigs() {
  console.log('\n[10/10] Migrating configuration data...');

  // Levels config
  interface TierJSON {
    id: string;
    name: string;
    startLevel: number;
    endLevel: number;
    startXP: number;
    xpPerLevel: number;
    rewards: string[];
    color: string;
    icon: string;
  }

  interface LevelJSON {
    level: number;
    xpRequired: number;
    title: string;
    tier?: string;
  }

  interface LevelsConfigJSON {
    xpRewards: {
      chapterRead: number;
      activeTime30min: number;
      addFavorite: number;
      postComment: number;
    };
    antiCheat: {
      chapterReadMinSeconds: number;
      heartbeatIntervalSeconds: number;
      inactivityTimeoutMinutes: number;
      minTimeBetweenHeartbeatsSeconds: number;
    };
    tiers: TierJSON[];
    levels: LevelJSON[];
  }

  const levelsConfig = readJSON<LevelsConfigJSON>('levels-config.json');

  // XP Rewards
  if (levelsConfig.xpRewards) {
    await prisma.xPRewardsConfig.upsert({
      where: { id: 'default' },
      update: levelsConfig.xpRewards,
      create: {
        id: 'default',
        ...levelsConfig.xpRewards,
      },
    });
    console.log('  [OK] Migrated XP rewards config');
  }

  // Anti-cheat
  if (levelsConfig.antiCheat) {
    await prisma.antiCheatConfig.upsert({
      where: { id: 'default' },
      update: levelsConfig.antiCheat,
      create: {
        id: 'default',
        ...levelsConfig.antiCheat,
      },
    });
    console.log('  [OK] Migrated anti-cheat config');
  }

  // Tiers
  if (levelsConfig.tiers) {
    for (const tier of levelsConfig.tiers) {
      await prisma.tier.upsert({
        where: { tierId: tier.id },
        update: {
          name: tier.name,
          startLevel: tier.startLevel,
          endLevel: tier.endLevel,
          startXP: tier.startXP,
          xpPerLevel: tier.xpPerLevel,
          rewards: tier.rewards,
          color: tier.color,
          icon: tier.icon,
        },
        create: {
          tierId: tier.id,
          name: tier.name,
          startLevel: tier.startLevel,
          endLevel: tier.endLevel,
          startXP: tier.startXP,
          xpPerLevel: tier.xpPerLevel,
          rewards: tier.rewards,
          color: tier.color,
          icon: tier.icon,
        },
      });
    }
    console.log(`  [OK] Migrated ${levelsConfig.tiers.length} tiers`);
  }

  // Levels
  if (levelsConfig.levels) {
    for (const level of levelsConfig.levels) {
      const tier = level.tier ? await prisma.tier.findUnique({ where: { tierId: level.tier } }) : null;

      await prisma.levelConfig.upsert({
        where: { level: level.level },
        update: {
          xpRequired: level.xpRequired,
          title: level.title,
          tierId: tier?.id || null,
        },
        create: {
          level: level.level,
          xpRequired: level.xpRequired,
          title: level.title,
          tierId: tier?.id || null,
        },
      });
    }
    console.log(`  [OK] Migrated ${levelsConfig.levels.length} levels`);
  }

  // Badges
  interface BadgeJSON {
    id: string;
    name: string;
    description: string;
    icon: string;
    condition: { type: string; value: string | number };
    rarity: string;
  }

  interface BadgesConfigJSON {
    badges: BadgeJSON[];
    rarityColors: Record<string, string>;
  }

  const badgesConfig = readJSON<BadgesConfigJSON>('badges-config.json');

  if (badgesConfig.badges) {
    for (const badge of badgesConfig.badges) {
      await prisma.badge.upsert({
        where: { badgeId: badge.id },
        update: {
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          conditionType: badge.condition.type,
          conditionValue: String(badge.condition.value),
          rarity: badge.rarity as BadgeRarity,
        },
        create: {
          badgeId: badge.id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          conditionType: badge.condition.type,
          conditionValue: String(badge.condition.value),
          rarity: badge.rarity as BadgeRarity,
        },
      });
    }
    console.log(`  [OK] Migrated ${badgesConfig.badges.length} badges`);
  }

  if (badgesConfig.rarityColors) {
    for (const [rarity, color] of Object.entries(badgesConfig.rarityColors)) {
      await prisma.rarityColor.upsert({
        where: { rarity: rarity as BadgeRarity },
        update: { color },
        create: { rarity: rarity as BadgeRarity, color },
      });
    }
    console.log(`  [OK] Migrated ${Object.keys(badgesConfig.rarityColors).length} rarity colors`);
  }

  // Sliders
  interface SliderJSON {
    id: string;
    mangaIds: string[];
    order: number;
  }

  interface SlidersConfigJSON {
    featuredSliders: SliderJSON[];
  }

  const slidersConfig = readJSON<SlidersConfigJSON>('sliders.json');

  if (slidersConfig.featuredSliders) {
    for (const slider of slidersConfig.featuredSliders) {
      const createdSlider = await prisma.slider.upsert({
        where: { id: slider.id },
        update: { order: slider.order },
        create: { id: slider.id, order: slider.order },
      });

      for (let i = 0; i < slider.mangaIds.length; i++) {
        const mangaSlug = slider.mangaIds[i];
        try {
          await prisma.sliderManga.upsert({
            where: {
              sliderId_mangaSlug: {
                sliderId: createdSlider.id,
                mangaSlug,
              },
            },
            update: { order: i },
            create: {
              sliderId: createdSlider.id,
              mangaSlug,
              order: i,
            },
          });
        } catch (e) {
          // Skip if manga doesn't exist
        }
      }
    }
    console.log(`  [OK] Migrated ${slidersConfig.featuredSliders.length} sliders`);
  }

  // Banners
  interface BannerJSON {
    id: string;
    imageUrl: string;
    link: string;
    title: string;
    subtitle: string;
    category: string;
  }

  interface BannersConfigJSON {
    banners: BannerJSON[];
  }

  const bannersConfig = readJSON<BannersConfigJSON>('banners.json');

  if (bannersConfig.banners) {
    for (let i = 0; i < bannersConfig.banners.length; i++) {
      const banner = bannersConfig.banners[i];
      await prisma.banner.upsert({
        where: { id: banner.id },
        update: {
          imageUrl: banner.imageUrl,
          link: banner.link,
          title: banner.title,
          subtitle: banner.subtitle,
          category: banner.category,
          order: i,
        },
        create: {
          id: banner.id,
          imageUrl: banner.imageUrl,
          link: banner.link,
          title: banner.title,
          subtitle: banner.subtitle,
          category: banner.category,
          order: i,
        },
      });
    }
    console.log(`  [OK] Migrated ${bannersConfig.banners.length} banners`);
  }

  // App Settings (as JSON blob)
  try {
    const settings = readJSON<object>('settings.json');
    if (Object.keys(settings).length > 0) {
      await prisma.appSettings.upsert({
        where: { id: 'default' },
        update: { settings },
        create: { id: 'default', settings },
      });
      console.log('  [OK] Migrated app settings');
    }
  } catch (e) {
    console.log('  [SKIP] No settings to migrate');
  }
}

// ==================== MAIN ====================

async function main() {
  console.log('========================================');
  console.log('  Rimu Scans - Data Migration Script');
  console.log('  JSON -> PostgreSQL (Prisma)');
  console.log('========================================');

  try {
    // Order matters for foreign key constraints!
    await migrateUsers();
    await migrateMangas(); // Must come before favorites, comments, etc.
    await migrateUserXP();
    await migrateFavorites();
    await migrateComments();
    await migrateRatings();
    await migrateReactions();
    await migrateViews();
    await migrateReadingHistory();
    await migrateConfigs();

    console.log('\n========================================');
    console.log('  Migration completed successfully!');
    console.log('========================================\n');
  } catch (error) {
    console.error('\n[ERROR] Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();
