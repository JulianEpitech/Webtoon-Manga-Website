'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import Cookies from 'js-cookie';

export type NotificationType = 'NEW_CHAPTER' | 'CHAPTER_NOW_FREE';

export interface Notification {
  id: string;
  type: NotificationType;
  mangaSlug: string;
  mangaTitle: string;
  mangaCover: string;
  chapterNumber: number;
  chapterTitle?: string;
  isPremium: boolean;
  patreonUrl?: string | null;
  read: boolean;
  createdAt: string;
}

export interface NewNotificationEvent {
  type?: NotificationType;
  mangaSlug: string;
  mangaTitle: string;
  mangaCover: string;
  chapterNumber: number;
  chapterTitle?: string;
  isPremium: boolean;
  patreonUrl?: string | null;
}

interface UseNotificationsOptions {
  pollInterval?: number; // in milliseconds
  onNewNotification?: (notification: NewNotificationEvent) => void;
}

const SHOWN_TOASTS_KEY = 'rimu-shown-notification-toasts';

// Get shown toast keys from localStorage
function getShownToastKeys(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const stored = localStorage.getItem(SHOWN_TOASTS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return new Set(parsed);
    }
  } catch {
    // Ignore parse errors
  }
  return new Set();
}

// Save shown toast key to localStorage
function addShownToastKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const shown = getShownToastKeys();
    shown.add(key);
    // Keep only last 100 entries to prevent localStorage bloat
    const arr = Array.from(shown).slice(-100);
    localStorage.setItem(SHOWN_TOASTS_KEY, JSON.stringify(arr));
  } catch {
    // Ignore storage errors
  }
}

// Generate unique key for a notification
function getNotificationKey(notif: NewNotificationEvent): string {
  return `${notif.mangaSlug}-${notif.chapterNumber}-${notif.type || 'NEW_CHAPTER'}`;
}

export function useNotifications(options: UseNotificationsOptions = {}) {
  const { pollInterval = 60000, onNewNotification } = options; // Default: 1 minute
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isPolling, setIsPolling] = useState(false);
  // Start checking from 24 hours ago to catch recent chapters
  const lastCheckRef = useRef<Date>(new Date(Date.now() - 24 * 60 * 60 * 1000));
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const shownToastsRef = useRef<Set<string>>(new Set());

  // Fetch notifications from API
  const fetchNotifications = useCallback(async (unreadOnly = false) => {
    try {
      const token = Cookies.get('auth-token');
      if (!token) {
        setLoading(false);
        return;
      }

      const url = unreadOnly
        ? '/api/notifications?unreadOnly=true'
        : '/api/notifications';

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Check for new notifications (polling)
  const checkNewNotifications = useCallback(async () => {
    try {
      const token = Cookies.get('auth-token');
      if (!token) return;

      // Initialize shown toasts from localStorage on first check
      if (shownToastsRef.current.size === 0) {
        shownToastsRef.current = getShownToastKeys();
      }

      const since = lastCheckRef.current.toISOString();
      const res = await fetch(`/api/notifications/check?since=${encodeURIComponent(since)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        lastCheckRef.current = new Date();

        // Update notifications list
        if (data.notifications) {
          setNotifications(data.notifications);
        }
        setUnreadCount(data.unreadCount || 0);

        // Trigger callback for new notifications (only if not already shown)
        if (data.newNotifications && data.newNotifications.length > 0 && onNewNotification) {
          data.newNotifications.forEach((notif: NewNotificationEvent) => {
            const key = getNotificationKey(notif);
            // Only show toast if not already shown
            if (!shownToastsRef.current.has(key)) {
              shownToastsRef.current.add(key);
              addShownToastKey(key);
              onNewNotification(notif);
            }
          });
        }
      }
    } catch (error) {
      console.error('Error checking notifications:', error);
    }
  }, [onNewNotification]);

  // Mark notification(s) as read
  const markAsRead = useCallback(async (notificationIds?: string[]) => {
    try {
      const token = Cookies.get('auth-token');
      if (!token) return false;

      const body = notificationIds
        ? { notificationIds }
        : { markAll: true };

      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.unreadCount || 0);

        // Update local state
        if (notificationIds) {
          setNotifications(prev =>
            prev.map(n =>
              notificationIds.includes(n.id) ? { ...n, read: true } : n
            )
          );
        } else {
          setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error marking as read:', error);
      return false;
    }
  }, []);

  // Delete notification(s)
  const deleteNotifications = useCallback(async (notificationIds?: string[]) => {
    try {
      const token = Cookies.get('auth-token');
      if (!token) return false;

      const body = notificationIds
        ? { notificationIds }
        : { deleteAll: true };

      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.unreadCount || 0);

        // Update local state
        if (notificationIds) {
          setNotifications(prev =>
            prev.filter(n => !notificationIds.includes(n.id))
          );
        } else {
          setNotifications([]);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting notifications:', error);
      return false;
    }
  }, []);

  // Start/Stop polling
  const startPolling = useCallback(() => {
    if (pollIntervalRef.current) return;

    setIsPolling(true);
    pollIntervalRef.current = setInterval(() => {
      checkNewNotifications();
    }, pollInterval);
  }, [checkNewNotifications, pollInterval]);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setIsPolling(false);
  }, []);

  // Load notifications on mount and start polling
  useEffect(() => {
    if (user) {
      // Check for new notifications immediately (also fetches existing ones)
      checkNewNotifications().finally(() => setLoading(false));
      startPolling();
    } else {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      stopPolling();
    }

    return () => {
      stopPolling();
    };
  }, [user, checkNewNotifications, startPolling, stopPolling]);

  // Handle visibility change (pause polling when tab is hidden)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopPolling();
      } else if (user) {
        // Check immediately when tab becomes visible
        checkNewNotifications();
        startPolling();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, checkNewNotifications, startPolling, stopPolling]);

  return {
    notifications,
    unreadCount,
    loading,
    isPolling,
    fetchNotifications,
    checkNewNotifications,
    markAsRead,
    deleteNotifications,
    startPolling,
    stopPolling,
  };
}
