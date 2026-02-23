import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    if (!admin) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        customAvatar: true,
        selectedProfileAvatar: { select: { imageUrl: true } },
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedUsers = users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      avatar: u.avatar,
      customAvatar: u.customAvatar || u.selectedProfileAvatar?.imageUrl,
      role: u.role === 'ADMIN' ? 'admin' : 'user',
      createdAt: u.createdAt,
    }));

    return NextResponse.json({ users: formattedUsers });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
