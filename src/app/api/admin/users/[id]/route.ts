import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { requireAdmin } from '@/lib/api-auth';

// GET: Get specific user details for editing
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        role: true,
        createdAt: true,
        customBanner: true,
        customAvatar: true,
        selectedProfileBannerId: true,
        selectedProfileAvatarId: true,
        selectedProfileBanner: {
          select: { id: true, name: true, imageUrl: true }
        },
        selectedProfileAvatar: {
          select: { id: true, name: true, imageUrl: true }
        },
        xpData: {
          select: {
            totalXP: true,
            currentLevel: true,
            activeTimeMinutes: true,
            _count: { select: { chaptersRead: true } }
          }
        },
        favorites: {
          select: {
            mangaSlug: true,
            manga: { select: { title: true, cover: true } }
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Get all available banners and avatars
    const [banners, avatars] = await Promise.all([
      prisma.profileBanner.findMany({ orderBy: { requiredLevel: 'asc' } }),
      prisma.profileAvatar.findMany({ orderBy: { requiredLevel: 'asc' } })
    ]);

    return NextResponse.json({
      user: {
        ...user,
        role: user.role === 'ADMIN' ? 'admin' : 'user',
        xp: user.xpData?.totalXP || 0,
        level: user.xpData?.currentLevel || 1,
        activeTimeMinutes: user.xpData?.activeTimeMinutes || 0,
        chaptersRead: user.xpData?._count?.chaptersRead || 0,
        favoritesCount: user.favorites.length,
        favorites: user.favorites.map(f => ({
          slug: f.mangaSlug,
          title: f.manga.title,
          cover: f.manga.cover
        }))
      },
      banners,
      avatars
    });
  } catch (error) {
    console.error('[Admin User API] GET error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// PUT: Update user data
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const contentType = request.headers.get('content-type') || '';

    let updateData: Record<string, unknown> = {};
    let xpUpdateData: Record<string, unknown> = {};

    if (contentType.includes('multipart/form-data')) {
      // Handle FormData (for file uploads)
      const formData = await request.formData();
      const type = formData.get('type') as string;
      const file = formData.get('file') as File | null;

      if (type === 'customBanner' || type === 'customAvatar') {
        if (!file) {
          return NextResponse.json({ error: 'Fichier requis' }, { status: 400 });
        }

        // Create upload directory
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'customization', 'users', id);
        await mkdir(uploadDir, { recursive: true });

        // Generate filename
        const ext = file.name.split('.').pop() || 'png';
        const filename = `${type === 'customBanner' ? 'banner' : 'avatar'}-${Date.now()}.${ext}`;
        const filePath = path.join(uploadDir, filename);

        // Save file
        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(filePath, buffer);

        const imageUrl = `/uploads/customization/users/${id}/${filename}`;

        if (type === 'customBanner') {
          updateData.customBanner = imageUrl;
          updateData.selectedProfileBannerId = null;
        } else {
          updateData.customAvatar = imageUrl;
          updateData.selectedProfileAvatarId = null;
        }
      }
    } else {
      // Handle JSON body
      const body = await request.json();
      const { xp, activeTimeMinutes, role, selectedBannerId, selectedAvatarId, customBanner, customAvatar } = body;

      // Update XP data
      if (xp !== undefined) {
        xpUpdateData.totalXP = parseInt(xp);
        // Recalculate level based on XP
        const levelConfigs = await prisma.levelConfig.findMany({ orderBy: { xpRequired: 'desc' } });
        const newLevel = levelConfigs.find(l => parseInt(xp) >= l.xpRequired)?.level || 1;
        xpUpdateData.currentLevel = newLevel;
      }

      if (activeTimeMinutes !== undefined) {
        xpUpdateData.activeTimeMinutes = parseInt(activeTimeMinutes);
      }

      // Update user data
      if (role !== undefined) {
        updateData.role = role === 'admin' ? 'ADMIN' : 'USER';
      }

      if (selectedBannerId !== undefined) {
        updateData.selectedProfileBannerId = selectedBannerId || null;
        if (selectedBannerId) {
          updateData.customBanner = null;
        }
      }

      if (selectedAvatarId !== undefined) {
        updateData.selectedProfileAvatarId = selectedAvatarId || null;
        if (selectedAvatarId) {
          updateData.customAvatar = null;
        }
      }

      if (customBanner !== undefined) {
        updateData.customBanner = customBanner;
        if (customBanner) {
          updateData.selectedProfileBannerId = null;
        }
      }

      if (customAvatar !== undefined) {
        updateData.customAvatar = customAvatar;
        if (customAvatar) {
          updateData.selectedProfileAvatarId = null;
        }
      }
    }

    // Update user
    if (Object.keys(updateData).length > 0) {
      await prisma.user.update({
        where: { id },
        data: updateData
      });
    }

    // Update XP data
    if (Object.keys(xpUpdateData).length > 0) {
      await prisma.userXP.upsert({
        where: { userId: id },
        update: xpUpdateData,
        create: {
          userId: id,
          totalXP: (xpUpdateData.totalXP as number) || 0,
          currentLevel: (xpUpdateData.currentLevel as number) || 1,
          activeTimeMinutes: (xpUpdateData.activeTimeMinutes as number) || 0
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Admin User API] PUT error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE: Delete user
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const { id } = await params;

    await prisma.user.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Admin User API] DELETE error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
