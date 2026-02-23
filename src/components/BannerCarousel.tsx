'use client';

import { useState, useEffect } from 'react';

interface Banner {
  id: string;
  imageUrl: string;
  link: string;
  title: string;
  subtitle: string;
  category?: string;
}

interface BannerCarouselProps {
  banners: Banner[];
}

export default function BannerCarousel({ banners }: BannerCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);

  useEffect(() => {
    if (!isAutoPlay) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isAutoPlay, banners.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlay(false);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
    setIsAutoPlay(false);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % banners.length);
    setIsAutoPlay(false);
  };

  if (banners.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-[#0a0a0a]">
      <div className="relative h-64 md:h-80 lg:h-96 overflow-hidden rounded-2xl mx-auto">
        {/* Carousel Container */}
        <div className="relative w-full h-full">
          {banners.map((banner, index) => (
            <div
              key={banner.id}
              className={`absolute inset-0 transition-opacity duration-1000 ${
                index === currentIndex ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <a
                href={banner.link}
                target={banner.link.startsWith('http') ? '_blank' : '_self'}
                rel={banner.link.startsWith('http') ? 'noopener noreferrer' : ''}
                className="relative w-full h-full block group cursor-pointer"
              >
                {/* Background Image */}
                <div className="absolute inset-0 overflow-hidden">
                  {banner.imageUrl ? (
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-r from-[#0a1a3a] via-[#1a3a5a] to-[#0a1a3a]" />
                  )}
                </div>

                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-white z-10">
                  {banner.category && (
                    <div className="inline-block mb-3 px-3 py-1 bg-[#3A80A3] text-xs font-bold rounded">
                      {banner.category}
                    </div>
                  )}
                  <h3 className="text-2xl md:text-4xl font-bold mb-2 group-hover:text-[#4a9bc4] transition-colors">
                    {banner.title}
                  </h3>
                  <p className="text-gray-200 text-sm md:text-base line-clamp-3">{banner.subtitle}</p>
                </div>
              </a>
            </div>
          ))}
        </div>

        {/* Navigation Buttons */}
        {banners.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-black/50 hover:bg-[#3A80A3] text-white p-2 rounded-full transition-colors"
              aria-label="Previous slide"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <button
              onClick={goToNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-black/50 hover:bg-[#3A80A3] text-white p-2 rounded-full transition-colors"
              aria-label="Next slide"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        {/* Indicators */}
        {banners.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`h-2 rounded-full transition-all ${
                  index === currentIndex
                    ? 'bg-[#3A80A3] w-8'
                    : 'bg-white/50 hover:bg-white/75 w-2'
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
