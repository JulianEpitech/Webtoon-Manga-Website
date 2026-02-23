import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Helper function to group records by date
function groupByDate<T extends { createdAt?: Date; lastReadAt?: Date }>(
  records: T[],
  dateField: 'createdAt' | 'lastReadAt' = 'createdAt'
): { date: string; count: number }[] {
  const dateMap = new Map<string, number>();
  records.forEach(record => {
    const dateValue = dateField === 'createdAt' ? record.createdAt : record.lastReadAt;
    if (dateValue) {
      const dateStr = dateValue.toISOString().split('T')[0];
      dateMap.set(dateStr, (dateMap.get(dateStr) || 0) + 1);
    }
  });
  return Array.from(dateMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Helper function to fill missing days with 0
function fillMissingDays(
  data: { date: string; count: number }[],
  now: Date,
  days: number = 30
): { date: string; count: number }[] {
  const result: { date: string; count: number }[] = [];
  const dateMap = new Map(data.map(d => [d.date, d.count]));

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];
    result.push({
      date: dateStr,
      count: dateMap.get(dateStr) || 0,
    });
  }
  return result;
}

// Helper function to categorize users by level
function categorizeByLevel(users: { currentLevel: number }[]): { range: string; count: number }[] {
  const ranges: Record<string, number> = {
    '1-10': 0,
    '11-25': 0,
    '26-50': 0,
    '51-75': 0,
    '76+': 0,
  };

  users.forEach(u => {
    if (u.currentLevel <= 10) ranges['1-10']++;
    else if (u.currentLevel <= 25) ranges['11-25']++;
    else if (u.currentLevel <= 50) ranges['26-50']++;
    else if (u.currentLevel <= 75) ranges['51-75']++;
    else ranges['76+']++;
  });

  return [
    { range: '1-10', count: ranges['1-10'] },
    { range: '11-25', count: ranges['11-25'] },
    { range: '26-50', count: ranges['26-50'] },
    { range: '51-75', count: ranges['51-75'] },
    { range: '76+', count: ranges['76+'] },
  ].filter(r => r.count > 0);
}

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // ==================== USERS STATISTICS ====================
    const [
      totalUsers,
      totalAdmins,
      usersLast7Days,
      usersLast30Days,
      usersPerDayRaw,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.user.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
      }),
    ]);

    const usersPerDay = fillMissingDays(groupByDate(usersPerDayRaw), now);

    // ==================== MANGA STATISTICS ====================
    const [
      totalMangas,
      totalWebtoons,
      mangasOngoing,
      mangasCompleted,
      mangasHiatus,
    ] = await Promise.all([
      prisma.manga.count({ where: { type: 'manga' } }),
      prisma.manga.count({ where: { type: 'webtoon' } }),
      prisma.manga.count({ where: { status: 'ongoing' } }),
      prisma.manga.count({ where: { status: 'completed' } }),
      prisma.manga.count({ where: { status: 'hiatus' } }),
    ]);

    // Top 10 most viewed mangas
    const topViewedMangas = await prisma.manga.findMany({
      select: {
        title: true,
        slug: true,
        cover: true,
        views: true,
        type: true,
      },
      orderBy: { views: 'desc' },
      take: 10,
    });

    // Top 10 most favorited mangas
    const topFavoritedMangas = await prisma.manga.findMany({
      select: {
        title: true,
        slug: true,
        cover: true,
        type: true,
        _count: {
          select: { favorites: true },
        },
      },
      orderBy: {
        favorites: { _count: 'desc' },
      },
      take: 10,
    });

    // ==================== CHAPTER STATISTICS ====================
    const [
      totalChapters,
      premiumChapters,
      normalChapters,
      chaptersLast7Days,
      chaptersLast30Days,
      chaptersPerDayRaw,
    ] = await Promise.all([
      prisma.chapter.count(),
      prisma.chapter.count({ where: { type: 'PREMIUM' } }),
      prisma.chapter.count({ where: { type: 'NORMAL' } }),
      prisma.chapter.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.chapter.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.chapter.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
      }),
    ]);

    const chaptersPerDay = fillMissingDays(groupByDate(chaptersPerDayRaw), now);

    // ==================== ENGAGEMENT STATISTICS ====================
    const [
      totalFavorites,
      totalComments,
      totalViews,
      totalChapterViews,
      commentsPerDayRaw,
    ] = await Promise.all([
      prisma.favorite.count(),
      prisma.comment.count(),
      prisma.manga.aggregate({ _sum: { views: true } }),
      prisma.chapter.aggregate({ _sum: { views: true } }),
      prisma.comment.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
      }),
    ]);

    const commentsPerDay = fillMissingDays(groupByDate(commentsPerDayRaw), now);

    // ==================== XP/LEVELS STATISTICS ====================
    const [xpStats, allUserLevels] = await Promise.all([
      prisma.userXP.aggregate({
        _sum: { totalXP: true },
        _avg: { totalXP: true, currentLevel: true },
        _max: { totalXP: true, currentLevel: true },
      }),
      prisma.userXP.findMany({
        select: { currentLevel: true },
      }),
    ]);

    const usersByLevel = categorizeByLevel(allUserLevels);

    // Top 10 users by XP
    const topXPUsers = await prisma.userXP.findMany({
      select: {
        totalXP: true,
        currentLevel: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            customAvatar: true,
          },
        },
      },
      orderBy: { totalXP: 'desc' },
      take: 10,
    });

    // ==================== READING STATISTICS ====================
    const totalReadingHistories = await prisma.readingHistory.count();
    const totalChaptersRead = await prisma.readingHistoryChapter.count();

    // Active readers (users who read in the last 7 days)
    const activeReaders = await prisma.readingHistory.groupBy({
      by: ['userId'],
      where: {
        lastReadAt: { gte: sevenDaysAgo },
      },
    });

    // ==================== NOTIFICATIONS STATISTICS ====================
    const [
      totalNotifications,
      unreadNotifications,
    ] = await Promise.all([
      prisma.notification.count(),
      prisma.notification.count({ where: { read: false } }),
    ]);

    return NextResponse.json({
      success: true,
      statistics: {
        users: {
          total: totalUsers,
          admins: totalAdmins,
          regularUsers: totalUsers - totalAdmins,
          last7Days: usersLast7Days,
          last30Days: usersLast30Days,
          perDay: usersPerDay,
        },
        mangas: {
          total: totalMangas + totalWebtoons,
          mangas: totalMangas,
          webtoons: totalWebtoons,
          ongoing: mangasOngoing,
          completed: mangasCompleted,
          hiatus: mangasHiatus,
          topViewed: topViewedMangas,
          topFavorited: topFavoritedMangas.map(m => ({
            ...m,
            favoriteCount: m._count.favorites,
          })),
        },
        chapters: {
          total: totalChapters,
          premium: premiumChapters,
          normal: normalChapters,
          last7Days: chaptersLast7Days,
          last30Days: chaptersLast30Days,
          perDay: chaptersPerDay,
        },
        engagement: {
          totalFavorites,
          totalComments,
          totalMangaViews: totalViews._sum.views || 0,
          totalChapterViews: totalChapterViews._sum.views || 0,
          commentsPerDay: commentsPerDay,
          totalReadingHistories,
          totalChaptersRead,
          activeReaders: activeReaders.length,
        },
        xp: {
          totalXPAwarded: xpStats._sum.totalXP || 0,
          averageXP: Math.round(xpStats._avg.totalXP || 0),
          averageLevel: Math.round(xpStats._avg.currentLevel || 0),
          maxXP: xpStats._max.totalXP || 0,
          maxLevel: xpStats._max.currentLevel || 0,
          usersByLevel: usersByLevel,
          topUsers: topXPUsers.map(u => ({
            username: u.user.username,
            avatar: u.user.customAvatar || u.user.avatar,
            totalXP: u.totalXP,
            level: u.currentLevel,
          })),
        },
        notifications: {
          total: totalNotifications,
          unread: unreadNotifications,
          readRate: totalNotifications > 0
            ? Math.round(((totalNotifications - unreadNotifications) / totalNotifications) * 100)
            : 0,
        },
      },
    });
  } catch (error) {
    console.error('[Statistics] Error:', error);
    // Return more details in development
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : '';
    return NextResponse.json({
      error: 'Erreur serveur',
      details: process.env.NODE_ENV === 'development' ? { message: errorMessage, stack: errorStack } : undefined
    }, { status: 500 });
  }
}
