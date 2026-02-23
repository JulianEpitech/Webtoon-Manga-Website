import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/api-auth';

// GET - Fetch all footer pages (admin)
export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 401 });
  }

  try {
    const pages = await prisma.footerPage.findMany({
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({ pages });
  } catch (error) {
    console.error('Error fetching footer pages:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// POST - Create a new footer page
export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { title, slug, content, isVisible = true } = body;

    if (!title || !slug || !content) {
      return NextResponse.json({ error: 'Titre, slug et contenu requis' }, { status: 400 });
    }

    // Check if slug already exists
    const existing = await prisma.footerPage.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json({ error: 'Ce slug existe deja' }, { status: 400 });
    }

    // Get the highest order
    const lastPage = await prisma.footerPage.findFirst({
      orderBy: { order: 'desc' },
    });
    const newOrder = (lastPage?.order ?? -1) + 1;

    const page = await prisma.footerPage.create({
      data: {
        title,
        slug,
        content,
        isVisible,
        order: newOrder,
      },
    });

    return NextResponse.json({ page });
  } catch (error) {
    console.error('Error creating footer page:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
