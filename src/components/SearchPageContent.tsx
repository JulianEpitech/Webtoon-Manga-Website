'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Manga, SearchFilters } from '@/types';

const DEFAULT_GENRES = [
  'Action', 'Aventure', 'Comedie', 'Drame', 'Fantasy',
  'Horreur', 'Mystere', 'Romance', 'Sci-Fi', 'Slice of Life',
  'Sports', 'Surnaturel', 'Thriller', 'Isekai', 'Martial Arts',
  'School Life', 'Psychological', 'Historical', 'Mecha', 'Ecchi'
];

function formatViews(views: number): string {
  if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M';
  if (views >= 1000) return (views / 1000).toFixed(0) + 'K';
  return views.toString();
}

export default function SearchPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [filters, setFilters] = useState<SearchFilters>({
    query: initialQuery,
    type: 'all',
    status: 'all',
    genres: [],
    sortBy: 'updatedAt',
    sortOrder: 'desc',
  });

  const [showFilters, setShowFilters] = useState(false);
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [loading, setLoading] = useState(true);
  const [customGenres, setCustomGenres] = useState<string[]>([]);

  // All available genres (default + custom)
  const allGenres = useMemo(() => [...DEFAULT_GENRES, ...customGenres], [customGenres]);

  useEffect(() => {
    // Fetch mangas
    fetch('/api/manga')
      .then(res => res.json())
      .then(data => setMangas(data.mangas || []))
      .catch(() => setMangas([]))
      .finally(() => setLoading(false));

    // Fetch custom genres
    fetch('/api/admin/genres')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.genres) {
          const newGenres = data.genres.filter((g: string) => !DEFAULT_GENRES.includes(g));
          setCustomGenres(newGenres);
        }
      })
      .catch(() => {});
  }, []);

  const filteredMangas = useMemo(() => {
    let result = [...mangas];

    // Text search
    if (filters.query) {
      const q = filters.query.toLowerCase();
      result = result.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.alternativeTitles?.some((t) => t.toLowerCase().includes(q)) ||
          m.author?.toLowerCase().includes(q) ||
          m.artist?.toLowerCase().includes(q) ||
          m.description?.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q))
      );
    }

    // Type filter
    if (filters.type !== 'all') {
      result = result.filter((m) => m.type === filters.type);
    }

    // Status filter
    if (filters.status !== 'all') {
      result = result.filter((m) => m.status === filters.status);
    }

    // Genres filter
    if (filters.genres.length > 0) {
      result = result.filter((m) =>
        filters.genres.every((g) => m.genres.includes(g))
      );
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;
      switch (filters.sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'views':
          comparison = a.views - b.views;
          break;
        case 'updatedAt':
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
      }
      return filters.sortOrder === 'desc' ? -comparison : comparison;
    });

    return result;
  }, [mangas, filters]);

  const toggleGenre = (genre: string) => {
    setFilters((prev) => ({
      ...prev,
      genres: prev.genres.includes(genre)
        ? prev.genres.filter((g) => g !== genre)
        : [...prev.genres, genre],
    }));
  };

  const clearFilters = () => {
    setFilters({
      query: '',
      type: 'all',
      status: 'all',
      genres: [],
      sortBy: 'updatedAt',
      sortOrder: 'desc',
    });
  };

  const hasActiveFilters =
    filters.query ||
    filters.type !== 'all' ||
    filters.status !== 'all' ||
    filters.genres.length > 0;

  return (
    <div className="min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Recherche</h1>
          <p className="text-gray-400">Trouvez vos mangas et webtoons preferes</p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <input
              type="text"
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
              placeholder="Rechercher par titre, auteur, genre..."
              className="w-full px-4 py-4 pl-12 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#3A80A3] transition-colors text-lg"
            />
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Filter Toggle & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              showFilters || hasActiveFilters
                ? 'bg-[#3A80A3] text-white'
                : 'bg-[#1a1a1a] text-gray-400 hover:text-white'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres avances
            {hasActiveFilters && (
              <span className="ml-1 w-5 h-5 flex items-center justify-center bg-white text-[#3A80A3] text-xs rounded-full font-bold">
                {(filters.type !== 'all' ? 1 : 0) +
                  (filters.status !== 'all' ? 1 : 0) +
                  filters.genres.length}
              </span>
            )}
          </button>

          <div className="flex items-center gap-3">
            <span className="text-gray-500 text-sm">Trier par:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value as SearchFilters['sortBy'] }))}
              className="px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
            >
              <option value="updatedAt">Mise a jour</option>
              <option value="createdAt">Date d&apos;ajout</option>
              <option value="title">Titre</option>
              <option value="views">Popularite</option>
            </select>
            <button
              onClick={() => setFilters((prev) => ({ ...prev, sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc' }))}
              className="p-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-gray-400 hover:text-white transition-colors"
            >
              {filters.sortOrder === 'desc' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6 mb-6 animate-in slide-in-from-top-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Type Filter */}
              <div>
                <label className="block text-white font-medium mb-3">Type</label>
                <div className="flex flex-wrap gap-2">
                  {['all', 'webtoon', 'manga'].map((type) => (
                    <button
                      key={type}
                      onClick={() => setFilters((prev) => ({ ...prev, type: type as SearchFilters['type'] }))}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        filters.type === type
                          ? 'bg-[#3A80A3] text-white'
                          : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
                      }`}
                    >
                      {type === 'all' ? 'Tous' : type === 'webtoon' ? 'Webtoon' : 'Manga'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-white font-medium mb-3">Statut</label>
                <div className="flex flex-wrap gap-2">
                  {['all', 'ongoing', 'completed', 'hiatus'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilters((prev) => ({ ...prev, status: status as SearchFilters['status'] }))}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        filters.status === status
                          ? 'bg-[#3A80A3] text-white'
                          : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
                      }`}
                    >
                      {status === 'all' ? 'Tous' :
                       status === 'ongoing' ? 'En cours' :
                       status === 'completed' ? 'Termine' : 'En pause'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clear Filters */}
              <div className="flex items-end">
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="px-4 py-2 text-red-400 hover:text-red-300 transition-colors text-sm flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Effacer les filtres
                  </button>
                )}
              </div>
            </div>

            {/* Genres Filter */}
            <div className="mt-6">
              <label className="block text-white font-medium mb-3">Genres</label>
              <div className="flex flex-wrap gap-2">
                {allGenres.map((genre) => (
                  <button
                    key={genre}
                    onClick={() => toggleGenre(genre)}
                    className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                      filters.genres.includes(genre)
                        ? 'bg-[#3A80A3] text-white'
                        : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Results Count */}
        <div className="mb-6">
          {loading ? (
            <div className="h-5 w-32 bg-[#2a2a2a] animate-pulse rounded"></div>
          ) : (
            <p className="text-gray-400">
              {filteredMangas.length} resultat{filteredMangas.length !== 1 ? 's' : ''} trouve{filteredMangas.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        {/* Results Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-[#1a1a1a] rounded-xl overflow-hidden border border-[#2a2a2a]">
                <div className="flex">
                  <div className="w-24 h-36 bg-[#2a2a2a] animate-pulse"></div>
                  <div className="flex-grow p-4">
                    <div className="h-4 w-20 bg-[#2a2a2a] animate-pulse rounded mb-2"></div>
                    <div className="h-5 w-full bg-[#2a2a2a] animate-pulse rounded mb-2"></div>
                    <div className="h-3 w-16 bg-[#2a2a2a] animate-pulse rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredMangas.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredMangas.map((manga) => (
              <Link
                key={manga.id}
                href={`/manga/${manga.slug}`}
                className="group bg-[#1a1a1a] rounded-xl overflow-hidden border border-[#2a2a2a] hover:border-[#3A80A3] transition-all duration-300"
              >
                <div className="flex">
                  {/* Cover */}
                  <div className="relative w-24 h-36 flex-shrink-0">
                    <Image
                      src={manga.cover}
                      alt={manga.title}
                      fill
                      className="object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-grow p-4 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        manga.type === 'webtoon'
                          ? 'bg-[#3A80A3]/20 text-[#4a9bc4]'
                          : 'bg-[#1e5570]/20 text-[#4a9bc4]'
                      }`}>
                        {manga.type === 'webtoon' ? 'Webtoon' : 'Manga'}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        manga.status === 'ongoing'
                          ? 'bg-green-600/20 text-green-400'
                          : manga.status === 'completed'
                          ? 'bg-blue-600/20 text-blue-400'
                          : 'bg-yellow-600/20 text-yellow-400'
                      }`}>
                        {manga.status === 'ongoing' ? 'En cours' :
                         manga.status === 'completed' ? 'Termine' : 'En pause'}
                      </span>
                    </div>

                    <h3 className="text-white font-semibold text-sm line-clamp-2 mb-1 group-hover:text-[#4a9bc4] transition-colors">
                      {manga.title}
                    </h3>

                    <p className="text-gray-500 text-xs mb-2">{manga.author}</p>

                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        {formatViews(manga.views)}
                      </span>
                      <span>{(manga.chapters || []).length} ch.</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <svg className="w-16 h-16 mx-auto text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-xl font-semibold text-white mb-2">Aucun resultat</h3>
            <p className="text-gray-400 mb-4">Essayez de modifier vos criteres de recherche</p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-[#3A80A3] text-white rounded-lg hover:bg-[#2d6a8a] transition-colors"
              >
                Effacer les filtres
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
