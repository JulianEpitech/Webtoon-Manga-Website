import { PrismaClient, UserRole, MangaType, MangaStatus, ChapterStatus, DailyActionType, BadgeRarity } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

// Helper to read JSON files
function readBackupFile(filename) {
  const filePath = path.join(__dirname, '..', 'backup-json', filename);
  if (!fs.existsSync(filePath)) {
    console.log(`  [SKIP] ${filename} not found`);
    return null;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

async function main() {
  console.log('========================================');
  console.log('  Rimu Scans - Restore from Backup');
  console.log('========================================\n');

  try {
    // ==================== STEP 1: SEED CONFIG ====================
    console.log('[1/10] Seeding tiers...');
    const TIERS = [
      { tierId: 'bronze', name: 'Bronze', startLevel: 1, endLevel: 20, startXP: 0, xpPerLevel: 100, rewards: ['Badge Bronze', 'Titre Debutant'], color: '#CD7F32', icon: '🥉' },
      { tierId: 'silver', name: 'Argent', startLevel: 21, endLevel: 40, startXP: 2000, xpPerLevel: 200, rewards: ['Badge Argent', 'Titre Intermediaire'], color: '#C0C0C0', icon: '🥈' },
      { tierId: 'gold', name: 'Or', startLevel: 41, endLevel: 60, startXP: 6000, xpPerLevel: 350, rewards: ['Badge Or', 'Titre Expert'], color: '#FFD700', icon: '🥇' },
      { tierId: 'platinum', name: 'Platine', startLevel: 61, endLevel: 80, startXP: 13000, xpPerLevel: 500, rewards: ['Badge Platine', 'Titre Master'], color: '#E5E4E2', icon: '💎' },
      { tierId: 'diamond', name: 'Diamant', startLevel: 81, endLevel: 100, startXP: 23000, xpPerLevel: 750, rewards: ['Badge Diamant', 'Titre Legende'], color: '#B9F2FF', icon: '👑' },
    ];
    for (const tier of TIERS) {
      await prisma.tier.upsert({
        where: { tierId: tier.tierId },
        update: tier,
        create: tier,
      });
    }
    console.log(`  [OK] Created ${TIERS.length} tiers`);

    // ==================== STEP 2: SEED LEVELS ====================
    console.log('\n[2/10] Seeding levels...');
    const levels = [];
    const titles = ['Debutant', 'Novice', 'Apprenti', 'Lecteur', 'Amateur', 'Passionne', 'Expert', 'Veteran', 'Master', 'Grand Master', 'Champion', 'Legende', 'Mythique', 'Immortel', 'Divin', 'Transcendant', 'Celeste', 'Cosmique', 'Ultime', 'Supreme'];
    for (let i = 1; i <= 100; i++) {
      let xpRequired;
      if (i <= 20) xpRequired = i * 100;
      else if (i <= 40) xpRequired = 2000 + (i - 20) * 200;
      else if (i <= 60) xpRequired = 6000 + (i - 40) * 350;
      else if (i <= 80) xpRequired = 13000 + (i - 60) * 500;
      else xpRequired = 23000 + (i - 80) * 750;
      const titleIndex = Math.min(Math.floor((i - 1) / 5), titles.length - 1);
      levels.push({ level: i, xpRequired, title: titles[titleIndex] });
    }
    for (const level of levels) {
      await prisma.levelConfig.upsert({
        where: { level: level.level },
        update: level,
        create: level,
      });
    }
    console.log(`  [OK] Created ${levels.length} levels`);

    // ==================== STEP 3: SEED XP CONFIG ====================
    console.log('\n[3/10] Seeding XP config...');
    await prisma.xPRewardsConfig.upsert({
      where: { id: 'default' },
      update: { chapterRead: 15, activeTime30min: 50, addFavorite: 10, postComment: 20 },
      create: { id: 'default', chapterRead: 15, activeTime30min: 50, addFavorite: 10, postComment: 20 },
    });
    await prisma.antiCheatConfig.upsert({
      where: { id: 'default' },
      update: { chapterReadMinSeconds: 120, heartbeatIntervalSeconds: 60, inactivityTimeoutMinutes: 5, minTimeBetweenHeartbeatsSeconds: 55 },
      create: { id: 'default', chapterReadMinSeconds: 120, heartbeatIntervalSeconds: 60, inactivityTimeoutMinutes: 5, minTimeBetweenHeartbeatsSeconds: 55 },
    });
    console.log('  [OK] Created XP config');

    // ==================== STEP 4: SEED BADGES ====================
    console.log('\n[4/10] Seeding badges...');
    const BADGES = [
      { badgeId: 'first-chapter', name: 'Premier Pas', description: 'Lire votre premier chapitre', icon: '📖', conditionType: 'chapters_read', conditionValue: '1', rarity: BadgeRarity.common },
      { badgeId: 'chapitre-10', name: 'Lecteur Assidu', description: 'Lire 10 chapitres', icon: '📚', conditionType: 'chapters_read', conditionValue: '10', rarity: BadgeRarity.common },
      { badgeId: 'chapitre-50', name: 'Devoreur de Pages', description: 'Lire 50 chapitres', icon: '📕', conditionType: 'chapters_read', conditionValue: '50', rarity: BadgeRarity.uncommon },
      { badgeId: 'chapitre-100', name: 'Bibliothecaire', description: 'Lire 100 chapitres', icon: '📗', conditionType: 'chapters_read', conditionValue: '100', rarity: BadgeRarity.uncommon },
      { badgeId: 'chapitre-250', name: 'Erudit', description: 'Lire 250 chapitres', icon: '📘', conditionType: 'chapters_read', conditionValue: '250', rarity: BadgeRarity.rare },
      { badgeId: 'chapitre-500', name: 'Sage', description: 'Lire 500 chapitres', icon: '📙', conditionType: 'chapters_read', conditionValue: '500', rarity: BadgeRarity.rare },
      { badgeId: 'chapitre-1000', name: 'Grand Sage', description: 'Lire 1000 chapitres', icon: '🏆', conditionType: 'chapters_read', conditionValue: '1000', rarity: BadgeRarity.epic },
      { badgeId: 'ultra-lecteur', name: 'Ultra Lecteur', description: 'Lire 2000 chapitres', icon: '⚡', conditionType: 'chapters_read', conditionValue: '2000', rarity: BadgeRarity.legendary },
      { badgeId: 'dieu-lecture', name: 'Dieu de la Lecture', description: 'Lire 5000 chapitres', icon: '🌟', conditionType: 'chapters_read', conditionValue: '5000', rarity: BadgeRarity.mythic },
      { badgeId: 'titan-lecture', name: 'Titan des Mangas', description: 'Lire 10000 chapitres', icon: '🔥', conditionType: 'chapters_read', conditionValue: '10000', rarity: BadgeRarity.mythic },
      { badgeId: 'niveau-5', name: 'Apprenti', description: 'Atteindre le niveau 5', icon: '⭐', conditionType: 'level', conditionValue: '5', rarity: BadgeRarity.common },
      { badgeId: 'niveau-10', name: 'Intermediaire', description: 'Atteindre le niveau 10', icon: '⭐⭐', conditionType: 'level', conditionValue: '10', rarity: BadgeRarity.common },
      { badgeId: 'niveau-20', name: 'Confirme', description: 'Atteindre le niveau 20', icon: '🌟', conditionType: 'level', conditionValue: '20', rarity: BadgeRarity.uncommon },
      { badgeId: 'niveau-30', name: 'Expert', description: 'Atteindre le niveau 30', icon: '🌟🌟', conditionType: 'level', conditionValue: '30', rarity: BadgeRarity.uncommon },
      { badgeId: 'niveau-50', name: 'Veteran', description: 'Atteindre le niveau 50', icon: '💫', conditionType: 'level', conditionValue: '50', rarity: BadgeRarity.rare },
      { badgeId: 'niveau-75', name: 'Master', description: 'Atteindre le niveau 75', icon: '✨', conditionType: 'level', conditionValue: '75', rarity: BadgeRarity.epic },
      { badgeId: 'niveau-100', name: 'Grand Master', description: 'Atteindre le niveau 100', icon: '👑', conditionType: 'level', conditionValue: '100', rarity: BadgeRarity.legendary },
      { badgeId: 'xp-1000', name: 'Collectionneur XP', description: 'Accumuler 1000 XP', icon: '💰', conditionType: 'total_xp', conditionValue: '1000', rarity: BadgeRarity.common },
      { badgeId: 'xp-5000', name: 'Tresorier', description: 'Accumuler 5000 XP', icon: '💎', conditionType: 'total_xp', conditionValue: '5000', rarity: BadgeRarity.uncommon },
      { badgeId: 'xp-10000', name: 'Riche', description: 'Accumuler 10000 XP', icon: '🏅', conditionType: 'total_xp', conditionValue: '10000', rarity: BadgeRarity.uncommon },
      { badgeId: 'xp-25000', name: 'Fortuné', description: 'Accumuler 25000 XP', icon: '🎖️', conditionType: 'total_xp', conditionValue: '25000', rarity: BadgeRarity.rare },
      { badgeId: 'xp-50000', name: 'Millionnaire', description: 'Accumuler 50000 XP', icon: '🏆', conditionType: 'total_xp', conditionValue: '50000', rarity: BadgeRarity.rare },
      { badgeId: 'xp-100000', name: 'Magnat', description: 'Accumuler 100000 XP', icon: '💠', conditionType: 'total_xp', conditionValue: '100000', rarity: BadgeRarity.epic },
      { badgeId: 'xp-250000', name: 'Titan XP', description: 'Accumuler 250000 XP', icon: '🌠', conditionType: 'total_xp', conditionValue: '250000', rarity: BadgeRarity.epic },
      { badgeId: 'xp-500000', name: 'Collecteur Diamant', description: 'Accumuler 500000 XP', icon: '💠', conditionType: 'total_xp', conditionValue: '500000', rarity: BadgeRarity.legendary },
      { badgeId: 'xp-1000000', name: 'Millionnaire XP', description: 'Accumuler 1000000 XP', icon: '💎', conditionType: 'total_xp', conditionValue: '1000000', rarity: BadgeRarity.mythic },
      { badgeId: 'xp-5000000', name: 'Empereur XP', description: 'Accumuler 5000000 XP', icon: '👑', conditionType: 'total_xp', conditionValue: '5000000', rarity: BadgeRarity.mythic },
      { badgeId: 'temps-1h', name: 'Curieux', description: 'Passer 1 heure sur le site', icon: '⏰', conditionType: 'active_time', conditionValue: '60', rarity: BadgeRarity.common },
      { badgeId: 'temps-5h', name: 'Regulier', description: 'Passer 5 heures sur le site', icon: '⏱️', conditionType: 'active_time', conditionValue: '300', rarity: BadgeRarity.common },
      { badgeId: 'temps-10h', name: 'Fidele', description: 'Passer 10 heures sur le site', icon: '🕐', conditionType: 'active_time', conditionValue: '600', rarity: BadgeRarity.uncommon },
      { badgeId: 'temps-24h', name: 'Accro', description: 'Passer 24 heures sur le site', icon: '🕑', conditionType: 'active_time', conditionValue: '1440', rarity: BadgeRarity.uncommon },
      { badgeId: 'temps-48h', name: 'Fan Inconditionnel', description: 'Passer 48 heures sur le site', icon: '🕒', conditionType: 'active_time', conditionValue: '2880', rarity: BadgeRarity.rare },
      { badgeId: 'temps-100h', name: 'Adepte', description: 'Passer 100 heures sur le site', icon: '🕓', conditionType: 'active_time', conditionValue: '6000', rarity: BadgeRarity.rare },
      { badgeId: 'temps-250h', name: 'Devot', description: 'Passer 250 heures sur le site', icon: '🕔', conditionType: 'active_time', conditionValue: '15000', rarity: BadgeRarity.epic },
      { badgeId: 'temps-500h', name: 'Marathonien', description: 'Passer 500 heures sur le site', icon: '🏃', conditionType: 'active_time', conditionValue: '30000', rarity: BadgeRarity.legendary },
      { badgeId: 'temps-1000h', name: 'Immortel', description: 'Passer 1000 heures sur le site', icon: '♾️', conditionType: 'active_time', conditionValue: '60000', rarity: BadgeRarity.mythic },
      { badgeId: 'temps-2500h', name: 'Gardien Cosmique', description: 'Passer 2500 heures sur le site', icon: '🌌', conditionType: 'active_time', conditionValue: '150000', rarity: BadgeRarity.mythic },
      { badgeId: 'commentaire-1', name: 'Bavard', description: 'Poster votre premier commentaire', icon: '💬', conditionType: 'comments', conditionValue: '1', rarity: BadgeRarity.common },
      { badgeId: 'commentaire-10', name: 'Communicateur', description: 'Poster 10 commentaires', icon: '🗣️', conditionType: 'comments', conditionValue: '10', rarity: BadgeRarity.common },
      { badgeId: 'commentaire-50', name: 'Discutant', description: 'Poster 50 commentaires', icon: '💭', conditionType: 'comments', conditionValue: '50', rarity: BadgeRarity.uncommon },
      { badgeId: 'commentaire-100', name: 'Debatteur', description: 'Poster 100 commentaires', icon: '🎤', conditionType: 'comments', conditionValue: '100', rarity: BadgeRarity.rare },
      { badgeId: 'commentaire-250', name: 'Orateur', description: 'Poster 250 commentaires', icon: '🎙️', conditionType: 'comments', conditionValue: '250', rarity: BadgeRarity.epic },
      { badgeId: 'commentaire-500', name: 'Philosophe', description: 'Poster 500 commentaires', icon: '📜', conditionType: 'comments', conditionValue: '500', rarity: BadgeRarity.legendary },
      { badgeId: 'commentaire-1000', name: 'Sage Eternel', description: 'Poster 1000 commentaires', icon: '🦉', conditionType: 'comments', conditionValue: '1000', rarity: BadgeRarity.mythic },
      { badgeId: 'favori-1', name: 'Amateur', description: 'Ajouter un manga en favoris', icon: '❤️', conditionType: 'favorites', conditionValue: '1', rarity: BadgeRarity.common },
      { badgeId: 'favori-5', name: 'Collectionneur', description: 'Avoir 5 mangas en favoris', icon: '💕', conditionType: 'favorites', conditionValue: '5', rarity: BadgeRarity.common },
      { badgeId: 'favori-10', name: 'Passionne', description: 'Avoir 10 mangas en favoris', icon: '💖', conditionType: 'favorites', conditionValue: '10', rarity: BadgeRarity.uncommon },
      { badgeId: 'favori-30', name: 'Grand Collectionneur', description: 'Avoir 30 mangas en favoris', icon: '💝', conditionType: 'favorites', conditionValue: '30', rarity: BadgeRarity.rare },
      { badgeId: 'favori-50', name: 'Archiviste', description: 'Avoir 50 mangas en favoris', icon: '📚', conditionType: 'favorites', conditionValue: '50', rarity: BadgeRarity.epic },
      { badgeId: 'favori-100', name: 'Bibliothecaire Supreme', description: 'Avoir 100 mangas en favoris', icon: '🏛️', conditionType: 'favorites', conditionValue: '100', rarity: BadgeRarity.legendary },
      { badgeId: 'early-adopter', name: 'Early Adopter', description: 'Membre depuis les premiers jours', icon: '🌅', conditionType: 'special', conditionValue: 'early', rarity: BadgeRarity.legendary },
      { badgeId: 'founder', name: 'Fondateur', description: 'Membre fondateur de Rimu Scans', icon: '⭐', conditionType: 'special', conditionValue: 'founder', rarity: BadgeRarity.mythic },
    ];
    for (const badge of BADGES) {
      await prisma.badge.upsert({
        where: { badgeId: badge.badgeId },
        update: badge,
        create: badge,
      });
    }
    console.log(`  [OK] Created ${BADGES.length} badges`);

    // ==================== STEP 5: SEED RARITY COLORS ====================
    console.log('\n[5/10] Seeding rarity colors...');
    const RARITY_COLORS = [
      { rarity: BadgeRarity.common, color: '#9ca3af' },
      { rarity: BadgeRarity.uncommon, color: '#22c55e' },
      { rarity: BadgeRarity.rare, color: '#3b82f6' },
      { rarity: BadgeRarity.epic, color: '#a855f7' },
      { rarity: BadgeRarity.legendary, color: '#f59e0b' },
      { rarity: BadgeRarity.mythic, color: '#ef4444' },
    ];
    for (const rc of RARITY_COLORS) {
      await prisma.rarityColor.upsert({
        where: { rarity: rc.rarity },
        update: rc,
        create: rc,
      });
    }
    console.log(`  [OK] Created ${RARITY_COLORS.length} rarity colors`);

    // ==================== STEP 6: RESTORE USERS ====================
    console.log('\n[6/10] Restoring users...');
    const users = readBackupFile('users.json');
    if (users) {
      for (const user of users) {
        await prisma.user.upsert({
          where: { id: user.id },
          update: {
            username: user.username,
            email: user.email,
            password: user.password,
            avatar: user.avatar || null,
            role: user.role === 'admin' ? UserRole.ADMIN : UserRole.USER,
          },
          create: {
            id: user.id,
            username: user.username,
            email: user.email,
            password: user.password,
            avatar: user.avatar || null,
            role: user.role === 'admin' ? UserRole.ADMIN : UserRole.USER,
          },
        });
      }
      console.log(`  [OK] Restored ${users.length} users`);
    }

    // ==================== STEP 7: RESTORE MANGAS ====================
    console.log('\n[7/10] Restoring mangas and chapters...');
    const mangas = readBackupFile('manga.json');
    if (mangas) {
      for (const manga of mangas) {
        const mangaData = {
          slug: manga.slug,
          title: manga.title,
          alternativeTitles: manga.alternativeTitles || [],
          description: manga.description || '',
          cover: manga.cover || '',
          banner: manga.banner || null,
          type: manga.type === 'manga' ? MangaType.manga : MangaType.webtoon,
          status: manga.status === 'ongoing' ? MangaStatus.ongoing : manga.status === 'completed' ? MangaStatus.completed : MangaStatus.hiatus,
          author: manga.author || '',
          artist: manga.artist || '',
          genres: manga.genres || [],
          views: manga.views || 0,
          pinned: manga.pinned || false,
          naverSourceUrl: manga.naverSourceUrl || null,
          themeColor: manga.themeColor || null,
        };

        const createdManga = await prisma.manga.upsert({
          where: { slug: manga.slug },
          update: mangaData,
          create: mangaData,
        });

        // Create chapters
        if (manga.chapters && manga.chapters.length > 0) {
          for (const chapter of manga.chapters) {
            // Prepare images array
            let images = [];
            if (chapter.images) {
              if (Array.isArray(chapter.images)) {
                images = chapter.images.map((img, index) => {
                  if (typeof img === 'string') {
                    return { order: index + 1, url: img };
                  } else {
                    return { order: img.order || index + 1, url: img.url };
                  }
                });
              }
            }

            const releaseDate = chapter.releaseDate ? new Date(chapter.releaseDate) : new Date();

            try {
              await prisma.chapter.upsert({
                where: {
                  mangaId_number: {
                    mangaId: createdManga.id,
                    number: chapter.number,
                  },
                },
                update: {
                  title: chapter.title || `Chapitre ${chapter.number}`,
                  releaseDate,
                  thumbnail: chapter.thumbnail || null,
                  status: ChapterStatus.PUBLISHED,
                  type: chapter.type || 'NORMAL',
                  patreonUrl: chapter.patreonUrl || null,
                },
                create: {
                  mangaId: createdManga.id,
                  number: chapter.number,
                  title: chapter.title || `Chapitre ${chapter.number}`,
                  releaseDate,
                  thumbnail: chapter.thumbnail || null,
                  status: ChapterStatus.PUBLISHED,
                  type: chapter.type || 'NORMAL',
                  patreonUrl: chapter.patreonUrl || null,
                  images: {
                    create: images,
                  },
                },
              });
            } catch (err) {
              console.log(`    [WARN] Chapter ${manga.slug}/${chapter.number}: ${err.message}`);
            }
          }
        }
      }
      console.log(`  [OK] Restored ${mangas.length} mangas`);
    }

    // ==================== STEP 8: RESTORE FAVORITES ====================
    console.log('\n[8/10] Restoring favorites...');
    const favorites = readBackupFile('favorites.json');
    if (favorites) {
      let count = 0;
      for (const [userId, mangaSlugs] of Object.entries(favorites)) {
        for (const mangaSlug of mangaSlugs) {
          try {
            await prisma.favorite.upsert({
              where: { userId_mangaSlug: { userId, mangaSlug } },
              update: {},
              create: { userId, mangaSlug },
            });
            count++;
          } catch (err) {
            // Skip if manga doesn't exist
          }
        }
      }
      console.log(`  [OK] Restored ${count} favorites`);
    }

    // ==================== STEP 9: RESTORE READING HISTORY ====================
    console.log('\n[9/10] Restoring reading history...');
    const readingHistory = readBackupFile('reading-history.json');
    if (readingHistory) {
      let count = 0;
      for (const [userId, histories] of Object.entries(readingHistory)) {
        for (const [mangaSlug, history] of Object.entries(histories)) {
          try {
            const rh = await prisma.readingHistory.upsert({
              where: { userId_mangaSlug: { userId, mangaSlug } },
              update: { lastReadAt: new Date(history.lastReadAt) },
              create: { userId, mangaSlug, lastReadAt: new Date(history.lastReadAt) },
            });

            if (history.chapters) {
              for (const chapter of history.chapters) {
                await prisma.readingHistoryChapter.upsert({
                  where: {
                    readingHistoryId_chapterNumber: {
                      readingHistoryId: rh.id,
                      chapterNumber: chapter.chapterNumber,
                    },
                  },
                  update: {
                    readAt: new Date(chapter.readAt),
                    lastPage: chapter.lastPage || 0,
                    progress: chapter.progress || 0,
                    completed: chapter.completed || false,
                  },
                  create: {
                    readingHistoryId: rh.id,
                    chapterNumber: chapter.chapterNumber,
                    readAt: new Date(chapter.readAt),
                    lastPage: chapter.lastPage || 0,
                    progress: chapter.progress || 0,
                    completed: chapter.completed || false,
                  },
                });
              }
            }
            count++;
          } catch (err) {
            // Skip errors
          }
        }
      }
      console.log(`  [OK] Restored ${count} reading histories`);
    }

    // ==================== STEP 10: RESTORE USER XP ====================
    console.log('\n[10/10] Restoring user XP...');
    const userXP = readBackupFile('user-xp.json');
    if (userXP) {
      let count = 0;
      for (const [userId, xpData] of Object.entries(userXP)) {
        try {
          const uxp = await prisma.userXP.upsert({
            where: { userId },
            update: {
              totalXP: xpData.totalXP || 0,
              levelXP: 0,
              currentLevel: xpData.currentLevel || 1,
              activeTimeMinutes: xpData.activeTimeMinutes || 0,
              lastHeartbeat: xpData.lastHeartbeat ? new Date(xpData.lastHeartbeat) : null,
              lastActiveTimeCredit: xpData.lastActiveTimeCredit ? new Date(xpData.lastActiveTimeCredit) : null,
              accumulatedActiveSeconds: xpData.accumulatedActiveSeconds || 0,
              favoritedMangasXP: xpData.favoritedMangasXP || [],
              commentedXP: xpData.commentedXP || [],
            },
            create: {
              userId,
              totalXP: xpData.totalXP || 0,
              levelXP: 0,
              currentLevel: xpData.currentLevel || 1,
              activeTimeMinutes: xpData.activeTimeMinutes || 0,
              lastHeartbeat: xpData.lastHeartbeat ? new Date(xpData.lastHeartbeat) : null,
              lastActiveTimeCredit: xpData.lastActiveTimeCredit ? new Date(xpData.lastActiveTimeCredit) : null,
              accumulatedActiveSeconds: xpData.accumulatedActiveSeconds || 0,
              favoritedMangasXP: xpData.favoritedMangasXP || [],
              commentedXP: xpData.commentedXP || [],
            },
          });

          // Add chapters read
          if (xpData.chaptersRead) {
            for (const cr of xpData.chaptersRead) {
              try {
                await prisma.chapterReadRecord.upsert({
                  where: {
                    userXPId_chapterKey: {
                      userXPId: uxp.id,
                      chapterKey: cr.chapterKey,
                    },
                  },
                  update: {
                    readAt: new Date(cr.readAt),
                    xpAwarded: cr.xpAwarded || false,
                  },
                  create: {
                    userXPId: uxp.id,
                    chapterKey: cr.chapterKey,
                    readAt: new Date(cr.readAt),
                    xpAwarded: cr.xpAwarded || false,
                  },
                });
              } catch (err) {
                // Skip
              }
            }
          }

          // Add daily actions
          if (xpData.dailyFavorites) {
            await prisma.dailyXPAction.upsert({
              where: { userXPId_actionType: { userXPId: uxp.id, actionType: DailyActionType.FAVORITES } },
              update: { date: xpData.dailyFavorites.date, count: xpData.dailyFavorites.count },
              create: { userXPId: uxp.id, actionType: DailyActionType.FAVORITES, date: xpData.dailyFavorites.date, count: xpData.dailyFavorites.count },
            });
          }
          if (xpData.dailyComments) {
            await prisma.dailyXPAction.upsert({
              where: { userXPId_actionType: { userXPId: uxp.id, actionType: DailyActionType.COMMENTS } },
              update: { date: xpData.dailyComments.date, count: xpData.dailyComments.count },
              create: { userXPId: uxp.id, actionType: DailyActionType.COMMENTS, date: xpData.dailyComments.date, count: xpData.dailyComments.count },
            });
          }

          count++;
        } catch (err) {
          console.log(`    [WARN] User XP ${userId}: ${err.message}`);
        }
      }
      console.log(`  [OK] Restored ${count} user XP records`);
    }

    console.log('\n========================================');
    console.log('  Restore completed successfully!');
    console.log('========================================');

  } catch (error) {
    console.error('\n[ERROR] Restore failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();
