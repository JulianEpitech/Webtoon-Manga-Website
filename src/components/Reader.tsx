'use client';

import { useState } from 'react';
import Image from 'next/image';

interface ChapterImage {
  order: number;
  url: string;
}

interface ReaderProps {
  images: ChapterImage[] | string[];
  defaultMode?: 'vertical' | 'horizontal';
}

export default function Reader({ images = [], defaultMode = 'vertical' }: ReaderProps) {
  const [mode, setMode] = useState<'vertical' | 'horizontal'>(defaultMode);
  const [currentPage, setCurrentPage] = useState(0);

  // Normaliser les images (supporter ancien format string[] et nouveau format ChapterImage[])
  const normalizedImages: ChapterImage[] = (images || []).map((img, index) => {
    if (typeof img === 'string') {
      return { order: index + 1, url: img };
    }
    return img;
  });

  // Trier par ordre
  const safeImages = normalizedImages.sort((a, b) => a.order - b.order);

  const goToNextPage = () => {
    if (currentPage < safeImages.length - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  if (safeImages.length === 0) {
    return (
      <div className="w-full py-20 text-center">
        <p className="text-gray-400">Aucune page disponible pour ce chapitre.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Reading Controls Bar */}
      <div className="bg-black/80 backdrop-blur-sm border-b border-white/5">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4">
          {/* Mobile Layout - Compact centered */}
          <div className="flex sm:hidden items-center justify-center gap-3">
            <div className="flex bg-white/5 rounded-xl p-1 border border-white/5">
              <button
                onClick={() => setMode('vertical')}
                className={`flex items-center justify-center w-11 h-11 rounded-lg transition-all ${
                  mode === 'vertical'
                    ? 'bg-[#3A80A3] text-white shadow-lg shadow-[#3A80A3]/20'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 active:bg-white/10'
                }`}
                title="Mode vertical"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                </svg>
              </button>
              <button
                onClick={() => setMode('horizontal')}
                className={`flex items-center justify-center w-11 h-11 rounded-lg transition-all ${
                  mode === 'horizontal'
                    ? 'bg-[#3A80A3] text-white shadow-lg shadow-[#3A80A3]/20'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 active:bg-white/10'
                }`}
                title="Mode page"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </button>
            </div>
            {mode === 'horizontal' && (
              <div className="flex items-center gap-1.5 text-sm text-gray-400 bg-white/5 px-3 py-2 rounded-xl border border-white/5">
                <span className="font-medium text-white">{currentPage + 1}</span>
                <span>/</span>
                <span>{safeImages.length}</span>
              </div>
            )}
          </div>

          {/* Desktop Layout */}
          <div className="hidden sm:flex items-center justify-between">
            {/* Left - Mode Toggle */}
            <div className="flex items-center gap-3">
              {/* Mode icon + label */}
              <div className="flex items-center gap-2 text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="text-sm">Mode:</span>
              </div>
              {/* Toggle buttons */}
              <div className="flex rounded-lg overflow-hidden border border-white/10">
                <button
                  onClick={() => setMode('vertical')}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all ${
                    mode === 'vertical'
                      ? 'bg-[#3A80A3] text-white'
                      : 'bg-[#1a1a1a] text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                  </svg>
                  Vertical
                </button>
                <button
                  onClick={() => setMode('horizontal')}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all border-l border-white/10 ${
                    mode === 'horizontal'
                      ? 'bg-[#3A80A3] text-white'
                      : 'bg-[#1a1a1a] text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  Page par page
                </button>
              </div>
            </div>

            {/* Right - Page Info */}
            <div className="flex items-center gap-2 text-sm text-gray-400 bg-[#1a1a1a] px-4 py-2 rounded-lg border border-white/10">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{safeImages.length} pages</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reader Content */}
      {mode === 'vertical' ? (
        // Vertical Scroll Mode (Webtoon style)
        <div className="mx-auto" style={{ maxWidth: '645px' }}>
          {safeImages.map((image, index) => (
            <div key={image.order} className="relative w-full">
              <Image
                src={image.url}
                alt={`Page ${image.order}`}
                width={645}
                height={1000}
                className="w-full h-auto"
                priority={index < 3}
              />
            </div>
          ))}
        </div>
      ) : (
        // Horizontal Page Mode (Manga style)
        <div className="mx-auto px-2 sm:px-4 py-4 sm:py-8" style={{ maxWidth: '645px' }}>
          <div className="relative flex items-center justify-center min-h-[50vh] sm:min-h-[60vh] md:min-h-[70vh]">
            {/* Previous Button */}
            <button
              onClick={goToPrevPage}
              disabled={currentPage === 0}
              className={`absolute left-0 z-10 p-3 sm:p-4 min-w-[44px] min-h-[44px] bg-black/50 hover:bg-black/70 active:bg-black/90 text-white rounded-r-lg transition-colors ${
                currentPage === 0 ? 'opacity-30 cursor-not-allowed' : ''
              }`}
              aria-label="Page précédente"
            >
              <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Current Page */}
            <div
              className="relative max-w-full cursor-pointer"
              onClick={goToNextPage}
            >
              <Image
                src={safeImages[currentPage].url}
                alt={`Page ${safeImages[currentPage].order}`}
                width={645}
                height={1000}
                className="max-h-[80vh] w-auto mx-auto"
                priority
              />
            </div>

            {/* Next Button */}
            <button
              onClick={goToNextPage}
              disabled={currentPage === safeImages.length - 1}
              className={`absolute right-0 z-10 p-3 sm:p-4 min-w-[44px] min-h-[44px] bg-black/50 hover:bg-black/70 active:bg-black/90 text-white rounded-l-lg transition-colors ${
                currentPage === safeImages.length - 1 ? 'opacity-30 cursor-not-allowed' : ''
              }`}
              aria-label="Page suivante"
            >
              <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Page Thumbnails */}
          <div className="mt-4 sm:mt-6 flex justify-center">
            <div className="flex gap-1.5 sm:gap-2 overflow-x-auto py-2 px-2 sm:px-4 max-w-full">
              {safeImages.map((image, index) => (
                <button
                  key={image.order}
                  onClick={() => setCurrentPage(index)}
                  className={`flex-shrink-0 relative w-11 h-14 sm:w-12 sm:h-16 rounded overflow-hidden border-2 transition-colors ${
                    index === currentPage
                      ? 'border-[#3A80A3]'
                      : 'border-transparent hover:border-white/30'
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={`Page ${image.order}`}
                    fill
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
