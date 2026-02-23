'use client';

import { useEffect } from 'react';
import { useReadingHistory } from '@/hooks/useReadingHistory';

interface ReadingHistoryTrackerProps {
  mangaSlug: string;
  chapterNumber: number;
}

export default function ReadingHistoryTracker({ mangaSlug, chapterNumber }: ReadingHistoryTrackerProps) {
  const { markAsRead } = useReadingHistory();

  useEffect(() => {
    // Marquer le chapitre comme lu après un court délai (pour éviter de marquer lors d'une simple visite accidentelle)
    const timer = setTimeout(() => {
      markAsRead(mangaSlug, chapterNumber);
    }, 2000); // 2 secondes

    return () => clearTimeout(timer);
  }, [mangaSlug, chapterNumber, markAsRead]);

  return null; // Ce composant n'affiche rien
}
