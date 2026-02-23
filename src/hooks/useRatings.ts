'use client';

import { useState, useEffect } from 'react';

interface ChapterRating {
  total: number;
  count: number;
  average: number;
}

interface UserRating {
  [key: string]: number; // key format: "mangaSlug-chapterNumber"
}

const STORAGE_KEY = 'rimu-user-ratings';

function getUserRatings(): UserRating {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function saveUserRating(mangaSlug: string, chapterNumber: number, rating: number) {
  if (typeof window === 'undefined') return;
  try {
    const userRatings = getUserRatings();
    const key = `${mangaSlug}-${chapterNumber}`;
    userRatings[key] = rating;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userRatings));
  } catch (error) {
    console.error('Error saving user rating:', error);
  }
}

export function useRatings(mangaSlug: string, chapterNumber: number) {
  const [rating, setRating] = useState<ChapterRating>({ total: 0, count: 0, average: 0 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);

  // Fetch current rating
  useEffect(() => {
    const fetchRating = async () => {
      try {
        const response = await fetch(
          `/api/ratings?mangaSlug=${mangaSlug}&chapterNumber=${chapterNumber}`
        );
        if (response.ok) {
          const data = await response.json();
          setRating(data.rating);
        }
      } catch (error) {
        console.error('Error fetching rating:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRating();

    // Check if user already rated this chapter
    const userRatings = getUserRatings();
    const key = `${mangaSlug}-${chapterNumber}`;
    if (userRatings[key]) {
      setUserRating(userRatings[key]);
    }
  }, [mangaSlug, chapterNumber]);

  const submitRating = async (ratingValue: number) => {
    if (ratingValue < 1 || ratingValue > 5) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/ratings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mangaSlug,
          chapterNumber,
          rating: ratingValue,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setRating(data.rating);
        setUserRating(ratingValue);
        saveUserRating(mangaSlug, chapterNumber, ratingValue);
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return {
    rating,
    loading,
    submitting,
    userRating,
    submitRating,
  };
}
