const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const badges = await prisma.badge.findMany();

  // Check if any badge is missing conditionType or conditionValue
  const missingCondition = badges.filter(b => !b.conditionType || !b.conditionValue);
  if (missingCondition.length > 0) {
    console.log('Badges missing condition:', missingCondition.map(b => b.badgeId));
  } else {
    console.log('All badges have conditions');
  }

  // List all badge condition types
  const types = [...new Set(badges.map(b => b.conditionType))];
  console.log('Condition types:', types.join(', '));

  // List rarities
  const rarities = [...new Set(badges.map(b => b.rarity))];
  console.log('Badge rarities:', rarities.join(', '));

  // List any potential issues
  console.log('\nBadge details:');
  badges.forEach(b => {
    console.log(`  ${b.badgeId}: ${b.conditionType}=${b.conditionValue} (${b.rarity})`);
  });
}

main().finally(() => prisma.$disconnect());
