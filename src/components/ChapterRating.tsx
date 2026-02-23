'use client';

import { useState } from 'react';
import { useRatings } from '@/hooks/useRatings';

interface ChapterRatingProps {
  mangaSlug: string;
  chapterNumber: number;
}

export default function ChapterRating({ mangaSlug, chapterNumber }: ChapterRatingProps) {
  const { rating, loading, submitting, userRating, submitRating } = useRatings(mangaSlug, chapterNumber);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  const handleStarClick = (star: number) => {
    if (!userRating && !submitting) {
      submitRating(star);
    }
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFilled = hoveredStar !== null ? i <= hoveredStar : i <= Math.round(rating.average);
      const isUserRated = userRating !== null && i <= userRating;

      stars.push(
        <button
          key={i}
          onClick={() => handleStarClick(i)}
          onMouseEnter={() => !userRating && setHoveredStar(i)}
          onMouseLeave={() => setHoveredStar(null)}
          disabled={userRating !== null || submitting}
          className={`transition-all duration-200 ${
            userRating !== null ? 'cursor-default' : 'cursor-pointer hover:scale-110'
          } ${submitting ? 'opacity-50' : ''}`}
          aria-label={`Noter ${i} étoile${i > 1 ? 's' : ''}`}
        >
          <svg
            className={`w-8 h-8 transition-colors duration-200 ${
              isUserRated
                ? 'text-green-400'
                : isFilled
                ? 'text-yellow-400'
                : 'text-gray-600'
            }`}
            fill={isFilled || isUserRated ? 'currentColor' : 'none'}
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
        </button>
      );
    }
    return stars;
  };

  if (loading) {
    return (
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-[#3A80A3]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-[#2a2a2a] rounded-2xl p-6 shadow-2xl">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white mb-1">
            {userRating ? 'Merci pour votre note !' : 'Notez ce chapitre'}
          </h3>
          <p className="text-gray-400 text-sm">
            {rating.count > 0
              ? `${rating.average.toFixed(1)} / 5 (${rating.count} note${rating.count > 1 ? 's' : ''})`
              : 'Soyez le premier à noter ce chapitre'}
          </p>
        </div>

        <div className="flex items-center gap-1">
          {renderStars()}
        </div>
      </div>

      {userRating && (
        <div className="mt-4 pt-4 border-t border-[#2a2a2a]">
          <p className="text-green-400 text-sm flex items-center gap-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            Vous avez noté ce chapitre {userRating} étoile{userRating > 1 ? 's' : ''}
          </p>
        </div>
      )}

      {!userRating && hoveredStar !== null && (
        <div className="mt-4 pt-4 border-t border-[#2a2a2a]">
          <p className="text-gray-400 text-sm">
            Cliquez pour noter {hoveredStar} étoile{hoveredStar > 1 ? 's' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
