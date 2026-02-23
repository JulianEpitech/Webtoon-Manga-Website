'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface RankedUser {
  rank: number;
  userId: string;
  username: string;
  avatar: string | null;
  role: string;
  level: number;
  title: string;
  totalXP: number;
}

export default function RankingPage() {
  const [ranking, setRanking] = useState<RankedUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/ranking')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setRanking(data.ranking);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const getRankStyle = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-500 to-amber-500 text-white';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-400 text-gray-800';
    if (rank === 3) return 'bg-gradient-to-r from-orange-400 to-orange-600 text-white';
    return 'bg-[#2a2a2a] text-gray-400';
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return '1';
    if (rank === 2) return '2';
    if (rank === 3) return '3';
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <div className="w-full border-b border-[#3A80A3]/20 bg-gradient-to-b from-[#3A80A3]/10 to-transparent">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center gap-3 mb-4">
            <svg className="w-6 h-6 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            <span className="text-sm text-[#3A80A3] font-mono tracking-widest">CLASSEMENT</span>
          </div>
          <h1 className="text-4xl font-black text-white mb-2">Top 20 des Lecteurs</h1>
          <p className="text-gray-400">Les membres les plus actifs de la communaute</p>
        </div>
      </div>

      {/* Ranking List */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {ranking.length === 0 ? (
          <div className="text-center py-20">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <p className="text-gray-400">Aucun classement disponible</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ranking.map((user) => (
              <Link
                key={user.userId}
                href={`/profile/${user.username}`}
                className="flex items-center gap-4 p-4 bg-[#1a1a1a] hover:bg-[#222222] rounded-xl border border-white/5 hover:border-[#3A80A3]/30 transition-all group"
              >
                {/* Rank */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${getRankStyle(user.rank)}`}>
                  {getRankIcon(user.rank) || user.rank}
                </div>

                {/* Avatar */}
                <div className="relative w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] flex-shrink-0">
                  {user.avatar ? (
                    <Image
                      src={user.avatar}
                      alt={user.username}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white font-bold text-xl">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* User Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-white group-hover:text-[#4a9bc4] transition-colors truncate">
                      {user.username}
                    </span>
                    {user.role === 'admin' && (
                      <span className="px-2 py-0.5 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold rounded-full">
                        ADMIN
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#3A80A3] text-sm font-medium">{user.title}</span>
                  </div>
                </div>

                {/* Level & XP */}
                <div className="text-right flex-shrink-0">
                  <div className="text-white font-bold">Niv. {user.level}</div>
                  <div className="text-gray-500 text-sm">{user.totalXP.toLocaleString()} XP</div>
                </div>

                {/* Arrow */}
                <svg className="w-5 h-5 text-gray-600 group-hover:text-[#3A80A3] group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
        )}

        {/* Back Link */}
        <div className="text-center mt-8">
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 text-[#3A80A3] hover:text-[#4a9bc4] transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Retour au profil
          </Link>
        </div>
      </div>
    </div>
  );
}
