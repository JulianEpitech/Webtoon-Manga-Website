'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';

interface FooterPage {
  id: string;
  slug: string;
  title: string;
}

export default function Footer() {
  const [footerPages, setFooterPages] = useState<FooterPage[]>([]);

  useEffect(() => {
    fetch('/api/footer-pages')
      .then(res => res.json())
      .then(data => setFooterPages(data.pages || []))
      .catch(() => setFooterPages([]));
  }, []);

  return (
    <footer className="relative bg-black border-t border-[#3A80A3]/20 mt-16 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-[#3A80A3]/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-64 h-64 bg-[#2d6a8a]/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Logo & Description */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center space-x-3 group">
              <div className="relative">
                <Image
                  src="/logo.png"
                  alt="Rimu Scans"
                  width={44}
                  height={44}
                  className="rounded-full ring-2 ring-[#3A80A3]/30 group-hover:ring-[#3A80A3]/60 transition-all"
                />
                <div className="absolute inset-0 rounded-full bg-[#3A80A3]/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <span className="text-xl font-bold text-white group-hover:text-[#4a9bc4] transition-colors">Rimu Scans</span>
            </Link>
            <p className="text-gray-400 text-sm max-w-md leading-relaxed">
              Votre destination pour lire des manhwa, webtoons et mangas de qualite.
              Rejoignez notre communaute de lecteurs passionnes.
            </p>
          </div>

          {/* Information - Dynamic Pages */}
          <div>
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <span className="w-1 h-4 bg-gradient-to-b from-[#3A80A3] to-[#2d6a8a] rounded-full" />
              Information
            </h3>
            {footerPages.length > 0 ? (
              <ul className="space-y-2">
                {footerPages.map((page) => (
                  <li key={page.id}>
                    <Link
                      href={`/info/${page.slug}`}
                      className="text-gray-400 hover:text-[#4a9bc4] transition-colors text-sm flex items-center gap-2 group"
                    >
                      <svg className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-[#3A80A3]" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                      </svg>
                      {page.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 text-sm italic">
                Aucune page d&apos;information disponible.
              </p>
            )}
          </div>

          {/* Social Links */}
          <div>
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <span className="w-1 h-4 bg-gradient-to-b from-[#3A80A3] to-[#2d6a8a] rounded-full" />
              Suivez-nous
            </h3>
            <div className="flex gap-3">
              {/* Discord */}
              <a
                href="https://discord.gg/rimuscan"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-center w-10 h-10 rounded-xl bg-[#5865F2]/10 border border-[#5865F2]/30 hover:bg-[#5865F2] hover:border-[#5865F2] transition-all hover:scale-110"
                title="Rejoindre notre Discord"
              >
                <svg className="w-5 h-5 text-[#5865F2] group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                </svg>
              </a>
              {/* Patreon */}
              <a
                href="https://www.patreon.com/c/RIMUSCAN"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-center w-10 h-10 rounded-xl bg-[#FF424D]/10 border border-[#FF424D]/30 hover:bg-[#FF424D] hover:border-[#FF424D] transition-all hover:scale-110"
                title="Nous soutenir sur Patreon"
              >
                <svg className="w-5 h-5 text-[#FF424D] group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M15.386.524c-4.764 0-8.64 3.876-8.64 8.64 0 4.75 3.876 8.613 8.64 8.613 4.75 0 8.614-3.864 8.614-8.613C24 4.4 20.136.524 15.386.524M.003 23.537h4.22V.524H.003"/>
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-[#3A80A3]/20 mt-10 pt-6">
          {/* Copyright & Credits */}
          <p className="text-center text-gray-500 text-sm">
            © {new Date().getFullYear()} Rimu Scans. Tous droits reserves. Fait par{' '}
            <span
                className="relative z-10 font-bold bg-gradient-to-r from-cyan-400 via-green-400 to-green-300 bg-clip-text text-transparent transition-transform duration-300 inline-block group-hover:scale-125"
                style={{
                  filter: 'drop-shadow(0 0 8px rgba(168, 85, 247, 0.6)) drop-shadow(0 0 16px rgba(236, 72, 153, 0.4)) drop-shadow(0 0 24px rgba(34, 211, 238, 0.3))',
                }}
              >
                Nightyz
              </span>
            {' '}et{' '}
            <span className="relative inline-block group cursor-default">
              <span
                className="relative z-10 font-bold bg-gradient-to-r from-purple-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent transition-transform duration-300 inline-block group-hover:scale-125"
                style={{
                  filter: 'drop-shadow(0 0 8px rgba(168, 85, 247, 0.6)) drop-shadow(0 0 16px rgba(236, 72, 153, 0.4)) drop-shadow(0 0 24px rgba(34, 211, 238, 0.3))',
                }}
              >
                Jupix
              </span>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
