import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/api-auth';

// GET - Fetch a single footer page by ID (admin)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 401 });
  }

  try {
    const { id } = await params;

    const page = await prisma.footerPage.findUnique({
      where: { id },
    });

    if (!page) {
      return NextResponse.json({ error: 'Page non trouvee' }, { status: 404 });
    }

    return NextResponse.json({ page });
  } catch (error) {
    console.error('Error fetching footer page:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// PUT - Update a footer page
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { title, slug, content, isVisible, order } = body;

    // Check if page exists
    const existing = await prisma.footerPage.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Page non trouvee' }, { status: 404 });
    }

    // Check if slug is taken by another page
    if (slug && slug !== existing.slug) {
      const slugTaken = await prisma.footerPage.findFirst({
        where: { slug, NOT: { id } },
      });
      if (slugTaken) {
        return NextResponse.json({ error: 'Ce slug existe deja' }, { status: 400 });
      }
    }

    const page = await prisma.footerPage.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(slug !== undefined && { slug }),
        ...(content !== undefined && { content }),
        ...(isVisible !== undefined && { isVisible }),
        ...(order !== undefined && { order }),
      },
    });

    return NextResponse.json({ page });
  } catch (error) {
    console.error('Error updating footer page:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE - Delete a footer page
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 401 });
  }

  try {
    const { id } = await params;

    await prisma.footerPage.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting footer page:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
