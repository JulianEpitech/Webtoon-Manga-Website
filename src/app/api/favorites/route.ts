import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import {
  getUserFavorites,
  addFavorite,
  removeFavorite,
  isFavorite,
  getOrCreateUserXP,
  updateUserXP,
  getLevelsConfig,
  updateDailyXPAction,
  getDailyXPAction,
} from '@/lib/db-prisma';

const DAILY_XP_LIMIT = 3;

// Helper: Get today's date in YYYY-MM-DD format
function getTodayDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper: Get milliseconds until midnight
function getTimeUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now.getTime();
}

interface XPResult {
  xpGained: number;
  leveledUp: boolean;
  newLevel?: number;
  newTitle?: string;
  alreadyRewarded: boolean;
  dailyLimitReached: boolean;
  dailyCount: number;
  resetInMs: number;
}

// Helper: Award XP for adding favorite
async function awardFavoriteXP(userId: string, mangaSlug: string): Promise<XPResult> {
  try {
    const config = await getLevelsConfig();
    const userXP = await getOrCreateUserXP(userId);

    const today = getTodayDate();
    const resetInMs = getTimeUntilMidnight();

    // Get daily action
    const dailyAction = await getDailyXPAction(userId, 'FAVORITES');
    let dailyCount = 0;

    if (dailyAction && dailyAction.date === today) {
      dailyCount = dailyAction.count;
    } else if (dailyAction && dailyAction.date !== today) {
      // Reset for new day
      await updateDailyXPAction(userId, 'FAVORITES', today, 0);
    }

    // Check 1: Already rewarded for this manga (permanent)
    if (userXP.favoritedMangasXP?.includes(mangaSlug)) {
      return {
        xpGained: 0,
        leveledUp: false,
        alreadyRewarded: true,
        dailyLimitReached: false,
        dailyCount,
        resetInMs,
      };
    }

    // Check 2: Daily limit reached
    if (dailyCount >= DAILY_XP_LIMIT) {
      return {
        xpGained: 0,
        leveledUp: false,
        alreadyRewarded: false,
        dailyLimitReached: true,
        dailyCount,
        resetInMs,
      };
    }

    // Award XP
    const xpGained = config.xpRewards.addFavorite;
    const previousLevel = userXP.currentLevel;
    let newTotalXP = userXP.totalXP + xpGained;
    let newLevelXP = (userXP.levelXP || 0) + xpGained;
    let newLevel = userXP.currentLevel;

    // Get XP required for current level (to advance to next)
    const getXPForLevel = (level: number) => {
      const nextLevelConfig = config.levels.find(l => l.level === level + 1);
      return nextLevelConfig?.xpRequired || 0;
    };

    // Check for level up (can level up multiple times)
    let xpRequired = getXPForLevel(newLevel);
    while (xpRequired > 0 && newLevelXP >= xpRequired) {
      newLevelXP -= xpRequired; // Reset levelXP, carry over excess
      newLevel++;
      xpRequired = getXPForLevel(newLevel);
    }

    const newLevelInfo = config.levels.find(l => l.level === newLevel) || config.levels[0];

    // Update user XP
    const newFavoritedMangasXP = [...(userXP.favoritedMangasXP || []), mangaSlug];
    await updateUserXP(userId, {
      totalXP: newTotalXP,
      levelXP: newLevelXP,
      currentLevel: newLevel,
      favoritedMangasXP: newFavoritedMangasXP,
    });

    // Update daily count
    await updateDailyXPAction(userId, 'FAVORITES', today, dailyCount + 1);

    const leveledUp = newLevelInfo.level > previousLevel;
    return {
      xpGained,
      leveledUp,
      newLevel: leveledUp ? newLevelInfo.level : undefined,
      newTitle: leveledUp ? newLevelInfo.title : undefined,
      alreadyRewarded: false,
      dailyLimitReached: false,
      dailyCount: dailyCount + 1,
      resetInMs,
    };
  } catch (error) {
    console.error('[Favorites] XP award error:', error);
    return { xpGained: 0, leveledUp: false, alreadyRewarded: false, dailyLimitReached: false, dailyCount: 0, resetInMs: 0 };
  }
}

// Get userId from request (supports cookies and Authorization header)
async function getUserIdFromRequest(request: NextRequest): Promise<string | null> {
  try {
    // First try Authorization header
    const authHeader = request.headers.get('authorization');
    let token: string | undefined;

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    // Then try cookies
    if (!token) {
      const cookieStore = await cookies();
      token = cookieStore.get('auth-token')?.value;
    }

    if (!token) return null;

    const user = verifyToken(token);
    return user?.id || null;
  } catch {
    return null;
  }
}

// GET: Get user favorites
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      );
    }

    const favorites = await getUserFavorites(userId);

    return NextResponse.json({
      success: true,
      favorites,
    });
  } catch (error) {
    console.error('[Favorites] GET error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST: Add manga to favorites
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { mangaSlug } = body;

    if (!mangaSlug) {
      return NextResponse.json(
        { error: 'mangaSlug requis' },
        { status: 400 }
      );
    }

    // Check if already favorite
    const alreadyFavorite = await isFavorite(userId, mangaSlug);

    let xpResult: XPResult = { xpGained: 0, leveledUp: false, alreadyRewarded: false, dailyLimitReached: false, dailyCount: 0, resetInMs: 0 };

    if (!alreadyFavorite) {
      await addFavorite(userId, mangaSlug);
      xpResult = await awardFavoriteXP(userId, mangaSlug);
    }

    const favorites = await getUserFavorites(userId);

    return NextResponse.json({
      success: true,
      favorites,
      isFavorite: true,
      xpGained: xpResult.xpGained,
      leveledUp: xpResult.leveledUp,
      newLevel: xpResult.newLevel,
      newTitle: xpResult.newTitle,
      alreadyRewarded: xpResult.alreadyRewarded,
      dailyLimitReached: xpResult.dailyLimitReached,
      dailyCount: xpResult.dailyCount,
      dailyLimit: DAILY_XP_LIMIT,
      resetInMs: xpResult.resetInMs,
    });
  } catch (error) {
    console.error('[Favorites] POST error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// DELETE: Remove manga from favorites
export async function DELETE(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { mangaSlug } = body;

    if (!mangaSlug) {
      return NextResponse.json(
        { error: 'mangaSlug requis' },
        { status: 400 }
      );
    }

    try {
      await removeFavorite(userId, mangaSlug);
    } catch {
      // Ignore if not found
    }

    const favorites = await getUserFavorites(userId);

    return NextResponse.json({
      success: true,
      favorites,
      isFavorite: false,
    });
  } catch (error) {
    console.error('[Favorites] DELETE error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
