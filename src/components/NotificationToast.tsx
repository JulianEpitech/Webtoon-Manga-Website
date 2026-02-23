'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { NewNotificationEvent } from '@/hooks/useNotifications';

interface NotificationToastProps {
  notification: NewNotificationEvent;
  onClose: () => void;
  onClick: () => void;
  duration?: number; // in milliseconds
}

export function NotificationToast({
  notification,
  onClose,
  onClick,
  duration = 5000,
}: NotificationToastProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    // Trigger enter animation
    const enterTimeout = setTimeout(() => setIsVisible(true), 10);

    // Progress bar animation
    const startTime = Date.now();
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
    }, 50);

    // Auto-close after duration
    const closeTimeout = setTimeout(() => {
      handleClose();
    }, duration);

    return () => {
      clearTimeout(enterTimeout);
      clearTimeout(closeTimeout);
      clearInterval(progressInterval);
    };
  }, [duration]);

  const handleClose = () => {
    setIsLeaving(true);
    setTimeout(() => {
      onClose();
    }, 300); // Match animation duration
  };

  const handleClick = () => {
    setIsLeaving(true);
    setTimeout(() => {
      onClick();
    }, 150);
  };

  const isNowFree = notification.type === 'CHAPTER_NOW_FREE';
  const isPremium = notification.isPremium && !isNowFree;

  // Determine colors based on notification type
  const colors = isNowFree
    ? {
        border: 'border-emerald-500/30 hover:border-emerald-500/50 ring-1 ring-emerald-500/20',
        glow: 'from-emerald-500/10 to-transparent',
        headerBorder: 'border-emerald-500/10',
        text: 'text-emerald-400',
        ring: 'ring-emerald-500/30 group-hover:ring-emerald-500/50',
        overlay: 'from-emerald-500/30',
        badge: 'from-emerald-500 to-green-500',
        progress: 'from-emerald-500 to-green-500',
      }
    : isPremium
    ? {
        border: 'border-orange-500/30 hover:border-orange-500/50 ring-1 ring-orange-500/20',
        glow: 'from-orange-500/10 to-transparent',
        headerBorder: 'border-orange-500/10',
        text: 'text-orange-400',
        ring: 'ring-orange-500/30 group-hover:ring-orange-500/50',
        overlay: 'from-orange-500/30',
        badge: 'from-orange-500 to-amber-500',
        progress: 'from-orange-500 to-amber-500',
      }
    : {
        border: 'border-[#3A80A3]/30 hover:border-[#3A80A3]/50',
        glow: 'from-[#3A80A3]/5 to-transparent',
        headerBorder: 'border-[#3A80A3]/10',
        text: 'text-[#3A80A3]',
        ring: 'ring-[#3A80A3]/20 group-hover:ring-[#3A80A3]/40',
        overlay: 'from-black/40',
        badge: 'from-[#3A80A3] to-[#2d6a8a]',
        progress: 'from-[#3A80A3] to-[#2d6a8a]',
      };

  const headerText = isNowFree
    ? 'Chapitre maintenant gratuit !'
    : isPremium
    ? 'Chapitre Premium disponible'
    : 'Nouveau chapitre disponible';

  return (
    <div
      className={`fixed z-[100] transition-all duration-300
        top-4 left-3 right-3
        sm:top-20 sm:left-auto sm:right-4
        ${
          isVisible && !isLeaving
            ? 'translate-y-0 sm:translate-x-0 opacity-100 scale-100'
            : '-translate-y-full sm:translate-y-0 sm:translate-x-full opacity-0 scale-95'
        }`}
    >
      <div
        className={`relative bg-gradient-to-br from-[#1a1a2e] to-[#151525] border rounded-xl shadow-2xl shadow-black/50 overflow-hidden cursor-pointer group transition-colors w-full sm:w-80 ${colors.border}`}
        onClick={handleClick}
      >
        {/* Glow effect */}
        <div className={`absolute inset-0 bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity ${colors.glow}`} />

        {/* Header */}
        <div className={`px-4 pt-3 pb-2 flex items-center justify-between border-b ${colors.headerBorder}`}>
          <div className="flex items-center gap-2">
            {isNowFree ? (
              <div className="w-6 h-6 rounded-full bg-gradient-to-r from-emerald-500/30 to-green-500/30 flex items-center justify-center animate-pulse">
                <svg className="h-3.5 w-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
            ) : isPremium ? (
              <div className="w-6 h-6 rounded-full bg-gradient-to-r from-orange-500/30 to-amber-500/30 flex items-center justify-center animate-pulse">
                <svg className="h-3.5 w-3.5 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
            ) : (
              <div className="w-6 h-6 rounded-full bg-[#3A80A3]/20 flex items-center justify-center animate-pulse">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5 text-[#3A80A3]"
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
            )}
            <span className={`text-xs font-semibold ${colors.text}`}>
              {headerText}
            </span>
          </div>

          {/* Close Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            className="p-1 text-gray-500 hover:text-white hover:bg-white/10 rounded-lg transition-all"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex items-start gap-3">
          {/* Manga Cover */}
          <div className={`relative w-14 h-20 flex-shrink-0 rounded-lg overflow-hidden ring-2 transition-all ${colors.ring}`}>
            <Image
              src={notification.mangaCover}
              alt={notification.mangaTitle}
              fill
              className="object-cover"
              sizes="56px"
            />
            <div className={`absolute inset-0 bg-gradient-to-t to-transparent ${colors.overlay}`} />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-semibold text-white truncate transition-colors group-hover:${colors.text}`}>
              {notification.mangaTitle}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              {isNowFree ? (
                <span className="px-2 py-0.5 text-[10px] font-bold text-white bg-gradient-to-r from-emerald-500 to-green-500 rounded-full flex items-center gap-0.5">
                  <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Ch. {notification.chapterNumber}
                </span>
              ) : isPremium ? (
                <span className="px-2 py-0.5 text-[10px] font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 rounded-full flex items-center gap-0.5">
                  <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  Ch. {notification.chapterNumber}
                </span>
              ) : (
                <span className="px-2 py-0.5 text-[10px] font-bold text-white bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] rounded-full">
                  Ch. {notification.chapterNumber}
                </span>
              )}
              {notification.chapterTitle && (
                <span className="text-xs text-gray-400 truncate">
                  {notification.chapterTitle}
                </span>
              )}
            </div>
            <p className={`text-[10px] mt-2 flex items-center gap-1 ${isNowFree ? 'text-emerald-400/70' : isPremium ? 'text-orange-400/70' : 'text-gray-500'}`}>
              {isNowFree ? (
                <>
                  <svg className="h-3 w-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Cliquez pour lire gratuitement
                </>
              ) : isPremium ? (
                <>
                  <svg className="h-3 w-3 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Accéder sur Patreon
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  Cliquez pour lire
                </>
              )}
            </p>
          </div>

          {/* Arrow */}
          <div className="self-center opacity-0 group-hover:opacity-100 transition-opacity">
            {isPremium ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isNowFree ? 'text-emerald-400' : 'text-[#3A80A3]'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-gray-800">
          <div
            className={`h-full transition-all duration-100 ease-linear bg-gradient-to-r ${colors.progress}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
