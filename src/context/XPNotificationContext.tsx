'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface XPNotification {
  id: string;
  type: 'chapter' | 'time' | 'badge' | 'level-up' | 'favorite' | 'comment';
  xpGained?: number;
  message: string;
  subMessage?: string;
  icon?: 'book' | 'clock' | 'star' | 'trophy' | 'sparkles' | 'heart' | 'chat';
  level?: number;
  title?: string;
}

interface XPNotificationContextType {
  notifications: XPNotification[];
  showXPNotification: (notification: Omit<XPNotification, 'id'>) => void;
  dismissNotification: (id: string) => void;
}

const XPNotificationContext = createContext<XPNotificationContextType | null>(null);

// Helper to check if XP notifications are enabled
function areXPNotificationsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const stored = localStorage.getItem('rimu-user-preferences');
    if (stored) {
      const prefs = JSON.parse(stored);
      return prefs.xpNotificationsEnabled !== false;
    }
  } catch {
    // Ignore errors
  }
  return true;
}

export function useXPNotification() {
  const context = useContext(XPNotificationContext);
  if (!context) {
    throw new Error('useXPNotification must be used within XPNotificationProvider');
  }
  return context;
}

export function XPNotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<XPNotification[]>([]);

  const showXPNotification = useCallback((notification: Omit<XPNotification, 'id'>) => {
    // Check if notifications are enabled in user preferences
    if (!areXPNotificationsEnabled()) {
      return;
    }

    const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newNotification = { ...notification, id };

    setNotifications(prev => [...prev, newNotification]);

    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  return (
    <XPNotificationContext.Provider value={{ notifications, showXPNotification, dismissNotification }}>
      {children}
      <XPNotificationDisplay notifications={notifications} onDismiss={dismissNotification} />
    </XPNotificationContext.Provider>
  );
}

// Notification display component
function XPNotificationDisplay({
  notifications,
  onDismiss
}: {
  notifications: XPNotification[];
  onDismiss: (id: string) => void;
}) {
  if (notifications.length === 0) return null;

  const getIcon = (icon?: string, type?: string) => {
    const iconType = icon || type;
    switch (iconType) {
      case 'book':
      case 'chapter':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        );
      case 'clock':
      case 'time':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'star':
        return (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        );
      case 'trophy':
      case 'level-up':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
        );
      case 'badge':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
          </svg>
        );
      case 'heart':
      case 'favorite':
        return (
          <svg className="w-6 h-6" fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        );
      case 'chat':
      case 'comment':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        );
      default:
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
        );
    }
  };

  const getGradient = (type: string) => {
    switch (type) {
      case 'chapter':
        return 'from-[#3A80A3] to-[#2d6a8a]';
      case 'time':
        return 'from-emerald-500 to-emerald-700';
      case 'badge':
        return 'from-purple-500 to-purple-700';
      case 'level-up':
        return 'from-amber-500 to-orange-600';
      case 'favorite':
        return 'from-red-500 to-pink-600';
      case 'comment':
        return 'from-blue-500 to-indigo-600';
      default:
        return 'from-[#3A80A3] to-[#2d6a8a]';
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm">
      {notifications.map((notif, index) => (
        <div
          key={notif.id}
          className="animate-[slideUp_0.4s_ease-out]"
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <div className={`relative overflow-hidden bg-gradient-to-r ${getGradient(notif.type)} text-white rounded-2xl shadow-2xl shadow-black/40`}>
            {/* Sparkle effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute top-2 left-6 w-1 h-1 bg-white rounded-full animate-ping" />
              <div className="absolute top-5 right-10 w-1.5 h-1.5 bg-white/60 rounded-full animate-ping" style={{ animationDelay: '0.3s' }} />
              <div className="absolute bottom-4 left-10 w-1 h-1 bg-white/80 rounded-full animate-ping" style={{ animationDelay: '0.6s' }} />
            </div>

            <div className="relative p-4">
              <div className="flex items-center gap-4">
                {/* Icon */}
                <div className="relative shrink-0">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center animate-pulse">
                    {getIcon(notif.icon, notif.type)}
                  </div>
                  {notif.xpGained && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-yellow-900" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {notif.xpGained && (
                    <p className="text-2xl font-black">+{notif.xpGained} XP</p>
                  )}
                  <p className={`${notif.xpGained ? 'text-white/80 text-sm' : 'text-lg font-bold'}`}>
                    {notif.message}
                  </p>
                  {notif.subMessage && (
                    <p className="text-white/60 text-xs mt-0.5">{notif.subMessage}</p>
                  )}
                  <p className="text-white/40 text-[10px] mt-1 italic">Desactivable dans les parametres</p>
                </div>

                {/* Close button */}
                <button
                  onClick={() => onDismiss(notif.id)}
                  className="shrink-0 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Level Up Banner */}
              {notif.type === 'level-up' && notif.level && notif.title && (
                <div className="mt-3 pt-3 border-t border-white/20">
                  <div className="flex items-center gap-3 bg-white/10 rounded-xl p-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center text-lg font-black text-white shadow-lg">
                      {notif.level}
                    </div>
                    <div>
                      <p className="text-xs text-white/60 uppercase tracking-wider">Niveau supérieur !</p>
                      <p className="font-bold">{notif.title}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Animated bottom bar */}
            <div className="h-1 bg-white/20">
              <div className="h-full bg-white animate-[shrink_5s_linear_forwards]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
