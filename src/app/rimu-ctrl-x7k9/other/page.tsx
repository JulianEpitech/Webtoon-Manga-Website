'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Banner {
  id: string;
  name: string;
  imageUrl: string;
  link: string;
  title: string;
  subtitle: string;
}

export default function OtherSettingsPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBanners = async () => {
      try {
        const response = await fetch('/api/admin/settings');
        if (response.ok) {
          const data = await response.json();
          // Convert patreonBanner to list format
          const bannersList: Banner[] = [
            {
              id: 'patreon',
              name: 'Patreon',
              ...data.patreonBanner,
            },
          ];
          setBanners(bannersList);
        }
      } catch (error) {
        console.error('Erreur lors du chargement:', error);
      } finally {
        setLoading(false);
      }
    };

    loadBanners();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-8">Autres Paramètres</h1>

      {/* Quick Links Section */}
      <div className="mb-12 grid md:grid-cols-2 gap-4">
        <Link href="/rimu-ctrl-x7k9/other/sliders" className="block">
          <div className="bg-[#1a1a1a] rounded-lg p-6 border border-[#2a2a2a] hover:border-[#3A80A3] transition-colors cursor-pointer group h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#3A80A3]/20 rounded-lg">
                  <svg className="w-6 h-6 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white group-hover:text-[#4a9bc4] transition-colors">Sliders Principaux</h2>
                  <p className="text-gray-400 text-sm">Gérez les séries affichées dans les sliders</p>
                </div>
              </div>
              <svg className="w-6 h-6 text-gray-500 group-hover:text-[#3A80A3] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </Link>

        <Link href="/rimu-ctrl-x7k9/other/personnalisation" className="block">
          <div className="bg-[#1a1a1a] rounded-lg p-6 border border-[#2a2a2a] hover:border-[#3A80A3] transition-colors cursor-pointer group h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#3A80A3]/20 rounded-lg">
                  <svg className="w-6 h-6 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white group-hover:text-[#4a9bc4] transition-colors">Personnalisation</h2>
                  <p className="text-gray-400 text-sm">Bannières et avatars de profil</p>
                </div>
              </div>
              <svg className="w-6 h-6 text-gray-500 group-hover:text-[#3A80A3] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </Link>

      </div>

      {/* Banners Section */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Bannières
        </h2>

        {banners.map((banner) => (
          <Link
            key={banner.id}
            href={`/rimu-ctrl-x7k9/other/${banner.id}`}
            className="block bg-[#1a1a1a] rounded-lg p-4 border border-[#2a2a2a] hover:border-[#3A80A3] transition-colors cursor-pointer group"
          >
            <div className="flex items-start gap-4">
              {/* Thumbnail */}
              <div className="w-24 h-24 rounded-lg overflow-hidden bg-[#0a0a0a] flex-shrink-0">
                {banner.imageUrl ? (
                  <img
                    src={banner.imageUrl}
                    alt={banner.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-[#0a1a3a] via-[#1a3a5a] to-[#0a1a3a]">
                    <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Banner Info */}
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-[#3A80A3] transition-colors">
                  {banner.name}
                </h3>
                <p className="text-gray-400 text-sm mb-3">{banner.title}</p>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4.242 4.242a4 4 0 105.656 5.656l4.242-4.242a4 4 0 00-5.656-5.656l4.242 4.242" />
                  </svg>
                  <span className="truncate">{banner.link}</span>
                </div>
              </div>

              {/* Edit Icon */}
              <div className="flex-shrink-0 mt-1">
                <svg className="w-6 h-6 text-gray-500 group-hover:text-[#3A80A3] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
  }
