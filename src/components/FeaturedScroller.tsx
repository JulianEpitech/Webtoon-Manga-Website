'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import { Manga } from '@/types';

interface FeaturedScrollerProps {
  mangas: Manga[];
}

const TWEEN_FACTOR_BASE = 0.2;

export default function FeaturedScroller({ mangas }: FeaturedScrollerProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    duration: 30,
  });
  const tweenFactor = useRef(0);
  const tweenNodes = useRef<HTMLElement[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Ensure component is mounted
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const setTweenNodes = useCallback((emblaApi: any) => {
    tweenNodes.current = emblaApi.slideNodes().map((slideNode: HTMLElement) => {
      return slideNode.querySelector('.embla__parallax__layer') as HTMLElement;
    });
  }, []);

  const setTweenFactor = useCallback((emblaApi: any) => {
    tweenFactor.current = TWEEN_FACTOR_BASE * emblaApi.scrollSnapList().length;
  }, []);

  const tweenParallax = useCallback((emblaApi: any, eventName?: string) => {
    const engine = emblaApi.internalEngine();
    const scrollProgress = emblaApi.scrollProgress();
    const slidesInView = emblaApi.slidesInView();
    const isScrollEvent = eventName === 'scroll';

    emblaApi.scrollSnapList().forEach((scrollSnap: number, snapIndex: number) => {
      let diffToTarget = scrollSnap - scrollProgress;
      const slidesInSnap = engine.slideRegistry[snapIndex];

      slidesInSnap.forEach((slideIndex: number) => {
        if (isScrollEvent && !slidesInView.includes(slideIndex)) return;

        if (engine.options.loop) {
          engine.slideLooper.loopPoints.forEach((loopItem: any) => {
            const target = loopItem.target();

            if (slideIndex === loopItem.index && target !== 0) {
              const sign = Math.sign(target);

              if (sign === -1) {
                diffToTarget = scrollSnap - (1 + scrollProgress);
              }
              if (sign === 1) {
                diffToTarget = scrollSnap + (1 - scrollProgress);
              }
            }
          });
        }

        const translate = diffToTarget * (-1 * tweenFactor.current) * 100;

        // Opacity: 0 for cards exiting left, 1 for others (like PopularSection)
        // The CSS transition handles the progressive fade
        const opacity = diffToTarget < -0.5 ? 0 : 1;

        const tweenNode = tweenNodes.current[slideIndex];

        if (tweenNode) {
          tweenNode.style.transform = `translateX(${translate}%)`;
          tweenNode.style.opacity = opacity.toString();
        }
      });
    });
  }, []);

  const onSelect = useCallback((emblaApi: any) => {
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, []);

  useEffect(() => {
    if (!emblaApi || !isMounted) return;

    // Force reInit to recalculate sizes
    const handleResize = () => {
      emblaApi.reInit();
    };

    setTweenNodes(emblaApi);
    setTweenFactor(emblaApi);
    tweenParallax(emblaApi);

    emblaApi
      .on('reInit', setTweenNodes)
      .on('reInit', setTweenFactor)
      .on('reInit', tweenParallax)
      .on('scroll', tweenParallax)
      .on('slideFocus', tweenParallax)
      .on('select', onSelect);

    onSelect(emblaApi);

    // Force recalculation after mount
    requestAnimationFrame(() => {
      emblaApi.reInit();
      setIsReady(true);
    });

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [emblaApi, isMounted, tweenParallax, onSelect, setTweenNodes, setTweenFactor]);

  // Auto-play
  useEffect(() => {
    if (!emblaApi || mangas.length <= 1) return;

    const interval = setInterval(() => {
      emblaApi.scrollNext();
    }, 5000);

    return () => clearInterval(interval);
  }, [emblaApi, mangas.length]);

  if (mangas.length === 0) return null;

  return (
    <div className="relative">
      {/* Main Banner Container */}
      <div className={`embla ${isReady ? 'embla--ready' : ''}`}>
        <div className="embla__viewport" ref={emblaRef}>
          <div className="embla__container">
            {mangas.map((manga, index) => {
              // Only render first slide until carousel is ready
              if (!isReady && index > 0) return null;
              
              return (
                <div
                  className="embla__slide"
                  key={manga.id}
                >
                  <div className="embla__parallax">
                    <div className="embla__parallax__layer">
                    <div className="relative h-[280px] sm:h-[340px] md:h-[400px] rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-br from-black to-black">
                      {/* Background Layer with Blur - Parallax Effect */}
                      <div className="absolute inset-0 overflow-hidden">
                        <Image
                          src={manga.banner || manga.cover}
                          alt=""
                          fill
                          className="object-cover blur-sm sm:blur-md opacity-50 sm:opacity-30"
                          style={{ transform: 'scale(1.2)' }}
                        />
                        {/* Gradient Overlays */}
                        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/40 sm:from-black sm:via-black/80 sm:to-transparent" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/30" />
                      </div>

                      {/* Content Grid */}
                      <div className="relative h-full flex items-center">
                        <div className="w-full px-4 sm:px-6 md:px-12 grid grid-cols-[1fr_auto] sm:grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8 items-center">
                          {/* Left - Text Content */}
                          <div className="space-y-2 sm:space-y-4">
                            {/* Badges */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                                manga.type === 'webtoon'
                                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                  : 'bg-[#3A80A3]/20 text-[#3A80A3] border border-[#3A80A3]/30'
                              }`}>
                                {manga.type === 'webtoon' ? 'MANHWA' : 'MANGA'}
                              </span>
                              <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                                manga.status === 'ongoing'
                                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                  : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                              }`}>
                                {manga.status === 'ongoing' ? '● En cours' : '● Terminé'}
                              </span>
                              {(manga.chapterCount || manga.chapters.length > 0) && (
                                <span className="px-3 py-1 text-xs text-gray-400 bg-white/5 rounded-full">
                                  {manga.chapterCount || manga.chapters.length} chapitres
                                </span>
                              )}
                            </div>

                            {/* Title */}
                            <h2 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white leading-tight">
                              {manga.title}
                            </h2>

                            {/* Description - Hidden on mobile */}
                            <p className="hidden sm:block text-gray-400 text-sm md:text-base line-clamp-3 max-w-lg leading-relaxed">
                              {manga.description}
                            </p>

                            {/* Genres - Hidden on mobile */}
                            <div className="hidden sm:flex items-center gap-2 flex-wrap">
                              {manga.genres.slice(0, 4).map((genre) => (
                                <span
                                  key={genre}
                                  className="px-2 py-0.5 text-xs text-gray-300 bg-white/5 rounded border border-white/10"
                                >
                                  {genre}
                                </span>
                              ))}
                            </div>

                            {/* CTA Button */}
                            <div className="pt-1 sm:pt-2">
                              <Link
                                href={`/manga/${manga.slug}`}
                                className="group inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 sm:py-3 min-h-[44px] bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] text-white text-sm sm:text-base font-bold rounded-lg sm:rounded-xl hover:from-[#4a9bc4] hover:to-[#3A80A3] active:from-[#2d6a8a] active:to-[#256080] transition-all duration-300 shadow-lg shadow-[#3A80A3]/25 hover:shadow-[#3A80A3]/40 sm:hover:scale-105"
                              >
                                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M8 5v14l11-7z"/>
                                </svg>
                                <span className="hidden sm:inline">Commencer la lecture</span>
                                <span className="sm:hidden">Lire</span>
                                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              </Link>
                            </div>
                          </div>

                          {/* Right - Cover Image - Visible on all screens */}
                          <div className="flex justify-center items-center">
                            <div className="relative group">
                              {/* Glow Effect - Hidden on mobile */}
                              <div className="hidden sm:block absolute -inset-4 bg-gradient-to-r from-[#3A80A3]/20 to-purple-500/20 rounded-2xl blur-2xl opacity-50 group-hover:opacity-100 transition-all duration-500 group-hover:scale-110" />

                              {/* Cover Card */}
                              <div className="relative w-[100px] sm:w-[160px] md:w-[240px] aspect-[2/3] rounded-lg sm:rounded-xl overflow-hidden shadow-2xl shadow-black/50 ring-1 ring-white/10 transform perspective-1000 md:group-hover:scale-110 transition-all duration-500 ease-out">
                                <Image
                                  src={manga.cover}
                                  alt={manga.title}
                                  fill
                                  className="object-cover"
                                />

                                {/* Shine Effect - Hidden on mobile */}
                                <div className="hidden sm:block absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        </div>

        {/* Progress Indicators */}
        {mangas.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
            {mangas.map((manga, index) => (
              <button
                key={manga.id}
                onClick={() => emblaApi?.scrollTo(index)}
                className={`relative h-1.5 rounded-full transition-all duration-500 overflow-hidden ${
                  index === selectedIndex
                    ? 'w-8 bg-[#3A80A3]'
                    : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
                aria-label={`Aller au slide ${index + 1}`}
              />
            ))}
          </div>
        )}

        {/* Slide Counter - Hidden on mobile */}
        <div className="hidden sm:block absolute bottom-6 right-6 text-sm text-gray-500 font-mono z-10">
          <span className="text-white font-bold">{String(selectedIndex + 1).padStart(2, '0')}</span>
          <span className="mx-1">/</span>
          <span>{String(mangas.length).padStart(2, '0')}</span>
        </div>
      </div>

      {/* CSS for Embla with Parallax */}
      <style jsx>{`
        .embla {
          position: relative;
          width: 100%;
        }
        .embla__viewport {
          overflow: hidden;
        }
        .embla__container {
          display: flex;
          touch-action: pan-y pinch-zoom;
          margin-left: calc(var(--slide-spacing, 1rem) * -1);
          backface-visibility: hidden;
        }
        .embla__slide {
          flex: 0 0 100%;
          min-width: 0;
          padding-left: var(--slide-spacing, 1rem);
        }
        .embla__parallax {
          height: 100%;
          overflow: hidden;
        }
        .embla__parallax__layer {
          position: relative;
          height: 100%;
          width: 100%;
          transition: opacity 400ms ease-out;
        }
      `}</style>
    </div>
  );
}
