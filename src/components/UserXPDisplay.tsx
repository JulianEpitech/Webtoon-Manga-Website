'use client';

import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';

interface XPData {
  totalXP: number;
  level: number;
  title: string;
  xpForCurrentLevel: number;
  xpForNextLevel: number | null;
  // New fields for level-based progress (resets to 0 on level up)
  currentLevelXP: number;
  xpNeededForLevel: number;
  xpProgress: number;
  chaptersReadCount: number;
  activeTimeMinutes: number;
  // Active time tracking for 30-min XP
  accumulatedActiveSeconds: number;
  activeTimeProgress: number;
  secondsUntilNextXP: number;
  activeTimeXPReward: number;
}

// Helper: Format seconds to MM:SS
function formatSecondsToTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface UserXPDisplayProps {
  compact?: boolean;
  showDetails?: boolean;
}

export default function UserXPDisplay({ compact = false, showDetails = false }: UserXPDisplayProps) {
  const { user } = useAuth();
  const [xpData, setXpData] = useState<XPData | null>(null);
  const [loading, setLoading] = useState(true);
  const [prevXP, setPrevXP] = useState<number | null>(null);
  const [xpDiff, setXpDiff] = useState<number | null>(null);
  const [showXpGain, setShowXpGain] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const prevXPRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchXP = async () => {
      try {
        const response = await fetch('/api/xp');
        if (response.ok) {
          const data = await response.json();

          // Detect XP gain for animation
          if (prevXPRef.current !== null && data.totalXP > prevXPRef.current) {
            const diff = data.totalXP - prevXPRef.current;
            setXpDiff(diff);
            setShowXpGain(true);
            setTimeout(() => setShowXpGain(false), 2000);
          }

          prevXPRef.current = data.totalXP;
          setXpData(data);
        }
      } catch (error) {
        console.error('Error fetching XP:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchXP();

    // Refresh XP data every 30 seconds
    const interval = setInterval(fetchXP, 30000);
    return () => clearInterval(interval);
  }, [user]);

  if (!user || loading) return null;
  if (!xpData) return null;

  // Compact version for header
  if (compact) {
    return (
      <div
        className="relative group"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* XP Gain Animation */}
        {showXpGain && xpDiff && (
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-emerald-400 font-bold text-sm animate-[float_2s_ease-out_forwards] pointer-events-none">
            +{xpDiff} XP
          </div>
        )}

        <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-[#3A80A3]/20 to-[#2d6a8a]/20 rounded-lg border border-[#3A80A3]/30 hover:border-[#3A80A3]/60 transition-all duration-300 cursor-pointer hover:shadow-lg hover:shadow-[#3A80A3]/20">
          {/* Level Badge with Glow */}
          <div className="relative">
            <div className="flex items-center justify-center w-7 h-7 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] rounded-full text-white text-xs font-bold shadow-lg shadow-[#3A80A3]/30 group-hover:scale-110 transition-transform duration-300">
              {xpData.level}
            </div>
            {/* Level Glow */}
            <div className="absolute inset-0 bg-[#3A80A3] rounded-full opacity-0 group-hover:opacity-30 blur-md transition-opacity duration-300" />
          </div>

          <div className="hidden sm:flex flex-col">
            <p className="text-xs text-white font-semibold leading-tight">
              {xpData.currentLevelXP.toLocaleString()}<span className="text-gray-400">/{xpData.xpNeededForLevel.toLocaleString()}</span> XP
            </p>
            <p className="text-[10px] text-gray-400 leading-tight">{xpData.title}</p>
          </div>

          {/* Mini Progress Bar */}
          <div className="hidden lg:block w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#3A80A3] to-[#4a9bc4] rounded-full transition-all duration-500"
              style={{ width: `${xpData.xpProgress}%` }}
            />
          </div>
        </div>

        {/* Hover Tooltip */}
        {isHovered && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 z-50 animate-[fadeInUp_0.2s_ease-out]">
            <div className="bg-black/95 backdrop-blur-xl border border-white/10 rounded-xl p-3 min-w-[180px] shadow-xl">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] rounded-lg flex items-center justify-center text-white font-bold">
                  {xpData.level}
                </div>
                <div>
                  <p className="text-white font-medium text-sm">{xpData.title}</p>
                  <p className="text-gray-500 text-xs">Niveau {xpData.level}</p>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Progression</span>
                  <span className="text-white font-mono">{xpData.currentLevelXP.toLocaleString()} / {xpData.xpNeededForLevel.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">XP Total</span>
                  <span className="text-gray-500 font-mono">{xpData.totalXP.toLocaleString()}</span>
                </div>
                {xpData.xpNeededForLevel > 0 && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Prochain niveau</span>
                    <span className="text-[#4a9bc4] font-mono">{(xpData.xpNeededForLevel - xpData.currentLevelXP).toLocaleString()}</span>
                  </div>
                )}
              </div>
              <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#3A80A3] to-[#4a9bc4] rounded-full"
                  style={{ width: `${xpData.xpProgress}%` }}
                />
              </div>
              {/* Arrow */}
              <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-black/95 border-l border-t border-white/10 rotate-45" />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full version for profile
  return (
    <div className="relative bg-gradient-to-br from-black via-gray-900 to-black rounded-2xl border border-white/10 overflow-hidden group">
      {/* Animated Background Glow */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#3A80A3]/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-[#4a9bc4]/10 rounded-full blur-2xl" />
      </div>

      {/* Header */}
      <div className="relative bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] px-6 py-5 overflow-hidden">
        {/* Animated particles in header */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-3 right-10 w-1 h-1 bg-white/40 rounded-full animate-ping" />
          <div className="absolute top-8 right-20 w-1.5 h-1.5 bg-white/20 rounded-full animate-ping" style={{ animationDelay: '0.5s' }} />
          <div className="absolute bottom-4 right-16 w-1 h-1 bg-white/30 rounded-full animate-ping" style={{ animationDelay: '1s' }} />
        </div>

        <div className="relative flex items-center gap-4">
          {/* Level Badge with Ring */}
          <div className="relative">
            <div className="flex items-center justify-center w-18 h-18 bg-white/20 rounded-full border-3 border-white/50 backdrop-blur-sm group-hover:scale-105 transition-transform duration-300">
              <span className="text-4xl font-black text-white drop-shadow-lg">{xpData.level}</span>
            </div>
            {/* Rotating Ring */}
            <svg className="absolute inset-[-4px] w-[calc(100%+8px)] h-[calc(100%+8px)] animate-spin" style={{ animationDuration: '10s' }}>
              <circle
                cx="50%"
                cy="50%"
                r="48%"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="2"
                strokeDasharray="10 5"
              />
            </svg>
          </div>

          <div>
            <h3 className="text-2xl font-bold text-white">{xpData.title}</h3>
            <p className="text-white/70 text-sm flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Niveau {xpData.level}
            </p>
          </div>
        </div>
      </div>

      {/* XP Progress */}
      <div className="relative px-6 py-5 border-b border-white/5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-gray-400 text-sm flex items-center gap-2">
            <svg className="w-4 h-4 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Progression niveau {xpData.level}
          </span>
          <span className="text-white font-mono text-sm font-semibold">
            {xpData.currentLevelXP.toLocaleString()} XP
            {xpData.xpNeededForLevel > 0 && (
              <span className="text-gray-500 font-normal"> / {xpData.xpNeededForLevel.toLocaleString()}</span>
            )}
          </span>
        </div>

        {/* Enhanced Progress Bar */}
        <div className="relative h-4 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#3A80A3] via-[#4a9bc4] to-[#3A80A3] rounded-full transition-all duration-700 ease-out relative"
            style={{
              width: `${Math.min(xpData.xpProgress, 100)}%`,
              backgroundSize: '200% 100%',
              animation: 'shimmer 3s linear infinite'
            }}
          >
            {/* Shine Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer_2s_ease-in-out_infinite]" />
          </div>

          {/* Progress Percentage Badge */}
          <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-white/80">
            {Math.round(xpData.xpProgress)}%
          </div>
        </div>

        {xpData.xpNeededForLevel > 0 && (
          <p className="text-gray-500 text-xs mt-3 flex items-center gap-1">
            <svg className="w-3.5 h-3.5 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
            Encore <span className="text-[#4a9bc4] font-semibold mx-1">{(xpData.xpNeededForLevel - xpData.currentLevelXP).toLocaleString()}</span> XP pour le niveau {xpData.level + 1}
            <span className="text-gray-600 ml-2">(Total: {xpData.totalXP.toLocaleString()} XP)</span>
          </p>
        )}
      </div>

      {/* Stats */}
      {showDetails && (
        <div className="relative px-6 py-5 space-y-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            {/* Chapters Read */}
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-xl p-4 text-center border border-white/5 hover:border-[#3A80A3]/30 transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/10 group/stat">
              <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-[#3A80A3]/30 to-[#3A80A3]/10 rounded-xl mx-auto mb-3 group-hover/stat:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <p className="text-3xl font-black text-white mb-1">{xpData.chaptersReadCount}</p>
              <p className="text-gray-400 text-xs font-medium">Chapitres lus</p>
            </div>

            {/* Total Active Time */}
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-xl p-4 text-center border border-white/5 hover:border-[#3A80A3]/30 transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/10 group/stat">
              <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-[#3A80A3]/30 to-[#3A80A3]/10 rounded-xl mx-auto mb-3 group-hover/stat:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              {(() => {
                const totalMinutes = xpData.activeTimeMinutes + Math.floor((xpData.accumulatedActiveSeconds || 0) / 60);
                const hours = Math.floor(totalMinutes / 60);
                const mins = totalMinutes % 60;
                return (
                  <p className="text-3xl font-black text-white mb-1">
                    {hours}<span className="text-lg text-gray-400">h</span> {mins}<span className="text-lg text-gray-400">m</span>
                  </p>
                );
              })()}
              <p className="text-gray-400 text-xs font-medium">Temps en ligne total</p>
            </div>
          </div>

          {/* Active Time XP Progress */}
          <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 rounded-xl p-4 border border-emerald-500/20">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">Prochain bonus temps</p>
                  <p className="text-emerald-400 text-xs">+{xpData.activeTimeXPReward || 50} XP dans 30 min d&apos;activité</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-white font-mono text-lg font-bold">
                  {formatSecondsToTime(Math.floor(xpData.accumulatedActiveSeconds || 0))}
                </p>
                <p className="text-gray-500 text-xs">/ 30:00</p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="relative h-3 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${xpData.activeTimeProgress || 0}%` }}
              />
            </div>
            <p className="text-gray-500 text-xs mt-2 text-center">
              Restez actif sur le site pour gagner {xpData.activeTimeXPReward || 50} XP toutes les 30 minutes
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
