'use client';

import { useEffect, useState } from 'react';

interface MangaOverallRatingProps {
  mangaSlug: string;
  totalChapters: number;
}

interface ChapterRating {
  total: number;
  count: number;
  average: number;
}

export default function MangaOverallRating({ mangaSlug, totalChapters }: MangaOverallRatingProps) {
  const [overallRating, setOverallRating] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverallRating = async () => {
      try {
        const response = await fetch(`/api/ratings?mangaSlug=${mangaSlug}`);
        if (response.ok) {
          const data = await response.json();
          const ratings = data.ratings || {};

          // Calculate overall average from all chapter ratings
          const chapterRatings = Object.values(ratings) as ChapterRating[];
          if (chapterRatings.length > 0) {
            const totalAverage = chapterRatings.reduce((sum, rating) => sum + rating.average, 0);
            const average = totalAverage / chapterRatings.length;
            setOverallRating(Math.round(average * 10) / 10);
          } else {
            setOverallRating(0);
          }
        }
      } catch (error) {
        console.error('Error fetching ratings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOverallRating();
  }, [mangaSlug]);

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= Math.round(overallRating);
      stars.push(
        <svg
          key={i}
          className={`w-6 h-6 ${isFilled ? 'text-yellow-400' : 'text-gray-600'}`}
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

  if (loading) {
    return (
      <div className="bg-[#1a1a1a] rounded-lg p-4 text-center">
        <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-[#3A80A3] mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="bg-[#1a1a1a] rounded-lg p-4">
      <div className="text-center">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">NOTE</p>
        <div className="flex items-center justify-center gap-1 mb-3">
          {renderStars()}
        </div>
        <p className="text-2xl font-black text-white">
          {overallRating > 0 ? overallRating.toFixed(1) : '—'}
        </p>
      </div>
    </div>
  );
}
