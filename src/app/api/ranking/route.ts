import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getLevelsConfig } from '@/lib/db-prisma';

export async function GET() {
  try {
    // Get top 20 users by level (then by XP for ties)
    const topUsers = await prisma.userXP.findMany({
      take: 20,
      orderBy: [
        { currentLevel: 'desc' },
        { totalXP: 'desc' },
      ],
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            customAvatar: true,
            role: true,
          },
        },
      },
    });

    // Get level titles from config
    const config = await getLevelsConfig();
    const levels = config.levels || [];

    // Map users with their titles
    const ranking = topUsers.map((userXP, index) => {
      const userLevelConfig = levels.find(l => l.level === userXP.currentLevel);
      return {
        rank: index + 1,
        userId: userXP.user.id,
        username: userXP.user.username,
        avatar: userXP.user.customAvatar || userXP.user.avatar,
        role: userXP.user.role,
        level: userXP.currentLevel,
        title: userLevelConfig?.title || 'Debutant',
        totalXP: userXP.totalXP,
      };
    });

    return NextResponse.json({
      success: true,
      ranking,
    });
  } catch (error) {
    console.error('[Ranking] Error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
