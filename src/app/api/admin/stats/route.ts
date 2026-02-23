import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    if (!admin) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Récupérer les statistiques
    const [mangasCount, chaptersCount, usersCount, commentsCount] = await Promise.all([
      prisma.manga.count(),
      prisma.chapter.count(),
      prisma.user.count(),
      prisma.comment.count(),
    ]);

    return NextResponse.json({
      mangas: mangasCount,
      chapters: chaptersCount,
      users: usersCount,
      comments: commentsCount,
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
