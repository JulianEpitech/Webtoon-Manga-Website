'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Chapter } from '@/types';
import { useReadingHistory } from '@/hooks/useReadingHistory';
import { useState } from 'react';

interface ChapterListProps {
  chapters: Chapter[];
  mangaSlug: string;
  themeColor?: string;
  mangaCover?: string;
}

type SortOrder = 'desc' | 'asc';

export default function ChapterList({ chapters, mangaSlug, themeColor = '#3A80A3', mangaCover }: ChapterListProps) {
  const { isChapterRead } = useReadingHistory();
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [visibleRows, setVisibleRows] = useState(3);
  const [visibleListChapters, setVisibleListChapters] = useState(15);
  const [visibleMobileChapters, setVisibleMobileChapters] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');

  // Color helpers
  const darkenColor = (color: string, percent: number) => {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - Math.round(((num >> 16) * percent) / 100));
    const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round((((num >> 8) & 0x00FF) * percent) / 100));
    const b = Math.max(0, (num & 0x0000FF) - Math.round(((num & 0x0000FF) * percent) / 100));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  };

  const darkerTheme = darkenColor(themeColor, 15);

  // Sort and filter chapters
  const sortedChapters = [...chapters]
    .filter(chapter => {
      if (!searchQuery.trim()) return true;
      // Match chapter number (exact or partial match)
      const query = searchQuery.trim();
      return chapter.number.toString().includes(query);
    })
    .sort((a, b) =>
      sortOrder === 'desc' ? b.number - a.number : a.number - b.number
    );

  // Pagination for grid view (4 columns max = 4 chapters per row)
  const chaptersPerRow = 4;
  const maxChaptersToShow = viewMode === 'grid'
    ? visibleRows * chaptersPerRow
    : visibleListChapters;
  // For mobile, use the mobile-specific visible chapters count
  const maxMobileChaptersToShow = visibleMobileChapters;
  const displayedChapters = sortedChapters.slice(0, maxChaptersToShow);
  const mobileDisplayedChapters = sortedChapters.slice(0, maxMobileChaptersToShow);
  const hasMoreChapters = sortedChapters.length > maxChaptersToShow;
  const hasMoreMobileChapters = sortedChapters.length > maxMobileChaptersToShow;

  // Check if chapter is new (released in last 2 days)
  const isNewChapter = (releaseDate: string) => {
    const now = new Date();
    const release = new Date(releaseDate);
    const daysDiff = (now.getTime() - release.getTime()) / (1000 * 60 * 60 * 24);
    return daysDiff <= 2;
  };

  return (
    <div className="sm:bg-black sm:border sm:border-black sm:rounded-2xl sm:p-6 sm:shadow-2xl -mx-4 sm:mx-0">
      {/* Mobile Header - Modern */}
      <div className="sm:hidden">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${themeColor}, ${darkerTheme})`,
                  boxShadow: `0 4px 14px ${themeColor}40`
                }}
              >
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Chapitres</h3>
                <p className="text-xs text-gray-400">{chapters.length} disponibles</p>
              </div>
            </div>
            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${themeColor}20, ${themeColor}10)`,
                color: themeColor
              }}
            >
              <svg className={`w-4 h-4 transition-transform duration-300 ${sortOrder === 'asc' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              </svg>
              {sortOrder === 'desc' ? 'Récents' : 'Anciens'}
            </button>
          </div>
          {/* Search Input - Mobile */}
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Rechercher un chapitre..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 pl-10 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-white placeholder-gray-500 text-sm focus:outline-none focus:border-opacity-80 transition-colors"
              style={{ '--focus-border-color': themeColor } as React.CSSProperties}
              onFocus={(e) => e.currentTarget.style.borderColor = themeColor}
              onBlur={(e) => e.currentTarget.style.borderColor = '#2a2a2a'}
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Header with controls */}
      <div className="hidden sm:block mb-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ background: `linear-gradient(to bottom right, ${themeColor}, ${darkerTheme})` }}>
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h3 className="text-2xl font-black text-white">
                Tous les Chapitres
              </h3>
              <p className="text-sm text-gray-400 font-medium">
                {chapters.length} chapitre{chapters.length > 1 ? 's' : ''} disponible{chapters.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            {/* Search Input - Desktop */}
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="Numéro de chapitre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-48 px-4 py-2 pl-10 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white placeholder-gray-500 text-sm focus:outline-none transition-colors"
                onFocus={(e) => e.currentTarget.style.borderColor = themeColor}
                onBlur={(e) => e.currentTarget.style.borderColor = '#2a2a2a'}
              />
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* View Mode Toggle */}
            <div className="flex gap-1 p-1 bg-black rounded-lg border border-black">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-all duration-300 ${
                  viewMode === 'grid'
                    ? 'text-white'
                    : 'text-gray-400 hover:text-gray-300 hover:bg-black'
                }`}
                style={viewMode === 'grid' ? { background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})` } : {}}
                aria-label="Vue grille"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-all duration-300 ${
                  viewMode === 'list'
                    ? 'text-white'
                    : 'text-gray-400 hover:text-gray-300 hover:bg-black'
                }`}
                style={viewMode === 'list' ? { background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})` } : {}}
                aria-label="Vue liste"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>

            {/* Sort Order */}
            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="flex items-center gap-2 px-4 py-2 bg-[#0a0a0a] hover:bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg transition-all duration-300 text-gray-400 hover:text-white"
              style={{ '--hover-border-color': `${themeColor}80` } as React.CSSProperties}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = `${themeColor}80`}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = '#2a2a2a'}
            >
              <svg className={`w-4 h-4 transition-transform duration-300 ${sortOrder === 'asc' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
              <span className="text-sm font-semibold">
                {sortOrder === 'desc' ? 'Plus récents' : 'Plus anciens'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Chapters Grid/List */}
      {/* Mobile: Always show list view - Modern cards */}
      <div className="sm:hidden px-4 pb-4">
        {sortedChapters.length === 0 && searchQuery ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <svg className="w-16 h-16 text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-gray-400 text-lg font-medium mb-2">Aucun chapitre trouvé</p>
            <p className="text-gray-500 text-sm">Essayez avec un autre numéro</p>
            <button
              onClick={() => setSearchQuery('')}
              className="mt-4 px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{ background: `${themeColor}20`, color: themeColor }}
            >
              Effacer la recherche
            </button>
          </div>
        ) : (
        <>
        <div className="divide-y divide-[#1a1a1a]">
          {mobileDisplayedChapters.map((chapter) => {
            const isRead = isChapterRead(mangaSlug, chapter.number);
            const isNew = isNewChapter(chapter.releaseDate);
            const isPremium = chapter.type === 'PREMIUM';
            const chapterHref = isPremium && chapter.patreonUrl ? chapter.patreonUrl : `/read/${mangaSlug}/${chapter.number}`;

            return (
              <Link
                key={chapter.number}
                href={chapterHref}
                target={isPremium ? '_blank' : undefined}
                rel={isPremium ? 'noopener noreferrer' : undefined}
                className={`group relative flex items-center gap-3 py-3 transition-all duration-200 active:scale-[0.98] ${
                  isPremium
                    ? 'bg-gradient-to-r from-orange-500/10 to-amber-500/5'
                    : ''
                } ${isRead ? 'opacity-50' : ''}`}
              >
                {/* Thumbnail with overlay */}
                <div className="relative flex-shrink-0 w-20 h-14 rounded-xl overflow-hidden shadow-lg">
                  {chapter.thumbnail ? (
                    chapter.thumbnail.startsWith('http') ? (
                      <img
                        src={`/api/image?url=${encodeURIComponent(chapter.thumbnail)}`}
                        alt={`Chapitre ${chapter.number}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Image
                        src={chapter.thumbnail}
                        alt={`Chapitre ${chapter.number}`}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    )
                  ) : mangaCover ? (
                    <Image
                      src={mangaCover}
                      alt={`Chapitre ${chapter.number}`}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ background: `linear-gradient(135deg, ${themeColor}30, ${themeColor}10)` }}
                    >
                      <span className="text-lg font-black" style={{ color: themeColor }}>
                        {chapter.number}
                      </span>
                    </div>
                  )}
                  {/* Gradient overlay on thumbnail */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <p className={`font-bold text-base truncate ${isRead ? 'text-gray-500' : 'text-white'}`}>
                      Chapitre {chapter.number}
                    </p>
                    {isPremium && (
                      <span className="px-1.5 py-0.5 bg-gradient-to-r from-orange-500 to-amber-400 text-white text-[9px] font-bold rounded uppercase">
                        Premium
                      </span>
                    )}
                    {isNew && !isPremium && (
                      <span className="px-1.5 py-0.5 bg-gradient-to-r from-emerald-500 to-green-400 text-white text-[9px] font-bold rounded uppercase">
                        New
                      </span>
                    )}
                  </div>
                  {chapter.title && chapter.title !== `Chapitre ${chapter.number}` && (
                    <p className={`text-xs truncate ${isRead ? 'text-gray-600' : 'text-gray-400'}`}>
                      {chapter.title}
                    </p>
                  )}
                  <p className="text-gray-500 text-xs mt-0.5">
                    {new Date(chapter.releaseDate).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </p>
                </div>

                {/* Arrow indicator */}
                <div
                  className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all group-active:scale-90"
                  style={{ background: `${themeColor}15` }}
                >
                  <svg className="w-4 h-4" style={{ color: themeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Load More Button for Mobile - Modern */}
        {hasMoreMobileChapters && (
          <button
            onClick={() => setVisibleMobileChapters(prev => prev + 20)}
            className="w-full mt-4 py-3.5 rounded-2xl font-semibold text-sm transition-all active:scale-[0.98]"
            style={{
              background: `linear-gradient(135deg, ${themeColor}20, ${themeColor}10)`,
              color: themeColor
            }}
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
              Voir plus ({sortedChapters.length - maxMobileChaptersToShow} restants)
            </span>
          </button>
        )}
        </>
        )}
      </div>

      {/* Desktop: Grid or List based on viewMode */}
      <div className="hidden sm:block">
      {sortedChapters.length === 0 && searchQuery ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <svg className="w-20 h-20 text-gray-600 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-400 text-xl font-medium mb-2">Aucun chapitre trouvé</p>
          <p className="text-gray-500">Aucun chapitre ne correspond à &quot;{searchQuery}&quot;</p>
          <button
            onClick={() => setSearchQuery('')}
            className="mt-6 px-6 py-3 rounded-xl text-sm font-semibold transition-all hover:scale-105"
            style={{ background: `linear-gradient(135deg, ${themeColor}, ${darkerTheme})`, color: 'white' }}
          >
            Effacer la recherche
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayedChapters.map((chapter) => {
            const isRead = isChapterRead(mangaSlug, chapter.number);
            const isNew = isNewChapter(chapter.releaseDate);
            const isPremium = chapter.type === 'PREMIUM';
            const chapterHref = isPremium && chapter.patreonUrl ? chapter.patreonUrl : `/read/${mangaSlug}/${chapter.number}`;

            return (
              <Link
                key={chapter.number}
                href={chapterHref}
                target={isPremium ? '_blank' : undefined}
                rel={isPremium ? 'noopener noreferrer' : undefined}
                className={`group relative rounded-xl overflow-hidden border transition-all duration-300 ${
                  isPremium ? 'ring-2 ring-orange-500/50' : ''} ${
                  isRead
                    ? 'border-black opacity-60 hover:opacity-80'
                    : 'border-black hover:shadow-lg'
                }`}
                style={!isRead ? {
                  '--hover-border-color': `${themeColor}80`,
                  '--hover-shadow': `0 10px 15px -3px ${themeColor}33`
                } as React.CSSProperties : {}}
                onMouseEnter={(e) => {
                  if (!isRead) {
                    e.currentTarget.style.borderColor = `${themeColor}80`;
                    e.currentTarget.style.boxShadow = `0 10px 15px -3px ${themeColor}33`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isRead) {
                    e.currentTarget.style.borderColor = 'black';
                    e.currentTarget.style.boxShadow = '';
                  }
                }}
              >
                {/* Thumbnail */}
                <div className="relative aspect-[16/9] bg-black">
                  <div className="absolute inset-0 z-0 overflow-hidden">
                    {chapter.thumbnail ? (
                      chapter.thumbnail.startsWith('http') ? (
                        <img
                          src={`/api/image?url=${encodeURIComponent(chapter.thumbnail)}`}
                          alt={`Chapitre ${chapter.number}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <Image
                          src={chapter.thumbnail}
                          alt={`Chapitre ${chapter.number}`}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                      )
                    ) : mangaCover ? (
                      <Image
                        src={mangaCover}
                        alt={`Chapitre ${chapter.number}`}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-black">
                        <span className="text-5xl font-black opacity-20" style={{ color: themeColor }}>
                          {chapter.number}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none z-10"></div>

                  {/* Badges */}
                  <div className="absolute top-2 left-2 flex gap-2 z-20">
                    {chapter.type === 'PREMIUM' && (
                      <div className="px-2 py-1 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold rounded-md shadow-lg flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        PREMIUM
                      </div>
                    )}
                    {isNew && chapter.type !== 'PREMIUM' && (
                      <div className="px-2 py-1 bg-gradient-to-r from-green-500 to-green-600 text-white text-xs font-bold rounded-md shadow-lg">
                        NOUVEAU
                      </div>
                    )}
                    {isRead && chapter.type !== 'PREMIUM' && (
                      <div className="px-2 py-1 backdrop-blur-sm text-white text-xs font-bold rounded-md flex items-center gap-1" style={{ backgroundColor: `${themeColor}e6` }}>
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        LU
                      </div>
                    )}
                  </div>

                  {/* Chapter Number */}
                  <div className="absolute bottom-2 left-2 right-2 z-20">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-white font-black text-lg leading-tight">
                          Chapitre {chapter.number}
                        </p>
                        {chapter.title && chapter.title !== `Chapitre ${chapter.number}` && (
                          <p className="text-gray-300 text-xs line-clamp-1 mt-0.5">
                            {chapter.title}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Info Bar */}
                <div className="p-3 bg-black border-t border-black">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>
                        {new Date(chapter.releaseDate).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short'
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1" style={{ color: isPremium ? '#f97316' : themeColor }}>
                      <span className="font-semibold">{isPremium ? 'Patreon' : 'Lire'}</span>
                      {isPremium ? (
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      ) : (
                        <svg className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      )}
                    </div>
                  </div>
                </div>

                {/* Hover Shine Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 pointer-events-none"></div>
              </Link>
            );
          })}
          </div>

          {/* Load More Button */}
          {hasMoreChapters && viewMode === 'grid' && (
            <div className="flex justify-center mt-8">
              <button
                onClick={() => setVisibleRows(prev => prev + 3)}
                className="group relative px-8 py-4 bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-[#2a2a2a] rounded-xl transition-all duration-300 hover:scale-105 active:scale-95"
                style={{ '--hover-border-color': `${themeColor}80` } as React.CSSProperties}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `${themeColor}80`;
                  e.currentTarget.style.boxShadow = `0 0 20px ${themeColor}33`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#2a2a2a';
                  e.currentTarget.style.boxShadow = '';
                }}
              >
                <span className="flex items-center gap-3 text-white font-bold">
                  <svg className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                  Charger plus
                  <span className="text-sm font-normal text-gray-400">
                    ({sortedChapters.length - maxChaptersToShow} restant{sortedChapters.length - maxChaptersToShow > 1 ? 's' : ''})
                  </span>
                </span>
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="space-y-2">
            {displayedChapters.map((chapter) => {
            const isRead = isChapterRead(mangaSlug, chapter.number);
            const isNew = isNewChapter(chapter.releaseDate);
            const isPremium = chapter.type === 'PREMIUM';
            const chapterHref = isPremium && chapter.patreonUrl ? chapter.patreonUrl : `/read/${mangaSlug}/${chapter.number}`;

            return (
              <Link
                key={chapter.number}
                href={chapterHref}
                target={isPremium ? '_blank' : undefined}
                rel={isPremium ? 'noopener noreferrer' : undefined}
                className={`group flex items-center gap-4 p-4 rounded-xl border transition-all duration-300 ${
                  isPremium ? 'ring-1 ring-orange-500/30 bg-orange-500/5' : ''} ${
                  isRead
                    ? 'border-transparent bg-black opacity-60 hover:opacity-80 hover:bg-black'
                    : 'border-transparent hover:border-black hover:bg-black'
                }`}
              >
                {/* Thumbnail */}
                <div className="relative flex-shrink-0 w-24 h-16 rounded-lg overflow-hidden bg-black ring-1 ring-white/5">
                  {chapter.thumbnail ? (
                    chapter.thumbnail.startsWith('http') ? (
                      <img
                        src={`/api/image?url=${encodeURIComponent(chapter.thumbnail)}`}
                        alt={`Chapitre ${chapter.number}`}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <Image
                        src={chapter.thumbnail}
                        alt={`Chapitre ${chapter.number}`}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                        sizes="96px"
                      />
                    )
                  ) : mangaCover ? (
                    <Image
                      src={mangaCover}
                      alt={`Chapitre ${chapter.number}`}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-500"
                      sizes="96px"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-xl font-bold opacity-30" style={{ color: themeColor }}>
                        {chapter.number}
                      </span>
                    </div>
                  )}

                  {isRead && (
                    <div className="absolute inset-0 backdrop-blur-[1px] flex items-center justify-center" style={{ backgroundColor: `${themeColor}33` }}>
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p
                      className={`font-bold transition-colors ${isRead ? 'text-gray-400' : 'text-white'}`}
                      style={!isRead ? { '--hover-color': themeColor } as React.CSSProperties : {}}
                      onMouseEnter={(e) => { if (!isRead) e.currentTarget.style.color = isPremium ? '#f97316' : themeColor; }}
                      onMouseLeave={(e) => { if (!isRead) e.currentTarget.style.color = 'white'; }}
                    >
                      Chapitre {chapter.number}
                    </p>
                    {isPremium && (
                      <span className="px-2 py-0.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold rounded flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        PREMIUM
                      </span>
                    )}
                    {isNew && !isPremium && (
                      <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-bold rounded">
                        NEW
                      </span>
                    )}
                  </div>
                  {chapter.title && chapter.title !== `Chapitre ${chapter.number}` && (
                    <p className="text-gray-400 text-sm line-clamp-1">{chapter.title}</p>
                  )}
                </div>

                {/* Date */}
                <div className="flex-shrink-0 text-right">
                  <p className="text-gray-500 text-sm">
                    {new Date(chapter.releaseDate).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </p>
                </div>

                {/* Arrow */}
                <div className="flex-shrink-0">
                  <svg
                    className="w-5 h-5 text-gray-600 group-hover:translate-x-1 transition-all"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    style={{ '--hover-color': themeColor } as React.CSSProperties}
                    onMouseEnter={(e) => { e.currentTarget.style.color = themeColor; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = '#4b5563'; }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            );
          })}
          </div>

          {/* Load More Button for List View */}
          {hasMoreChapters && viewMode === 'list' && (
            <div className="flex justify-center mt-8">
              <button
                onClick={() => setVisibleListChapters(prev => prev + 15)}
                className="group relative px-8 py-4 bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-[#2a2a2a] rounded-xl transition-all duration-300 hover:scale-105 active:scale-95"
                style={{ '--hover-border-color': `${themeColor}80` } as React.CSSProperties}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `${themeColor}80`;
                  e.currentTarget.style.boxShadow = `0 0 20px ${themeColor}33`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#2a2a2a';
                  e.currentTarget.style.boxShadow = '';
                }}
              >
                <span className="flex items-center gap-3 text-white font-bold">
                  <svg className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                  Charger plus
                  <span className="text-sm font-normal text-gray-400">
                    ({sortedChapters.length - maxChaptersToShow} restant{sortedChapters.length - maxChaptersToShow > 1 ? 's' : ''})
                  </span>
                </span>
              </button>
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}
