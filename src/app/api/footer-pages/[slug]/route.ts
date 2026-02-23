import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - Fetch a single footer page by slug (public)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const page = await prisma.footerPage.findUnique({
      where: { slug },
    });

    if (!page || !page.isVisible) {
      return NextResponse.json({ error: 'Page non trouvee' }, { status: 404 });
    }

    return NextResponse.json({ page });
  } catch (error) {
    console.error('Error fetching footer page:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
