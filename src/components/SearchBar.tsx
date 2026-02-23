'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Manga } from '@/types';

interface SearchBarProps {
  mangas: Manga[];
}

export default function SearchBar({ mangas }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<Manga[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length >= 2) {
      const q = query.toLowerCase();
      const filtered = mangas.filter((manga) =>
        manga.title.toLowerCase().includes(q) ||
        manga.alternativeTitles?.some((t) => t.toLowerCase().includes(q)) ||
        manga.author?.toLowerCase().includes(q) ||
        manga.artist?.toLowerCase().includes(q) ||
        manga.genres.some((g) => g.toLowerCase().includes(q))
      );
      setResults(filtered.slice(0, 5));
      setIsOpen(true);
    } else {
      setResults([]);
      setIsOpen(false);
    }
  }, [query, mangas]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={searchRef} className="relative w-full max-w-xl">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un manga, webtoon, auteur..."
          className="w-full px-4 py-3 pl-12 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#3A80A3] transition-colors"
        />
        <svg
          className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Search Results Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden shadow-2xl z-50">
          {results.map((manga) => (
            <Link
              key={manga.id}
              href={`/manga/${manga.slug}`}
              onClick={() => {
                setQuery('');
                setIsOpen(false);
              }}
              className="flex items-center gap-4 p-3 hover:bg-[#2a2a2a] transition-colors"
            >
              <div className="relative w-12 h-16 flex-shrink-0 rounded overflow-hidden">
                <Image
                  src={manga.cover}
                  alt={manga.title}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex-grow min-w-0">
                <h4 className="text-white font-medium text-sm truncate">{manga.title}</h4>
                <p className="text-gray-500 text-xs truncate">{manga.author}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    manga.type === 'webtoon' ? 'bg-[#3A80A3]/20 text-[#4a9bc4]' : 'bg-[#1e5570]/20 text-[#4a9bc4]'
                  }`}>
                    {manga.type === 'webtoon' ? 'Webtoon' : 'Manga'}
                  </span>
                  <span className="text-gray-500 text-xs">{manga.chapterCount || manga.chapters?.length || 0} chapitres</span>
                </div>
              </div>
            </Link>
          ))}
          <Link
            href={`/search?q=${encodeURIComponent(query)}`}
            onClick={() => setIsOpen(false)}
            className="block p-3 text-center text-[#4a9bc4] hover:bg-[#2a2a2a] transition-colors text-sm border-t border-[#2a2a2a]"
          >
            Voir tous les resultats pour &quot;{query}&quot;
          </Link>
        </div>
      )}

      {isOpen && query.length >= 2 && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6 text-center shadow-2xl z-50">
          <svg className="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-400">Aucun resultat pour &quot;{query}&quot;</p>
        </div>
      )}
    </div>
  );
}
