import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - Fetch all visible footer pages (public)
export async function GET() {
  try {
    const pages = await prisma.footerPage.findMany({
      where: { isVisible: true },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
      },
    });

    return NextResponse.json({ pages });
  } catch (error) {
    console.error('Error fetching footer pages:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
