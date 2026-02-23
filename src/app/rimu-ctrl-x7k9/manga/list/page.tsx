'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Manga } from '@/types';

export default function MangaListPage() {
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'manga' | 'webtoon'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'ongoing' | 'completed' | 'hiatus'>('all');

  useEffect(() => {
    fetchMangas();
  }, []);

  const fetchMangas = async () => {
    try {
      const res = await fetch('/api/admin/manga');
      const data = await res.json();
      setMangas(data.mangas || []);
    } catch (error) {
      console.error('Error fetching mangas:', error);
    }
    setLoading(false);
  };

  // Filtrage des mangas
  const filteredMangas = useMemo(() => {
    return mangas.filter(manga => {
      // Filtre par recherche (titre, titres alternatifs, auteur)
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        const titleMatch = manga.title.toLowerCase().includes(query);
        const altTitlesMatch = manga.alternativeTitles?.some(t => t.toLowerCase().includes(query));
        const authorMatch = manga.author?.toLowerCase().includes(query);
        const slugMatch = manga.slug.toLowerCase().includes(query);
        if (!titleMatch && !altTitlesMatch && !authorMatch && !slugMatch) {
          return false;
        }
      }

      // Filtre par type
      if (filterType !== 'all' && manga.type !== filterType) {
        return false;
      }

      // Filtre par statut
      if (filterStatus !== 'all' && manga.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [mangas, searchQuery, filterType, filterStatus]);

  const handleDelete = async (slug: string) => {
    if (!confirm('Etes-vous sur de vouloir supprimer ce manga ?')) return;

    setDeleting(slug);
    try {
      const res = await fetch(`/api/admin/manga?slug=${slug}`, { method: 'DELETE' });
      if (res.ok) {
        setMangas(mangas.filter(m => m.slug !== slug));
      }
    } catch (error) {
      console.error('Error deleting manga:', error);
    }
    setDeleting(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-white">Mangas / Webtoons</h1>
        <Link
          href="/rimu-ctrl-x7k9/manga/add"
          className="px-4 py-2 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Ajouter
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 mb-6">
        <div className="flex flex-wrap gap-4">
          {/* Search input */}
          <div className="flex-1 min-w-[280px]">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par titre, titre alternatif, auteur..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#3A80A3]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Type filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as 'all' | 'manga' | 'webtoon')}
            className="px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
          >
            <option value="all">Tous les types</option>
            <option value="webtoon">Webtoon</option>
            <option value="manga">Manga</option>
          </select>

          {/* Status filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'ongoing' | 'completed' | 'hiatus')}
            className="px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
          >
            <option value="all">Tous les statuts</option>
            <option value="ongoing">En cours</option>
            <option value="completed">Termine</option>
            <option value="hiatus">En pause</option>
          </select>
        </div>

        {/* Results count */}
        <div className="mt-3 text-sm text-gray-500">
          {filteredMangas.length} manga{filteredMangas.length > 1 ? 's' : ''} trouve{filteredMangas.length > 1 ? 's' : ''}
          {searchQuery && ` pour "${searchQuery}"`}
        </div>
      </div>

      {filteredMangas.length === 0 ? (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-8 text-center">
          <p className="text-gray-400">
            {searchQuery || filterType !== 'all' || filterStatus !== 'all'
              ? 'Aucun manga ne correspond a vos criteres'
              : 'Aucun manga pour le moment'
            }
          </p>
          {!searchQuery && filterType === 'all' && filterStatus === 'all' && (
            <Link
              href="/rimu-ctrl-x7k9/manga/add"
              className="inline-block mt-4 text-[#4a9bc4] hover:underline"
            >
              Ajouter votre premier manga
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#2a2a2a]">
                <th className="text-left px-6 py-4 text-gray-400 font-medium">Manga</th>
                <th className="text-left px-6 py-4 text-gray-400 font-medium">Type</th>
                <th className="text-left px-6 py-4 text-gray-400 font-medium">Statut</th>
                <th className="text-left px-6 py-4 text-gray-400 font-medium">Chapitres</th>
                <th className="text-left px-6 py-4 text-gray-400 font-medium">Favoris</th>
                <th className="text-left px-6 py-4 text-gray-400 font-medium">Vues</th>
                <th className="text-right px-6 py-4 text-gray-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMangas.map((manga) => (
                <tr key={manga.id} className="border-b border-[#2a2a2a] last:border-0 hover:bg-[#222]">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="relative w-12 h-16 rounded overflow-hidden flex-shrink-0">
                        <Image
                          src={manga.cover}
                          alt={manga.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <p className="text-white font-medium">{manga.title}</p>
                        <p className="text-gray-500 text-sm">{manga.author}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded ${
                      manga.type === 'webtoon'
                        ? 'bg-[#3A80A3]/20 text-[#4a9bc4]'
                        : 'bg-purple-500/20 text-purple-400'
                    }`}>
                      {manga.type === 'webtoon' ? 'Webtoon' : 'Manga'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded ${
                      manga.status === 'ongoing'
                        ? 'bg-green-500/20 text-green-400'
                        : manga.status === 'completed'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {manga.status === 'ongoing' ? 'En cours' :
                       manga.status === 'completed' ? 'Termine' : 'En pause'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-400">
                    {manga.chapters.length}
                  </td>
                  <td className="px-6 py-4">
                    <span className="flex items-center gap-1.5 text-pink-400">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                      </svg>
                      {manga.favoriteCount?.toLocaleString() ?? 0}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-400">
                    {manga.views.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/manga/${manga.slug}`}
                        className="p-2 text-gray-400 hover:text-white transition-colors"
                        title="Voir"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </Link>
                      <Link
                        href={`/rimu-ctrl-x7k9/manga/edit/${manga.slug}`}
                        className="p-2 text-gray-400 hover:text-[#4a9bc4] transition-colors"
                        title="Modifier"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </Link>
                      <button
                        onClick={() => handleDelete(manga.slug)}
                        disabled={deleting === manga.slug}
                        className="p-2 text-gray-400 hover:text-red-400 transition-colors disabled:opacity-50"
                        title="Supprimer"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
