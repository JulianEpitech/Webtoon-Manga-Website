import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';
import { validateImageFile, FILE_SIZE_LIMITS } from '@/lib/image-validation';

const CUSTOMIZATION_DIR = 'uploads/customization';

// GET: Get all banners and avatars
export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'banner', 'avatar', or null for both

    const [banners, avatars] = await Promise.all([
      type === 'avatar' ? [] : prisma.profileBanner.findMany({
        orderBy: [{ requiredLevel: 'asc' }, { createdAt: 'desc' }]
      }),
      type === 'banner' ? [] : prisma.profileAvatar.findMany({
        orderBy: [{ requiredLevel: 'asc' }, { createdAt: 'desc' }]
      })
    ]);

    return NextResponse.json({ banners, avatars });
  } catch (error) {
    console.error('[Customization API] GET error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST: Create a new banner or avatar (with image upload)
export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const type = formData.get('type') as string; // 'banner' or 'avatar'
    const name = formData.get('name') as string;
    const requiredLevel = parseInt(formData.get('requiredLevel') as string) || 1;
    const isDefault = formData.get('isDefault') === 'true';
    const file = formData.get('file') as File | null;

    if (!type || !name) {
      return NextResponse.json({ error: 'Type et nom requis' }, { status: 400 });
    }

    if (!file) {
      return NextResponse.json({ error: 'Image requise' }, { status: 400 });
    }

    // Validate image file (MIME type + magic bytes + size limit)
    const validation = await validateImageFile(file, FILE_SIZE_LIMITS.admin);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Create upload directory
    const typeDir = type === 'banner' ? 'banners' : 'avatars';
    const uploadDir = path.join(process.cwd(), 'public', CUSTOMIZATION_DIR, typeDir);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Save file
    const ext = path.extname(file.name).toLowerCase();
    const filename = `${Date.now()}-${Math.random().toString(36).substring(7)}${ext}`;
    const filePath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    const imageUrl = `/${CUSTOMIZATION_DIR}/${typeDir}/${filename}`;

    // If setting as default, unset other defaults
    if (isDefault) {
      if (type === 'banner') {
        await prisma.profileBanner.updateMany({
          where: { isDefault: true },
          data: { isDefault: false }
        });
      } else {
        await prisma.profileAvatar.updateMany({
          where: { isDefault: true },
          data: { isDefault: false }
        });
      }
    }

    // Create database entry
    let item;
    if (type === 'banner') {
      item = await prisma.profileBanner.create({
        data: { name, imageUrl, requiredLevel, isDefault }
      });
    } else {
      item = await prisma.profileAvatar.create({
        data: { name, imageUrl, requiredLevel, isDefault }
      });
    }

    return NextResponse.json({ success: true, item });
  } catch (error) {
    console.error('[Customization API] POST error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// PUT: Update a banner or avatar
export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const type = formData.get('type') as string;
    const id = formData.get('id') as string;
    const name = formData.get('name') as string;
    const requiredLevel = parseInt(formData.get('requiredLevel') as string) || 1;
    const isDefault = formData.get('isDefault') === 'true';
    const file = formData.get('file') as File | null;

    if (!type || !id || !name) {
      return NextResponse.json({ error: 'Type, id et nom requis' }, { status: 400 });
    }

    let imageUrl: string | undefined;

    // Handle new file upload
    if (file) {
      // Validate image file (MIME type + magic bytes + size limit)
      const validation = await validateImageFile(file, FILE_SIZE_LIMITS.admin);

      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      const typeDir = type === 'banner' ? 'banners' : 'avatars';
      const uploadDir = path.join(process.cwd(), 'public', CUSTOMIZATION_DIR, typeDir);
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // Delete old file
      const existing = type === 'banner'
        ? await prisma.profileBanner.findUnique({ where: { id } })
        : await prisma.profileAvatar.findUnique({ where: { id } });

      if (existing?.imageUrl) {
        const oldPath = path.join(process.cwd(), 'public', existing.imageUrl);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      // Save new file
      const ext = path.extname(file.name).toLowerCase();
      const filename = `${Date.now()}-${Math.random().toString(36).substring(7)}${ext}`;
      const filePath = path.join(uploadDir, filename);
      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(filePath, buffer);

      imageUrl = `/${CUSTOMIZATION_DIR}/${typeDir}/${filename}`;
    }

    // If setting as default, unset other defaults
    if (isDefault) {
      if (type === 'banner') {
        await prisma.profileBanner.updateMany({
          where: { isDefault: true, id: { not: id } },
          data: { isDefault: false }
        });
      } else {
        await prisma.profileAvatar.updateMany({
          where: { isDefault: true, id: { not: id } },
          data: { isDefault: false }
        });
      }
    }

    // Update database entry
    let item;
    if (type === 'banner') {
      item = await prisma.profileBanner.update({
        where: { id },
        data: {
          name,
          requiredLevel,
          isDefault,
          ...(imageUrl && { imageUrl })
        }
      });
    } else {
      item = await prisma.profileAvatar.update({
        where: { id },
        data: {
          name,
          requiredLevel,
          isDefault,
          ...(imageUrl && { imageUrl })
        }
      });
    }

    return NextResponse.json({ success: true, item });
  } catch (error) {
    console.error('[Customization API] PUT error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// DELETE: Delete a banner or avatar
export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const id = searchParams.get('id');

    if (!type || !id) {
      return NextResponse.json({ error: 'Type et id requis' }, { status: 400 });
    }

    // Get item to delete file
    const existing = type === 'banner'
      ? await prisma.profileBanner.findUnique({ where: { id } })
      : await prisma.profileAvatar.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: 'Élément non trouvé' }, { status: 404 });
    }

    // Delete file
    if (existing.imageUrl) {
      const filePath = path.join(process.cwd(), 'public', existing.imageUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Delete database entry
    if (type === 'banner') {
      await prisma.profileBanner.delete({ where: { id } });
    } else {
      await prisma.profileAvatar.delete({ where: { id } });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Customization API] DELETE error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
