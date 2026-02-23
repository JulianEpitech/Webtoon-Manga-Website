'use client';

import { Manga } from '@/types';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface Top6SectionProps {
  mangas: Manga[];
}

type TimePeriod = 'day' | 'week' | 'month';

interface TopManga {
  id: string;
  slug: string;
  title: string;
  periodViews: number;
}

export default function Top10Section({ mangas }: Top6SectionProps) {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('month');
  const [topMangas, setTopMangas] = useState<TopManga[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch top mangas when period changes
  useEffect(() => {
    const fetchTopMangas = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/views?period=${timePeriod}&limit=6`);
        const data = await res.json();
        if (data.success && data.mangas) {
          setTopMangas(data.mangas);
        } else {
          // Fallback to total views if no period data
          const fallback = [...mangas]
            .sort((a, b) => b.views - a.views)
            .slice(0, 6)
            .map(m => ({ id: m.id, slug: m.slug, title: m.title, periodViews: m.views }));
          setTopMangas(fallback);
        }
      } catch {
        // Fallback to total views on error
        const fallback = [...mangas]
          .sort((a, b) => b.views - a.views)
          .slice(0, 6)
          .map(m => ({ id: m.id, slug: m.slug, title: m.title, periodViews: m.views }));
        setTopMangas(fallback);
      }
      setLoading(false);
    };

    fetchTopMangas();
  }, [timePeriod, mangas]);

  // If no data from API yet, use fallback
  const displayMangas = topMangas.length > 0 ? topMangas : mangas.slice(0, 6).map(m => ({
    id: m.id,
    slug: m.slug,
    title: m.title,
    periodViews: m.views
  }));

  return (
    <div className="bg-gradient-to-br from-black via-black to-black rounded-2xl border border-[#3A80A3]/40 p-6 h-fit shadow-2xl shadow-[#3A80A3]/30">
      {/* Header avec design premium */}
      <div className="mb-4 pb-3 border-b border-[#3A80A3]/40">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] rounded-lg shadow-lg shadow-[#3A80A3]/40">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">Top 6</h3>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {[
          { id: 'day', label: 'Jour' },
          { id: 'week', label: 'Semaine' },
          { id: 'month', label: 'Mois' }
        ].map((period) => (
          <Button
            key={period.id}
            onClick={() => setTimePeriod(period.id as TimePeriod)}
            variant={timePeriod === period.id ? "default" : "outline"}
            size="sm"
            className={`flex-1 text-xs font-bold transition-all ${
              timePeriod === period.id
                ? 'bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] shadow-lg shadow-[#3A80A3]/40'
                : 'border-[#3A80A3]/30 hover:border-[#3A80A3]/60'
            }`}
          >
            {period.label}
          </Button>
        ))}
      </div>

      {/* Top 6 List */}
      <div className="space-y-1.5">
        {loading ? (
          // Loading skeleton
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-lg border border-[#3A80A3]/20 animate-pulse">
              <div className="w-7 h-7 rounded-full bg-[#3A80A3]/20" />
              <div className="flex-1 h-4 bg-[#3A80A3]/10 rounded" />
            </div>
          ))
        ) : displayMangas.map((manga, index) => (
          <Link
            key={manga.id}
            href={`/manga/${manga.slug}`}
            className="group flex items-center gap-2 p-2 rounded-lg hover:bg-black/70 transition-all duration-300 border border-[#3A80A3]/20 hover:border-[#3A80A3]/50"
          >
            {/* Rank Badge */}
            <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 transition-all duration-300 relative ${
              index === 0
                ? 'bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 text-white shadow-lg shadow-yellow-500/60 ring-2 ring-yellow-400/50 scale-110'
                : index === 1
                ? 'bg-gradient-to-br from-gray-300 via-gray-400 to-gray-500 text-white shadow-lg shadow-gray-400/60 ring-2 ring-gray-400/50 scale-105'
                : index === 2
                ? 'bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/60 ring-2 ring-orange-400/50 scale-100'
                : 'bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] text-white shadow-md shadow-[#3A80A3]/40 ring-1 ring-[#3A80A3]/50'
            }`}>
              {index === 0 && <span className="absolute inset-0 rounded-full animate-pulse bg-yellow-400/20" />}
              <span className="relative">{index + 1}</span>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white group-hover:text-[#3A80A3] transition-colors line-clamp-1">
                {manga.title}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
