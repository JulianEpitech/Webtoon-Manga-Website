'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useReadingHistory } from '@/hooks/useReadingHistory';

// Optimized manga type for catalogue (lighter than full Manga type)
interface CatalogueManga {
  id: string;
  slug: string;
  title: string;
  alternativeTitles: string[];
  description: string;
  cover: string;
  banner: string | null;
  type: string;
  status: string;
  author: string;
  artist: string;
  genres: string[];
  views: number;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  chapterCount: number;
  latestChapters: {
    id: string;
    number: number;
    title: string;
    releaseDate: string;
    thumbnail: string | null;
    type: string;
  }[];
}

interface PaginationInfo {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// Manga Card Component with premium design
function CatalogueMangaCard({ manga, index }: { manga: CatalogueManga; index: number }) {
  useReadingHistory();

  const normalChapters = manga.latestChapters.filter(ch => ch.type !== 'PREMIUM');
  const latestChapter = normalChapters[0];
  const totalChapters = manga.chapterCount;

  return (
    <Link
      href={`/manga/${manga.slug}`}
      className="group relative"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="relative bg-gradient-to-b from-[#151515] to-[#0a0a0a] rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.03] hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(58,128,163,0.15)]">
        {/* Glow Effect on Hover */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-[#3A80A3]/0 via-[#3A80A3]/0 to-[#3A80A3]/0 rounded-2xl opacity-0 group-hover:opacity-100 group-hover:from-[#3A80A3]/20 group-hover:via-[#3A80A3]/10 group-hover:to-[#3A80A3]/20 transition-all duration-500 blur-sm" />

        <div className="relative">
          {/* Cover Image */}
          <div className="relative aspect-[3/4] overflow-hidden">
            <Image
              src={manga.cover}
              alt={manga.title}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-110"
            />

            {/* Gradient Overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-transparent opacity-60" />

            {/* Top Badges */}
            <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
              <span className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg backdrop-blur-md shadow-lg ${
                manga.type === 'webtoon'
                  ? 'bg-purple-500/80 text-white'
                  : 'bg-[#3A80A3]/80 text-white'
              }`}>
                {manga.type === 'webtoon' ? 'Manhwa' : 'Manga'}
              </span>
              <span className={`px-2.5 py-1.5 text-[10px] font-semibold rounded-lg backdrop-blur-md shadow-lg flex items-center gap-1.5 ${
                manga.status === 'ongoing'
                  ? 'bg-green-500/80 text-white'
                  : manga.status === 'completed'
                  ? 'bg-blue-500/80 text-white'
                  : 'bg-yellow-500/80 text-white'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  manga.status === 'ongoing' ? 'bg-green-300' : manga.status === 'completed' ? 'bg-blue-300' : 'bg-yellow-300'
                }`} />
                {manga.status === 'ongoing' ? 'En Cours' : manga.status === 'completed' ? 'Terminé' : 'Pause'}
              </span>
            </div>

            {/* Bottom Content */}
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <h3 className="font-bold text-white text-sm line-clamp-2 mb-3 group-hover:text-[#4a9bc4] transition-colors drop-shadow-lg">
                {manga.title}
              </h3>

              {/* Stats Row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5 text-xs text-gray-300 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
                    <svg className="w-3.5 h-3.5 text-[#3A80A3]" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
                    </svg>
                    {totalChapters}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-gray-300 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
                    <svg className="w-3.5 h-3.5 text-[#3A80A3]" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                    </svg>
                    {(manga.views || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Hover Overlay with Details */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/95 to-black/90 opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-4">
            <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
              <h3 className="font-bold text-white text-sm mb-2">{manga.title}</h3>

              {manga.description && (
                <p className="text-gray-400 text-xs line-clamp-3 mb-3 leading-relaxed">{manga.description}</p>
              )}

              {/* Genres */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {manga.genres.slice(0, 3).map((genre) => (
                  <span key={genre} className="px-2 py-0.5 bg-[#3A80A3]/20 text-[#4a9bc4] text-[10px] rounded-full border border-[#3A80A3]/30">
                    {genre}
                  </span>
                ))}
                {manga.genres.length > 3 && (
                  <span className="px-2 py-0.5 bg-white/5 text-gray-500 text-[10px] rounded-full">
                    +{manga.genres.length - 3}
                  </span>
                )}
              </div>

              {/* Latest Chapter */}
              {latestChapter && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Dernier chapitre</span>
                  <span className="text-[#3A80A3] font-semibold">Ch. {latestChapter.number}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CataloguePage() {
  const [mangas, setMangas] = useState<CatalogueManga[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [selectedType, setSelectedType] = useState<'all' | 'manga' | 'webtoon'>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'ongoing' | 'completed' | 'hiatus'>('all');
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [minChapters, setMinChapters] = useState(0);
  const [sortBy, setSortBy] = useState<'title' | 'views' | 'updatedAt' | 'chapters'>('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  // Handle client-side mounting to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
    // Set filters open on desktop by default (only after mount)
    if (window.innerWidth >= 640) {
      setShowFilters(true);
    }
  }, []);

  // Build API URL with filters
  const buildApiUrl = useCallback((page: number = 1) => {
    const params = new URLSearchParams();
    params.set('page', page.toString());
    params.set('limit', '24');

    // Map sortBy to API format
    const sortMapping: Record<string, string> = {
      'updatedAt': 'latest',
      'title': 'title',
      'views': 'views',
      'chapters': 'updated',
    };
    params.set('sortBy', sortMapping[sortBy] || 'latest');

    if (selectedType !== 'all') {
      params.set('type', selectedType);
    }
    if (selectedStatus !== 'all') {
      params.set('status', selectedStatus);
    }

    return `/api/manga?${params.toString()}`;
  }, [selectedType, selectedStatus, sortBy]);

  // Fetch mangas
  const fetchMangas = useCallback(async (page: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch(buildApiUrl(page));
      const data = await res.json();
      if (data.success) {
        if (append) {
          setMangas(prev => [...prev, ...data.mangas]);
        } else {
          setMangas(data.mangas);
        }
        setPagination(data.pagination);

        // Extract genres from fetched mangas for filter options
        if (!append) {
          const genreSet = new Set<string>();
          data.mangas.forEach((manga: CatalogueManga) => {
            manga.genres.forEach(genre => genreSet.add(genre));
          });
          setAvailableGenres(Array.from(genreSet).sort());
        }
      }
    } catch (error) {
      console.error('Error fetching mangas:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [buildApiUrl]);

  // Initial fetch and refetch when filters change
  useEffect(() => {
    fetchMangas(1, false);
  }, [fetchMangas]);

  // Load more function
  const loadMore = useCallback(() => {
    if (pagination && pagination.hasNextPage && !loadingMore) {
      fetchMangas(pagination.page + 1, true);
    }
  }, [pagination, loadingMore, fetchMangas]);

  // Client-side filtering for genre and chapter count (server handles type, status, sort)
  const filteredMangas = useMemo(() => {
    let result = [...mangas];

    // Genre filter (client-side)
    if (selectedGenres.length > 0) {
      result = result.filter(manga =>
        selectedGenres.every(genre => manga.genres.includes(genre))
      );
    }

    // Chapter count filter (client-side)
    if (minChapters > 0) {
      result = result.filter(manga => manga.chapterCount >= minChapters);
    }

    return result;
  }, [mangas, selectedGenres, minChapters]);

  const toggleGenre = (genre: string) => {
    setSelectedGenres(prev =>
      prev.includes(genre)
        ? prev.filter(g => g !== genre)
        : [...prev, genre]
    );
  };

  const clearFilters = () => {
    setSelectedType('all');
    setSelectedStatus('all');
    setSelectedGenres([]);
    setMinChapters(0);
    setSortBy('updatedAt');
    setSortOrder('desc');
  };

  const hasActiveFilters = selectedType !== 'all' || selectedStatus !== 'all' || selectedGenres.length > 0 || minChapters > 0;

  // Chapter slider marks
  const chapterMarks = [0, 10, 25, 50, 100];

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-[#3A80A3]/30 rounded-full" />
            <div className="absolute inset-0 w-16 h-16 border-4 border-[#3A80A3] border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-gray-400 animate-pulse">Chargement du catalogue...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header spacer */}
      <div className="h-8" />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters Section */}
        <div className="mb-8">
          {/* Filter Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2.5 px-4 sm:px-5 py-3 min-h-[44px] rounded-xl font-medium transition-all duration-300 ${
                  showFilters
                    ? 'bg-[#3A80A3] text-white shadow-lg shadow-[#3A80A3]/25'
                    : 'bg-[#151515] text-gray-300 hover:bg-[#1a1a1a] active:bg-[#222] border border-[#2a2a2a]'
                }`}
              >
                <svg className={`w-5 h-5 transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                Filtres
                {hasActiveFilters && (
                  <span className="flex items-center justify-center w-5 h-5 bg-white/20 rounded-full text-xs">
                    {(selectedType !== 'all' ? 1 : 0) + (selectedStatus !== 'all' ? 1 : 0) + selectedGenres.length + (minChapters > 0 ? 1 : 0)}
                  </span>
                )}
              </button>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-2 px-4 py-3 min-h-[44px] text-sm text-red-400 hover:text-red-300 active:text-red-200 hover:bg-red-500/10 active:bg-red-500/20 rounded-xl transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Effacer
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-3">
              <span className="text-gray-500 text-sm hidden sm:block">Trier par</span>
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [newSortBy, newSortOrder] = e.target.value.split('-') as [typeof sortBy, typeof sortOrder];
                  setSortBy(newSortBy);
                  setSortOrder(newSortOrder);
                }}
                className="px-3 sm:px-4 py-3 min-h-[44px] text-sm sm:text-base bg-[#151515] border border-[#2a2a2a] rounded-xl text-gray-300 focus:outline-none focus:border-[#3A80A3] focus:ring-2 focus:ring-[#3A80A3]/20 transition-all cursor-pointer appearance-none pr-10 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2220%22%20height%3D%2220%22%20fill%3D%22%236b7280%22%20viewBox%3D%220%200%2020%2020%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M5.293%207.293a1%201%200%20011.414%200L10%2010.586l3.293-3.293a1%201%200%20111.414%201.414l-4%204a1%201%200%2001-1.414%200l-4-4a1%201%200%20010-1.414z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[right_1rem_center]"
              >
                <option value="updatedAt-desc">Plus récents</option>
                <option value="updatedAt-asc">Plus anciens</option>
                <option value="title-asc">Titre A-Z</option>
                <option value="title-desc">Titre Z-A</option>
                <option value="views-desc">Plus populaires</option>
                <option value="chapters-desc">Plus de chapitres</option>
              </select>
            </div>
          </div>

          {/* Expanded Filters Panel */}
          <div className={`transition-all duration-500 overflow-hidden ${showFilters ? 'max-h-[2000px] sm:max-h-[1200px] lg:max-h-[800px] opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="bg-gradient-to-br from-[#0f0f0f] to-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-4 sm:p-6 space-y-6 sm:space-y-8">
              {/* Type & Status Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Type Filter */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-white mb-4">
                    <svg className="w-4 h-4 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                    </svg>
                    Type
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: 'all', label: 'Tous' },
                      { value: 'manga', label: 'Manga' },
                      { value: 'webtoon', label: 'Manhwa' },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setSelectedType(option.value as typeof selectedType)}
                        className={`px-4 py-2.5 min-h-[44px] rounded-xl font-medium transition-all duration-300 ${
                          selectedType === option.value
                            ? 'bg-[#3A80A3] text-white shadow-lg shadow-[#3A80A3]/25'
                            : 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222] active:bg-[#2a2a2a] hover:text-white border border-[#2a2a2a]'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Status Filter */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-white mb-4">
                    <svg className="w-4 h-4 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Statut
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: 'all', label: 'Tous', color: 'gray' },
                      { value: 'ongoing', label: 'En Cours', color: 'green' },
                      { value: 'completed', label: 'Terminé', color: 'blue' },
                      { value: 'hiatus', label: 'En Pause', color: 'yellow' },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setSelectedStatus(option.value as typeof selectedStatus)}
                        className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl font-medium transition-all duration-300 ${
                          selectedStatus === option.value
                            ? option.color === 'green' ? 'bg-green-500 text-white shadow-lg shadow-green-500/25'
                            : option.color === 'blue' ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                            : option.color === 'yellow' ? 'bg-yellow-500 text-black shadow-lg shadow-yellow-500/25'
                            : 'bg-[#3A80A3] text-white shadow-lg shadow-[#3A80A3]/25'
                            : 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222] active:bg-[#2a2a2a] hover:text-white border border-[#2a2a2a]'
                        }`}
                      >
                        {option.value !== 'all' && (
                          <span className={`w-2 h-2 rounded-full ${
                            option.color === 'green' ? 'bg-green-300' :
                            option.color === 'blue' ? 'bg-blue-300' :
                            option.color === 'yellow' ? 'bg-yellow-300' : 'bg-gray-300'
                          }`} />
                        )}
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chapter Count Slider */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-white mb-4">
                    <svg className="w-4 h-4 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    Chapitres minimum
                    <span className="ml-auto text-[#3A80A3] font-bold">{minChapters}+</span>
                  </label>
                  <div className="relative pt-2 pb-6">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={minChapters}
                      onChange={(e) => setMinChapters(parseInt(e.target.value))}
                      className="w-full h-2 bg-[#1a1a1a] rounded-full appearance-none cursor-pointer
                        [&::-webkit-slider-thumb]:appearance-none
                        [&::-webkit-slider-thumb]:w-5
                        [&::-webkit-slider-thumb]:h-5
                        [&::-webkit-slider-thumb]:rounded-full
                        [&::-webkit-slider-thumb]:bg-[#3A80A3]
                        [&::-webkit-slider-thumb]:shadow-lg
                        [&::-webkit-slider-thumb]:shadow-[#3A80A3]/50
                        [&::-webkit-slider-thumb]:cursor-pointer
                        [&::-webkit-slider-thumb]:transition-transform
                        [&::-webkit-slider-thumb]:hover:scale-110
                        [&::-moz-range-thumb]:w-5
                        [&::-moz-range-thumb]:h-5
                        [&::-moz-range-thumb]:rounded-full
                        [&::-moz-range-thumb]:bg-[#3A80A3]
                        [&::-moz-range-thumb]:border-0
                        [&::-moz-range-thumb]:cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, #3A80A3 0%, #3A80A3 ${minChapters}%, #1a1a1a ${minChapters}%, #1a1a1a 100%)`
                      }}
                    />
                    {/* Marks */}
                    <div className="absolute left-0 right-0 bottom-0">
                      {chapterMarks.map((mark, idx) => (
                        <button
                          key={mark}
                          onClick={() => setMinChapters(mark)}
                          className={`absolute text-xs transition-colors ${
                            minChapters >= mark ? 'text-[#3A80A3]' : 'text-gray-600'
                          } hover:text-[#3A80A3] ${
                            idx === 0 ? '' : idx === chapterMarks.length - 1 ? '-translate-x-full' : '-translate-x-1/2'
                          }`}
                          style={{ left: `${mark}%` }}
                        >
                          {mark}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Genres */}
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-white mb-4">
                  <svg className="w-4 h-4 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  Genres
                  {selectedGenres.length > 0 && (
                    <span className="ml-2 px-2 py-0.5 bg-[#3A80A3]/20 text-[#3A80A3] text-xs rounded-full">
                      {selectedGenres.length} sélectionné{selectedGenres.length > 1 ? 's' : ''}
                    </span>
                  )}
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableGenres.map((genre) => (
                    <button
                      key={genre}
                      onClick={() => toggleGenre(genre)}
                      className={`px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-all duration-300 ${
                        selectedGenres.includes(genre)
                          ? 'bg-[#3A80A3] text-white shadow-lg shadow-[#3A80A3]/25'
                          : 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222] active:bg-[#2a2a2a] hover:text-white border border-[#2a2a2a]'
                      }`}
                    >
                      {genre}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6 mt-8">
          <p className="text-gray-400">
            <span className="text-white font-bold text-lg">{filteredMangas.length}</span>
            <span className="ml-2">résultat{filteredMangas.length !== 1 ? 's' : ''}</span>
            {pagination?.totalCount && <span className="text-gray-600"> sur {pagination.totalCount}</span>}
          </p>
        </div>

        {/* Manga Grid */}
        {filteredMangas.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
              {filteredMangas.map((manga, index) => (
                <CatalogueMangaCard key={manga.id} manga={manga} index={index} />
              ))}
            </div>

            {/* Load More Button */}
            {pagination && pagination.hasNextPage && (
              <div className="flex justify-center mt-12">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-8 py-4 min-h-[52px] bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a90b3] hover:to-[#3A80A3] text-white font-semibold rounded-xl transition-all duration-300 shadow-lg shadow-[#3A80A3]/25 hover:shadow-[#3A80A3]/40 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-3"
                >
                  {loadingMore ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Chargement...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                      Charger plus
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="relative mb-6">
              <div className="w-24 h-24 bg-[#1a1a1a] rounded-full flex items-center justify-center">
                <svg className="w-12 h-12 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="absolute -inset-4 bg-[#3A80A3]/10 rounded-full blur-xl" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Aucun résultat</h3>
            <p className="text-gray-400 text-center max-w-md mb-6">
              Aucun manga ne correspond à vos critères. Essayez d'ajuster vos filtres.
            </p>
            <button
              onClick={clearFilters}
              className="px-6 py-3 min-h-[44px] bg-[#3A80A3] hover:bg-[#2d6a8a] active:bg-[#256080] text-white font-medium rounded-xl transition-all shadow-lg shadow-[#3A80A3]/25 hover:shadow-[#3A80A3]/40"
            >
              Effacer les filtres
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
