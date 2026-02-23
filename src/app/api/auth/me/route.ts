import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Non autorise' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];
    const tokenUser = verifyToken(token);

    if (!tokenUser) {
      return NextResponse.json(
        { error: 'Token invalide' },
        { status: 401 }
      );
    }

    // Récupérer le rôle actuel depuis la base de données avec les relations
    const dbUser = await prisma.user.findUnique({
      where: { id: tokenUser.id },
      include: {
        selectedProfileAvatar: { select: { imageUrl: true } },
        selectedProfileBanner: { select: { imageUrl: true } },
      }
    });

    if (!dbUser) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      );
    }

    // Retourner les infos avec le rôle actuel de la DB
    // Priority: customAvatar > selectedProfileAvatar > avatar
    return NextResponse.json({
      user: {
        id: dbUser.id,
        username: dbUser.username,
        email: dbUser.email,
        avatar: dbUser.customAvatar || dbUser.selectedProfileAvatar?.imageUrl || dbUser.avatar,
        customAvatar: dbUser.customAvatar,
        customBanner: dbUser.customBanner || dbUser.selectedProfileBanner?.imageUrl,
        role: dbUser.role === 'ADMIN' ? 'admin' : 'user',
      },
    });
  } catch (error) {
    console.error('Auth check error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
