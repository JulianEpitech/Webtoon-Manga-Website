'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useXPNotification } from '@/context/XPNotificationContext';

interface ChapterXPTrackerProps {
  mangaSlug: string;
  chapterNumber: number;
}

const MIN_READ_TIME = 120; // 2 minutes in seconds
const STORAGE_KEY = 'rimu-chapters-xp-today';

// Helper: Get today's date in YYYY-MM-DD format
function getTodayDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper: Check if chapter XP was already awarded today
function wasChapterReadToday(mangaSlug: string, chapterNumber: number): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return false;

    const data = JSON.parse(stored);
    const today = getTodayDate();

    // Reset if different day
    if (data.date !== today) {
      localStorage.removeItem(STORAGE_KEY);
      return false;
    }

    const chapterKey = `${mangaSlug}-${chapterNumber}`;
    return data.chapters?.includes(chapterKey) || false;
  } catch {
    return false;
  }
}

// Helper: Mark chapter as read today
function markChapterReadToday(mangaSlug: string, chapterNumber: number): void {
  try {
    const today = getTodayDate();
    const chapterKey = `${mangaSlug}-${chapterNumber}`;

    let data = { date: today, chapters: [] as string[] };
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.date === today) {
        data = parsed;
      }
    }

    if (!data.chapters.includes(chapterKey)) {
      data.chapters.push(chapterKey);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore errors
  }
}

export default function ChapterXPTracker({ mangaSlug, chapterNumber }: ChapterXPTrackerProps) {
  const { user } = useAuth();
  const { showXPNotification } = useXPNotification();
  const [timeOnPage, setTimeOnPage] = useState(0);
  const [xpAwarded, setXpAwarded] = useState(false);
  const [alreadyReadToday, setAlreadyReadToday] = useState(true); // Start as true to avoid flash
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isVisibleRef = useRef<boolean>(true);

  // Check on mount if chapter was already read today
  useEffect(() => {
    if (user) {
      const wasRead = wasChapterReadToday(mangaSlug, chapterNumber);
      setAlreadyReadToday(wasRead);
      if (wasRead) {
        setXpAwarded(true);
      }
    }
  }, [user, mangaSlug, chapterNumber]);

  // Award XP for chapter read
  const awardChapterXP = useCallback(async () => {
    if (!user || xpAwarded) return;

    try {
      const response = await fetch('/api/xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chapter-read',
          mangaSlug,
          chapterNumber,
          timeOnPage
        })
      });

      const data = await response.json();

      if (response.ok && data.xpGained > 0) {
        setXpAwarded(true);
        setAlreadyReadToday(true);
        markChapterReadToday(mangaSlug, chapterNumber);

        // Show XP notification using the context
        showXPNotification({
          type: 'chapter',
          xpGained: data.xpGained,
          message: 'Chapitre terminé !',
          subMessage: 'Continuez à lire pour gagner plus d\'XP',
          icon: 'book',
          level: data.leveledUp ? data.level : undefined,
          title: data.leveledUp ? data.newTitle : undefined
        });
      } else if (response.ok) {
        // Already read today - also mark in localStorage
        setXpAwarded(true);
        setAlreadyReadToday(true);
        markChapterReadToday(mangaSlug, chapterNumber);
      }
    } catch (error) {
      console.error('Error awarding chapter XP:', error);
    }
  }, [user, xpAwarded, mangaSlug, chapterNumber, timeOnPage, showXPNotification]);

  // Handle visibility change
  const handleVisibilityChange = useCallback(() => {
    isVisibleRef.current = document.visibilityState === 'visible';
  }, []);

  useEffect(() => {
    if (!user) return;

    // Track time on page (silently, no UI)
    intervalRef.current = setInterval(() => {
      if (isVisibleRef.current) {
        setTimeOnPage(prev => prev + 1);
      }
    }, 1000);

    // Listen for visibility changes
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, handleVisibilityChange]);

  // Check if enough time has passed to award XP
  useEffect(() => {
    if (!xpAwarded && timeOnPage >= MIN_READ_TIME) {
      awardChapterXP();
    }
  }, [timeOnPage, xpAwarded, awardChapterXP]);

  // Don't render if not logged in or already read today
  if (!user || alreadyReadToday) return null;

  const progress = Math.min((timeOnPage / MIN_READ_TIME) * 100, 100);
  const isComplete = progress >= 100;

  return (
    <div className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-50">
      <div className={`bg-black/50 sm:bg-black/90 backdrop-blur-sm rounded-lg sm:rounded-xl p-2 sm:p-3 border transition-all duration-500 ${
        isComplete ? 'border-emerald-500/50 shadow-lg shadow-emerald-500/20' : 'border-white/10'
      }`}>
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Icon */}
          <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center transition-colors duration-500 ${
            isComplete ? 'bg-emerald-500/20' : 'bg-[#3A80A3]/20'
          }`}>
            {isComplete ? (
              <svg className="w-3 h-3 sm:w-4 sm:h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-3 h-3 sm:w-4 sm:h-4 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            )}
          </div>

          {/* Progress section */}
          <div className="w-16 sm:w-24">
            <p className={`text-[10px] sm:text-xs font-medium mb-0.5 sm:mb-1 transition-colors duration-500 ${
              isComplete ? 'text-emerald-400' : 'text-gray-400'
            }`}>
              {isComplete ? 'XP gagné !' : 'Lecture...'}
            </p>
            {/* Progress bar */}
            <div className="h-1 sm:h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  isComplete
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-[#3A80A3] to-[#4a9bc4]'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
