'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Manga } from '@/types';

interface SliderProps {
  mangas: Manga[];
  singleView?: boolean;
  colorClass?: string;
}

export default function Slider({ mangas, singleView = false, colorClass = 'from-red-600 to-red-900' }: SliderProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const featuredMangas = mangas.filter(manga => manga.banner);

  useEffect(() => {
    if (featuredMangas.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % featuredMangas.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [featuredMangas.length]);

  if (featuredMangas.length === 0) return null;

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const goToPrev = () => {
    setCurrentSlide((prev) => (prev - 1 + featuredMangas.length) % featuredMangas.length);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % featuredMangas.length);
  };

  // Si singleView, affichage en carré
  if (singleView) {
    return (
      <Link href={`/manga/${featuredMangas[0].slug}`}>
        <div className={`relative w-full h-full overflow-hidden bg-gradient-to-br ${colorClass} rounded-lg group cursor-pointer flex items-center justify-center`}>
          {/* Background Image */}
          <div className="absolute inset-0 opacity-30">
            <Image
              src={featuredMangas[0].banner || featuredMangas[0].cover}
              alt={featuredMangas[0].title}
              fill
              className="object-cover"
              priority
            />
          </div>
          
          {/* Content */}
          <div className="relative z-10 text-center px-4 py-8">
            <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-3">
              {featuredMangas[0].title}
            </h3>
            <div className="w-12 h-1 bg-white mx-auto"></div>
            <p className="text-gray-200 text-sm md:text-base mt-3 hidden md:block">
              {featuredMangas[0].description?.substring(0, 100)}...
            </p>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div className="relative w-full h-[300px] sm:h-[400px] md:h-[500px] overflow-hidden bg-[#111111]">
      {/* Slides Container */}
      <div
        className="flex h-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${currentSlide * 100}%)` }}
      >
        {featuredMangas.map((manga, index) => (
          <div
            key={manga.id}
            className="min-w-full h-full relative flex-shrink-0"
          >
          {/* Banner Image */}
          <div className="absolute inset-0">
            <Image
              src={manga.banner || manga.cover}
              alt={manga.title}
              fill
              className="object-cover"
              priority={index === 0}
            />
            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          </div>

          {/* Content */}
          <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center">
            <div className="max-w-xl space-y-4">
              <span className="inline-block px-3 py-1 bg-[#3A80A3] text-white text-sm font-medium rounded-full">
                {manga.type === 'webtoon' ? 'Webtoon' : 'Manga'}
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white">
                {manga.title}
              </h2>
              <p className="text-gray-300 text-sm sm:text-base line-clamp-3">
                {manga.description}
              </p>
              <div className="flex flex-wrap gap-2">
                {manga.genres.slice(0, 4).map((genre) => (
                  <span key={genre} className="px-2 py-1 bg-white/10 text-gray-300 text-xs rounded">
                    {genre}
                  </span>
                ))}
              </div>
              <Link
                href={`/manga/${manga.slug}`}
                className="inline-block mt-4 px-6 py-3 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white font-semibold rounded-lg transition-colors"
              >
                Lire maintenant
              </Link>
            </div>
          </div>
        </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      {featuredMangas.length > 1 && (
        <>
          <button
            onClick={goToPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            aria-label="Slide précédent"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            aria-label="Slide suivant"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {featuredMangas.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex space-x-2">
          {featuredMangas.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentSlide
                  ? 'w-8 bg-[#3A80A3]'
                  : 'bg-white/50 hover:bg-white/70'
              }`}
              aria-label={`Aller au slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
