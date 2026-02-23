'use client';

import { useState, useEffect } from 'react';

interface MangaRatingStarsProps {
  mangaSlug: string;
}

const STORAGE_KEY = 'rimu-manga-ratings';

function getUserRating(mangaSlug: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const ratings = stored ? JSON.parse(stored) : {};
    return ratings[mangaSlug] || null;
  } catch {
    return null;
  }
}

function saveUserRating(mangaSlug: string, rating: number) {
  if (typeof window === 'undefined') return;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const ratings = stored ? JSON.parse(stored) : {};
    ratings[mangaSlug] = rating;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
  } catch (error) {
    console.error('Error saving rating:', error);
  }
}

export default function MangaRatingStars({ mangaSlug }: MangaRatingStarsProps) {
  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [averageRating, setAverageRating] = useState<number>(0);

  useEffect(() => {
    // Load user's rating
    setUserRating(getUserRating(mangaSlug));

    // Fetch average rating
    const fetchRating = async () => {
      try {
        const response = await fetch(`/api/manga-rating?mangaSlug=${mangaSlug}`);
        if (response.ok) {
          const data = await response.json();
          setAverageRating(data.average || 0);
        }
      } catch (error) {
        console.error('Error fetching rating:', error);
      }
    };

    fetchRating();
  }, [mangaSlug]);

  const handleStarClick = async (star: number) => {
    try {
      const response = await fetch('/api/manga-rating', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mangaSlug,
          rating: star,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setUserRating(star);
        setAverageRating(data.average);
        saveUserRating(mangaSlug, star);
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
    }
  };

  const renderStars = () => {
    const stars = [];
    const displayRating = hoveredStar || userRating || Math.round(averageRating);

    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= displayRating;
      const isUserRated = userRating && i <= userRating;

      stars.push(
        <button
          key={i}
          onClick={() => handleStarClick(i)}
          onMouseEnter={() => setHoveredStar(i)}
          onMouseLeave={() => setHoveredStar(null)}
          className="transition-all duration-200 hover:scale-110 cursor-pointer"
          aria-label={`Noter ${i} étoile${i > 1 ? 's' : ''}`}
        >
          <svg
            className={`w-7 h-7 transition-colors duration-200 ${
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

  return (
    <div className="bg-[#1a1a1a] rounded-lg p-3">
      <div className="flex items-center justify-center gap-1">
        {renderStars()}
      </div>
    </div>
  );
}
