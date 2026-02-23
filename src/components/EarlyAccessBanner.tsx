'use client';

import { useEffect, useState } from 'react';

interface PatreonSettings {
  link?: string;
  title?: string;
}

export default function EarlyAccessBanner() {
  const [patreonLink, setPatreonLink] = useState('https://www.patreon.com/cw/RIMUSCAN');

  useEffect(() => {
    // Fetch patreon settings
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.patreonBanner?.link) {
          setPatreonLink(data.patreonBanner.link);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 mb-6">
      <a
        href={patreonLink}
        target="_blank"
        rel="noopener noreferrer"
        className="block group"
      >
        <div className="relative overflow-hidden rounded-xl border border-[#3A80A3]/30 hover:border-[#3A80A3]/60 bg-gradient-to-r from-[#0a1520] via-black to-[#0a1520] transition-all duration-300">
          {/* Glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#3A80A3]/0 via-[#3A80A3]/5 to-[#3A80A3]/0 group-hover:via-[#3A80A3]/10 transition-all duration-300"></div>

          <div className="relative z-10 flex items-center justify-between p-4 gap-4">
            {/* Left - Icon and text */}
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#3A80A3]/30 to-[#3A80A3]/10 flex items-center justify-center flex-shrink-0 group-hover:from-[#3A80A3]/40 group-hover:to-[#3A80A3]/20 transition-all duration-300">
                <svg className="w-5 h-5 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-bold text-sm md:text-base">
                  Envie de lire la suite en avance ?
                </p>
                <p className="text-gray-400 text-xs md:text-sm">
                  Acces aux chapitres premium avec Patreon
                </p>
              </div>
            </div>

            {/* Right - Arrow */}
            <div className="flex items-center gap-2 text-[#3A80A3] group-hover:translate-x-1 transition-transform duration-300">
              <span className="hidden sm:inline text-sm font-medium">Voir les offres</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>
      </a>
    </div>
  );
}
