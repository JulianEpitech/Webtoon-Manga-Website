import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import {
  getOrCreateUserXP,
  getReadingHistory,
  getBadges,
  getMangas,
} from '@/lib/db-prisma';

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

// Check if user has earned a badge
function checkBadgeCondition(
  badge: { condition: { type: string; value: string } },
  userXP: { totalXP: number; currentLevel: number; activeTimeMinutes: number; commentedXP?: string[]; favoritedMangasXP?: string[] },
  chaptersRead: number
): boolean {
  const { type, value } = badge.condition;
  const numValue = parseInt(value) || 0;

  switch (type) {
    case 'chapters_read':
      return chaptersRead >= numValue;
    case 'active_time':
      return userXP.activeTimeMinutes >= numValue;
    case 'level':
      return userXP.currentLevel >= numValue;
    case 'total_xp':
      return userXP.totalXP >= numValue;
    case 'comments':
      return (userXP.commentedXP?.length || 0) >= numValue;
    case 'favorites':
      return (userXP.favoritedMangasXP?.length || 0) >= numValue;
    case 'special':
      return false;
    default:
      return false;
  }
}

export async function GET() {
  try {
    const userId = await verifyUser();

    if (!userId) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const userXP = await getOrCreateUserXP(userId);
    const readingHistory = await getReadingHistory(userId);
    const badgesConfig = await getBadges();
    const mangas = await getMangas();

    // Calculate total chapters read from reading history
    let totalChaptersRead = 0;
    const allReadDates: Date[] = [];

    readingHistory.forEach(history => {
      totalChaptersRead += history.chapters.length;
      history.chapters.forEach(ch => {
        allReadDates.push(new Date(ch.readAt));
      });
    });

    // If no reading history, use XP data
    if (totalChaptersRead === 0) {
      totalChaptersRead = userXP.chaptersRead.length;
      userXP.chaptersRead.forEach(cr => {
        allReadDates.push(new Date(cr.readAt));
      });
    }

    const uniqueMangas = readingHistory.length > 0
      ? readingHistory.length
      : new Set(userXP.chaptersRead.map(c => c.chapterKey.split('-')[0])).size;

    // Calculate streaks
    let currentStreak = 0;
    let longestStreak = 0;

    const uniqueReadDates = [...new Set(allReadDates.map(d => d.toDateString()))]
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    if (uniqueReadDates.length > 0) {
      const today = new Date().toDateString();
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      let tempStreak = 1;

      if (uniqueReadDates[0] === today || uniqueReadDates[0] === yesterday) {
        currentStreak = 1;
        for (let i = 1; i < uniqueReadDates.length; i++) {
          const prevDate = new Date(uniqueReadDates[i - 1]);
          const currDate = new Date(uniqueReadDates[i]);
          const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / 86400000);

          if (diffDays === 1) {
            currentStreak++;
          } else {
            break;
          }
        }
      }

      // Calculate longest streak
      for (let i = 1; i < uniqueReadDates.length; i++) {
        const prevDate = new Date(uniqueReadDates[i - 1]);
        const currDate = new Date(uniqueReadDates[i]);
        const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / 86400000);

        if (diffDays === 1) {
          tempStreak++;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak, currentStreak);
    }

    // Calculate average chapters per day
    const firstReadDate = uniqueReadDates.length > 0
      ? uniqueReadDates[uniqueReadDates.length - 1]
      : new Date().toDateString();
    const accountAge = Math.max(1, Math.floor(
      (Date.now() - new Date(firstReadDate).getTime()) / 86400000
    ));
    const averageChaptersPerDay = Math.round((totalChaptersRead / accountAge) * 10) / 10;

    // Check earned badges
    const earnedBadges = badgesConfig.badges
      .filter(badge => checkBadgeCondition(badge, userXP, totalChaptersRead))
      .map(badge => ({ ...badge, earned: true, earnedAt: new Date().toISOString() }));

    const availableBadges = badgesConfig.badges
      .filter(badge => !checkBadgeCondition(badge, userXP, totalChaptersRead))
      .map(badge => {
        let progress = 0;
        const { type, value } = badge.condition;
        const numValue = parseInt(value) || 0;

        switch (type) {
          case 'chapters_read':
            progress = Math.min(100, (totalChaptersRead / numValue) * 100);
            break;
          case 'active_time':
            progress = Math.min(100, (userXP.activeTimeMinutes / numValue) * 100);
            break;
          case 'level':
            progress = Math.min(100, (userXP.currentLevel / numValue) * 100);
            break;
          case 'total_xp':
            progress = Math.min(100, (userXP.totalXP / numValue) * 100);
            break;
          case 'comments':
            progress = Math.min(100, ((userXP.commentedXP?.length || 0) / numValue) * 100);
            break;
          case 'favorites':
            progress = Math.min(100, ((userXP.favoritedMangasXP?.length || 0) / numValue) * 100);
            break;
        }

        return { ...badge, earned: false, progress: Math.round(progress) };
      });

    // Get reading history for display
    const history = readingHistory.slice(0, 10).map(h => {
      const manga = mangas.find(m => m.slug === h.mangaSlug);
      const latestChapter = [...h.chapters]
        .sort((a, b) => new Date(b.readAt).getTime() - new Date(a.readAt).getTime())[0];

      return {
        mangaSlug: h.mangaSlug,
        mangaTitle: manga?.title || h.mangaSlug,
        mangaCover: manga?.cover || '',
        chapterNumber: latestChapter?.chapterNumber || 0,
        readAt: latestChapter?.readAt.toISOString() || h.lastReadAt.toISOString(),
        totalChaptersRead: h.chapters.length,
      };
    });

    return NextResponse.json({
      stats: {
        chaptersRead: totalChaptersRead,
        totalReadingTime: userXP.activeTimeMinutes,
        uniqueMangasRead: uniqueMangas,
        averageChaptersPerDay,
        longestStreak,
        currentStreak,
      },
      badges: {
        earned: earnedBadges,
        available: availableBadges,
        rarityColors: badgesConfig.rarityColors,
      },
      history,
    });
  } catch (error) {
    console.error('[Stats API] Error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
