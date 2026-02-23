import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    if (!admin) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Get all users with their XP data
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        customAvatar: true,
        selectedProfileAvatar: {
          select: { imageUrl: true }
        },
        createdAt: true,
        xpData: {
          select: {
            totalXP: true,
            currentLevel: true,
            activeTimeMinutes: true,
            _count: {
              select: { chaptersRead: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Format users data
    const formattedUsers = users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      avatar: u.customAvatar || u.selectedProfileAvatar?.imageUrl || u.avatar,
      createdAt: u.createdAt.toISOString(),
      xp: u.xpData?.totalXP || 0,
      level: u.xpData?.currentLevel || 1,
      activeTimeMinutes: u.xpData?.activeTimeMinutes || 0,
      chaptersRead: u.xpData?._count?.chaptersRead || 0
    }));

    // Sort by XP (descending)
    formattedUsers.sort((a, b) => b.xp - a.xp);

    // Calculate stats
    const totalXP = formattedUsers.reduce((sum, u) => sum + u.xp, 0);
    const totalChaptersRead = formattedUsers.reduce((sum, u) => sum + u.chaptersRead, 0);
    const totalActiveMinutes = formattedUsers.reduce((sum, u) => sum + u.activeTimeMinutes, 0);
    const avgLevel = formattedUsers.length > 0
      ? Math.round(formattedUsers.reduce((sum, u) => sum + u.level, 0) / formattedUsers.length * 10) / 10
      : 1;

    return NextResponse.json({
      users: formattedUsers,
      stats: {
        totalUsers: formattedUsers.length,
        totalXP,
        totalChaptersRead,
        totalActiveMinutes,
        avgLevel
      }
    });
  } catch (error) {
    console.error('[Admin XP API] Error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
