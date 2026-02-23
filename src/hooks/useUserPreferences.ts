'use client';

import { useState, useEffect, useCallback } from 'react';

export interface UserPreferences {
  xpNotificationsEnabled: boolean;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  xpNotificationsEnabled: true,
};

const STORAGE_KEY = 'rimu-user-preferences';

export function useUserPreferences() {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setPreferences({ ...DEFAULT_PREFERENCES, ...parsed });
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
    setIsLoaded(true);
  }, []);

  // Save preferences to localStorage
  const updatePreferences = useCallback((updates: Partial<UserPreferences>) => {
    setPreferences(prev => {
      const newPrefs = { ...prev, ...updates };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newPrefs));
      } catch (error) {
        console.error('Error saving preferences:', error);
      }
      return newPrefs;
    });
  }, []);

  // Toggle XP notifications
  const toggleXPNotifications = useCallback(() => {
    updatePreferences({ xpNotificationsEnabled: !preferences.xpNotificationsEnabled });
  }, [preferences.xpNotificationsEnabled, updatePreferences]);

  return {
    preferences,
    isLoaded,
    updatePreferences,
    toggleXPNotifications,
  };
}
