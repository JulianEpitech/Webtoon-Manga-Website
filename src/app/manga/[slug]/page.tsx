import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ChapterList from '@/components/ChapterList';
import Comments from '@/components/Comments';
import RecentChapters from '@/components/RecentChapters';
import FavoriteButton from '@/components/FavoriteButton';
import MangaViewTracker from '@/components/MangaViewTracker';
import Synopsis from '@/components/Synopsis';
import AgeVerificationPopup from '@/components/AgeVerificationPopup';
import { getMangas, getMangaBySlug } from '@/lib/db-prisma';

// This route depends on the database; force runtime rendering to avoid Prisma
// connection storms during `next build`.
export const dynamic = 'force-dynamic';
export const revalidate = 0; // No caching, always fetch fresh data

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const manga = await getMangaBySlug(slug);

  if (!manga) {
    return {
      title: 'Manga non trouvé - Rimu Scans',
    };
  }

  return {
    title: `${manga.title} - Rimu Scans`,
    description: manga.description,
  };
}

export default async function MangaPage({ params }: PageProps) {
  const { slug } = await params;
  const manga = await getMangaBySlug(slug);

  if (!manga) {
    notFound();
  }

  // Filter out premium chapters for navigation (they redirect to Patreon)
  const normalChapters = manga.chapters.filter((c: { type?: string }) => c.type !== 'PREMIUM');
  const firstChapter = normalChapters[0];
  const latestChapter = normalChapters[normalChapters.length - 1];
  // Sort by chapter number (highest first) for recent chapters display, exclude premium
  const recentChapters = [...normalChapters]
    .sort((a: { number: number }, b: { number: number }) => b.number - a.number)
    .slice(0, 3);

  // Use theme color or default
  const themeColor = manga.themeColor || '#3A80A3';

  // Helper function to darken a color
  const darkenColor = (color: string, percent: number) => {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - Math.round(((num >> 16) * percent) / 100));
    const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round((((num >> 8) & 0x00FF) * percent) / 100));
    const b = Math.max(0, (num & 0x0000FF) - Math.round(((num & 0x0000FF) * percent) / 100));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  };

  // Helper function to lighten a color
  const lightenColor = (color: string, percent: number) => {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.min(255, (num >> 16) + Math.round((255 - (num >> 16)) * percent / 100));
    const g = Math.min(255, ((num >> 8) & 0x00FF) + Math.round((255 - ((num >> 8) & 0x00FF)) * percent / 100));
    const b = Math.min(255, (num & 0x0000FF) + Math.round((255 - (num & 0x0000FF)) * percent / 100));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  };

  const darkerTheme = darkenColor(themeColor, 15);
  const lighterTheme = lightenColor(themeColor, 20);

  return (
    <div
      className="min-h-screen bg-black"
      style={{
        ['--theme-color' as any]: themeColor,
        ['--theme-darker' as any]: darkerTheme,
        ['--theme-lighter' as any]: lighterTheme,
      }}
    >
      {/* Dynamic Theme Styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
          .cta-button:hover {
            background: linear-gradient(to right, ${lighterTheme}, ${themeColor}) !important;
            box-shadow: 0 10px 15px -3px ${themeColor}99, 0 4px 6px -2px ${themeColor}66 !important;
          }
          .secondary-button:hover {
            border-color: ${themeColor}80 !important;
          }
          .genre-badge:hover {
            border-color: ${themeColor}80 !important;
          }
        `
      }} />

      {/* View Tracker */}
      <MangaViewTracker mangaSlug={manga.slug} />

      {/* Age Verification Popup for Adult Content */}
      <AgeVerificationPopup isAdult={manga.isAdult || false} />

      {/* Hero Section with Parallax Effect */}
      <div className="relative min-h-[500px] sm:min-h-[550px] lg:min-h-[600px] overflow-hidden">
        {/* Background Image with Parallax */}
        <div className="absolute inset-0">
          <Image
            src={manga.banner || manga.cover}
            alt={manga.title}
            fill
            className="object-cover scale-105"
            priority
          />
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-black/60" />
        </div>

        {/* Hero Content */}
        <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 lg:gap-12 items-center lg:items-start mt-8 sm:mt-12">
            {/* Cover Image */}
            <div className="flex-shrink-0">
              <div className="relative group">
                {/* Glow effect */}
                <div
                  className="absolute -inset-2 rounded-2xl opacity-60 group-hover:opacity-100 blur-xl transition-all duration-500"
                  style={{
                    background: `linear-gradient(to right, ${themeColor}, ${lighterTheme}, ${themeColor})`
                  }}
                ></div>
                <div className="relative w-44 h-64 sm:w-56 sm:h-80 md:w-64 md:h-96 lg:w-72 lg:h-[430px] rounded-xl overflow-hidden shadow-2xl ring-2 ring-white/10 group-hover:ring-white/20 transition-all duration-300">
                  <Image
                    src={manga.cover}
                    alt={manga.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 space-y-4 text-center lg:text-left">
              {/* Title */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 justify-center lg:justify-start flex-wrap">
                  <span
                    className="px-3 py-1 text-xs font-bold rounded-full text-white shadow-lg"
                    style={{
                      background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`
                    }}
                  >
                    {manga.type === 'webtoon' ? 'Webtoon' : 'Manga'}
                  </span>
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                    manga.status === 'ongoing'
                      ? 'bg-gradient-to-r from-green-500 to-green-600'
                      : manga.status === 'completed'
                      ? 'bg-gradient-to-r from-blue-500 to-blue-600'
                      : 'bg-gradient-to-r from-yellow-500 to-yellow-600'
                  } text-white shadow-lg`}>
                    {manga.status === 'ongoing' ? 'En cours' : manga.status === 'completed' ? 'Terminé' : 'En pause'}
                  </span>
                  {manga.isAdult && (
                    <span className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg">
                      +18
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
                  {manga.title}
                </h1>
              </div>

              {/* Alternative Titles */}
              {manga.alternativeTitles && manga.alternativeTitles.length > 0 && (
                <div className="flex justify-center lg:justify-start">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-lg border border-white/10 text-sm">
                    <svg className="w-4 h-4 flex-shrink-0" style={{ color: themeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                    </svg>
                    <span className="text-white font-medium italic">{manga.alternativeTitles.join(' • ')}</span>
                  </div>
                </div>
              )}

              {/* Info Grid - Hidden on mobile */}
              <div className="hidden sm:flex flex-wrap items-center gap-3 justify-center lg:justify-start text-sm">
                {manga.author && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-lg border border-white/10">
                    <svg className="w-4 h-4" style={{ color: themeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span className="text-gray-300">Auteur</span>
                    <span className="text-white font-semibold">{manga.author}</span>
                  </div>
                )}
                {manga.artist && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-lg border border-white/10">
                    <svg className="w-4 h-4" style={{ color: themeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    <span className="text-gray-300">Artiste</span>
                    <span className="text-white font-semibold">{manga.artist}</span>
                  </div>
                )}
              </div>

              {/* Genres - Hidden on mobile */}
              <div className="hidden sm:flex flex-wrap gap-2 justify-center lg:justify-start">
                {manga.genres.slice(0, 6).map((genre: string) => (
                  <span
                    key={genre}
                    className="genre-badge px-2.5 py-1 bg-white/5 backdrop-blur-sm text-gray-200 text-xs font-medium rounded-md border border-white/10 hover:bg-white/10 transition-all duration-200"
                  >
                    {genre}
                  </span>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-2 justify-center lg:justify-start">
                {firstChapter && (
                  <Link
                    href={`/read/${manga.slug}/${firstChapter.number}`}
                    className="cta-button group relative px-5 sm:px-8 py-3.5 min-h-[44px] text-sm sm:text-base text-white font-bold rounded-lg transition-all duration-300 hover:scale-105 active:scale-95"
                    style={{
                      background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`,
                      boxShadow: `0 10px 15px -3px ${themeColor}66, 0 4px 6px -2px ${themeColor}33`
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Commencer la lecture
                    </span>
                  </Link>
                )}
                {latestChapter && latestChapter !== firstChapter && (
                  <Link
                    href={`/read/${manga.slug}/${latestChapter.number}`}
                    className="secondary-button px-5 sm:px-8 py-3.5 min-h-[44px] text-sm sm:text-base bg-[#1a1a1a]/80 backdrop-blur-sm hover:bg-[#2a2a2a] active:bg-[#333] text-white font-bold rounded-lg transition-all duration-300 border border-[#3a3a3a] hover:scale-105 active:scale-95"
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                      Chapitre {latestChapter.number}
                    </span>
                  </Link>
                )}
                {/* Bouton Favoris */}
                <FavoriteButton mangaSlug={manga.slug} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 overflow-hidden">
        {/* Synopsis Section */}
        <Synopsis description={manga.description} themeColor={themeColor} />

        {/* Recent Chapters Showcase */}
        {recentChapters.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div
                className="w-1 h-8 rounded-full"
                style={{
                  background: `linear-gradient(to bottom, ${themeColor}, ${darkerTheme})`
                }}
              ></div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">Derniers Chapitres</h2>
            </div>
            <RecentChapters chapters={recentChapters} mangaSlug={manga.slug} themeColor={themeColor} mangaCover={manga.cover} />
          </div>
        )}

        {/* All Chapters List */}
        <ChapterList chapters={manga.chapters} mangaSlug={manga.slug} themeColor={themeColor} mangaCover={manga.cover} />

        {/* Comments Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div
              className="w-1 h-8 rounded-full"
              style={{
                background: `linear-gradient(to bottom, ${themeColor}, ${darkerTheme})`
              }}
            ></div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Commentaires</h2>
          </div>
          <Comments mangaSlug={manga.slug} themeColor={themeColor} />
        </div>
      </div>
    </div>
  );
}
