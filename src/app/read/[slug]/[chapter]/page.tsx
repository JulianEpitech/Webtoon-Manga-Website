import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import Reader from '@/components/Reader';
import ChapterSelect from '@/components/ChapterSelect';
import ViewTracker from '@/components/ViewTracker';
import Comments from '@/components/Comments';
import ReactionBar from '@/components/ReactionBar';
import ReadingHistoryTracker from '@/components/ReadingHistoryTracker';
import ChapterXPTracker from '@/components/ChapterXPTracker';
import EarlyAccessBanner from '@/components/EarlyAccessBanner';
import ScrollToTop from '@/components/ScrollToTop';
import KeyboardChapterNav from '@/components/KeyboardChapterNav';
import NotificationCleaner from '@/components/NotificationCleaner';
import { getMangas, getMangaBySlug } from '@/lib/db-prisma';

// This route depends on the database; force runtime rendering to avoid Prisma
// connection storms during `next build`.
export const dynamic = 'force-dynamic';
export const revalidate = 0; // No caching, always fetch fresh data

interface PageProps {
  params: Promise<{ slug: string; chapter: string }>;
}

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps) {
  const { slug, chapter } = await params;
  const manga = await getMangaBySlug(slug);
  const chapterNum = parseInt(chapter);

  if (!manga) {
    return {
      title: 'Chapitre non trouvé - Rimu Scans',
    };
  }

  const currentChapter = manga.chapters.find((c: { number: number }) => c.number === chapterNum);

  return {
    title: `${manga.title} - Chapitre ${chapterNum}${currentChapter?.title ? `: ${currentChapter.title}` : ''} - Rimu Scans`,
    description: `Lisez ${manga.title} Chapitre ${chapterNum} en ligne sur Rimu Scans`,
  };
}

export default async function ReadPage({ params }: PageProps) {
  const { slug, chapter } = await params;
  const manga = await getMangaBySlug(slug);
  const chapterNum = parseInt(chapter);

  if (!manga) {
    notFound();
  }

  const currentChapter = manga.chapters.find((c: { number: number }) => c.number === chapterNum);

  if (!currentChapter) {
    notFound();
  }

  // Check if chapter is premium - redirect to Patreon
  if (currentChapter.type === 'PREMIUM' && currentChapter.patreonUrl) {
    redirect(currentChapter.patreonUrl);
  }

  // Find previous and next chapters
  const sortedChapters = [...manga.chapters].sort((a: { number: number }, b: { number: number }) => a.number - b.number);
  const currentIndex = sortedChapters.findIndex((c: { number: number }) => c.number === chapterNum);
  const prevChapter = currentIndex > 0 ? sortedChapters[currentIndex - 1] : null;
  const nextChapter = currentIndex < sortedChapters.length - 1 ? sortedChapters[currentIndex + 1] : null;

  // Check if next chapter is premium
  const isNextPremium = nextChapter?.type === 'PREMIUM';
  const nextChapterHref = isNextPremium && nextChapter?.patreonUrl
    ? nextChapter.patreonUrl
    : nextChapter ? `/read/${manga.slug}/${nextChapter.number}` : null;

  // Default reading mode based on manga type
  const defaultMode = manga.type === 'webtoon' ? 'vertical' : 'horizontal';

  return (
    <div className="min-h-screen bg-black">
      {/* View Tracker */}
      <ViewTracker mangaSlug={manga.slug} chapterNumber={chapterNum} />

      {/* Keyboard Navigation */}
      <KeyboardChapterNav
        mangaSlug={manga.slug}
        prevChapterNumber={prevChapter?.number ?? null}
        nextChapterNumber={nextChapter?.number ?? null}
      />

      {/* Reading History Tracker */}
      <ReadingHistoryTracker mangaSlug={manga.slug} chapterNumber={chapterNum} />

      {/* XP Tracker */}
      <ChapterXPTracker mangaSlug={manga.slug} chapterNumber={chapterNum} />

      {/* Notification Cleaner - removes notification when chapter is read */}
      <NotificationCleaner mangaSlug={manga.slug} chapterNumber={chapterNum} />

      {/* Chapter Header */}
      <div className="bg-black border-b border-white/5">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Mobile Layout: Single compact bar */}
          <div className="flex sm:hidden items-center justify-between py-3 gap-3">
            {/* Left - Back Button */}
            <Link
              href={`/manga/${manga.slug}`}
              className="flex items-center justify-center w-11 h-11 min-w-[44px] text-gray-400 hover:text-white hover:bg-white/10 active:bg-white/20 rounded-xl transition-all"
              title="Retour"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>

            {/* Center - Chapter Navigation */}
            <div className="flex items-center gap-2 flex-1 justify-center">
              {/* Previous */}
              {prevChapter ? (
                <Link
                  href={`/read/${manga.slug}/${prevChapter.number}`}
                  className="flex items-center justify-center w-11 h-11 bg-white/5 hover:bg-white/10 active:bg-white/20 text-white rounded-xl border border-white/10 transition-all"
                  title="Chapitre précédent"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </Link>
              ) : (
                <div className="w-11 h-11 flex items-center justify-center text-gray-600 opacity-30">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </div>
              )}

              {/* Chapter Select - Compact */}
              <ChapterSelect
                chapters={sortedChapters}
                currentChapter={chapterNum}
                mangaSlug={manga.slug}
              />

              {/* Next */}
              {nextChapter && nextChapterHref ? (
                <Link
                  href={nextChapterHref}
                  target={isNextPremium ? '_blank' : undefined}
                  rel={isNextPremium ? 'noopener noreferrer' : undefined}
                  className={`flex items-center justify-center w-11 h-11 text-white rounded-xl transition-all shadow-lg ${
                    isNextPremium
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 active:from-orange-600 active:to-amber-600 shadow-orange-500/20'
                      : 'bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3A80A3] active:from-[#2d6a8a] active:to-[#3A80A3] shadow-[#3A80A3]/20'
                  }`}
                  title={isNextPremium ? 'Chapitre Premium (Patreon)' : 'Chapitre suivant'}
                >
                  {isNextPremium ? (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  )}
                </Link>
              ) : (
                <div className="w-11 h-11 flex items-center justify-center text-gray-600 opacity-30">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              )}
            </div>

            {/* Mobile spacer to balance back button */}
            <div className="w-11"></div>
          </div>

          {/* Desktop Layout: Two rows */}
          <div className="hidden sm:block py-4">
            {/* Row 1: Title + Chapter Counter */}
            <div className="flex items-center justify-between mb-3">
              {/* Left - Back + Manga Title */}
              <Link
                href={`/manga/${manga.slug}`}
                className="flex items-center gap-3 text-gray-400 hover:text-white transition-colors group"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="text-white font-medium group-hover:text-[#3A80A3] transition-colors">{manga.title}</span>
              </Link>

              {/* Right - Chapter Counter */}
              <div className="flex items-center gap-2 text-sm text-gray-400 bg-[#1a1a1a] px-4 py-2 rounded-lg border border-white/10">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span><span className="text-white font-medium">{currentIndex + 1}</span> / {manga.chapters.length}</span>
              </div>
            </div>

            {/* Row 2: Chapter Info + Navigation */}
            <div className="flex items-center justify-between">
              {/* Left - Chapter Icon + Title */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#3A80A3] rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-white font-semibold">Chapitre {chapterNum}</h1>
                  {currentChapter.title && (
                    <p className="text-gray-500 text-sm">{currentChapter.title}</p>
                  )}
                </div>
              </div>

              {/* Right - Navigation */}
              <div className="flex items-center gap-2">
                {/* Previous */}
                {prevChapter ? (
                  <Link
                    href={`/read/${manga.slug}/${prevChapter.number}`}
                    className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] hover:bg-white/10 text-gray-400 hover:text-white rounded-lg border border-white/10 transition-all"
                    title="Chapitre précédent"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </Link>
                ) : (
                  <div className="w-10 h-10 flex items-center justify-center text-gray-600 bg-[#1a1a1a] rounded-lg border border-white/10 opacity-30">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </div>
                )}

                {/* Chapter Select */}
                <ChapterSelect
                  chapters={sortedChapters}
                  currentChapter={chapterNum}
                  mangaSlug={manga.slug}
                />

                {/* Next */}
                {nextChapter && nextChapterHref ? (
                  <Link
                    href={nextChapterHref}
                    target={isNextPremium ? '_blank' : undefined}
                    rel={isNextPremium ? 'noopener noreferrer' : undefined}
                    className={`flex items-center justify-center w-10 h-10 text-white rounded-lg transition-all shadow-lg ${
                      isNextPremium
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 shadow-orange-500/20'
                        : 'bg-[#3A80A3] hover:bg-[#4a9bc4] shadow-[#3A80A3]/20'
                    }`}
                    title={isNextPremium ? 'Chapitre Premium (Patreon)' : 'Chapitre suivant'}
                  >
                    {isNextPremium ? (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </Link>
                ) : (
                  <div className="w-10 h-10 flex items-center justify-center text-gray-600 bg-[#1a1a1a] rounded-lg border border-white/10 opacity-30">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reader */}
      <div>
        <Reader images={currentChapter.images} defaultMode={defaultMode} />
      </div>

      {/* Bottom Navigation */}
      <div className="bg-black border-t border-white/5 py-4 sm:py-6">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            {prevChapter ? (
              <Link
                href={`/read/${manga.slug}/${prevChapter.number}`}
                className="flex items-center px-3 sm:px-6 py-2.5 sm:py-3 min-h-[44px] bg-white/5 hover:bg-white/10 active:bg-white/15 text-white rounded-lg transition-colors border border-white/10 text-sm sm:text-base"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="hidden sm:inline">Chapitre précédent</span>
                <span className="sm:hidden">Précédent</span>
              </Link>
            ) : (
              <Link
                href={`/manga/${manga.slug}`}
                className="flex items-center px-3 sm:px-6 py-2.5 sm:py-3 min-h-[44px] bg-white/5 hover:bg-white/10 active:bg-white/15 text-white rounded-lg transition-colors border border-white/10 text-sm sm:text-base"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                </svg>
                <span className="hidden sm:inline">Liste des chapitres</span>
                <span className="sm:hidden">Chapitres</span>
              </Link>
            )}

            {nextChapter && nextChapterHref ? (
              <Link
                href={nextChapterHref}
                target={isNextPremium ? '_blank' : undefined}
                rel={isNextPremium ? 'noopener noreferrer' : undefined}
                className={`flex items-center px-3 sm:px-6 py-2.5 sm:py-3 min-h-[44px] text-white rounded-lg transition-colors shadow-lg text-sm sm:text-base font-medium ${
                  isNextPremium
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 active:from-orange-600 active:to-amber-600 shadow-orange-500/20'
                    : 'bg-[#3A80A3] hover:bg-[#4a9bc4] active:bg-[#2d6a8a] shadow-[#3A80A3]/20'
                }`}
              >
                {isNextPremium ? (
                  <>
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span className="hidden sm:inline">Chapitre Premium</span>
                    <span className="sm:hidden">Premium</span>
                    <svg className="w-3 h-3 sm:w-4 sm:h-4 ml-1.5 sm:ml-2" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">Chapitre suivant</span>
                    <span className="sm:hidden">Suivant</span>
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 ml-1.5 sm:ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </Link>
            ) : (
              <Link
                href={`/manga/${manga.slug}`}
                className="flex items-center px-3 sm:px-6 py-2.5 sm:py-3 min-h-[44px] bg-[#3A80A3] hover:bg-[#4a9bc4] active:bg-[#2d6a8a] text-white rounded-lg transition-colors shadow-lg shadow-[#3A80A3]/20 text-sm sm:text-base font-medium"
              >
                <span className="hidden sm:inline">Terminé !</span>
                <span className="sm:hidden">Fini</span>
                <svg className="w-4 h-4 sm:w-5 sm:h-5 ml-1.5 sm:ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Early Access Banner */}
      <div className="py-4">
        <EarlyAccessBanner />
      </div>

      {/* Reactions and Comments Section */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Reactions */}
        <ReactionBar mangaSlug={manga.slug} chapterNumber={chapterNum} />

        {/* Comments */}
        <Comments mangaSlug={manga.slug} chapterNumber={chapterNum} />
      </div>

      {/* Scroll to Top Button */}
      <ScrollToTop />
    </div>
  );
}
