'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';

interface ReadEntry {
  chapterNumber: number;
  readAt: string;
  lastPage?: number;
  progress?: number;
  completed?: boolean;
}

interface MangaHistory {
  mangaSlug: string;
  chapters: ReadEntry[];
  lastReadAt: string;
}

interface LocalHistory {
  [mangaSlug: string]: number[]; // For non-logged users
}

const LOCAL_STORAGE_KEY = 'rimu-reading-history';

export function useReadingHistory() {
  const { user } = useAuth();
  const [localHistory, setLocalHistory] = useState<LocalHistory>({});
  const [serverHistory, setServerHistory] = useState<MangaHistory[]>([]);
  const [loading, setLoading] = useState(false);

  // Charger l'historique local au montage
  useEffect(() => {
    loadLocalHistory();
  }, []);

  // Charger l'historique serveur quand l'utilisateur est connecté
  useEffect(() => {
    if (user) {
      fetchServerHistory();
    }
  }, [user]);

  const loadLocalHistory = () => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        setLocalHistory(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading local reading history:', error);
    }
  };

  const saveLocalHistory = (newHistory: LocalHistory) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newHistory));
      setLocalHistory(newHistory);
    } catch (error) {
      console.error('Error saving local reading history:', error);
    }
  };

  const fetchServerHistory = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const response = await fetch('/api/reading-history?limit=50');
      if (response.ok) {
        const data = await response.json();
        setServerHistory(data.history || []);
      }
    } catch (error) {
      console.error('Error fetching server history:', error);
    } finally {
      setLoading(false);
    }
  };

  // Marquer un chapitre comme lu
  const markAsRead = useCallback(async (
    mangaSlug: string,
    chapterNumber: number,
    options?: { lastPage?: number; progress?: number; completed?: boolean }
  ) => {
    // Toujours sauvegarder en local
    setLocalHistory(prev => {
      const newHistory = { ...prev };
      if (!newHistory[mangaSlug]) {
        newHistory[mangaSlug] = [];
      }
      if (!newHistory[mangaSlug].includes(chapterNumber)) {
        newHistory[mangaSlug] = [...newHistory[mangaSlug], chapterNumber].sort((a, b) => a - b);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newHistory));
      }
      return newHistory;
    });

    // Si connecté, sauvegarder aussi sur le serveur
    if (user) {
      try {
        await fetch('/api/reading-history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mangaSlug,
            chapterNumber,
            ...options
          })
        });
      } catch (error) {
        console.error('Error saving to server:', error);
      }
    }
  }, [user]);

  // Mettre à jour la progression d'un chapitre
  const updateProgress = useCallback(async (
    mangaSlug: string,
    chapterNumber: number,
    progress: number,
    lastPage: number
  ) => {
    if (!user) return;

    try {
      await fetch('/api/reading-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mangaSlug,
          chapterNumber,
          progress,
          lastPage,
          completed: progress >= 100
        })
      });
    } catch (error) {
      console.error('Error updating progress:', error);
    }
  }, [user]);

  // Vérifier si un chapitre a été lu
  const isChapterRead = useCallback((mangaSlug: string, chapterNumber: number): boolean => {
    // Vérifier d'abord le serveur si connecté
    if (user && serverHistory.length > 0) {
      const mangaHist = serverHistory.find(h => h.mangaSlug === mangaSlug);
      if (mangaHist) {
        return mangaHist.chapters.some(c => c.chapterNumber === chapterNumber);
      }
    }
    // Sinon vérifier en local
    return localHistory[mangaSlug]?.includes(chapterNumber) || false;
  }, [user, serverHistory, localHistory]);

  // Obtenir tous les chapitres lus pour un manga
  const getReadChapters = useCallback((mangaSlug: string): number[] => {
    // Priorité au serveur si connecté
    if (user && serverHistory.length > 0) {
      const mangaHist = serverHistory.find(h => h.mangaSlug === mangaSlug);
      if (mangaHist) {
        return mangaHist.chapters.map(c => c.chapterNumber);
      }
    }
    return localHistory[mangaSlug] || [];
  }, [user, serverHistory, localHistory]);

  // Obtenir l'historique complet (pour la page profil)
  const getFullHistory = useCallback((): MangaHistory[] => {
    return serverHistory;
  }, [serverHistory]);

  // Obtenir le dernier chapitre lu pour un manga
  const getLastReadChapter = useCallback((mangaSlug: string): number | null => {
    if (user && serverHistory.length > 0) {
      const mangaHist = serverHistory.find(h => h.mangaSlug === mangaSlug);
      if (mangaHist && mangaHist.chapters.length > 0) {
        const sorted = [...mangaHist.chapters].sort(
          (a, b) => new Date(b.readAt).getTime() - new Date(a.readAt).getTime()
        );
        return sorted[0].chapterNumber;
      }
    }
    const chapters = localHistory[mangaSlug];
    return chapters && chapters.length > 0 ? Math.max(...chapters) : null;
  }, [user, serverHistory, localHistory]);

  // Supprimer l'historique d'un manga
  const clearMangaHistory = useCallback(async (mangaSlug: string) => {
    setLocalHistory(prev => {
      const newHistory = { ...prev };
      delete newHistory[mangaSlug];
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newHistory));
      return newHistory;
    });

    if (user) {
      try {
        await fetch('/api/reading-history', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mangaSlug })
        });
        fetchServerHistory();
      } catch (error) {
        console.error('Error clearing manga history:', error);
      }
    }
  }, [user]);

  // Supprimer tout l'historique
  const clearAllHistory = useCallback(async () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    setLocalHistory({});

    if (user) {
      try {
        await fetch('/api/reading-history', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clearAll: true })
        });
        setServerHistory([]);
      } catch (error) {
        console.error('Error clearing all history:', error);
      }
    }
  }, [user]);

  // Synchroniser l'historique local vers le serveur (après connexion)
  const syncLocalToServer = useCallback(async () => {
    if (!user) return;

    try {
      for (const [mangaSlug, chapters] of Object.entries(localHistory)) {
        for (const chapterNumber of chapters) {
          await fetch('/api/reading-history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mangaSlug, chapterNumber })
          });
        }
      }
      fetchServerHistory();
    } catch (error) {
      console.error('Error syncing to server:', error);
    }
  }, [user, localHistory]);

  return {
    markAsRead,
    updateProgress,
    isChapterRead,
    getReadChapters,
    getFullHistory,
    getLastReadChapter,
    clearMangaHistory,
    clearAllHistory,
    syncLocalToServer,
    loading,
    serverHistory
  };
}
