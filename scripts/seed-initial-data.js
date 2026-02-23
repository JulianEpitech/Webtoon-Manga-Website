/**
 * Seed Script: Initialize Essential Data for Rimu Scans
 * Run with: npx tsx scripts/seed-initial-data.ts
 */

import { PrismaClient, BadgeRarity, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ==================== SEED DATA ====================

const TIERS = [
  {
    tierId: 'puant',
    name: 'Slime Puant',
    startLevel: 1,
    endLevel: 10,
    startXP: 0,
    xpPerLevel: 100,
    rewards: ['Accès aux commentaires', 'Favoris illimités'],
    color: '#4ade80',
    icon: 'circle',
  },
  {
    tierId: 'guerrier',
    name: 'Guerrier',
    startLevel: 11,
    endLevel: 25,
    startXP: 1000,
    xpPerLevel: 150,
    rewards: ['Badge Guerrier', 'Accès au classement'],
    color: '#60a5fa',
    icon: 'sword',
  },
  {
    tierId: 'chevalier',
    name: 'Chevalier',
    startLevel: 26,
    endLevel: 50,
    startXP: 3250,
    xpPerLevel: 200,
    rewards: ['Badge Chevalier', 'Avatars personnalisés'],
    color: '#a78bfa',
    icon: 'shield-halved',
  },
  {
    tierId: 'elite',
    name: 'Elite',
    startLevel: 51,
    endLevel: 75,
    startXP: 8250,
    xpPerLevel: 300,
    rewards: ['Badge Elite', 'Bannières personnalisées'],
    color: '#f472b6',
    icon: 'star',
  },
  {
    tierId: 'legend',
    name: 'Légende',
    startLevel: 76,
    endLevel: 100,
    startXP: 15750,
    xpPerLevel: 500,
    rewards: ['Badge Légende', 'Titre personnalisé', 'Accès anticipé'],
    color: '#fbbf24',
    icon: 'crown',
  },
];

const BADGES = [
  // ==================== BADGES LECTURE ====================
  {
    badgeId: 'premier-pas',
    name: 'Premier Pas',
    description: 'Lire ton premier chapitre',
    icon: 'book-open',
    conditionType: 'chapters_read',
    conditionValue: '1',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'lecteur-novice',
    name: 'Lecteur Novice',
    description: 'Lire 10 chapitres',
    icon: 'book',
    conditionType: 'chapters_read',
    conditionValue: '10',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'lecteur-assidu',
    name: 'Lecteur Assidu',
    description: 'Lire 25 chapitres',
    icon: 'bookmark',
    conditionType: 'chapters_read',
    conditionValue: '25',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'bibliophile',
    name: 'Bibliophile',
    description: 'Lire 50 chapitres',
    icon: 'books',
    conditionType: 'chapters_read',
    conditionValue: '50',
    rarity: BadgeRarity.uncommon,
  },
  {
    badgeId: 'devoreur',
    name: 'Devoreur de Mangas',
    description: 'Lire 100 chapitres',
    icon: 'layer-group',
    conditionType: 'chapters_read',
    conditionValue: '100',
    rarity: BadgeRarity.uncommon,
  },
  {
    badgeId: 'otaku',
    name: 'Otaku Confirme',
    description: 'Lire 250 chapitres',
    icon: 'fire',
    conditionType: 'chapters_read',
    conditionValue: '250',
    rarity: BadgeRarity.rare,
  },
  {
    badgeId: 'maitre-lecteur',
    name: 'Maitre Lecteur',
    description: 'Lire 500 chapitres',
    icon: 'scroll',
    conditionType: 'chapters_read',
    conditionValue: '500',
    rarity: BadgeRarity.epic,
  },
  {
    badgeId: 'legende-lecture',
    name: 'Legende de la Lecture',
    description: 'Lire 1000 chapitres',
    icon: 'trophy',
    conditionType: 'chapters_read',
    conditionValue: '1000',
    rarity: BadgeRarity.legendary,
  },

  // ==================== BADGES NIVEAU ====================
  {
    badgeId: 'niveau-5',
    name: 'Debutant',
    description: 'Atteindre le niveau 5',
    icon: 'seedling',
    conditionType: 'level',
    conditionValue: '5',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'niveau-10',
    name: 'Apprenti',
    description: 'Atteindre le niveau 10',
    icon: 'star',
    conditionType: 'level',
    conditionValue: '10',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'niveau-25',
    name: 'Guerrier',
    description: 'Atteindre le niveau 25',
    icon: 'sword',
    conditionType: 'level',
    conditionValue: '25',
    rarity: BadgeRarity.uncommon,
  },
  {
    badgeId: 'niveau-50',
    name: 'Chevalier',
    description: 'Atteindre le niveau 50',
    icon: 'shield-halved',
    conditionType: 'level',
    conditionValue: '50',
    rarity: BadgeRarity.rare,
  },
  {
    badgeId: 'niveau-75',
    name: 'Elite',
    description: 'Atteindre le niveau 75',
    icon: 'gem',
    conditionType: 'level',
    conditionValue: '75',
    rarity: BadgeRarity.epic,
  },
  {
    badgeId: 'niveau-100',
    name: 'Legende Supreme',
    description: 'Atteindre le niveau 100 - Le sommet!',
    icon: 'crown',
    conditionType: 'level',
    conditionValue: '100',
    rarity: BadgeRarity.legendary,
  },

  // ==================== BADGES XP ====================
  {
    badgeId: 'xp-1000',
    name: 'Collecteur Bronze',
    description: 'Accumuler 1 000 XP',
    icon: 'medal',
    conditionType: 'total_xp',
    conditionValue: '1000',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'xp-5000',
    name: 'Collecteur Argent',
    description: 'Accumuler 5 000 XP',
    icon: 'award',
    conditionType: 'total_xp',
    conditionValue: '5000',
    rarity: BadgeRarity.uncommon,
  },
  {
    badgeId: 'xp-25000',
    name: 'Collecteur Or',
    description: 'Accumuler 25 000 XP',
    icon: 'coins',
    conditionType: 'total_xp',
    conditionValue: '25000',
    rarity: BadgeRarity.rare,
  },
  {
    badgeId: 'xp-100000',
    name: 'Collecteur Platine',
    description: 'Accumuler 100 000 XP',
    icon: 'sack-dollar',
    conditionType: 'total_xp',
    conditionValue: '100000',
    rarity: BadgeRarity.epic,
  },

  // ==================== BADGES TEMPS ACTIF ====================
  {
    badgeId: 'temps-30min',
    name: 'Visiteur',
    description: 'Passer 30 minutes sur le site',
    icon: 'stopwatch',
    conditionType: 'active_time',
    conditionValue: '30',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'temps-1h',
    name: 'Habitue',
    description: 'Passer 1 heure sur le site',
    icon: 'clock',
    conditionType: 'active_time',
    conditionValue: '60',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'temps-5h',
    name: 'Fidele',
    description: 'Passer 5 heures sur le site',
    icon: 'hourglass-half',
    conditionType: 'active_time',
    conditionValue: '300',
    rarity: BadgeRarity.uncommon,
  },
  {
    badgeId: 'temps-10h',
    name: 'Accro',
    description: 'Passer 10 heures sur le site',
    icon: 'hourglass-end',
    conditionType: 'active_time',
    conditionValue: '600',
    rarity: BadgeRarity.rare,
  },
  {
    badgeId: 'temps-24h',
    name: 'Sans Vie Sociale',
    description: 'Passer 24 heures sur le site',
    icon: 'moon',
    conditionType: 'active_time',
    conditionValue: '1440',
    rarity: BadgeRarity.epic,
  },
  {
    badgeId: 'temps-100h',
    name: 'Gardien Eternel',
    description: 'Passer 100 heures sur le site',
    icon: 'landmark',
    conditionType: 'active_time',
    conditionValue: '6000',
    rarity: BadgeRarity.legendary,
  },

  // ==================== BADGES COMMENTAIRES ====================
  {
    badgeId: 'commentaire-1',
    name: 'Premiere Voix',
    description: 'Poster ton premier commentaire',
    icon: 'comment',
    conditionType: 'comments',
    conditionValue: '1',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'commentaire-10',
    name: 'Bavard',
    description: 'Poster 10 commentaires',
    icon: 'comments',
    conditionType: 'comments',
    conditionValue: '10',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'commentaire-50',
    name: 'Critique Avise',
    description: 'Poster 50 commentaires',
    icon: 'pen-to-square',
    conditionType: 'comments',
    conditionValue: '50',
    rarity: BadgeRarity.uncommon,
  },
  {
    badgeId: 'commentaire-100',
    name: 'Influenceur',
    description: 'Poster 100 commentaires',
    icon: 'microphone',
    conditionType: 'comments',
    conditionValue: '100',
    rarity: BadgeRarity.rare,
  },

  // ==================== BADGES FAVORIS ====================
  {
    badgeId: 'favori-1',
    name: 'Premier Coup de Coeur',
    description: 'Ajouter ton premier favori',
    icon: 'heart',
    conditionType: 'favorites',
    conditionValue: '1',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'favori-5',
    name: 'Collectionneur',
    description: 'Avoir 5 mangas en favoris',
    icon: 'heart-circle-plus',
    conditionType: 'favorites',
    conditionValue: '5',
    rarity: BadgeRarity.common,
  },
  {
    badgeId: 'favori-15',
    name: 'Amateur Eclaire',
    description: 'Avoir 15 mangas en favoris',
    icon: 'heart-circle-check',
    conditionType: 'favorites',
    conditionValue: '15',
    rarity: BadgeRarity.uncommon,
  },
  {
    badgeId: 'favori-30',
    name: 'Grand Collectionneur',
    description: 'Avoir 30 mangas en favoris',
    icon: 'folder-heart',
    conditionType: 'favorites',
    conditionValue: '30',
    rarity: BadgeRarity.rare,
  },
  {
    badgeId: 'favori-50',
    name: 'Archiviste',
    description: 'Avoir 50 mangas en favoris',
    icon: 'box-archive',
    conditionType: 'favorites',
    conditionValue: '50',
    rarity: BadgeRarity.epic,
  },
  {
    badgeId: 'favori-100',
    name: 'Bibliothecaire Supreme',
    description: 'Avoir 100 mangas en favoris - Tu les as tous!',
    icon: 'building-columns',
    conditionType: 'favorites',
    conditionValue: '100',
    rarity: BadgeRarity.legendary,
  },

  // ==================== BADGES HARDCORE LECTURE ====================
  {
    badgeId: 'ultra-lecteur',
    name: 'Ultra Lecteur',
    description: 'Lire 2000 chapitres - Addiction confirmee',
    icon: 'bolt',
    conditionType: 'chapters_read',
    conditionValue: '2000',
    rarity: BadgeRarity.legendary,
  },
  {
    badgeId: 'dieu-lecture',
    name: 'Dieu de la Lecture',
    description: 'Lire 5000 chapitres - Tu as transcende',
    icon: 'sun',
    conditionType: 'chapters_read',
    conditionValue: '5000',
    rarity: BadgeRarity.mythic,
  },
  {
    badgeId: 'titan-lecture',
    name: 'Titan des Mangas',
    description: 'Lire 10000 chapitres - Legende vivante',
    icon: 'fire-flame-curved',
    conditionType: 'chapters_read',
    conditionValue: '10000',
    rarity: BadgeRarity.mythic,
  },

  // ==================== BADGES HARDCORE XP ====================
  {
    badgeId: 'xp-500000',
    name: 'Collecteur Diamant',
    description: 'Accumuler 500 000 XP',
    icon: 'gem',
    conditionType: 'total_xp',
    conditionValue: '500000',
    rarity: BadgeRarity.legendary,
  },
  {
    badgeId: 'xp-1000000',
    name: 'Millionnaire XP',
    description: 'Accumuler 1 000 000 XP - Fortune legendaire',
    icon: 'diamond',
    conditionType: 'total_xp',
    conditionValue: '1000000',
    rarity: BadgeRarity.mythic,
  },
  {
    badgeId: 'xp-5000000',
    name: 'Empereur XP',
    description: 'Accumuler 5 000 000 XP - Richesse inegalee',
    icon: 'crown',
    conditionType: 'total_xp',
    conditionValue: '5000000',
    rarity: BadgeRarity.mythic,
  },

  // ==================== BADGES HARDCORE TEMPS ====================
  {
    badgeId: 'temps-500h',
    name: 'Marathonien',
    description: 'Passer 500 heures sur le site',
    icon: 'person-running',
    conditionType: 'active_time',
    conditionValue: '30000',
    rarity: BadgeRarity.legendary,
  },
  {
    badgeId: 'temps-1000h',
    name: 'Immortel',
    description: 'Passer 1000 heures sur le site - Tu vis ici',
    icon: 'infinity',
    conditionType: 'active_time',
    conditionValue: '60000',
    rarity: BadgeRarity.mythic,
  },
  {
    badgeId: 'temps-2500h',
    name: 'Gardien Cosmique',
    description: 'Passer 2500 heures sur le site - Existence dedicace',
    icon: 'meteor',
    conditionType: 'active_time',
    conditionValue: '150000',
    rarity: BadgeRarity.mythic,
  },

  // ==================== BADGES HARDCORE COMMENTAIRES ====================
  {
    badgeId: 'commentaire-250',
    name: 'Orateur',
    description: 'Poster 250 commentaires',
    icon: 'bullhorn',
    conditionType: 'comments',
    conditionValue: '250',
    rarity: BadgeRarity.epic,
  },
  {
    badgeId: 'commentaire-500',
    name: 'Philosophe',
    description: 'Poster 500 commentaires',
    icon: 'feather',
    conditionType: 'comments',
    conditionValue: '500',
    rarity: BadgeRarity.legendary,
  },
  {
    badgeId: 'commentaire-1000',
    name: 'Sage Eternel',
    description: 'Poster 1000 commentaires - Voix de la communaute',
    icon: 'hat-wizard',
    conditionType: 'comments',
    conditionValue: '1000',
    rarity: BadgeRarity.mythic,
  },

  // ==================== BADGES SPECIAUX ====================
  {
    badgeId: 'early-adopter',
    name: 'Early Adopter',
    description: 'Membre depuis les premiers jours',
    icon: 'flag',
    conditionType: 'special',
    conditionValue: 'early',
    rarity: BadgeRarity.legendary,
  },
  {
    badgeId: 'supporter',
    name: 'Supporter Patreon',
    description: 'Soutient le site sur Patreon',
    icon: 'hand-holding-heart',
    conditionType: 'special',
    conditionValue: 'patreon',
    rarity: BadgeRarity.epic,
  },
  {
    badgeId: 'bug-hunter',
    name: 'Chasseur de Bugs',
    description: 'A signale un bug important',
    icon: 'bug',
    conditionType: 'special',
    conditionValue: 'bug_report',
    rarity: BadgeRarity.rare,
  },
  {
    badgeId: 'contributor',
    name: 'Contributeur',
    description: 'A contribue au developpement du site',
    icon: 'code',
    conditionType: 'special',
    conditionValue: 'contributor',
    rarity: BadgeRarity.legendary,
  },
  {
    badgeId: 'moderator',
    name: 'Moderateur',
    description: 'Gardien de la communaute',
    icon: 'shield',
    conditionType: 'special',
    conditionValue: 'moderator',
    rarity: BadgeRarity.epic,
  },
  {
    badgeId: 'founder',
    name: 'Fondateur',
    description: 'Membre fondateur de Rimu Scans',
    icon: 'star',
    conditionType: 'special',
    conditionValue: 'founder',
    rarity: BadgeRarity.mythic,
  },
];

const RARITY_COLORS = [
  { rarity: BadgeRarity.common, color: '#9ca3af' },
  { rarity: BadgeRarity.uncommon, color: '#22c55e' },
  { rarity: BadgeRarity.rare, color: '#3b82f6' },
  { rarity: BadgeRarity.epic, color: '#a855f7' },
  { rarity: BadgeRarity.legendary, color: '#f59e0b' },
  { rarity: BadgeRarity.mythic, color: '#ef4444' },
];

const FOOTER_PAGES = [
  {
    slug: 'dmca',
    title: 'DMCA',
    order: 0,
    content: `<p>rimuscans.com s'engage à respecter les droits de propriété intellectuelle. Si vous êtes titulaire de droits d'auteur et estimez qu'un contenu viole vos droits, veuillez nous contacter.</p>
<h2>Procédure de réclamation</h2>
<p>Veuillez fournir : identification du contenu, preuve de propriété, coordonnées, et déclaration de bonne foi.</p>`,
  },
  {
    slug: 'conditions-utilisation',
    title: "Conditions d'utilisation",
    order: 1,
    content: `<h2>Conditions d'utilisation</h2>
<p>En accédant à ce site, vous acceptez ces conditions. Le contenu est protégé par le droit d'auteur.</p>
<p>L'utilisation commerciale est interdite. Rimuscans peut résilier l'accès en cas de violation.</p>`,
  },
  {
    slug: 'politique-confidentialite',
    title: 'Politique de confidentialité',
    order: 2,
    content: `<h2>Politique de confidentialité</h2>
<p>Nous collectons uniquement les informations nécessaires au fonctionnement du site : nom d'utilisateur, email, et données d'activité.</p>
<p>Vos données ne sont pas vendues à des tiers. Vous pouvez supprimer votre compte à tout moment.</p>`,
  },
];

const PROFILE_BANNERS = [
  { name: 'Défaut Bleu', imageUrl: '/uploads/customization/banners/default-blue.jpg', requiredLevel: 1, rarity: BadgeRarity.common },
  { name: 'Défaut Violet', imageUrl: '/uploads/customization/banners/default-purple.jpg', requiredLevel: 1, rarity: BadgeRarity.common },
  { name: 'Guerrier', imageUrl: '/uploads/customization/banners/warrior.jpg', requiredLevel: 11, rarity: BadgeRarity.uncommon },
  { name: 'Chevalier', imageUrl: '/uploads/customization/banners/knight.jpg', requiredLevel: 26, rarity: BadgeRarity.rare },
  { name: 'Elite', imageUrl: '/uploads/customization/banners/elite.jpg', requiredLevel: 51, rarity: BadgeRarity.epic },
  { name: 'Légende', imageUrl: '/uploads/customization/banners/legend.jpg', requiredLevel: 76, rarity: BadgeRarity.legendary },
];

const PROFILE_AVATARS = [
  { name: 'Slime Vert', imageUrl: '/uploads/customization/avatars/slime-green.png', requiredLevel: 1, rarity: BadgeRarity.common },
  { name: 'Slime Bleu', imageUrl: '/uploads/customization/avatars/slime-blue.png', requiredLevel: 1, rarity: BadgeRarity.common },
  { name: 'Guerrier', imageUrl: '/uploads/customization/avatars/warrior.png', requiredLevel: 11, rarity: BadgeRarity.uncommon },
  { name: 'Mage', imageUrl: '/uploads/customization/avatars/mage.png', requiredLevel: 15, rarity: BadgeRarity.uncommon },
  { name: 'Chevalier', imageUrl: '/uploads/customization/avatars/knight.png', requiredLevel: 26, rarity: BadgeRarity.rare },
  { name: 'Assassin', imageUrl: '/uploads/customization/avatars/assassin.png', requiredLevel: 35, rarity: BadgeRarity.rare },
  { name: 'Champion', imageUrl: '/uploads/customization/avatars/champion.png', requiredLevel: 51, rarity: BadgeRarity.epic },
  { name: 'Dragon', imageUrl: '/uploads/customization/avatars/dragon.png', requiredLevel: 60, rarity: BadgeRarity.epic },
  { name: 'Roi', imageUrl: '/uploads/customization/avatars/king.png', requiredLevel: 76, rarity: BadgeRarity.legendary },
  { name: 'Dieu', imageUrl: '/uploads/customization/avatars/god.png', requiredLevel: 90, rarity: BadgeRarity.legendary },
];

// ==================== SEED FUNCTIONS ====================

async function seedTiers() {
  console.log('\n[1/9] Seeding tiers...');
  for (const tier of TIERS) {
    await prisma.tier.upsert({
      where: { tierId: tier.tierId },
      update: tier,
      create: tier,
    });
  }
  console.log(`  [OK] Created ${TIERS.length} tiers`);
}

async function seedLevels() {
  console.log('\n[2/9] Seeding levels...');

  let levelCount = 0;
  for (const tier of TIERS) {
    const tierRecord = await prisma.tier.findUnique({ where: { tierId: tier.tierId } });
    if (!tierRecord) continue;

    for (let level = tier.startLevel; level <= tier.endLevel; level++) {
      const xpRequired = tier.startXP + (level - tier.startLevel) * tier.xpPerLevel;
      const title = `${tier.name} Nv.${level}`;

      await prisma.levelConfig.upsert({
        where: { level },
        update: { xpRequired, title, tierId: tierRecord.id },
        create: { level, xpRequired, title, tierId: tierRecord.id },
      });
      levelCount++;
    }
  }
  console.log(`  [OK] Created ${levelCount} levels`);
}

async function seedXPConfig() {
  console.log('\n[3/9] Seeding XP config...');

  await prisma.xPRewardsConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      chapterRead: 15,
      activeTime30min: 50,
      addFavorite: 10,
      postComment: 20,
    },
  });
  console.log('  [OK] Created XP rewards config');

  await prisma.antiCheatConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      chapterReadMinSeconds: 120,
      heartbeatIntervalSeconds: 60,
      inactivityTimeoutMinutes: 5,
      minTimeBetweenHeartbeatsSeconds: 55,
    },
  });
  console.log('  [OK] Created anti-cheat config');
}

async function seedBadges() {
  console.log('\n[4/9] Seeding badges...');
  // Delete all existing badges first to avoid duplicates
  await prisma.badge.deleteMany();
  for (const badge of BADGES) {
    await prisma.badge.create({
      data: badge,
    });
  }
  console.log(`  [OK] Created ${BADGES.length} badges`);
}

async function seedRarityColors() {
  console.log('\n[5/9] Seeding rarity colors...');
  for (const rc of RARITY_COLORS) {
    await prisma.rarityColor.upsert({
      where: { rarity: rc.rarity },
      update: { color: rc.color },
      create: rc,
    });
  }
  console.log(`  [OK] Created ${RARITY_COLORS.length} rarity colors`);
}

async function seedFooterPages() {
  console.log('\n[6/9] Seeding footer pages...');
  for (const page of FOOTER_PAGES) {
    await prisma.footerPage.upsert({
      where: { slug: page.slug },
      update: { ...page, isVisible: true },
      create: { ...page, isVisible: true },
    });
  }
  console.log(`  [OK] Created ${FOOTER_PAGES.length} footer pages`);
}

async function seedProfileCustomization() {
  console.log('\n[7/9] Seeding profile customization...');

  for (const banner of PROFILE_BANNERS) {
    await prisma.profileBanner.upsert({
      where: { id: banner.name.toLowerCase().replace(/\s/g, '-') },
      update: banner,
      create: { id: banner.name.toLowerCase().replace(/\s/g, '-'), ...banner },
    });
  }
  console.log(`  [OK] Created ${PROFILE_BANNERS.length} profile banners`);

  for (const avatar of PROFILE_AVATARS) {
    await prisma.profileAvatar.upsert({
      where: { id: avatar.name.toLowerCase().replace(/\s/g, '-') },
      update: avatar,
      create: { id: avatar.name.toLowerCase().replace(/\s/g, '-'), ...avatar },
    });
  }
  console.log(`  [OK] Created ${PROFILE_AVATARS.length} profile avatars`);
}

async function seedAppSettings() {
  console.log('\n[8/9] Seeding app settings...');

  await prisma.appSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      settings: {
        siteName: 'Rimu Scans',
        siteDescription: 'Lisez les meilleurs mangas et webtoons en français',
        maintenanceMode: false,
        registrationEnabled: true,
        commentsEnabled: true,
        ratingsEnabled: true,
      },
    },
  });
  console.log('  [OK] Created app settings');
}

async function seedAdminUser() {
  console.log('\n[9/9] Seeding admin user...');

  const existingAdmin = await prisma.user.findFirst({
    where: { role: UserRole.ADMIN },
  });

  if (existingAdmin) {
    console.log('  [SKIP] Admin user already exists');
    return;
  }

  const hashedPassword = await bcrypt.hash('admin123', 10);

  await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@rimuscans.com',
      password: hashedPassword,
      role: UserRole.ADMIN,
    },
  });
  console.log('  [OK] Created admin user (username: admin, password: admin123)');
  console.log('  [WARN] Please change the admin password after first login!');
}

// ==================== MAIN ====================

async function main() {
  console.log('========================================');
  console.log('  Rimu Scans - Initial Data Seed');
  console.log('========================================');

  try {
    await seedTiers();
    await seedLevels();
    await seedXPConfig();
    await seedBadges();
    await seedRarityColors();
    await seedFooterPages();
    await seedProfileCustomization();
    await seedAppSettings();
    await seedAdminUser();

    console.log('\n========================================');
    console.log('  Seed completed successfully!');
    console.log('========================================\n');
  } catch (error) {
    console.error('\n[ERROR] Seed failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();
