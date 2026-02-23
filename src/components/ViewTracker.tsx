'use client';

import { useEffect, useRef } from 'react';

interface ViewTrackerProps {
  mangaSlug: string;
  chapterNumber: number;
}

export default function ViewTracker({ mangaSlug, chapterNumber }: ViewTrackerProps) {
  const tracked = useRef(false);

  useEffect(() => {
    // Éviter les doubles appels (React StrictMode)
    if (tracked.current) return;
    tracked.current = true;

    // Enregistrer la vue à chaque visite
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mangaSlug, chapterNumber }),
    }).catch(console.error);
  }, [mangaSlug, chapterNumber]);

  // Ce composant ne rend rien visuellement
  return null;
}
