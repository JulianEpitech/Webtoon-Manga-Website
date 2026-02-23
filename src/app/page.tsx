import Slider from '@/components/Slider';
import MangaCard from '@/components/MangaCard';
import PopularSection from '@/components/PopularSection';
import Top10Section from '@/components/Top10Section';
import BannerCarousel from '@/components/BannerCarousel';
import PremiumBanner from '@/components/PremiumBanner';
import FeaturedScroller from '@/components/FeaturedScroller';
import XPHighlight from '@/components/XPHighlight';
import RecentMangasSection from '@/components/RecentMangasSection';
import { getMangasForHomepage, getSliders, getAppSettings } from '@/lib/db-prisma';
import { Manga } from '@/types';

// This page depends on the database; force runtime rendering to avoid opening
// many Prisma connections during `next build`.
export const dynamic = 'force-dynamic';
export const revalidate = 0; // No caching, always fetch fresh data

// Lightweight manga type for homepage (no chapter images)
type HomepageManga = Awaited<ReturnType<typeof getMangasForHomepage>>[number];

export default async function Home() {
  // getMangasForHomepage() returns mangas sorted by latest chapter release date (optimized, no images)
  const mangas = await getMangasForHomepage();
  const slidersData = await getSliders();
  const settings = await getAppSettings();
  const patreonSettings = (settings?.patreonBanner as Record<string, string>) || {};
  const sliders = slidersData.featuredSliders || [];

  // Get mangas for sliders - cast to Manga[] since components expect full type
  // but only use fields that exist in HomepageManga
  const getFeaturedMangas = (mangaIds: string[]) => {
    return mangaIds
      .map(slug => mangas.find((m: HomepageManga) => m.slug === slug))
      .filter((m): m is HomepageManga => m !== undefined) as unknown as Manga[];
  };

  return (
    <div className="bg-black min-h-screen">
      {/* Featured Slider - Only show the first one */}
      {sliders.length > 0 && (() => {
        const firstSlider = sliders[0];
        const sliderMangas = getFeaturedMangas(firstSlider.mangaIds);

        if (sliderMangas.length === 0) return null;

        return (
          <section key={firstSlider.id} className="w-full px-4 sm:px-6 lg:px-8 py-12">
            <div className="max-w-6xl mx-auto">
              <FeaturedScroller mangas={sliderMangas} />
            </div>
          </section>
        );
      })()}
      

      {/* Patreon Premium Banner */}
      <PremiumBanner
        title={patreonSettings.title || 'Débloquer vos mangas préférés'}
        mainDescription={patreonSettings.subtitle || 'Accès premium: Chapitres en accès anticipé'}
        price={patreonSettings.price || '8.99€'}
        buttonText="Rejoindre"
        buttonLink={patreonSettings.link || 'https://www.patreon.com/c/RIMUSCAN'}
        featureBadge="Avant tout le monde"
        featureTitle="Soyez les premiers à lire"
        featureDescription="Les nouveaux chapitres avant la sortie officielle"
        backgroundImage={patreonSettings.backgroundImage}
      />

      {/* XP System Highlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <XPHighlight />
      </section>

      {/* Popular Section with Top 6 Sidebar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left side - Popular */}
          <div className="lg:col-span-3">
            <PopularSection mangas={mangas as unknown as Manga[]} />
          </div>

          {/* Right side - Top 6 - Hidden on mobile/tablet */}
          <div className="hidden lg:block lg:sticky lg:top-20">
            <Top10Section mangas={mangas as unknown as Manga[]} />
          </div>
        </div>
      </section>

      {/* Catalogue Section - Dernières sorties */}
      <section id="catalogue" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Dernieres sorties
          </h2>
        </div>

        {/* Use the new component with pagination */}
        <RecentMangasSection mangas={mangas as unknown as Manga[]} />
      </section>
    </div>
  );
}
