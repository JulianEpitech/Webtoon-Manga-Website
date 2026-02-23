'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useXPNotification } from '@/context/XPNotificationContext';

const HEARTBEAT_INTERVAL = 60 * 1000; // 60 seconds
const INACTIVITY_TIMEOUT = 5 * 60 * 1000; // 5 minutes

export default function ActivityTracker() {
  const { user } = useAuth();
  const { showXPNotification } = useXPNotification();
  const lastActivityRef = useRef<number>(Date.now());
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isActiveRef = useRef<boolean>(true);
  const isVisibleRef = useRef<boolean>(true);

  // Send heartbeat to API
  const sendHeartbeat = useCallback(async () => {
    if (!user) return;

    // Don't send if tab is hidden or user is inactive
    if (!isVisibleRef.current || !isActiveRef.current) {
      return;
    }

    try {
      const response = await fetch('/api/xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'heartbeat' })
      });

      const data = await response.json();

      // Show notification if time XP was awarded
      if (response.ok && data.timeXPAwarded) {
        showXPNotification({
          type: 'time',
          xpGained: data.timeXPGained || 50,
          message: '30 minutes actives !',
          subMessage: 'Continuez à lire pour gagner plus d\'XP',
          icon: 'clock'
        });

        // Check for level up from time XP
        if (data.leveledUp) {
          setTimeout(() => {
            showXPNotification({
              type: 'level-up',
              message: 'Niveau supérieur !',
              level: data.level,
              title: data.title
            });
          }, 500);
        }
      }
    } catch (error) {
      console.error('Heartbeat error:', error);
    }
  }, [user, showXPNotification]);

  // Reset heartbeat session (when inactive or tab hidden)
  const resetHeartbeat = useCallback(async () => {
    if (!user) return;

    try {
      await fetch('/api/xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset-heartbeat' })
      });
    } catch (error) {
      console.error('Reset heartbeat error:', error);
    }
  }, [user]);

  // Handle user activity
  const handleActivity = useCallback(() => {
    lastActivityRef.current = Date.now();

    // If user was inactive, mark as active again
    if (!isActiveRef.current) {
      isActiveRef.current = true;
    }
  }, []);

  // Check for inactivity
  const checkInactivity = useCallback(() => {
    const timeSinceActivity = Date.now() - lastActivityRef.current;

    if (timeSinceActivity >= INACTIVITY_TIMEOUT && isActiveRef.current) {
      isActiveRef.current = false;
      resetHeartbeat();
    }
  }, [resetHeartbeat]);

  // Handle visibility change
  const handleVisibilityChange = useCallback(() => {
    const isVisible = document.visibilityState === 'visible';
    isVisibleRef.current = isVisible;

    if (!isVisible) {
      // Tab hidden - reset heartbeat
      resetHeartbeat();
    } else {
      // Tab visible again - update activity
      handleActivity();
    }
  }, [resetHeartbeat, handleActivity]);

  useEffect(() => {
    if (!user) return;

    // Start heartbeat interval
    heartbeatIntervalRef.current = setInterval(() => {
      checkInactivity();
      sendHeartbeat();
    }, HEARTBEAT_INTERVAL);

    // Send initial heartbeat
    sendHeartbeat();

    // Add event listeners for activity tracking
    const events = ['scroll', 'click', 'keypress', 'mousemove', 'touchstart'];
    events.forEach(event => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Add visibility change listener
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup
    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, sendHeartbeat, checkInactivity, handleActivity, handleVisibilityChange]);

  // This component doesn't render anything visible
  return null;
}
