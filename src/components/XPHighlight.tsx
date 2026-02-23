'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function XPHighlight() {
  const { user } = useAuth();

  return (
    <div className="relative group">
      {/* Subtle border */}
      <div className="absolute -inset-[1px] bg-gradient-to-r from-[#3A80A3]/50 via-[#4a9bc4]/30 to-[#3A80A3]/50 rounded-lg sm:rounded-2xl opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

      <div className="relative overflow-hidden rounded-lg sm:rounded-2xl bg-black/95 px-3 py-3 sm:p-5">
        {/* Subtle background gradient */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#3A80A3]/5 via-transparent to-[#3A80A3]/5" />

        {/* Mobile Layout - Vertical */}
        <div className="relative flex flex-col gap-3 sm:hidden">
          {/* Top: Icon + Text */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] rounded-lg flex items-center justify-center shadow-lg shadow-[#3A80A3]/20 flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Gagne de l'<span className="text-[#4a9bc4]">XP</span> en lisant
              </h3>
              <p className="text-xs text-gray-400">Monte de niveau et débloque des récompenses</p>
            </div>
          </div>

          {/* Bottom: Progress bar + Button */}
          <div className="flex items-center gap-3">
            {/* Progress bar */}
            <div className="flex-1 flex flex-col gap-1 px-3 py-2 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a]">
              <div className="flex items-center justify-between">
                <span className="text-[#4a9bc4] text-[10px] font-medium">Niv. 3</span>
                <span className="text-[#4a9bc4] text-[10px] font-medium">57%</span>
                <span className="text-gray-500 text-[10px] font-medium">Niv. 4</span>
              </div>
              <div className="w-full h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#3A80A3] to-[#4a9bc4] rounded-full"
                  style={{ width: '57%' }}
                />
              </div>
            </div>

            {/* Button */}
            <Link
              href={user ? "/levels-system" : "/login"}
              className="group/btn relative overflow-hidden px-3 py-2 min-h-[36px] flex items-center rounded-lg font-semibold text-white flex-shrink-0"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a]" />
              <span className="relative flex items-center gap-1.5 text-xs whitespace-nowrap">
                Voir
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </span>
            </Link>
          </div>
        </div>

        {/* Desktop/Tablet Layout */}
        <div className="relative hidden sm:flex sm:flex-col lg:flex-row items-center gap-6">
          {/* Left: XP Icon */}
          <div className="relative flex-shrink-0">
            <div className="w-14 h-14 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] rounded-xl flex items-center justify-center shadow-lg shadow-[#3A80A3]/20">
              <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>

          {/* Center: Text */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-center lg:justify-start gap-2 mb-1">
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#3A80A3] text-white rounded">
                Nouveau
              </span>
            </div>
            <h3 className="text-lg font-bold text-white mb-1">
              Gagne de l'<span className="text-[#4a9bc4]">XP</span> en lisant
            </h3>
            <p className="text-sm text-gray-400 max-w-md">
              Lis des chapitres, monte de niveau et debloque des recompenses exclusives
            </p>
          </div>

          {/* Right: Level Progress Bar + CTA */}
          <div className="flex items-center gap-4 flex-shrink-0">
            {/* Level Progress Bar - hidden on tablet */}
            <div className="hidden md:block">
              <div className="flex flex-col gap-1.5 px-5 py-3 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a] min-w-[280px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#4a9bc4] text-xs font-medium">Niveau 3</span>
                  <span className="text-[#4a9bc4] text-xs font-medium">57%</span>
                  <span className="text-gray-500 text-xs font-medium">Niveau 4</span>
                </div>
                <div className="w-full h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#3A80A3] to-[#4a9bc4] rounded-full"
                    style={{ width: '57%' }}
                  />
                </div>
              </div>
            </div>

            {/* CTA Button */}
            <Link
              href={user ? "/levels-system" : "/login"}
              className="group/btn relative overflow-hidden px-5 py-2.5 min-h-[44px] flex items-center rounded-lg font-semibold text-white transition-all duration-300 hover:scale-105"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a]" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-500" />
              <span className="relative flex items-center gap-2 text-sm whitespace-nowrap">
                {user ? "En savoir plus" : "Commencer"}
                <svg className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
