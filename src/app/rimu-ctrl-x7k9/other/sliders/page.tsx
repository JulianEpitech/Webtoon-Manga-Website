'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Cookies from 'js-cookie';
import { Manga } from '@/types';

export default function FeaturedSlidersPage() {
  const [selectedMangas, setSelectedMangas] = useState<string[]>([]);
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = Cookies.get('auth-token');

        // Fetch mangas
        const mangasRes = await fetch('/api/manga');
        if (mangasRes.ok) {
          const mangasData = await mangasRes.json();
          setMangas(mangasData.mangas || []);
        }

        // Fetch current slider
        const slidersRes = await fetch('/api/admin/sliders', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (slidersRes.ok) {
          const slidersData = await slidersRes.json();
          // Get the first slider's mangas (API returns featuredSliders)
          const firstSlider = slidersData.featuredSliders?.[0];
          if (firstSlider) {
            setSelectedMangas(firstSlider.mangaIds || []);
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleMangaToggle = (mangaSlug: string) => {
    setSelectedMangas(prev =>
      prev.includes(mangaSlug)
        ? prev.filter(id => id !== mangaSlug)
        : [...prev, mangaSlug]
    );
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setMessage('');

      // Always save as a single slider
      const featuredSliders = [{
        id: 'main-slider',
        mangaIds: selectedMangas,
        order: 1,
      }];

      const response = await fetch('/api/admin/sliders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featuredSliders }),
      });

      if (!response.ok) throw new Error('Erreur lors de la sauvegarde');

      setMessageType('success');
      setMessage('Banniere sauvegardee avec succes !');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessageType('error');
      setMessage('Erreur lors de la sauvegarde');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Banniere Page d&apos;Accueil</h1>
        <p className="text-gray-400">Selectionnez les series a afficher dans la banniere principale</p>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-2 ${
          messageType === 'success'
            ? 'bg-green-500/20 text-green-400 border border-green-500/50'
            : 'bg-red-500/20 text-red-400 border border-red-500/50'
        }`}>
          {messageType === 'success' ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          )}
          {message}
        </div>
      )}

      <div className="bg-[#1a1a1a] rounded-xl p-6 border border-[#2a2a2a]">
        {/* Selected Count */}
        <div className="mb-6 p-4 bg-[#0a0a0a] rounded-lg border border-[#2a2a2a]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">Series selectionnees</p>
              <p className="text-gray-500 text-sm mt-1">
                {selectedMangas.length > 0
                  ? `${selectedMangas.length} serie${selectedMangas.length > 1 ? 's' : ''} dans la banniere`
                  : 'Aucune serie selectionnee'
                }
              </p>
            </div>
            {selectedMangas.length > 0 && (
              <button
                onClick={() => setSelectedMangas([])}
                className="px-3 py-1.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                Tout deselectionner
              </button>
            )}
          </div>
        </div>

        {/* Selected Mangas Preview */}
        {selectedMangas.length > 0 && (
          <div className="mb-6">
            <p className="text-sm text-gray-400 mb-3">Ordre d&apos;affichage :</p>
            <div className="flex flex-wrap gap-2">
              {selectedMangas.map((slug, index) => {
                const manga = mangas.find(m => m.slug === slug);
                return (
                  <span
                    key={slug}
                    className="px-3 py-1.5 bg-[#3A80A3]/20 border border-[#3A80A3]/50 text-[#4a9bc4] text-sm rounded-lg flex items-center gap-2"
                  >
                    <span className="text-xs text-gray-500">{index + 1}.</span>
                    {manga?.title || slug}
                    <button
                      onClick={() => handleMangaToggle(slug)}
                      className="ml-1 text-gray-500 hover:text-red-400 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Manga Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {mangas.map((manga) => {
            const isSelected = selectedMangas.includes(manga.slug);
            return (
              <button
                key={manga.id}
                onClick={() => handleMangaToggle(manga.slug)}
                className={`p-4 rounded-xl border-2 transition-all text-left ${
                  isSelected
                    ? 'bg-[#3A80A3]/20 border-[#3A80A3] ring-2 ring-[#3A80A3]/30'
                    : 'bg-[#0a0a0a] border-[#2a2a2a] hover:border-[#3A80A3]/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Cover */}
                  <div className="w-12 h-16 rounded-lg overflow-hidden bg-[#2a2a2a] flex-shrink-0">
                    <img
                      src={manga.cover}
                      alt={manga.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold text-sm truncate ${isSelected ? 'text-[#4a9bc4]' : 'text-gray-300'}`}>
                      {manga.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {manga.type === 'webtoon' ? 'Manhwa' : 'Manga'}
                    </p>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 bg-[#3A80A3] text-white text-xs font-bold rounded">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Selectionne
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-8 flex gap-4">
        <button
          onClick={handleSave}
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-[#3A80A3] to-[#4a9bc4] hover:shadow-lg hover:shadow-[#3A80A3]/50 text-white font-semibold rounded-lg transition-all disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              Sauvegarde...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Sauvegarder
            </>
          )}
        </button>
        <Link
          href="/rimu-ctrl-x7k9/other"
          className="px-6 py-3 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-semibold rounded-lg transition-colors"
        >
          Retour
        </Link>
      </div>
    </div>
  );
}
