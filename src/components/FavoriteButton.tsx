'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFavorites, FavoriteXPResult } from '@/hooks/useFavorites';
import { useXPNotification } from '@/context/XPNotificationContext';
import Link from 'next/link';

// Helper: Format milliseconds to readable time (ex: "5h 23min")
function formatTimeUntilReset(ms: number): string {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) {
    return `${hours}h ${minutes}min`;
  }
  return `${minutes}min`;
}

interface FavoriteButtonProps {
  mangaSlug: string;
  variant?: 'hero' | 'card'; // hero = page manga, card = card compact
}

export default function FavoriteButton({ mangaSlug, variant = 'hero' }: FavoriteButtonProps) {
  const { user, loading: authLoading } = useAuth();
  const { isFavorite, toggleFavorite, loading } = useFavorites();
  const { showXPNotification } = useXPNotification();
  const [isToggling, setIsToggling] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user || isToggling) return;

    const wasInFavorites = isFavorite(mangaSlug);

    setIsToggling(true);
    const result = await toggleFavorite(mangaSlug);
    setIsToggling(false);

    if (result) {
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 1500);

      // Show XP notification only when adding (not removing)
      if (!wasInFavorites && typeof result === 'object') {
        const xpResult = result as FavoriteXPResult;

        if (xpResult.xpGained > 0) {
          // XP gained successfully
          showXPNotification({
            type: 'favorite',
            xpGained: xpResult.xpGained,
            message: 'Favori ajouté !',
            subMessage: `${xpResult.dailyCount}/${xpResult.dailyLimit} favoris XP aujourd'hui`,
            icon: 'heart',
            level: xpResult.leveledUp ? xpResult.newLevel : undefined,
            title: xpResult.leveledUp ? xpResult.newTitle : undefined
          });
        } else if (xpResult.dailyLimitReached) {
          // Daily limit reached - show countdown
          showXPNotification({
            type: 'favorite',
            message: 'Limite quotidienne atteinte',
            subMessage: `Reset dans ${formatTimeUntilReset(xpResult.resetInMs)}`,
            icon: 'heart'
          });
        }
        // Note: if alreadyRewarded, no notification (already got XP for this manga before)
      }
    }
  };

  const isInFavorites = isFavorite(mangaSlug);
  const isLoading = loading || isToggling || authLoading;

  // Version pour les cartes (compact)
  if (variant === 'card') {
    if (!user) {
      return (
        <Link
          href="/login"
          className="relative z-10 w-full px-4 py-3 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          Connexion
        </Link>
      );
    }

    return (
      <button
        onClick={handleClick}
        disabled={isLoading}
        className={`relative z-10 w-full px-4 py-3 font-semibold rounded-lg transition-all duration-300 flex items-center justify-center gap-2 text-sm ${
          isInFavorites
            ? 'bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg shadow-red-500/30'
            : 'bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white border border-[#3a3a3a] hover:border-red-500/50'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <svg
          className={`w-5 h-5 transition-all duration-300 ${isToggling ? 'animate-pulse scale-125' : ''}`}
          fill={isInFavorites ? "currentColor" : "none"}
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        {isInFavorites ? 'Retirer' : 'Ajouter'}
      </button>
    );
  }

  // Version Hero (page manga) - Style cohérent avec les autres boutons
  if (!user) {
    return (
      <Link
        href="/login"
        className="group px-8 py-3.5 bg-[#1a1a1a]/80 backdrop-blur-sm hover:bg-[#2a2a2a] text-white font-bold rounded-lg transition-all duration-300 border border-[#3a3a3a] hover:border-red-500/50 hover:scale-105 active:scale-95 flex items-center gap-2"
      >
        <svg className="w-5 h-5 group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        <span>Favoris</span>
      </Link>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={isLoading}
      className={`group relative px-8 py-3.5 font-bold rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-2 overflow-hidden ${
        isInFavorites
          ? 'bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg shadow-red-500/40'
          : 'bg-[#1a1a1a]/80 backdrop-blur-sm hover:bg-[#2a2a2a] text-white border border-[#3a3a3a] hover:border-red-500/50'
      } disabled:opacity-70 disabled:cursor-wait disabled:hover:scale-100`}
    >
      {/* Animation de succès */}
      {showSuccess && (
        <span className="absolute inset-0 bg-green-500/20 animate-pulse" />
      )}

      {/* Icône */}
      {isToggling ? (
        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : (
        <svg
          className={`w-5 h-5 transition-all duration-300 ${isInFavorites ? 'scale-110' : 'group-hover:scale-110 group-hover:text-red-400'}`}
          fill={isInFavorites ? "currentColor" : "none"}
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      )}

      {/* Texte */}
      <span className="relative">
        {isToggling
          ? 'Chargement...'
          : isInFavorites
            ? 'Dans mes favoris'
            : 'Ajouter aux favoris'
        }
      </span>
    </button>
  );
}
