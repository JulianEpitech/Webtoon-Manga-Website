'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Manga } from '@/types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  mangas: Manga[];
}

function formatViews(views: number): string {
  if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M';
  if (views >= 1000) return (views / 1000).toFixed(1);
  return views.toString();
}

export default function SearchModal({ isOpen, onClose, mangas }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Manga[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length >= 1) {
      const q = query.toLowerCase();
      const filtered = mangas.filter((manga) =>
        manga.title.toLowerCase().includes(q) ||
        manga.alternativeTitles?.some((t) => t.toLowerCase().includes(q)) ||
        manga.author?.toLowerCase().includes(q) ||
        manga.artist?.toLowerCase().includes(q)
      );
      setResults(filtered.slice(0, 6));
      setSelectedIndex(0);
    } else {
      setResults([]);
    }
  }, [query, mangas]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      document.body.style.overflow = 'hidden';
    } else {
      setQuery('');
      setResults([]);
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!isOpen) return;

    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      const selected = results[selectedIndex];
      if (selected) {
        window.location.href = `/manga/${selected.slug}`;
      }
    }
  }, [isOpen, onClose, results, selectedIndex]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Scroll selected item into view
  useEffect(() => {
    if (resultsRef.current && results.length > 0) {
      const selectedElement = resultsRef.current.children[selectedIndex] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex, results.length]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-4 sm:pt-[10vh]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl mx-2 sm:mx-4 bg-[#1a1a1a] rounded-xl sm:rounded-2xl shadow-2xl border border-[#2a2a2a] overflow-hidden max-h-[90vh] sm:max-h-[80vh] flex flex-col">
        {/* Search Input */}
        <div className="flex items-center px-3 sm:px-4 py-3 sm:py-4 border-b border-[#2a2a2a] flex-shrink-0">
          <svg
            className="w-5 h-5 text-gray-500 mr-2 sm:mr-3 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher"
            className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none text-base sm:text-lg min-w-0"
          />
          <button
            onClick={onClose}
            className="flex items-center justify-center min-w-[44px] min-h-[44px] gap-2 text-gray-400 hover:text-white active:text-white transition-colors ml-2 flex-shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span className="text-sm hidden sm:inline">Annuler</span>
          </button>
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div ref={resultsRef} className="flex-1 overflow-y-auto">
            {results.map((manga, index) => (
              <Link
                key={manga.id}
                href={`/manga/${manga.slug}`}
                onClick={onClose}
                className={`flex items-center gap-3 sm:gap-4 p-3 sm:p-4 min-h-[72px] transition-colors ${
                  index === selectedIndex ? 'bg-[#2a2a2a]' : 'hover:bg-[#252525] active:bg-[#2a2a2a]'
                }`}
              >
                {/* Cover */}
                <div className="relative w-12 h-16 sm:w-14 sm:h-20 flex-shrink-0 rounded-lg overflow-hidden">
                  <Image
                    src={manga.cover}
                    alt={manga.title}
                    fill
                    className="object-cover"
                  />
                </div>

                {/* Info */}
                <div className="flex-grow min-w-0">
                  <h4 className="text-white font-semibold truncate text-sm sm:text-base">{manga.title}</h4>
                  <p className="text-gray-400 text-xs sm:text-sm">
                    {manga.type === 'webtoon' ? 'Manhwa' : 'Manga'}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <span className="text-gray-400 text-xs sm:text-sm">{formatViews(manga.views)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* No results */}
        {query.length >= 1 && results.length === 0 && (
          <div className="p-8 text-center">
            <p className="text-gray-400">Aucun resultat pour &quot;{query}&quot;</p>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between px-3 sm:px-4 py-3 border-t border-[#2a2a2a] text-gray-500 text-sm flex-shrink-0">
          {/* Keyboard shortcuts - hidden on mobile */}
          <div className="hidden sm:flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-0.5 bg-[#2a2a2a] rounded text-xs">↑</kbd>
              <kbd className="px-2 py-0.5 bg-[#2a2a2a] rounded text-xs">↓</kbd>
              <span className="ml-1">pour naviguer</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-0.5 bg-[#2a2a2a] rounded text-xs">↵</kbd>
              <span className="ml-1">selectionner</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-0.5 bg-[#2a2a2a] rounded text-xs">esc</kbd>
              <span className="ml-1">fermer</span>
            </span>
          </div>
          <Link
            href="/search"
            onClick={onClose}
            className="flex items-center justify-center gap-1 min-h-[44px] px-3 text-gray-400 hover:text-white active:text-white transition-colors sm:min-h-0 sm:px-0"
          >
            Voir tout
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
