'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import SearchModal from './SearchModal';
import UserXPDisplay from './UserXPDisplay';
import { NotificationBell } from './NotificationBell';
import { useAuth } from '@/context/AuthContext';
import { Manga } from '@/types';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { user, logout, isAdmin, loading } = useAuth();
  const pathname = usePathname();

  // Fetch mangas for search
  useEffect(() => {
    fetch('/api/manga')
      .then(res => res.json())
      .then(data => setMangas(data.mangas || []))
      .catch(() => setMangas([]));
  }, []);

  // Check if we're on a reading page
  const isReadingPage = pathname?.startsWith('/read/');

  // Handle scroll for opacity effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keyboard shortcut to open search (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header
        className={`${isReadingPage ? '' : 'sticky top-0 z-50'} transition-all duration-300 ${
          scrolled
            ? 'bg-black/60 backdrop-blur-xl border-b border-[#3A80A3]/10'
            : 'bg-black/90 backdrop-blur-lg border-b border-[#3A80A3]/20'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Logo + Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              <Link href="/" className="flex items-center mr-4 group">
                <div className="relative">
                  <Image
                    src="/logo.png"
                    alt="Rimu Scans"
                    width={38}
                    height={38}
                    className="rounded-full ring-2 ring-[#3A80A3]/30 group-hover:ring-[#3A80A3]/60 transition-all"
                  />
                  <div className="absolute inset-0 rounded-full bg-[#3A80A3]/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>
              <nav className="flex items-center">
                <Link
                  href="/"
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                    pathname === '/'
                      ? 'text-white bg-[#3A80A3]/20'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Accueil
                </Link>
                <Link
                  href="/catalogue"
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                    pathname === '/catalogue'
                      ? 'text-white bg-[#3A80A3]/20'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Catalogue
                </Link>
                <Link
                  href="/levels-system"
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                    pathname === '/levels-system'
                      ? 'text-white bg-[#3A80A3]/20'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  XP & Progression
                </Link>
              </nav>
            </div>

            {/* Mobile: Logo only */}
            <Link href="/" className="flex items-center md:hidden">
              <Image
                src="/logo.png"
                alt="Rimu Scans"
                width={36}
                height={36}
                className="rounded-full ring-2 ring-[#3A80A3]/30"
              />
            </Link>

            {/* Right: Search, Profile, XP Bar */}
            <div className="hidden md:flex items-center space-x-3">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 hover:border-[#3A80A3]/30 transition-all"
                title="Rechercher (⌘K)"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* User Menu */}
              {!loading && (
                <>
                  {user ? (
                    <>
                      {/* Notification Bell */}
                      <NotificationBell />

                      <div ref={userMenuRef} className="relative">
                        <button
                          onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                          className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white/5 border border-transparent hover:border-[#3A80A3]/30 transition-all"
                        >
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] flex items-center justify-center text-white font-medium overflow-hidden ring-2 ring-[#3A80A3]/30">
                            {user.customAvatar || user.avatar ? (
                              <Image
                                src={user.customAvatar || user.avatar!}
                                alt={user.username}
                                width={32}
                                height={32}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-sm">{user.username[0].toUpperCase()}</span>
                            )}
                          </div>
                        </button>

                        {isUserMenuOpen && (
                          <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-black/95 backdrop-blur-xl border border-[#3A80A3]/30 rounded-xl shadow-2xl shadow-black/50 overflow-hidden">
                            <div className="px-4 py-3 border-b border-[#3A80A3]/20 bg-gradient-to-r from-[#3A80A3]/10 to-transparent">
                              <p className="text-white font-semibold">{user.username}</p>
                              <p className="text-gray-500 text-xs truncate">{user.email}</p>
                            </div>
                            {isAdmin && (
                              <Link
                                href="/admin"
                                onClick={() => setIsUserMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-2.5 min-h-[44px] text-gray-300 hover:bg-[#3A80A3]/10 active:bg-[#3A80A3]/20 hover:text-white transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                Panel Admin
                              </Link>
                            )}
                            <Link
                              href="/profile"
                              onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 min-h-[44px] text-gray-300 hover:bg-[#3A80A3]/10 active:bg-[#3A80A3]/20 hover:text-white transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                              Mon profil
                            </Link>
                            <div className="border-t border-[#3A80A3]/20">
                              <button
                                onClick={() => {
                                  logout();
                                  setIsUserMenuOpen(false);
                                }}
                                className="flex items-center gap-3 w-full px-4 py-2.5 min-h-[44px] text-red-400 hover:bg-red-500/10 active:bg-red-500/20 transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                Deconnexion
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* XP Display */}
                      <UserXPDisplay compact />
                    </>
                  ) : (
                    <Link
                      href="/login"
                      className="px-4 py-2 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3A80A3] text-white text-sm font-medium rounded-lg transition-all shadow-lg shadow-[#3A80A3]/20 hover:shadow-[#3A80A3]/40"
                    >
                      Connexion
                    </Link>
                  )}
                </>
              )}
            </div>

            {/* Mobile buttons */}
            <div className="flex items-center gap-2 md:hidden">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 hover:text-white active:text-white hover:bg-white/10 active:bg-white/20 rounded-lg transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* Mobile Notification Bell */}
              {!loading && user && (
                <NotificationBell />
              )}

              {/* Mobile Profile Button */}
              {!loading && (
                user ? (
                  <Link
                    href="/profile"
                    className="p-1.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 active:bg-white/20 transition-all"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] flex items-center justify-center text-white font-medium overflow-hidden ring-2 ring-[#3A80A3]/30">
                      {user.customAvatar || user.avatar ? (
                        <Image
                          src={user.customAvatar || user.avatar!}
                          alt={user.username}
                          width={32}
                          height={32}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm">{user.username[0].toUpperCase()}</span>
                      )}
                    </div>
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 hover:text-white active:text-white hover:bg-white/10 active:bg-white/20 rounded-lg transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </Link>
                )
              )}

              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 hover:text-white active:text-white hover:bg-white/10 active:bg-white/20 rounded-lg transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {isMenuOpen && (
            <nav className="md:hidden py-4 border-t border-[#3A80A3]/20">
              <div className="flex flex-col space-y-1">
                <Link
                  href="/"
                  className={`px-4 py-3 min-h-[44px] flex items-center gap-3 rounded-lg transition-all ${
                    pathname === '/'
                      ? 'text-white bg-[#3A80A3]/20'
                      : 'text-gray-400 hover:text-white active:text-white hover:bg-white/5 active:bg-white/10'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  Accueil
                </Link>
                <Link
                  href="/catalogue"
                  className={`px-4 py-3 min-h-[44px] flex items-center gap-3 rounded-lg transition-all ${
                    pathname === '/catalogue'
                      ? 'text-white bg-[#3A80A3]/20'
                      : 'text-gray-400 hover:text-white active:text-white hover:bg-white/5 active:bg-white/10'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  Catalogue
                </Link>
                <Link
                  href="/levels-system"
                  className={`px-4 py-3 min-h-[44px] flex items-center gap-3 rounded-lg transition-all ${
                    pathname === '/levels-system'
                      ? 'text-white bg-[#3A80A3]/20'
                      : 'text-gray-400 hover:text-white active:text-white hover:bg-white/5 active:bg-white/10'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  XP & Progression
                </Link>
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        mangas={mangas}
      />
    </>
  );
}
