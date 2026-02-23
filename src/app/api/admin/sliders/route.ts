import { NextRequest, NextResponse } from 'next/server';
import { getSliders } from '@/lib/db-prisma';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/api-auth';

export async function GET() {
  try {
    const sliders = await getSliders();
    return NextResponse.json(sliders);
  } catch (error) {
    console.error('[Sliders] GET error:', error);
    return NextResponse.json({ error: 'Failed to read sliders' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { featuredSliders } = body;

    // Delete existing sliders
    await prisma.sliderManga.deleteMany();
    await prisma.slider.deleteMany();

    // Create new sliders
    if (featuredSliders && Array.isArray(featuredSliders)) {
      for (let i = 0; i < featuredSliders.length; i++) {
        const sliderData = featuredSliders[i];

        const slider = await prisma.slider.create({
          data: {
            order: i,
          },
        });

        // Add mangas to slider
        if (sliderData.mangaIds && Array.isArray(sliderData.mangaIds)) {
          for (let j = 0; j < sliderData.mangaIds.length; j++) {
            try {
              await prisma.sliderManga.create({
                data: {
                  sliderId: slider.id,
                  mangaSlug: sliderData.mangaIds[j],
                  order: j,
                },
              });
            } catch (e) {
              console.warn(`[Sliders] Manga ${sliderData.mangaIds[j]} not found, skipping`);
            }
          }
        }
      }
    }

    const newSliders = await getSliders();
    return NextResponse.json({ success: true, data: newSliders });
  } catch (error) {
    console.error('[Sliders] PUT error:', error);
    return NextResponse.json({ error: 'Failed to save sliders' }, { status: 500 });
  }
}
