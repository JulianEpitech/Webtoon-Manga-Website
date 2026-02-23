'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Manga } from '@/types';
import { useState, useEffect } from 'react';

interface PopularSectionProps {
  mangas: Manga[];
}

function formatViews(views: number): string {
  if (views >= 1000000) {
    return (views / 1000000).toFixed(1) + 'M';
  }
  if (views >= 1000) {
    return (views / 1000).toFixed(0) + 'K';
  }
  return views.toString();
}

export default function PopularSection({ mangas }: PopularSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Sort by views and filter out mangas without valid covers
  const popularMangas = [...mangas]
    .filter((m) => m.cover && m.cover.trim().length > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  // Detect mobile on mount and resize
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Auto-scroll effect - continuous infinite scrolling
  useEffect(() => {
    if (popularMangas.length === 0) return;

    const intervalId = setInterval(() => {
      if (isMobile) {
        // Mobile: loop back to 0 when reaching end
        setCurrentIndex((prev) => (prev + 1) % popularMangas.length);
      } else {
        // Desktop: infinite scroll
        setCurrentIndex((prev) => prev + 1);
      }
    }, 4000);

    return () => clearInterval(intervalId);
  }, [isMobile, popularMangas.length]);

  if (popularMangas.length === 0) return null;

  // Mobile index (bounded)
  const mobileIndex = currentIndex % popularMangas.length;

  return (
    <div className="w-full">
      {/* Header - Responsive */}
      <div className="mb-6 sm:mb-12 flex items-center gap-3 sm:gap-6">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="p-2 sm:p-3 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] rounded-xl sm:rounded-2xl shadow-xl shadow-[#3A80A3]/30">
            <svg className="w-5 h-5 sm:w-7 sm:h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl sm:text-4xl font-black text-white tracking-tight">
              Populaires
            </h2>
            <p className="text-[10px] sm:text-xs text-gray-400 font-medium hidden sm:block">Les titres les plus lus cette semaine</p>
          </div>
        </div>
        <div className="flex-1 h-1 sm:h-1.5 bg-gradient-to-r from-[#3A80A3] to-transparent rounded-full" />
      </div>

      {/* Mobile Slider */}
      <div className="sm:hidden">
        <div className="relative overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${mobileIndex * 100}%)` }}
          >
            {popularMangas.map((manga, index) => (
              <div
                key={manga.id}
                className="w-full flex-shrink-0 px-1"
              >
                <Link
                  href={`/manga/${manga.slug}`}
                  className="block relative aspect-[4/3] rounded-xl overflow-hidden"
                >
                  {/* Background Image */}
                  <Image
                    src={manga.cover}
                    alt={manga.title}
                    fill
                    className="object-cover"
                  />

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                  {/* Rank Badge */}
                  <div className="absolute top-3 left-3 z-20">
                    <div className="px-2.5 py-1 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] rounded-lg font-bold text-sm text-white shadow-lg shadow-[#3A80A3]/50">
                      #{index + 1}
                    </div>
                  </div>

                  {/* Title - Bottom */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 z-20">
                    <h3 className="text-base font-bold text-white line-clamp-1">
                      {manga.title}
                    </h3>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Pagination */}
        <div className="flex justify-center items-center gap-1.5 mt-4">
          {popularMangas.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`rounded-full transition-all duration-300 h-1.5 ${
                index === mobileIndex
                  ? 'w-6 bg-[#3A80A3]'
                  : 'w-1.5 bg-white/30'
              }`}
              aria-label={`Aller au manga ${index + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Desktop Slider */}
      <div className="hidden sm:block">
        <div className="relative max-w-[928px] mx-auto h-80">
          <div className="w-full h-full relative overflow-hidden">
            <div className="relative h-full">
              {popularMangas.map((manga, index) => {
                const rankNumber = index + 1;
                const normalizedIndex = ((currentIndex % popularMangas.length) + popularMangas.length) % popularMangas.length;
                const position = (index - normalizedIndex + popularMangas.length) % popularMangas.length;

                let adjustedPosition = position;
                if (position > popularMangas.length / 2) {
                  adjustedPosition = position - popularMangas.length;
                }

                const isVisible = adjustedPosition >= 0 && adjustedPosition <= 1;
                const leftPosition = adjustedPosition * 464;

                return (
                  <Link
                    key={manga.id}
                    href={`/manga/${manga.slug}`}
                    className="group absolute overflow-hidden rounded-2xl border border-[#3A80A3]/20 hover:border-[#3A80A3]/60 hover:shadow-2xl hover:shadow-[#3A80A3]/20 h-80 w-[440px]"
                    style={{
                      left: `${leftPosition}px`,
                      opacity: adjustedPosition === -1 ? 0 : 1,
                      transform: 'translateZ(0)',
                      transition: 'left 700ms ease-in-out, opacity 400ms ease-in-out',
                      pointerEvents: isVisible ? 'auto' : 'none',
                      zIndex: isVisible ? 10 : 0,
                      visibility: adjustedPosition < -1 || adjustedPosition > 2 ? 'hidden' : 'visible'
                    }}
                    onMouseEnter={() => setHoveredId(manga.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <div className="absolute inset-0">
                      <Image
                        src={manga.cover}
                        alt={manga.title}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                    <div className="absolute top-4 left-4 z-20">
                      <div className="px-3 py-1.5 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] rounded-lg font-bold text-sm text-white shadow-lg shadow-[#3A80A3]/50">
                        #{rankNumber}
                      </div>
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 p-5 z-20">
                      <h3 className="text-lg font-bold text-white group-hover:text-[#3A80A3] transition-colors mb-1 line-clamp-1">
                        {manga.title}
                      </h3>

                      {(manga.chapterCount || (manga.chapters && manga.chapters.length > 0)) && (
                        <p className="text-xs text-gray-300 font-medium">
                          {manga.chapterCount || manga.chapters?.length || 0} chapitres
                        </p>
                      )}
                    </div>

                    {hoveredId === manga.id && (
                      <div className="absolute inset-0 bg-gradient-to-r from-[#3A80A3]/10 to-purple-500/10 z-10 transition-opacity duration-300" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop Pagination */}
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: popularMangas.length }).map((_, index) => {
            const normalizedCurrent = ((currentIndex % popularMangas.length) + popularMangas.length) % popularMangas.length;
            return (
              <button
                key={index}
                onClick={() => {
                  setIsTransitioning(true);
                  const diff = index - normalizedCurrent;
                  const newIndex = currentIndex + diff;
                  setCurrentIndex(newIndex);
                  setTimeout(() => setIsTransitioning(false), 500);
                }}
                className={`rounded-full transition-all duration-300 h-1.5 ${
                  index === normalizedCurrent
                    ? 'w-8 bg-[#3A80A3]'
                    : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
                aria-label={`Aller au manga ${index + 1}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
