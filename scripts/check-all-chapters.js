const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const mangas = await prisma.manga.findMany({
    include: {
      chapters: {
        select: { number: true, type: true },
        orderBy: { number: 'desc' }
      }
    }
  });

  mangas.forEach(manga => {
    console.log('\n' + manga.title + ' (' + manga.slug + '):');
    const premiumCount = manga.chapters.filter(ch => ch.type === 'PREMIUM').length;
    const normalCount = manga.chapters.filter(ch => ch.type === 'NORMAL').length;
    console.log('  Total: ' + manga.chapters.length + ' chapitres (' + premiumCount + ' premium, ' + normalCount + ' normal)');
    if (premiumCount > 0) {
      const premiums = manga.chapters.filter(ch => ch.type === 'PREMIUM').map(ch => ch.number);
      console.log('  Chapitres premium: ' + premiums.join(', '));
    }
  });
}
main().finally(() => prisma.$disconnect());
