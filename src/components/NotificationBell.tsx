'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useNotifications, Notification, NewNotificationEvent } from '@/hooks/useNotifications';
import { NotificationToast } from './NotificationToast';

export function NotificationBell() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<NewNotificationEvent | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleNewNotification = useCallback((notification: NewNotificationEvent) => {
    setToast(notification);
  }, []);

  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    deleteNotifications,
  } = useNotifications({
    pollInterval: 30000, // 30 seconds
    onNewNotification: handleNewNotification,
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (notification: Notification) => {
    // Delete the notification (it's been clicked/read)
    await deleteNotifications([notification.id]);

    // For Premium chapters, open Patreon in new tab
    if (notification.isPremium && notification.patreonUrl) {
      window.open(notification.patreonUrl, '_blank', 'noopener,noreferrer');
    } else {
      // Navigate to the chapter page
      router.push(`/read/${notification.mangaSlug}/${notification.chapterNumber}`);
    }
    setIsOpen(false);
  };

  const handleMarkAllAsRead = async () => {
    await markAsRead();
  };

  const handleClearAll = async () => {
    await deleteNotifications();
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    return date.toLocaleDateString('fr-FR');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-lg transition-all duration-200 ${
          isOpen
            ? 'text-[#3A80A3] bg-[#3A80A3]/10'
            : 'text-gray-400 hover:text-white hover:bg-white/5'
        }`}
        aria-label="Notifications"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`h-5 w-5 transition-transform ${unreadCount > 0 ? 'animate-[wiggle_0.5s_ease-in-out]' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-gradient-to-r from-red-500 to-red-600 rounded-full shadow-lg shadow-red-500/30 animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-[360px] bg-gradient-to-b from-[#1a1a2e] to-[#151525] border border-[#3A80A3]/20 rounded-xl shadow-2xl shadow-black/50 z-50 max-h-[70vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#3A80A3]/20 to-transparent border-b border-[#3A80A3]/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#3A80A3]/20 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-[#3A80A3]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">Notifications</h3>
                  {unreadCount > 0 && (
                    <p className="text-[10px] text-[#3A80A3]">{unreadCount} non lue{unreadCount > 1 ? 's' : ''}</p>
                  )}
                </div>
              </div>
              {notifications.length > 0 && (
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllAsRead}
                      className="px-2 py-1 text-[10px] text-[#3A80A3] hover:bg-[#3A80A3]/10 rounded-md transition-colors"
                    >
                      Tout lire
                    </button>
                  )}
                  <button
                    onClick={handleClearAll}
                    className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
                    title="Effacer tout"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Notifications List */}
          <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-[#3A80A3]/20 scrollbar-track-transparent">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-10 h-10 mx-auto mb-3 rounded-full border-2 border-[#3A80A3]/20 border-t-[#3A80A3] animate-spin"></div>
                <p className="text-xs text-gray-500">Chargement...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#3A80A3]/10 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-8 w-8 text-[#3A80A3]/50"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                </div>
                <p className="text-sm text-gray-400 font-medium">Aucune notification</p>
                <p className="text-xs text-gray-600 mt-1 max-w-[200px] mx-auto">
                  Ajoutez des mangas en favoris pour recevoir des alertes de nouveaux chapitres
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-800/50">
                {notifications.map((notification, index) => {
                  const isNowFree = notification.type === 'CHAPTER_NOW_FREE';
                  const isPremium = notification.isPremium && !isNowFree;

                  return (
                    <button
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className={`w-full p-3 flex items-start gap-3 transition-all duration-200 text-left group ${
                        isNowFree
                          ? 'bg-gradient-to-r from-emerald-500/10 to-green-500/5 hover:from-emerald-500/15 hover:to-green-500/10'
                          : isPremium
                          ? 'bg-gradient-to-r from-orange-500/10 to-amber-500/5 hover:from-orange-500/15 hover:to-amber-500/10'
                          : !notification.read
                          ? 'bg-[#3A80A3]/5 hover:bg-[#3A80A3]/10'
                          : 'hover:bg-white/5'
                      }`}
                    >
                      {/* Manga Cover */}
                      <div className={`relative w-11 h-14 flex-shrink-0 rounded-lg overflow-hidden ring-1 transition-all ${
                        isNowFree
                          ? 'ring-emerald-500/50 group-hover:ring-emerald-500/70'
                          : isPremium
                          ? 'ring-orange-500/50 group-hover:ring-orange-500/70'
                          : 'ring-white/10 group-hover:ring-[#3A80A3]/30'
                      }`}>
                        <Image
                          src={notification.mangaCover}
                          alt={notification.mangaTitle}
                          fill
                          className="object-cover"
                          sizes="44px"
                        />
                        {isNowFree ? (
                          <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/30 to-transparent" />
                        ) : isPremium ? (
                          <div className="absolute inset-0 bg-gradient-to-t from-orange-500/30 to-transparent" />
                        ) : !notification.read && (
                          <div className="absolute inset-0 bg-gradient-to-t from-[#3A80A3]/20 to-transparent" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm font-medium text-white truncate transition-colors ${
                            isNowFree ? 'group-hover:text-emerald-400' : isPremium ? 'group-hover:text-orange-400' : 'group-hover:text-[#3A80A3]'
                          }`}>
                            {notification.mangaTitle}
                          </p>
                          {isNowFree ? (
                            <span className="flex-shrink-0 px-1.5 py-0.5 text-[9px] font-bold text-white bg-gradient-to-r from-emerald-500 to-green-500 rounded flex items-center gap-0.5">
                              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                              GRATUIT
                            </span>
                          ) : isPremium ? (
                            <span className="flex-shrink-0 px-1.5 py-0.5 text-[9px] font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 rounded flex items-center gap-0.5">
                              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                              PREMIUM
                            </span>
                          ) : !notification.read && (
                            <span className="flex-shrink-0 px-1.5 py-0.5 text-[9px] font-bold text-[#3A80A3] bg-[#3A80A3]/20 rounded">
                              NEW
                            </span>
                          )}
                        </div>
                        <p className={`text-xs mt-0.5 flex items-center gap-1 ${
                          isNowFree ? 'text-emerald-400' : isPremium ? 'text-orange-400' : 'text-[#3A80A3]'
                        }`}>
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                          </svg>
                          Chapitre {notification.chapterNumber}
                          {notification.chapterTitle && (
                            <span className="text-gray-500 truncate"> - {notification.chapterTitle}</span>
                          )}
                        </p>
                        <p className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                          {isNowFree ? (
                            <>
                              <svg className="h-3 w-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="text-emerald-400/70">Maintenant disponible gratuitement</span>
                            </>
                          ) : isPremium ? (
                            <>
                              <svg className="h-3 w-3 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                              </svg>
                              <span className="text-orange-400/70">Accès Patreon</span>
                            </>
                          ) : (
                            <>
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {formatTimeAgo(notification.createdAt)}
                            </>
                          )}
                        </p>
                      </div>

                      {/* Arrow indicator */}
                      <div className="flex-shrink-0 self-center opacity-0 group-hover:opacity-100 transition-opacity">
                        {isPremium ? (
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${isNowFree ? 'text-emerald-400' : 'text-[#3A80A3]'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2 border-t border-gray-800/50 bg-black/20">
              <p className="text-[10px] text-center text-gray-600">
                Cliquez sur une notification pour accéder au manga
              </p>
            </div>
          )}
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <NotificationToast
          notification={toast}
          onClose={() => setToast(null)}
          onClick={() => {
            if (toast.isPremium && toast.patreonUrl) {
              window.open(toast.patreonUrl, '_blank', 'noopener,noreferrer');
            } else {
              router.push(`/read/${toast.mangaSlug}/${toast.chapterNumber}`);
            }
            setToast(null);
          }}
        />
      )}
    </div>
  );
}
