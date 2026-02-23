import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;

    // Find user by username
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        avatar: true,
        customBanner: true,
        customAvatar: true,
        createdAt: true,
        selectedProfileBanner: {
          select: {
            id: true,
            name: true,
            imageUrl: true,
          },
        },
        selectedProfileAvatar: {
          select: {
            id: true,
            name: true,
            imageUrl: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Get user XP data with chapters read count and active time
    const userXP = await prisma.userXP.findUnique({
      where: { userId: user.id },
      select: {
        totalXP: true,
        currentLevel: true,
        activeTimeMinutes: true,
        _count: {
          select: { chaptersRead: true },
        },
      },
    });

    // Get badges based on user stats
    const allBadges = await prisma.badge.findMany();
    const earnedBadges = allBadges.filter(badge => {
      const value = parseInt(badge.conditionValue) || 0;
      switch (badge.conditionType) {
        case 'chapters_read':
          return (userXP?._count?.chaptersRead || 0) >= value;
        case 'active_time':
          return (userXP?.activeTimeMinutes || 0) >= value;
        case 'level':
          return (userXP?.currentLevel || 1) >= value;
        case 'total_xp':
          return (userXP?.totalXP || 0) >= value;
        default:
          return false;
      }
    });

    // Count comments
    const commentsCount = await prisma.comment.count({
      where: { userId: user.id },
    });

    // Get user favorites with manga details
    const userFavorites = await prisma.favorite.findMany({
      where: { userId: user.id },
      include: {
        manga: {
          select: {
            slug: true,
            title: true,
            cover: true,
            type: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get level config for current level
    const levelConfig = await prisma.levelConfig.findFirst({
      where: { level: userXP?.currentLevel || 1 },
    });

    return NextResponse.json({
      user: {
        username: user.username,
        avatar: user.avatar,
        customAvatar: user.customAvatar,
        profileBanner: user.customBanner || user.selectedProfileBanner?.imageUrl || null,
        profileAvatar: user.customAvatar || user.selectedProfileAvatar?.imageUrl || null,
        createdAt: user.createdAt.toISOString(),
      },
      stats: {
        totalXP: userXP?.totalXP || 0,
        currentLevel: userXP?.currentLevel || 1,
        levelName: levelConfig?.title || 'Débutant',
        chaptersRead: userXP?._count?.chaptersRead || 0,
        comments: commentsCount,
        favorites: userFavorites.length,
        activeTimeMinutes: userXP?.activeTimeMinutes || 0,
      },
      badges: earnedBadges.map(badge => ({
        id: badge.id,
        name: badge.name,
        description: badge.description,
        icon: badge.icon,
        rarity: badge.rarity.toLowerCase(),
      })),
      favorites: userFavorites.map(fav => ({
        slug: fav.manga.slug,
        title: fav.manga.title,
        cover: fav.manga.cover,
        type: fav.manga.type.toLowerCase(),
      })),
    });
  } catch (error) {
    console.error('Error fetching public profile:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
