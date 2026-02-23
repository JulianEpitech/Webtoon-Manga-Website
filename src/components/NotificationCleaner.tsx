'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import Cookies from 'js-cookie';

interface NotificationCleanerProps {
  mangaSlug: string;
  chapterNumber: number;
}

export default function NotificationCleaner({ mangaSlug, chapterNumber }: NotificationCleanerProps) {
  const { user } = useAuth();
  const hasCleaned = useRef(false);

  useEffect(() => {
    if (!user || hasCleaned.current) return;

    const cleanNotification = async () => {
      try {
        const token = Cookies.get('auth-token');
        if (!token) return;

        // Call API to delete notification for this specific chapter
        await fetch('/api/notifications/clean', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ mangaSlug, chapterNumber }),
        });

        hasCleaned.current = true;
      } catch (error) {
        // Silently fail - not critical
        console.error('Failed to clean notification:', error);
      }
    };

    cleanNotification();
  }, [user, mangaSlug, chapterNumber]);

  return null;
}
