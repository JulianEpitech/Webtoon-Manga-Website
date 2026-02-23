'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface ChapterRating {
  total: number;
  count: number;
  average: number;
}

interface MangaRatingsProps {
  mangaSlug: string;
  chapters: { number: number; title?: string }[];
}

export default function MangaRatings({ mangaSlug, chapters }: MangaRatingsProps) {
  const [ratings, setRatings] = useState<Record<string, ChapterRating>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRatings = async () => {
      try {
        const response = await fetch(`/api/ratings?mangaSlug=${mangaSlug}`);
        if (response.ok) {
          const data = await response.json();
          setRatings(data.ratings || {});
        }
      } catch (error) {
        console.error('Error fetching ratings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRatings();
  }, [mangaSlug]);

  const renderStars = (average: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= Math.round(average);
      stars.push(
        <svg
          key={i}
          className={`w-4 h-4 ${isFilled ? 'text-yellow-400' : 'text-gray-600'}`}
          fill={isFilled ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={1.5}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
          />
        </svg>
      );
    }
    return stars;
  };

  // Get the 5 most recent chapters
  const recentChapters = [...chapters].sort((a, b) => b.number - a.number).slice(0, 5);

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-[#2a2a2a] rounded-2xl p-6 shadow-2xl">
        <h3 className="text-lg font-bold text-white mb-4">Notes des chapitres</h3>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-[#3A80A3]"></div>
        </div>
      </div>
    );
  }

  const hasAnyRatings = Object.keys(ratings).length > 0;

  return (
    <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-[#2a2a2a] rounded-2xl p-6 shadow-2xl">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
          <path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
        </svg>
        Notes des chapitres récents
      </h3>

      {!hasAnyRatings ? (
        <div className="text-center py-8">
          <p className="text-gray-400 mb-2">Aucune note pour le moment</p>
          <p className="text-gray-500 text-sm">Soyez le premier à noter les chapitres !</p>
        </div>
      ) : (
        <div className="space-y-3">
          {recentChapters.map((chapter) => {
            const chapterRating = ratings[chapter.number.toString()];
            const hasRating = chapterRating && chapterRating.count > 0;

            return (
              <Link
                key={chapter.number}
                href={`/read/${mangaSlug}/${chapter.number}`}
                className="flex items-center justify-between p-3 bg-[#0f0f0f]/80 hover:bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] hover:border-[#3A80A3]/50 transition-all group"
              >
                <div className="flex-1">
                  <p className="text-white font-medium text-sm group-hover:text-[#3A80A3] transition-colors">
                    Chapitre {chapter.number}
                  </p>
                  {chapter.title && chapter.title !== `Chapitre ${chapter.number}` && (
                    <p className="text-gray-500 text-xs truncate">{chapter.title}</p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {hasRating ? (
                    <>
                      <div className="flex items-center gap-1">
                        {renderStars(chapterRating.average)}
                      </div>
                      <div className="text-right">
                        <p className="text-white font-bold text-sm">{chapterRating.average.toFixed(1)}</p>
                        <p className="text-gray-500 text-xs">{chapterRating.count} note{chapterRating.count > 1 ? 's' : ''}</p>
                      </div>
                    </>
                  ) : (
                    <span className="text-gray-500 text-sm">Pas de note</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
