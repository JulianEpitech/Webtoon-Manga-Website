'use client';

import { useState, useEffect } from 'react';
import { Reaction, ReactionType } from '@/types';

interface ReactionBarProps {
  mangaSlug: string;
  chapterNumber?: number;
}

interface ReactionEmoji {
  type: ReactionType;
  emoji: string;
  label: string;
  color: string;
}

const REACTIONS: ReactionEmoji[] = [
  { type: 'upvote', emoji: '👍', label: 'Je valide', color: 'hover:bg-blue-500/20' },
  { type: 'funny', emoji: '😂', label: 'Drôle', color: 'hover:bg-yellow-500/20' },
  { type: 'love', emoji: '😍', label: "J'adore", color: 'hover:bg-pink-500/20' },
  { type: 'surprised', emoji: '😮', label: 'Surpris', color: 'hover:bg-purple-500/20' },
  { type: 'angry', emoji: '😠', label: "J'aime pas", color: 'hover:bg-red-500/20' },
  { type: 'sad', emoji: '😱', label: 'Choqué', color: 'hover:bg-gray-500/20' },
];

export default function ReactionBar({ mangaSlug, chapterNumber }: ReactionBarProps) {
  const [reactions, setReactions] = useState<Reaction['reactions']>({
    upvote: 0,
    funny: 0,
    love: 0,
    surprised: 0,
    angry: 0,
    sad: 0,
  });
  const [userReaction, setUserReaction] = useState<ReactionType | null>(null);
  const [loading, setLoading] = useState(true);
  const [animating, setAnimating] = useState<ReactionType | null>(null);

  const storageKey = chapterNumber !== undefined
    ? `reaction-${mangaSlug}-${chapterNumber}`
    : `reaction-${mangaSlug}`;

  // Charger les réactions
  useEffect(() => {
    loadReactions();
    loadUserReaction();
  }, [mangaSlug, chapterNumber]);

  const loadReactions = async () => {
    try {
      const params = new URLSearchParams({ mangaSlug });
      if (chapterNumber !== undefined) {
        params.append('chapterNumber', String(chapterNumber));
      }

      const res = await fetch(`/api/reactions?${params}`);
      const data = await res.json();

      if (data.success) {
        setReactions(data.data.reactions);
      }
    } catch (error) {
      console.error('Error loading reactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserReaction = () => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setUserReaction(stored as ReactionType);
      }
    } catch (error) {
      console.error('Error loading user reaction:', error);
    }
  };

  const handleReaction = async (type: ReactionType) => {
    // Si l'utilisateur clique sur la même réaction, on l'enlève (toggle)
    if (userReaction === type) {
      // Animation
      setAnimating(type);
      setTimeout(() => setAnimating(null), 600);

      // Décrémenter localement (optimistic update)
      setReactions(prev => ({
        ...prev,
        [type]: Math.max(0, prev[type] - 1),
      }));

      // Retirer de localStorage
      setUserReaction(null);
      localStorage.removeItem(storageKey);

      // Envoyer au serveur pour décrémenter
      try {
        await fetch('/api/reactions', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mangaSlug,
            chapterNumber,
            reactionType: type,
          }),
        });

        // Recharger pour avoir les données à jour
        await loadReactions();
      } catch (error) {
        console.error('Error removing reaction:', error);
        // Rollback en cas d'erreur
        setReactions(prev => ({
          ...prev,
          [type]: prev[type] + 1,
        }));
        setUserReaction(type);
        localStorage.setItem(storageKey, type);
      }
      return;
    }

    // Si l'utilisateur a déjà une autre réaction, on la change
    const oldReaction = userReaction;

    // Animation
    setAnimating(type);
    setTimeout(() => setAnimating(null), 600);

    // Mettre à jour localement (optimistic update)
    setReactions(prev => ({
      ...prev,
      [type]: prev[type] + 1,
      ...(oldReaction ? { [oldReaction]: Math.max(0, prev[oldReaction] - 1) } : {}),
    }));

    // Sauvegarder dans localStorage
    setUserReaction(type);
    localStorage.setItem(storageKey, type);

    // Envoyer au serveur
    try {
      await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mangaSlug,
          chapterNumber,
          reactionType: type,
          oldReactionType: oldReaction || undefined,
        }),
      });

      // Recharger pour avoir les données à jour
      await loadReactions();
    } catch (error) {
      console.error('Error posting reaction:', error);
      // Rollback en cas d'erreur
      setReactions(prev => ({
        ...prev,
        [type]: prev[type] - 1,
        ...(oldReaction ? { [oldReaction]: prev[oldReaction] + 1 } : {}),
      }));
      setUserReaction(oldReaction);
      if (oldReaction) {
        localStorage.setItem(storageKey, oldReaction);
      } else {
        localStorage.removeItem(storageKey);
      }
    }
  };

  const totalReactions = Object.values(reactions).reduce((sum, count) => sum + count, 0);

  if (loading) {
    return (
      <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
        <div className="flex items-center justify-center gap-3">
          <div className="animate-pulse flex gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-12 h-12 bg-[#1a1a1a] rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-[#0f0f0f] to-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6 shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <span className="text-2xl">💭</span>
          Réactions
        </h3>
        <span className="text-sm text-gray-400 bg-[#1a1a1a] px-3 py-1 rounded-full border border-[#2a2a2a]">
          {totalReactions} {totalReactions === 1 ? 'réaction' : 'réactions'}
        </span>
      </div>

      {/* Reactions Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {REACTIONS.map((reaction) => {
          const count = reactions[reaction.type];
          const hasReacted = userReaction === reaction.type;
          const isAnimating = animating === reaction.type;

          return (
            <button
              key={reaction.type}
              onClick={() => handleReaction(reaction.type)}
              className={`
                group relative flex flex-col items-center justify-center gap-2
                bg-[#1a1a1a] hover:bg-[#252525] border-2
                ${hasReacted ? 'border-[#3A80A3] bg-[#3A80A3]/10' : 'border-[#2a2a2a]'}
                rounded-xl p-4 transition-all duration-300
                cursor-pointer hover:scale-105 active:scale-95
                ${isAnimating ? 'animate-bounce' : ''}
                ${reaction.color}
              `}
              title={`${reaction.label}${hasReacted ? ' (cliquez pour retirer)' : ''}`}
            >
              {/* Emoji */}
              <span className={`text-3xl transition-transform ${!hasReacted && 'group-hover:scale-125'}`}>
                {reaction.emoji}
              </span>

              {/* Count */}
              <div className="flex flex-col items-center">
                <span className={`text-sm font-bold transition-colors ${
                  hasReacted ? 'text-[#3A80A3]' : 'text-white'
                }`}>
                  {count}
                </span>
                <span className="text-xs text-gray-500 capitalize hidden sm:block">
                  {reaction.label}
                </span>
              </div>

              {/* Badge "Réagi" */}
              {hasReacted && (
                <div className="absolute -top-1 -right-1">
                  <div className="w-3 h-3 bg-[#3A80A3] rounded-full border-2 border-[#0f0f0f] animate-pulse"></div>
                </div>
              )}

              {/* Effet de brillance au hover */}
              {!hasReacted && (
                <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/5 to-transparent"></div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
