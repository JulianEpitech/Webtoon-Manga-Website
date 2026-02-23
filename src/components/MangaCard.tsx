'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Manga } from '@/types';
import { useReadingHistory } from '@/hooks/useReadingHistory';

interface MangaCardProps {
  manga: Manga;
}

export default function MangaCard({ manga }: MangaCardProps) {
  const { isChapterRead } = useReadingHistory();

  // Ensure chapters is always an array (may be undefined from some API calls)
  const chapters = manga.chapters || [];

  // Sort chapters: premium first (highest number), then normal (highest numbers)
  const premiumChapters = chapters
    .filter(ch => ch.type === 'PREMIUM')
    .sort((a, b) => b.number - a.number);
  const normalChapters = chapters
    .filter(ch => ch.type !== 'PREMIUM')
    .sort((a, b) => b.number - a.number);

  // Take latest premium (if any) + fill rest with normal chapters
  const latestChapters: typeof chapters = [];
  if (premiumChapters.length > 0) {
    latestChapters.push(premiumChapters[0]); // Latest premium first
  }
  // Fill remaining slots with normal chapters
  const remainingSlots = 4 - latestChapters.length;
  latestChapters.push(...normalChapters.slice(0, remainingSlots));

  return (
    <div className="relative bg-black rounded-xl overflow-hidden transition-all duration-500 group hover:shadow-2xl flex h-52 sm:h-56 md:h-64" style={{
      boxShadow: `0 0 20px rgba(255, 255, 255, 0.12)`,
    }} onMouseEnter={(e) => {
      e.currentTarget.style.boxShadow = `0 0 40px rgba(255, 255, 255, 0.18), 0 0 60px rgba(255, 255, 255, 0.1)`;
    }} onMouseLeave={(e) => {
      e.currentTarget.style.boxShadow = `0 0 20px rgba(255, 255, 255, 0.12)`;
    }}>
      {/* Gradient border - right side only */}
      <div className="absolute inset-0 rounded-xl pointer-events-none" style={{
        background: `linear-gradient(to bottom,
          rgba(255, 255, 255, 0.1),
          rgba(255, 255, 255, 0.04),
          rgba(255, 255, 255, 0.1))`,
        padding: '1px',
        right: 0,
        width: '1px',
        height: '100%',
      }}>
      </div>

      {/* Left Side - Cover Image - Clickable to manga page */}
      <Link href={`/manga/${manga.slug}`} className="relative w-32 sm:w-36 md:w-44 h-full flex-shrink-0 overflow-hidden bg-[#050505]">
        <Image
          src={manga.cover}
          alt={manga.title}
          fill
          className="object-cover object-center group-hover:scale-110 transition-transform duration-300 relative z-10"
        />

        {/* Type Badge */}
        <div className="absolute top-2 left-2 z-10">
          <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
            manga.type === 'webtoon'
              ? 'bg-purple-600 text-white'
              : 'bg-[#3A80A3] text-white'
          }`}>
            {manga.type === 'webtoon' ? 'Manhwa' : 'Manga'}
          </span>
        </div>

        {/* Pinned Indicator */}
        {manga.pinned && (
          <div className="absolute bottom-2 left-2 text-white text-lg">
            📌
          </div>
        )}

        {/* Right border line for cover */}
        <div className="absolute right-0 top-0 bottom-0 w-px bg-gradient-to-b from-white/10 via-white/5 to-white/10" />
      </Link>

      {/* Right Side - Info */}
      <div className="flex-1 p-2 sm:p-2.5 md:p-3 flex flex-col gap-1.5 sm:gap-2 md:gap-2 overflow-hidden relative z-20">
        {/* Header with Title and Status - Clickable to manga page */}
        <Link href={`/manga/${manga.slug}`}>
          <div className="min-h-[44px] sm:min-h-[44px] md:min-h-[52px] cursor-pointer flex flex-col justify-start">
            <h3 className="font-bold text-white text-xs sm:text-sm line-clamp-2 mb-1.5 sm:mb-2">
              {manga.title}
            </h3>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full ${
                manga.status === 'ongoing'
                  ? 'bg-green-600/80 text-white'
                  : manga.status === 'completed'
                  ? 'bg-gray-600/80 text-white'
                  : 'bg-yellow-600/80 text-white'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  manga.status === 'ongoing' ? 'bg-green-300' : 'bg-gray-300'
                }`} />
                {manga.status === 'ongoing' ? 'En Cours' : manga.status === 'completed' ? 'Terminé' : 'En Pause'}
              </span>
            </div>
          </div>
        </Link>

        {/* Chapters List - Each chapter is a link to read page */}
        <div className="space-y-0.5 text-xs flex-1 flex flex-col justify-start overflow-hidden">
          {latestChapters.map((chapter, index) => {
            const isRead = isChapterRead(manga.slug, chapter.number);
            const isPremium = chapter.type === 'PREMIUM';
            const chapterHref = isPremium && chapter.patreonUrl ? chapter.patreonUrl : `/read/${manga.slug}/${chapter.number}`;

            return (
              <Link
                key={index}
                href={chapterHref}
                target={isPremium ? '_blank' : undefined}
                rel={isPremium ? 'noopener noreferrer' : undefined}
                className={`flex items-center justify-between px-2 sm:px-3 md:px-3 py-1 sm:py-1.5 min-h-[32px] sm:min-h-[36px] rounded-lg transition-all group/chapter w-full relative overflow-hidden flex-shrink-0 ${
                  isPremium
                    ? 'bg-gradient-to-r from-orange-500/10 to-amber-500/10 hover:from-orange-500/20 hover:to-amber-500/20 ring-1 ring-orange-500/30'
                    : isRead
                    ? 'bg-[#0a0a0a] opacity-50'
                    : 'bg-[#0f0f0f] hover:bg-[#131313]'
                }`}
              >
                {/* Subtle hover glow effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/1 to-white/0 opacity-0 group-hover/chapter:opacity-100 transition-opacity duration-300 pointer-events-none" />
                <div className="absolute left-0 top-0 bottom-0 w-px bg-gradient-to-b from-white/0 via-white/10 to-white/0 opacity-0 group-hover/chapter:opacity-100 transition-opacity duration-300 pointer-events-none" />
                <div className="flex items-center gap-2 relative z-10">
                  <span className={`font-bold truncate text-xs ${
                    isPremium ? 'text-orange-400' : isRead ? 'text-gray-400' : 'text-white'
                  }`}>Ch. {chapter.number}</span>
                  {isPremium && (
                    <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[10px] font-bold rounded">
                      <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </span>
                  )}
                  {isRead && !isPremium && (
                    <svg className="w-3 h-3 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <span className={`text-xs flex-shrink-0 font-medium ${
                  isPremium ? 'text-orange-400 font-bold' :
                  (() => {
                    // Check if chapter was released within last 2 days (48 hours)
                    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
                    const isNew = chapter.releaseDate && new Date(chapter.releaseDate) > twoDaysAgo && !isRead;
                    return isNew ? 'text-[#4a9bc4] font-bold' : 'text-gray-500';
                  })()
                }`} suppressHydrationWarning>
                  {isPremium ? 'Patreon' :
                  (() => {
                    // Show "New" badge for chapters released within last 2 days
                    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
                    const isNew = chapter.releaseDate && new Date(chapter.releaseDate) > twoDaysAgo && !isRead;
                    if (isNew) return 'New';
                    return chapter.releaseDate ? new Date(chapter.releaseDate).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }) : 'N/A';
                  })()}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
