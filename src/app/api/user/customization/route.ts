import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getOrCreateUserXP } from '@/lib/db-prisma';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { validateImageFile, FILE_SIZE_LIMITS } from '@/lib/image-validation';

const CUSTOM_UPLOAD_MIN_LEVEL = 10;

// Helper: Verify JWT and get user ID
async function verifyUser(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) return null;
    const user = verifyToken(token);
    return user?.id || null;
  } catch {
    return null;
  }
}

// GET: Get all customization items with user's unlock status and current selection
export async function GET() {
  const userId = await verifyUser();

  if (!userId) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  try {
    // Get user's current selections
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        selectedProfileBannerId: true,
        selectedProfileAvatarId: true,
        customBanner: true,
        customAvatar: true,
      }
    });

    // Get user's XP data (creates record if doesn't exist)
    const userXP = await getOrCreateUserXP(userId);
    const userLevel = userXP.currentLevel;

    // Get all banners and avatars
    const [banners, avatars] = await Promise.all([
      prisma.profileBanner.findMany({
        orderBy: [{ requiredLevel: 'asc' }, { createdAt: 'desc' }]
      }),
      prisma.profileAvatar.findMany({
        orderBy: [{ requiredLevel: 'asc' }, { createdAt: 'desc' }]
      })
    ]);

    // Add unlocked status to each item
    const bannersWithStatus = banners.map(banner => ({
      ...banner,
      isUnlocked: userLevel >= banner.requiredLevel,
      isSelected: banner.id === user?.selectedProfileBannerId && !user?.customBanner
    }));

    const avatarsWithStatus = avatars.map(avatar => ({
      ...avatar,
      isUnlocked: userLevel >= avatar.requiredLevel,
      isSelected: avatar.id === user?.selectedProfileAvatarId && !user?.customAvatar
    }));

    return NextResponse.json({
      banners: bannersWithStatus,
      avatars: avatarsWithStatus,
      userLevel,
      selectedBannerId: user?.selectedProfileBannerId,
      selectedAvatarId: user?.selectedProfileAvatarId,
      customBanner: user?.customBanner,
      customAvatar: user?.customAvatar,
      canUploadCustom: userLevel >= CUSTOM_UPLOAD_MIN_LEVEL
    });
  } catch (error) {
    console.error('[User Customization API] GET error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST: Update user's selected banner or avatar (JSON body)
export async function POST(request: NextRequest) {
  const userId = await verifyUser();

  if (!userId) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { type, itemId } = body;

    if (!type || (type !== 'banner' && type !== 'avatar')) {
      return NextResponse.json({ error: 'Type invalide' }, { status: 400 });
    }

    // Get user's current level (creates record if doesn't exist)
    const userXP = await getOrCreateUserXP(userId);
    const userLevel = userXP.currentLevel;

    // If itemId is provided, check if the item exists and is unlocked
    if (itemId) {
      const item = type === 'banner'
        ? await prisma.profileBanner.findUnique({ where: { id: itemId } })
        : await prisma.profileAvatar.findUnique({ where: { id: itemId } });

      if (!item) {
        return NextResponse.json({ error: 'Élément non trouvé' }, { status: 404 });
      }

      if (userLevel < item.requiredLevel) {
        return NextResponse.json({ error: 'Niveau insuffisant' }, { status: 403 });
      }
    }

    // Update user's selection and clear custom image
    const updateData = type === 'banner'
      ? { selectedProfileBannerId: itemId || null, customBanner: null }
      : { selectedProfileAvatarId: itemId || null, customAvatar: null };

    await prisma.user.update({
      where: { id: userId },
      data: updateData
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[User Customization API] POST error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// PUT: Upload custom banner or avatar (FormData)
export async function PUT(request: NextRequest) {
  const userId = await verifyUser();

  if (!userId) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  try {
    // Get user's current level (creates record if doesn't exist)
    const userXP = await getOrCreateUserXP(userId);
    const userLevel = userXP.currentLevel;

    if (userLevel < CUSTOM_UPLOAD_MIN_LEVEL) {
      return NextResponse.json(
        { error: `Niveau ${CUSTOM_UPLOAD_MIN_LEVEL} requis pour uploader une image personnalisée` },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const type = formData.get('type') as string;
    const file = formData.get('file') as File | null;

    if (!type || (type !== 'banner' && type !== 'avatar')) {
      return NextResponse.json({ error: 'Type invalide' }, { status: 400 });
    }

    if (!file) {
      return NextResponse.json({ error: 'Fichier requis' }, { status: 400 });
    }

    // Validate image file (MIME type + magic bytes + size limit)
    // Classic accounts have 100MB limit for custom banners
    const maxFileSize = FILE_SIZE_LIMITS.classic;
    const validation = await validateImageFile(file, maxFileSize);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Create upload directory
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'customization', 'users', userId);
    await mkdir(uploadDir, { recursive: true });

    // Generate filename
    const ext = file.name.split('.').pop() || 'png';
    const filename = `${type}-${Date.now()}.${ext}`;
    const filePath = path.join(uploadDir, filename);

    // Save file
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    const imageUrl = `/uploads/customization/users/${userId}/${filename}`;

    // Update user's custom image and clear predefined selection
    const updateData = type === 'banner'
      ? { customBanner: imageUrl, selectedProfileBannerId: null }
      : { customAvatar: imageUrl, selectedProfileAvatarId: null };

    await prisma.user.update({
      where: { id: userId },
      data: updateData
    });

    return NextResponse.json({ success: true, imageUrl });
  } catch (error) {
    console.error('[User Customization API] PUT error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// DELETE: Remove custom banner or avatar
export async function DELETE(request: NextRequest) {
  const userId = await verifyUser();

  if (!userId) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    if (!type || (type !== 'banner' && type !== 'avatar')) {
      return NextResponse.json({ error: 'Type invalide' }, { status: 400 });
    }

    const updateData = type === 'banner'
      ? { customBanner: null }
      : { customAvatar: null };

    await prisma.user.update({
      where: { id: userId },
      data: updateData
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[User Customization API] DELETE error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
