import { NextRequest, NextResponse } from 'next/server';
import { getAppSettings, updateAppSettings } from '@/lib/db-prisma';
import { requireAdmin } from '@/lib/api-auth';

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const settings = await getAppSettings();
    return NextResponse.json(settings);
  } catch (error) {
    console.error('[Settings] GET error:', error);
    return NextResponse.json({ error: 'Erreur de lecture' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const body = await request.json();

    const currentSettings = await getAppSettings() as Record<string, unknown>;

    const newSettings = {
      ...currentSettings,
      patreonBanner: {
        imageUrl: body.imageUrl || '',
        backgroundImage: body.backgroundImage || '',
        link: body.link,
        title: body.title,
        subtitle: body.subtitle,
        price: body.price,
        buttonText: body.buttonText,
        mainDescription: body.mainDescription,
        featureBadge: body.featureBadge,
        featureTitle: body.featureTitle,
        featureDescription: body.featureDescription,
      },
    };

    await updateAppSettings(newSettings);

    return NextResponse.json({ success: true, settings: newSettings.patreonBanner });
  } catch (error) {
    console.error('Settings error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
