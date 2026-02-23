'use client';

import { useState } from 'react';
import MangaCard from '@/components/MangaCard';
import { Manga } from '@/types';

interface RecentMangasSectionProps {
  mangas: Manga[];
}

export default function RecentMangasSection({ mangas }: RecentMangasSectionProps) {
  const [visibleMangas, setVisibleMangas] = useState(12);
  const itemsPerPage = 12;

  const displayedMangas = mangas.slice(0, visibleMangas);
  const hasMore = mangas.length > visibleMangas;

  const handleLoadMore = () => {
    setVisibleMangas((prev) => prev + itemsPerPage);
  };

  return (
    <div>
      {/* Manga Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-8">
        {displayedMangas.map((manga) => (
          <MangaCard key={manga.id} manga={manga} />
        ))}
      </div>

      {/* Load More Button */}
      {hasMore && (
        <div className="flex justify-center">
          <button
            onClick={handleLoadMore}
            className="px-8 py-3 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3a7ba0] text-white font-semibold rounded-xl transition-all duration-300 active:scale-95"
          >
            Voir plus
          </button>
        </div>
      )}
    </div>
  );
}
