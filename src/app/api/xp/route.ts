import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import {
  getOrCreateUserXP,
  updateUserXP,
  getLevelsConfig,
  addChapterRead,
} from '@/lib/db-prisma';

// Helper: Get XP required to complete a level and advance to the next
function getXPRequiredForLevel(level: number, levels: { level: number; xpRequired: number }[]): number {
  const nextLevelConfig = levels.find(l => l.level === level + 1);
  if (!nextLevelConfig) {
    return 0; // Max level reached
  }
  return nextLevelConfig.xpRequired;
}

// Helper: Get level info
function getLevelInfo(level: number, levels: { level: number; xpRequired: number; title: string }[]): {
  title: string;
  xpRequired: number;
} {
  const config = levels.find(l => l.level === level);
  const xpRequired = getXPRequiredForLevel(level, levels);
  return {
    title: config?.title || 'Debutant',
    xpRequired,
  };
}

// Helper: Verify JWT and get user ID
async function verifyUser(request: NextRequest): Promise<string | null> {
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

// GET: Get user XP data
export async function GET(request: NextRequest) {
  const userId = await verifyUser(request);

  if (!userId) {
    return NextResponse.json({ error: 'Non authentifie' }, { status: 401 });
  }

  const config = await getLevelsConfig();
  const userXP = await getOrCreateUserXP(userId);
  const levelInfo = getLevelInfo(userXP.currentLevel, config.levels);

  // Calculate time progress towards next 30-min XP
  const thirtyMinutesInSeconds = 30 * 60;
  const accumulatedSeconds = userXP.accumulatedActiveSeconds || 0;
  const activeTimeProgress = Math.min(100, (accumulatedSeconds / thirtyMinutesInSeconds) * 100);
  const secondsUntilNextXP = thirtyMinutesInSeconds - accumulatedSeconds;

  // Use the levelXP field directly (resets to 0 on level up)
  const currentLevelXP = userXP.levelXP || 0;
  const xpNeededForLevel = levelInfo.xpRequired;
  const xpProgress = xpNeededForLevel > 0 ? (currentLevelXP / xpNeededForLevel) * 100 : 100;

  return NextResponse.json({
    userId,
    totalXP: userXP.totalXP,
    level: userXP.currentLevel,
    title: levelInfo.title,
    currentLevelXP,
    xpNeededForLevel,
    xpProgress: Math.min(xpProgress, 100),
    chaptersReadCount: userXP.chaptersRead.length,
    activeTimeMinutes: userXP.activeTimeMinutes,
    accumulatedActiveSeconds: accumulatedSeconds,
    activeTimeProgress,
    secondsUntilNextXP,
    activeTimeXPReward: config.xpRewards.activeTime30min,
  });
}

// Helper: Add XP and handle level up
async function addXPAndLevelUp(
  userId: string,
  userXP: { totalXP: number; levelXP: number; currentLevel: number },
  xpToAdd: number,
  levels: { level: number; xpRequired: number; title: string }[]
): Promise<{
  newTotalXP: number;
  newLevelXP: number;
  newLevel: number;
  leveledUp: boolean;
  newTitle?: string;
}> {
  let newTotalXP = userXP.totalXP + xpToAdd;
  let newLevelXP = (userXP.levelXP || 0) + xpToAdd;
  let newLevel = userXP.currentLevel;
  let leveledUp = false;
  let newTitle: string | undefined;

  // Check for level up (can level up multiple times)
  let xpRequired = getXPRequiredForLevel(newLevel, levels);

  while (xpRequired > 0 && newLevelXP >= xpRequired) {
    // Level up!
    newLevelXP -= xpRequired; // Carry over excess XP
    newLevel++;
    leveledUp = true;

    const levelConfig = levels.find(l => l.level === newLevel);
    newTitle = levelConfig?.title;

    // Get XP required for the new level
    xpRequired = getXPRequiredForLevel(newLevel, levels);
  }

  // Update database
  await updateUserXP(userId, {
    totalXP: newTotalXP,
    levelXP: newLevelXP,
    currentLevel: newLevel,
  });

  return { newTotalXP, newLevelXP, newLevel, leveledUp, newTitle };
}

// POST: Handle XP actions
export async function POST(request: NextRequest) {
  const userId = await verifyUser(request);

  if (!userId) {
    return NextResponse.json({ error: 'Non authentifie' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action, mangaSlug, chapterNumber, timeOnPage } = body;

    const config = await getLevelsConfig();
    const userXP = await getOrCreateUserXP(userId);

    let xpGained = 0;
    let message = '';

    switch (action) {
      case 'chapter-read': {
        if (!mangaSlug || chapterNumber === undefined) {
          return NextResponse.json({ error: 'mangaSlug et chapterNumber requis' }, { status: 400 });
        }

        if (!timeOnPage || timeOnPage < config.antiCheat.chapterReadMinSeconds) {
          return NextResponse.json({
            error: 'Temps de lecture insuffisant',
            required: config.antiCheat.chapterReadMinSeconds,
            current: timeOnPage || 0,
          }, { status: 400 });
        }

        const chapterKey = `${mangaSlug}-${chapterNumber}`;

        // Check if already read today
        const today = new Date().toDateString();
        const alreadyRead = userXP.chaptersRead.find(
          r => r.chapterKey === chapterKey &&
               new Date(r.readAt).toDateString() === today &&
               r.xpAwarded
        );

        if (alreadyRead) {
          const levelInfo = getLevelInfo(userXP.currentLevel, config.levels);
          return NextResponse.json({
            success: true,
            message: 'Chapitre deja lu aujourd\'hui',
            xpGained: 0,
            totalXP: userXP.totalXP,
            currentLevelXP: userXP.levelXP || 0,
            xpNeededForLevel: levelInfo.xpRequired,
          });
        }

        // Award XP
        xpGained = config.xpRewards.chapterRead;
        await addChapterRead(userId, chapterKey, true);

        const result = await addXPAndLevelUp(
          userId,
          { totalXP: userXP.totalXP, levelXP: userXP.levelXP || 0, currentLevel: userXP.currentLevel },
          xpGained,
          config.levels
        );

        const levelInfo = getLevelInfo(result.newLevel, config.levels);

        return NextResponse.json({
          success: true,
          message: `+${xpGained} XP pour la lecture du chapitre!`,
          xpGained,
          totalXP: result.newTotalXP,
          currentLevelXP: result.newLevelXP,
          xpNeededForLevel: levelInfo.xpRequired,
          level: result.newLevel,
          title: levelInfo.title,
          xpProgress: levelInfo.xpRequired > 0 ? (result.newLevelXP / levelInfo.xpRequired) * 100 : 100,
          leveledUp: result.leveledUp,
          newTitle: result.newTitle,
        });
      }

      case 'heartbeat': {
        const now = new Date();
        const lastHeartbeat = userXP.lastHeartbeat ? new Date(userXP.lastHeartbeat) : null;

        // Anti-spam: Check minimum time between heartbeats
        if (lastHeartbeat) {
          const secondsSinceLastHeartbeat = (now.getTime() - lastHeartbeat.getTime()) / 1000;
          if (secondsSinceLastHeartbeat < config.antiCheat.minTimeBetweenHeartbeatsSeconds) {
            return NextResponse.json({
              success: true,
              message: 'Heartbeat trop rapide, ignore',
              xpGained: 0,
              timeXPAwarded: false,
            });
          }
        }

        // Calculate time to add
        const maxSeconds = config.antiCheat.heartbeatIntervalSeconds * 2;
        let secondsToAdd = config.antiCheat.heartbeatIntervalSeconds;

        if (lastHeartbeat) {
          const actualSeconds = Math.min(
            (now.getTime() - lastHeartbeat.getTime()) / 1000,
            maxSeconds
          );
          secondsToAdd = Math.floor(actualSeconds);
        }

        let newAccumulatedSeconds = (userXP.accumulatedActiveSeconds || 0) + secondsToAdd;
        let newActiveTimeMinutes = userXP.activeTimeMinutes;

        // Check if 30 minutes accumulated
        let timeXPAwarded = false;
        let timeXPGained = 0;
        const thirtyMinutesInSeconds = 30 * 60;

        if (newAccumulatedSeconds >= thirtyMinutesInSeconds) {
          const blocks = Math.floor(newAccumulatedSeconds / thirtyMinutesInSeconds);
          timeXPGained = blocks * config.xpRewards.activeTime30min;
          xpGained = timeXPGained;
          newActiveTimeMinutes += blocks * 30;
          newAccumulatedSeconds = newAccumulatedSeconds % thirtyMinutesInSeconds;
          message = `+${xpGained} XP pour ${blocks * 30} minutes d'activite!`;
          timeXPAwarded = true;
        } else {
          message = `Temps accumule: ${Math.floor(newAccumulatedSeconds / 60)} minutes`;
        }

        // If XP was gained, handle level up
        if (timeXPAwarded) {
          const result = await addXPAndLevelUp(
            userId,
            { totalXP: userXP.totalXP, levelXP: userXP.levelXP || 0, currentLevel: userXP.currentLevel },
            xpGained,
            config.levels
          );

          // Also update time tracking
          await updateUserXP(userId, {
            activeTimeMinutes: newActiveTimeMinutes,
            lastHeartbeat: now,
            lastActiveTimeCredit: now,
            accumulatedActiveSeconds: newAccumulatedSeconds,
          });

          const levelInfo = getLevelInfo(result.newLevel, config.levels);

          return NextResponse.json({
            success: true,
            message,
            xpGained,
            timeXPAwarded,
            timeXPGained,
            totalXP: result.newTotalXP,
            currentLevelXP: result.newLevelXP,
            xpNeededForLevel: levelInfo.xpRequired,
            level: result.newLevel,
            title: levelInfo.title,
            xpProgress: levelInfo.xpRequired > 0 ? (result.newLevelXP / levelInfo.xpRequired) * 100 : 100,
            leveledUp: result.leveledUp,
            accumulatedMinutes: Math.floor(newAccumulatedSeconds / 60),
          });
        }

        // No XP gained, just update time tracking
        await updateUserXP(userId, {
          lastHeartbeat: now,
          accumulatedActiveSeconds: newAccumulatedSeconds,
        });

        const levelInfo = getLevelInfo(userXP.currentLevel, config.levels);

        return NextResponse.json({
          success: true,
          message,
          xpGained: 0,
          timeXPAwarded: false,
          totalXP: userXP.totalXP,
          currentLevelXP: userXP.levelXP || 0,
          xpNeededForLevel: levelInfo.xpRequired,
          level: userXP.currentLevel,
          title: levelInfo.title,
          xpProgress: levelInfo.xpRequired > 0 ? ((userXP.levelXP || 0) / levelInfo.xpRequired) * 100 : 100,
          leveledUp: false,
          accumulatedMinutes: Math.floor(newAccumulatedSeconds / 60),
        });
      }

      case 'reset-heartbeat': {
        await updateUserXP(userId, { lastHeartbeat: null });
        message = 'Session de temps reinitialisee';
        break;
      }

      case 'add-favorite': {
        if (!mangaSlug) {
          return NextResponse.json({ error: 'mangaSlug requis' }, { status: 400 });
        }

        xpGained = config.xpRewards.addFavorite;

        const result = await addXPAndLevelUp(
          userId,
          { totalXP: userXP.totalXP, levelXP: userXP.levelXP || 0, currentLevel: userXP.currentLevel },
          xpGained,
          config.levels
        );

        const levelInfo = getLevelInfo(result.newLevel, config.levels);

        return NextResponse.json({
          success: true,
          message: `+${xpGained} XP pour avoir ajoute un favori!`,
          xpGained,
          totalXP: result.newTotalXP,
          currentLevelXP: result.newLevelXP,
          xpNeededForLevel: levelInfo.xpRequired,
          level: result.newLevel,
          title: levelInfo.title,
          xpProgress: levelInfo.xpRequired > 0 ? (result.newLevelXP / levelInfo.xpRequired) * 100 : 100,
          leveledUp: result.leveledUp,
          newTitle: result.newTitle,
        });
      }

      case 'post-comment': {
        if (!mangaSlug) {
          return NextResponse.json({ error: 'mangaSlug requis' }, { status: 400 });
        }

        xpGained = config.xpRewards.postComment;

        const result = await addXPAndLevelUp(
          userId,
          { totalXP: userXP.totalXP, levelXP: userXP.levelXP || 0, currentLevel: userXP.currentLevel },
          xpGained,
          config.levels
        );

        const levelInfo = getLevelInfo(result.newLevel, config.levels);

        return NextResponse.json({
          success: true,
          message: `+${xpGained} XP pour avoir poste un commentaire!`,
          xpGained,
          totalXP: result.newTotalXP,
          currentLevelXP: result.newLevelXP,
          xpNeededForLevel: levelInfo.xpRequired,
          level: result.newLevel,
          title: levelInfo.title,
          xpProgress: levelInfo.xpRequired > 0 ? (result.newLevelXP / levelInfo.xpRequired) * 100 : 100,
          leveledUp: result.leveledUp,
          newTitle: result.newTitle,
        });
      }

      default:
        return NextResponse.json({ error: 'Action non reconnue' }, { status: 400 });
    }

    // For reset-heartbeat action
    const levelInfo = getLevelInfo(userXP.currentLevel, config.levels);
    return NextResponse.json({
      success: true,
      message,
      xpGained: 0,
      totalXP: userXP.totalXP,
      currentLevelXP: userXP.levelXP || 0,
      xpNeededForLevel: levelInfo.xpRequired,
      level: userXP.currentLevel,
      title: levelInfo.title,
      xpProgress: levelInfo.xpRequired > 0 ? ((userXP.levelXP || 0) / levelInfo.xpRequired) * 100 : 100,
      leveledUp: false,
    });

  } catch (error) {
    console.error('XP API error:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
