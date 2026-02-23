'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import Cookies from 'js-cookie';

export interface FavoriteXPResult {
  xpGained: number;
  leveledUp: boolean;
  newLevel?: number;
  newTitle?: string;
  alreadyRewarded: boolean;
  dailyLimitReached: boolean;
  dailyCount: number;
  dailyLimit: number;
  resetInMs: number;
}

export function useFavorites() {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Charger les favoris
  useEffect(() => {
    if (user) {
      loadFavorites();
    } else {
      setFavorites([]);
      setLoading(false);
    }
  }, [user]);

  const loadFavorites = async () => {
    try {
      const token = Cookies.get('auth-token');
      if (!token) {
        setLoading(false);
        return;
      }

      const res = await fetch('/api/favorites', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setFavorites(data.favorites);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  // Ajouter aux favoris
  const addFavorite = async (mangaSlug: string): Promise<FavoriteXPResult | false> => {
    try {
      const token = Cookies.get('auth-token');
      if (!token) return false;

      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mangaSlug }),
      });

      if (res.ok) {
        const data = await res.json();
        setFavorites(data.favorites);
        return {
          xpGained: data.xpGained || 0,
          leveledUp: data.leveledUp || false,
          newLevel: data.newLevel,
          newTitle: data.newTitle,
          alreadyRewarded: data.alreadyRewarded || false,
          dailyLimitReached: data.dailyLimitReached || false,
          dailyCount: data.dailyCount || 0,
          dailyLimit: data.dailyLimit || 3,
          resetInMs: data.resetInMs || 0
        };
      }
      return false;
    } catch (error) {
      console.error('Error adding favorite:', error);
      return false;
    }
  };

  // Retirer des favoris
  const removeFavorite = async (mangaSlug: string) => {
    try {
      const token = Cookies.get('auth-token');
      if (!token) return false;

      const res = await fetch('/api/favorites', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mangaSlug }),
      });

      if (res.ok) {
        const data = await res.json();
        setFavorites(data.favorites);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error removing favorite:', error);
      return false;
    }
  };

  // Toggle favori - returns XP result if adding, true/false for remove
  const toggleFavorite = async (mangaSlug: string): Promise<FavoriteXPResult | boolean> => {
    if (isFavorite(mangaSlug)) {
      return await removeFavorite(mangaSlug);
    } else {
      return await addFavorite(mangaSlug);
    }
  };

  // Vérifier si un manga est en favoris
  const isFavorite = (mangaSlug: string): boolean => {
    return favorites.includes(mangaSlug);
  };

  return {
    favorites,
    loading,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
  };
}
