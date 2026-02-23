'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface KeyboardChapterNavProps {
  mangaSlug: string;
  prevChapterNumber: number | null;
  nextChapterNumber: number | null;
}

export default function KeyboardChapterNav({
  mangaSlug,
  prevChapterNumber,
  nextChapterNumber,
}: KeyboardChapterNavProps) {
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input/textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' && prevChapterNumber !== null) {
        router.push(`/read/${mangaSlug}/${prevChapterNumber}`);
      } else if (e.key === 'ArrowRight' && nextChapterNumber !== null) {
        router.push(`/read/${mangaSlug}/${nextChapterNumber}`);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router, mangaSlug, prevChapterNumber, nextChapterNumber]);

  // This component doesn't render anything visible
  return null;
}
