'use client';

import Link from 'next/link';
import { Chapter } from '@/types';
import { useReadingHistory } from '@/hooks/useReadingHistory';

interface RecentChaptersProps {
  chapters: Chapter[];
  mangaSlug: string;
  themeColor?: string;
  mangaCover?: string;
}

export default function RecentChapters({ chapters, mangaSlug, themeColor = '#3A80A3', mangaCover }: RecentChaptersProps) {
  const { isChapterRead } = useReadingHistory();

  // Color helper
  const darkenColor = (color: string, percent: number) => {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - Math.round(((num >> 16) * percent) / 100));
    const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round((((num >> 8) & 0x00FF) * percent) / 100));
    const b = Math.max(0, (num & 0x0000FF) - Math.round(((num & 0x0000FF) * percent) / 100));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  };

  const darkerTheme = darkenColor(themeColor, 15);

  // Get the latest chapter for mobile
  const latestChapter = chapters[0];

  const renderChapterCard = (chapter: Chapter) => {
    const isRead = isChapterRead(mangaSlug, chapter.number);

    return (
      <Link
        key={chapter.number}
        href={`/read/${mangaSlug}/${chapter.number}`}
        className={`group relative block aspect-[16/9] rounded-xl overflow-hidden transition-all duration-300 ${
          isRead ? 'opacity-50' : ''
        }`}
        onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 10px 40px -10px ${themeColor}40`; }}
        onMouseLeave={(e) => { e.currentTarget.style.boxShadow = ''; }}
      >
        {/* Background Image */}
        <img
          src={chapter.thumbnail
            ? (chapter.thumbnail.startsWith('http')
              ? `/api/image?url=${encodeURIComponent(chapter.thumbnail)}`
              : chapter.thumbnail)
            : mangaCover || ''
          }
          alt={`Chapitre ${chapter.number}`}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />

        {/* Badge Ch. + Lu */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
          <span
            className="px-2.5 py-1 text-white text-xs font-bold rounded-lg shadow-md"
            style={{ backgroundColor: isRead ? '#4b5563' : themeColor }}
          >
            Ch. {chapter.number}
          </span>
          {isRead && (
            <span className="px-2 py-1 bg-green-600 text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-md">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Lu
            </span>
          )}
        </div>

        {/* Chapter Info - Bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-4 z-20">
          <p className="text-white font-bold text-base mb-1 truncate">
            Chapitre {chapter.number}
          </p>
          {chapter.title && chapter.title !== `Chapitre ${chapter.number}` && (
            <p className="text-gray-300 text-sm truncate mb-1">{chapter.title}</p>
          )}
          <p className="text-gray-400 text-xs">
            {new Date(chapter.releaseDate).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </p>
        </div>
      </Link>
    );
  };

  return (
    <>
      {/* Mobile - Only latest chapter */}
      <div className="sm:hidden">
        {latestChapter && renderChapterCard(latestChapter)}
      </div>

      {/* Desktop - All chapters */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {chapters.map((chapter) => renderChapterCard(chapter))}
      </div>
    </>
  );
}
