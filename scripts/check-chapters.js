const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const chapters = await prisma.chapter.findMany({
    where: { number: { in: [10, 11] } },
    select: { number: true, type: true, patreonUrl: true, manga: { select: { title: true } } }
  });
  console.log('Chapters 10 and 11:');
  chapters.forEach(ch => {
    console.log(`  - Ch ${ch.number} (${ch.manga.title}): type="${ch.type}", patreonUrl="${ch.patreonUrl || 'null'}"`);
  });
}
main().finally(() => prisma.$disconnect());
