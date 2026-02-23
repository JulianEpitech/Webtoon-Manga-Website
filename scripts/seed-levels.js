/**
 * Seed Script: Système de niveaux Slime
 * Run with: npx tsx scripts/seed-levels.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==================== TIERS (Rangs) ====================

const TIERS = [
  {
    tierId: 'puant',
    name: 'Slime Puant',
    startLevel: 1,
    endLevel: 1,
    startXP: 0,
    xpPerLevel: 0,
    rewards: ['Point de départ'],
    color: '#6b7280', // gray
    icon: '🟢',
  },
  {
    tierId: 'guerrier',
    name: 'Slime Guerrier',
    startLevel: 2,
    endLevel: 5,
    startXP: 500,
    xpPerLevel: 50,
    rewards: ['Accès aux commentaires', 'Favoris illimités'],
    color: '#22c55e', // green
    icon: '⚔️',
  },
  {
    tierId: 'aventurier',
    name: 'Slime Aventurier',
    startLevel: 6,
    endLevel: 15,
    startXP: 700,
    xpPerLevel: 200,
    rewards: ['Badge Aventurier', 'Accès au classement'],
    color: '#3b82f6', // blue
    icon: '🧭',
  },
  {
    tierId: 'noble',
    name: 'Slime Noble',
    startLevel: 16,
    endLevel: 30,
    startXP: 2500,
    xpPerLevel: 600,
    rewards: ['Badge Noble', 'Avatars personnalisés'],
    color: '#a855f7', // purple
    icon: '👑',
  },
  {
    tierId: 'prince',
    name: 'Slime Prince',
    startLevel: 31,
    endLevel: 50,
    startXP: 10900,
    xpPerLevel: 1000,
    rewards: ['Badge Prince', 'Bannières personnalisées'],
    color: '#ec4899', // pink
    icon: '🏰',
  },
  {
    tierId: 'empereur',
    name: 'Slime Empereur',
    startLevel: 51,
    endLevel: 75,
    startXP: 29900,
    xpPerLevel: 2000,
    rewards: ['Badge Empereur', 'Titre personnalisé'],
    color: '#f97316', // orange
    icon: '👑🔥',
  },
  {
    tierId: 'omniscient',
    name: 'Slime Omniscient',
    startLevel: 76,
    endLevel: 100,
    startXP: 77900,
    xpPerLevel: 3000,
    rewards: ['Badge Omniscient', 'Accès anticipé', 'Statut légendaire'],
    color: '#eab308', // gold
    icon: '🌌',
  },
];

// ==================== CALCULATE LEVELS ====================

interface LevelData {
  level: number;
  xpRequired: number;
  title: string;
  tierId: string;
}

function calculateLevels(): LevelData[] {
  const levels: LevelData[] = [];

  for (const tier of TIERS) {
    for (let level = tier.startLevel; level <= tier.endLevel; level++) {
      let xpRequired: number;

      if (level === 1) {
        // Niveau 1 : 0 XP
        xpRequired = 0;
      } else if (level >= 2 && level <= 5) {
        // Slime Guerrier: 500 + (level - 2) * 50
        xpRequired = 500 + (level - 2) * 50;
      } else if (level >= 6 && level <= 15) {
        // Slime Aventurier: 700 + (level - 6) * 200
        xpRequired = 700 + (level - 6) * 200;
      } else if (level >= 16 && level <= 30) {
        // Slime Noble: 2500 + (level - 16) * 600
        xpRequired = 2500 + (level - 16) * 600;
      } else if (level >= 31 && level <= 50) {
        // Slime Prince: 10900 + (level - 31) * 1000
        xpRequired = 10900 + (level - 31) * 1000;
      } else if (level >= 51 && level <= 75) {
        // Slime Empereur: 29900 + (level - 51) * 2000
        xpRequired = 29900 + (level - 51) * 2000;
      } else {
        // Slime Omniscient: 77900 + (level - 76) * 3000
        xpRequired = 77900 + (level - 76) * 3000;
      }

      levels.push({
        level,
        xpRequired,
        title: tier.name,
        tierId: tier.tierId,
      });
    }
  }

  return levels;
}

// ==================== SEED FUNCTIONS ====================

async function seedTiers() {
  console.log('\n[1/3] Suppression des anciens tiers et niveaux...');

  // Supprimer les anciennes données
  await prisma.levelConfig.deleteMany();
  await prisma.tier.deleteMany();

  console.log('[2/3] Création des nouveaux tiers...');

  for (const tier of TIERS) {
    await prisma.tier.upsert({
      where: { tierId: tier.tierId },
      update: tier,
      create: tier,
    });
  }
  console.log(`  [OK] Créé ${TIERS.length} tiers`);
}

async function seedLevels() {
  console.log('\n[3/3] Création des niveaux...');

  const levels = calculateLevels();

  for (const levelData of levels) {
    const tier = await prisma.tier.findUnique({ where: { tierId: levelData.tierId } });

    await prisma.levelConfig.upsert({
      where: { level: levelData.level },
      update: {
        xpRequired: levelData.xpRequired,
        title: levelData.title,
        tierId: tier?.id || null,
      },
      create: {
        level: levelData.level,
        xpRequired: levelData.xpRequired,
        title: levelData.title,
        tierId: tier?.id || null,
      },
    });
  }

  console.log(`  [OK] Créé ${levels.length} niveaux`);

  // Afficher un résumé
  console.log('\n📊 Résumé des niveaux:');
  console.log('─'.repeat(50));

  const summary = [
    { tier: 'Slime Puant', levels: '1', xp: '0 XP' },
    { tier: 'Slime Guerrier', levels: '2-5', xp: '500-650 XP' },
    { tier: 'Slime Aventurier', levels: '6-15', xp: '700-2500 XP' },
    { tier: 'Slime Noble', levels: '16-30', xp: '2500-10900 XP' },
    { tier: 'Slime Prince', levels: '31-50', xp: '10900-29900 XP' },
    { tier: 'Slime Empereur', levels: '51-75', xp: '29900-77900 XP' },
    { tier: 'Slime Omniscient', levels: '76-100', xp: '77900-149900 XP' },
  ];

  for (const s of summary) {
    console.log(`  ${s.tier.padEnd(20)} | Niv. ${s.levels.padEnd(6)} | ${s.xp}`);
  }
}

// ==================== MAIN ====================

async function main() {
  console.log('========================================');
  console.log('  Système de Niveaux - Progression Slime');
  console.log('========================================');

  try {
    await seedTiers();
    await seedLevels();

    console.log('\n========================================');
    console.log('  Seed terminé avec succès!');
    console.log('========================================\n');
  } catch (error) {
    console.error('\n[ERREUR] Seed échoué:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();
