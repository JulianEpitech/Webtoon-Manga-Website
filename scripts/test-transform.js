const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const manga = await prisma.manga.findUnique({
    where: { slug: 'the-demon-king-overrun-by-heroes' },
    include: {
      chapters: {
        include: { images: { orderBy: { order: 'asc' } } },
        orderBy: { number: 'asc' },
      },
    },
  });

  if (!manga) {
    console.log('Manga not found');
    return;
  }

  console.log('Raw Prisma chapters data:');
  manga.chapters.forEach(ch => {
    console.log('  Ch ' + ch.number + ': type=' + ch.type + ', patreonUrl=' + (ch.patreonUrl || 'null'));
  });

  // Simulate transformManga
  const transformed = {
    ...manga,
    type: manga.type.toLowerCase(),
    status: manga.status.toLowerCase(),
    chapters: manga.chapters.map((chapter) => ({
      ...chapter,
      type: chapter.type,
      patreonUrl: chapter.patreonUrl,
      releaseDate: chapter.releaseDate.toISOString(),
    })),
  };

  console.log('\nTransformed chapters data:');
  transformed.chapters.forEach(ch => {
    console.log('  Ch ' + ch.number + ': type=' + ch.type + ', patreonUrl=' + (ch.patreonUrl || 'null'));
  });
}

main().finally(() => prisma.$disconnect());
