'use client';

import { useEffect, useRef } from 'react';

interface MangaViewTrackerProps {
  mangaSlug: string;
}

export default function MangaViewTracker({ mangaSlug }: MangaViewTrackerProps) {
  const tracked = useRef(false);

  useEffect(() => {
    // Eviter les doubles appels (React StrictMode)
    if (tracked.current) return;
    tracked.current = true;

    // Enregistrer la vue a chaque visite de la page manga
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mangaSlug }),
    }).catch(console.error);
  }, [mangaSlug]);

  // Ce composant ne rend rien visuellement
  return null;
}
