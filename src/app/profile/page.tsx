'use client';

import { useAuth } from '@/context/AuthContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import UserXPDisplay from '@/components/UserXPDisplay';
import { Manga } from '@/types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faBookOpen, faTrophy, faCrown, faGem, faDragon, faStar, faFire,
  faHeart, faComment, faClock, faCalendar, faUserNinja, faGhost,
  faMedal, faBolt, faFeather, faPalette, faScroll, faCompass,
  faBook, faBookmark, faUsers, faEye, faLightbulb, faRocket,
  faFlask, faMoon, faSun, faWater, faWind, faMountain, faSkull,
  faShield, faShieldHalved, faMask, faInfinity, faWandSparkles, faCheck,
  faCertificate, faAward, faRing, faHatWizard, faWandMagicSparkles,
  faBrain, faHandFist, faComments, faPenToSquare, faMicrophone,
  faHeartCirclePlus, faHeartCircleCheck, faBoxArchive, faBuildingColumns,
  faFireFlameCurved, faDiamond, faPersonRunning, faMeteor, faBullhorn,
  faSeedling, faCoins, faSackDollar, faStopwatch, faHourglassHalf,
  faHourglassEnd, faLandmark, faCircle, faLayerGroup, faGraduationCap
} from '@fortawesome/free-solid-svg-icons';

// Map icon names to FontAwesome icons
const iconMap: Record<string, IconDefinition> = {
  'book-open': faBookOpen,
  'trophy': faTrophy,
  'crown': faCrown,
  'gem': faGem,
  'dragon': faDragon,
  'star': faStar,
  'fire': faFire,
  'heart': faHeart,
  'comment': faComment,
  'clock': faClock,
  'calendar': faCalendar,
  'user-ninja': faUserNinja,
  'ghost': faGhost,
  'medal': faMedal,
  'bolt': faBolt,
  'feather': faFeather,
  'palette': faPalette,
  'scroll': faScroll,
  'compass': faCompass,
  'book': faBook,
  'bookmark': faBookmark,
  'users': faUsers,
  'eye': faEye,
  'lightbulb': faLightbulb,
  'rocket': faRocket,
  'flask': faFlask,
  'moon': faMoon,
  'sun': faSun,
  'water': faWater,
  'wind': faWind,
  'mountain': faMountain,
  'skull': faSkull,
  'shield': faShield,
  'shield-halved': faShieldHalved,
  'mask': faMask,
  'infinity': faInfinity,
  'wand-sparkles': faWandSparkles,
  'check': faCheck,
  'certificate': faCertificate,
  'award': faAward,
  'ring': faRing,
  'hat-wizard': faHatWizard,
  'wand-magic-sparkles': faWandMagicSparkles,
  'brain': faBrain,
  'hand-fist': faHandFist,
  'comments': faComments,
  'pen-to-square': faPenToSquare,
  'microphone': faMicrophone,
  'heart-circle-plus': faHeartCirclePlus,
  'heart-circle-check': faHeartCircleCheck,
  'box-archive': faBoxArchive,
  'building-columns': faBuildingColumns,
  'fire-flame-curved': faFireFlameCurved,
  'diamond': faDiamond,
  'person-running': faPersonRunning,
  'meteor': faMeteor,
  'bullhorn': faBullhorn,
  'seedling': faSeedling,
  'coins': faCoins,
  'sack-dollar': faSackDollar,
  'stopwatch': faStopwatch,
  'hourglass-half': faHourglassHalf,
  'hourglass-end': faHourglassEnd,
  'landmark': faLandmark,
  'circle': faCircle,
  'layer-group': faLayerGroup,
  'graduation-cap': faGraduationCap,
  'books': faBook, // fallback - books icon doesn't exist in free version
  'sword': faShieldHalved, // fallback - sword icon doesn't exist in free version
  'folder-heart': faHeart, // fallback
};

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: string;
  earned: boolean;
  progress?: number;
  condition?: {
    type: string;
    value: string;
  };
}

interface ReadingHistory {
  mangaSlug: string;
  mangaTitle: string;
  mangaCover: string;
  chapterNumber: number;
  readAt: string;
}

interface UserStats {
  chaptersRead: number;
  totalReadingTime: number;
  uniqueMangasRead: number;
  averageChaptersPerDay: number;
  longestStreak: number;
  currentStreak: number;
}

type TabType = 'overview' | 'badges' | 'history' | 'favorites' | 'appearance' | 'settings';
type FavoritesView = 'grid' | 'list';
type FavoritesFilter = 'all' | 'ongoing' | 'completed' | 'manga' | 'webtoon';
type FavoritesSort = 'recent' | 'title' | 'chapters';

interface ProfileBanner {
  id: string;
  name: string;
  imageUrl: string;
  requiredLevel: number;
  isDefault: boolean;
  isUnlocked: boolean;
  isSelected: boolean;
}

interface ProfileAvatar {
  id: string;
  name: string;
  imageUrl: string;
  requiredLevel: number;
  isDefault: boolean;
  isUnlocked: boolean;
  isSelected: boolean;
}

// Rarity glow classes for badge cards
const rarityGlowClasses: Record<string, string> = {
  common: '',
  uncommon: 'hover:shadow-[0_0_20px_rgba(34,197,94,0.3)]',
  rare: 'hover:shadow-[0_0_25px_rgba(59,130,246,0.4)]',
  epic: 'hover:shadow-[0_0_30px_rgba(168,85,247,0.5)]',
  legendary: 'hover:shadow-[0_0_35px_rgba(245,158,11,0.6)] animate-pulse-subtle',
  mythic: 'hover:shadow-[0_0_40px_rgba(239,68,68,0.7)] animate-pulse-glow',
};

// Rarity labels in French
const rarityLabels: Record<string, string> = {
  common: 'Commun',
  uncommon: 'Peu commun',
  rare: 'Rare',
  epic: 'Épique',
  legendary: 'Légendaire',
  mythic: 'Mythique',
};

// Badge category labels with FontAwesome icons
const categoryLabels: Record<string, { label: string; icon: IconDefinition }> = {
  chapters_read: { label: 'Lecture', icon: faBook },
  level: { label: 'Niveau', icon: faStar },
  total_xp: { label: 'XP', icon: faGem },
  active_time: { label: 'Temps', icon: faClock },
  comments: { label: 'Commentaires', icon: faComment },
  favorites: { label: 'Favoris', icon: faHeart },
  special: { label: 'Spécial', icon: faWandSparkles },
};

type BadgeCategory = 'all' | 'chapters_read' | 'level' | 'total_xp' | 'active_time' | 'comments' | 'favorites' | 'special';

export default function ProfilePage() {
  const { user, logout, loading: authLoading, refreshUser } = useAuth();
  const { favorites, loading: favoritesLoading } = useFavorites();
  const { preferences, toggleXPNotifications } = useUserPreferences();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [stats, setStats] = useState<UserStats | null>(null);
  const [badges, setBadges] = useState<{ earned: Badge[]; available: Badge[]; rarityColors: Record<string, string> } | null>(null);
  const [history, setHistory] = useState<ReadingHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [showShareNotification, setShowShareNotification] = useState(false);
  const [customization, setCustomization] = useState<{
    banners: ProfileBanner[];
    avatars: ProfileAvatar[];
    userLevel: number;
    customBanner: string | null;
    customAvatar: string | null;
    canUploadCustom: boolean;
  } | null>(null);
  const [customizationTab, setCustomizationTab] = useState<'banners' | 'avatars'>('banners');
  const [uploadingCustom, setUploadingCustom] = useState(false);
  const [favoritesView, setFavoritesView] = useState<FavoritesView>('grid');
  const [favoritesFilter, setFavoritesFilter] = useState<FavoritesFilter>('all');
  const [favoritesSort, setFavoritesSort] = useState<FavoritesSort>('recent');
  const [badgeCategory, setBadgeCategory] = useState<BadgeCategory>('all');
  const [showEarnedBadges, setShowEarnedBadges] = useState(true);

  const handleShareProfile = async () => {
    if (!user) return;
    const profileUrl = `${window.location.origin}/profile/${user.username}`;
    try {
      await navigator.clipboard.writeText(profileUrl);
      setShowShareNotification(true);
      setTimeout(() => setShowShareNotification(false), 3000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = profileUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setShowShareNotification(true);
      setTimeout(() => setShowShareNotification(false), 3000);
    }
  };

  useEffect(() => {
    if (!user && !authLoading) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    fetch('/api/manga')
      .then(res => res.json())
      .then(data => setMangas(data.mangas || []))
      .catch(() => setMangas([]));
  }, []);

  useEffect(() => {
    if (user) {
      fetchUserStats();
      fetchCustomization();
    }
  }, [user]);

  const fetchCustomization = async () => {
    try {
      const res = await fetch('/api/user/customization');
      if (res.ok) {
        const data = await res.json();
        setCustomization({
          banners: data.banners,
          avatars: data.avatars,
          userLevel: data.userLevel,
          customBanner: data.customBanner,
          customAvatar: data.customAvatar,
          canUploadCustom: data.canUploadCustom
        });
      }
    } catch (error) {
      console.error('Error fetching customization:', error);
    }
  };

  const handleCustomUpload = async (type: 'banner' | 'avatar', file: File) => {
    setUploadingCustom(true);
    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('file', file);

      const res = await fetch('/api/user/customization', {
        method: 'PUT',
        body: formData
      });

      if (res.ok) {
        await fetchCustomization();
        await refreshUser();
      } else {
        const error = await res.json();
        alert(error.error || 'Erreur lors de l\'upload');
      }
    } catch (error) {
      console.error('Error uploading custom image:', error);
      alert('Erreur lors de l\'upload');
    } finally {
      setUploadingCustom(false);
    }
  };

  const handleRemoveCustom = async (type: 'banner' | 'avatar') => {
    try {
      const res = await fetch(`/api/user/customization?type=${type}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchCustomization();
        await refreshUser();
      }
    } catch (error) {
      console.error('Error removing custom image:', error);
    }
  };

  const handleSelectCustomization = async (type: 'banner' | 'avatar', itemId: string | null) => {
    try {
      const res = await fetch('/api/user/customization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, itemId })
      });
      if (res.ok) {
        await fetchCustomization();
        await refreshUser();
      }
    } catch (error) {
      console.error('Error selecting customization:', error);
    }
  };

  const fetchUserStats = async () => {
    try {
      const response = await fetch('/api/user/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data.stats);
        setBadges(data.badges);
        setHistory(data.history);
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const favoritedMangas = mangas
    .filter(manga => favorites.includes(manga.slug))
    .filter(manga => {
      if (favoritesFilter === 'all') return true;
      if (favoritesFilter === 'ongoing') return manga.status === 'ongoing';
      if (favoritesFilter === 'completed') return manga.status === 'completed';
      if (favoritesFilter === 'manga') return manga.type === 'manga';
      if (favoritesFilter === 'webtoon') return manga.type === 'webtoon';
      return true;
    })
    .sort((a, b) => {
      if (favoritesSort === 'title') return a.title.localeCompare(b.title);
      if (favoritesSort === 'chapters') return ((b.chapters || []).length) - ((a.chapters || []).length);
      // Default: recent (by updatedAt)
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    return date.toLocaleDateString('fr-FR');
  };

  const tabs = [
    { id: 'overview', label: 'Aperçu', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /> },
    { id: 'badges', label: 'Badges', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /> },
    { id: 'history', label: 'Historique', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /> },
    { id: 'favorites', label: 'Favoris', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /> },
    { id: 'appearance', label: 'Apparence', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /> },
    { id: 'settings', label: 'Paramètres', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /> }
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Share Notification Toast */}
      {showShareNotification && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top-2 fade-in duration-300">
          <div className="bg-green-500/90 backdrop-blur-sm text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="font-medium">Lien copié dans le presse-papiers !</span>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="relative bg-gradient-to-b from-[#3A80A3]/20 via-[#0a0a0a] to-[#0a0a0a] pt-8 pb-24">
        {/* Banner Background */}
        {(customization?.customBanner || customization?.banners.find(b => b.isSelected)?.imageUrl) && (
          <div className="absolute inset-0 overflow-hidden">
            <Image
              src={customization.customBanner || customization.banners.find(b => b.isSelected)!.imageUrl}
              alt="Profile Banner"
              fill
              className="object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0a0a]/80 to-[#0a0a0a]" />
          </div>
        )}
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5"></div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="flex flex-col md:flex-row items-start md:items-end gap-6">
            {/* Avatar */}
            <div className="relative">
              {(customization?.customAvatar || customization?.avatars.find(a => a.isSelected)?.imageUrl) ? (
                <div className="w-32 h-32 rounded-2xl overflow-hidden shadow-2xl shadow-[#3A80A3]/30 border-4 border-[#0a0a0a]">
                  <Image
                    src={customization.customAvatar || customization.avatars.find(a => a.isSelected)!.imageUrl}
                    alt="Avatar"
                    width={128}
                    height={128}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] flex items-center justify-center shadow-2xl shadow-[#3A80A3]/30 border-4 border-[#0a0a0a]">
                  <span className="text-5xl font-black text-white">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              {stats && stats.currentStreak > 0 && (
                <div className="absolute -bottom-2 -right-2 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                  </svg>
                  {stats.currentStreak}
                </div>
              )}
            </div>

            {/* User Info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl md:text-4xl font-black text-white">{user.username}</h1>
                {user.role === 'admin' && (
                  <span className="px-3 py-1 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold rounded-full">
                    ADMIN
                  </span>
                )}
              </div>
              <p className="text-gray-400 mb-3">{user.email}</p>

              {/* Share Profile Button */}
              <button
                onClick={handleShareProfile}
                className="mb-4 inline-flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] hover:bg-[#2a2a2a] border border-[#3A80A3]/30 hover:border-[#3A80A3] text-white text-sm font-medium rounded-lg transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                Partager mon profil
              </button>

              {/* Quick Stats */}
              {stats && (
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-sm">
                    <svg className="w-4 h-4 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    <span className="text-white font-semibold">{stats.chaptersRead}</span>
                    <span className="text-gray-500">chapitres</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <svg className="w-4 h-4 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-white font-semibold">{formatTime(stats.totalReadingTime)}</span>
                    <span className="text-gray-500">de lecture</span>
                  </div>
                  {badges && (
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-[#4a9bc4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                      </svg>
                      <span className="text-white font-semibold">{badges.earned.length}</span>
                      <span className="text-gray-500">badges</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="sticky top-0 z-40 bg-[#0a0a0a]/95 backdrop-blur-lg border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto py-2 scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#3A80A3] text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {tab.icon}
                </svg>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3] mx-auto mb-4"></div>
              <p className="text-gray-400">Chargement des données...</p>
            </div>
          </div>
        )}

        {/* Overview Tab */}
        {!loading && activeTab === 'overview' && (
          <div className="space-y-8">
            {/* XP Section */}
            <UserXPDisplay showDetails />

            {/* Level System & Ranking Links */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/levels-system"
                className="flex items-center gap-2 text-[#3A80A3] hover:text-[#4a9bc4] text-sm transition-colors group"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Comment fonctionne le systeme de niveau ?</span>
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
              <Link
                href="/ranking"
                className="flex items-center gap-2 px-4 py-2 bg-[#3A80A3]/10 hover:bg-[#3A80A3]/20 border border-[#3A80A3]/30 rounded-lg text-[#3A80A3] hover:text-[#4a9bc4] text-sm font-medium transition-all group"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                <span>Classement</span>
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            {/* Stats Grid */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] rounded-xl p-4 border border-white/5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">{stats.uniqueMangasRead}</p>
                      <p className="text-xs text-gray-500">Mangas lus</p>
                    </div>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] rounded-xl p-4 border border-white/5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">{stats.averageChaptersPerDay}</p>
                      <p className="text-xs text-gray-500">Ch./jour</p>
                    </div>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] rounded-xl p-4 border border-white/5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-orange-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">{stats.currentStreak}</p>
                      <p className="text-xs text-gray-500">Streak actuel</p>
                    </div>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] rounded-xl p-4 border border-white/5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">{stats.longestStreak}</p>
                      <p className="text-xs text-gray-500">Meilleur streak</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Badges */}
            {badges && badges.earned.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white">Badges récents</h3>
                  <button
                    onClick={() => setActiveTab('badges')}
                    className="text-sm text-[#3A80A3] hover:text-[#4a9bc4] transition-colors"
                  >
                    Voir tous →
                  </button>
                </div>
                <div className="flex flex-wrap gap-3">
                  {badges.earned
                    .sort((a, b) => {
                      const rarityOrder = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
                      return rarityOrder.indexOf(b.rarity) - rarityOrder.indexOf(a.rarity);
                    })
                    .slice(0, 6)
                    .map((badge) => {
                      const rarityColor = badges.rarityColors[badge.rarity] || '#9ca3af';
                      const isMythic = badge.rarity === 'mythic';
                      const isLegendary = badge.rarity === 'legendary';

                      return (
                        <div
                          key={badge.id}
                          className={`group relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all duration-300 hover:scale-105 ${
                            isMythic ? 'animate-pulse-subtle' : ''
                          }`}
                          style={{
                            backgroundColor: `${rarityColor}15`,
                            borderColor: `${rarityColor}40`,
                            boxShadow: (isLegendary || isMythic) ? `0 0 15px ${rarityColor}20` : 'none'
                          }}
                        >
                          <span className="text-xl" style={{ color: rarityColor }}>
                            {iconMap[badge.icon] ? (
                              <FontAwesomeIcon icon={iconMap[badge.icon]} className="w-5 h-5" />
                            ) : (
                              <FontAwesomeIcon icon={faStar} className="w-5 h-5" />
                            )}
                          </span>
                          <div>
                            <span className="text-sm font-semibold text-white block">{badge.name}</span>
                            <span
                              className="text-[10px] font-bold uppercase tracking-wider"
                              style={{ color: rarityColor }}
                            >
                              {rarityLabels[badge.rarity]}
                            </span>
                          </div>
                          {(isLegendary || isMythic) && (
                            <span className="absolute -top-1 -right-1">
                              <FontAwesomeIcon icon={faWandSparkles} className="w-3 h-3 text-yellow-400" />
                            </span>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Recent History */}
            {history.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-4">Lecture récente</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {history.slice(0, 4).map((item, index) => (
                    <Link
                      key={index}
                      href={`/read/${item.mangaSlug}/${item.chapterNumber}`}
                      className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors"
                    >
                      <div className="relative w-12 h-16 rounded-lg overflow-hidden flex-shrink-0">
                        <Image
                          src={item.mangaCover}
                          alt={item.mangaTitle}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">{item.mangaTitle}</p>
                        <p className="text-gray-500 text-sm">Chapitre {item.chapterNumber}</p>
                        <p className="text-gray-600 text-xs">{formatDate(item.readAt)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Badges Tab */}
        {!loading && activeTab === 'badges' && badges && (
          <div className="space-y-6">
            {/* Stats Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-green-400">{badges.earned.length}</p>
                <p className="text-xs text-green-400/70">Obtenus</p>
              </div>
              <div className="bg-gradient-to-br from-gray-500/10 to-gray-600/5 border border-gray-500/20 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-gray-400">{badges.available.length}</p>
                <p className="text-xs text-gray-400/70">À débloquer</p>
              </div>
              <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-purple-400">
                  {badges.earned.filter(b => b.rarity === 'legendary' || b.rarity === 'mythic').length}
                </p>
                <p className="text-xs text-purple-400/70">Légendaires+</p>
              </div>
              <div className="bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/20 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-red-400">
                  {badges.earned.filter(b => b.rarity === 'mythic').length}
                </p>
                <p className="text-xs text-red-400/70">Mythiques</p>
              </div>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setBadgeCategory('all')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  badgeCategory === 'all'
                    ? 'bg-[#3A80A3] text-white'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                Tous
              </button>
              {Object.entries(categoryLabels).map(([key, { label, icon }]) => (
                <button
                  key={key}
                  onClick={() => setBadgeCategory(key as BadgeCategory)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 ${
                    badgeCategory === key
                      ? 'bg-[#3A80A3] text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  <FontAwesomeIcon icon={icon} className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Toggle Earned/Available */}
            <div className="flex gap-2 bg-white/5 p-1 rounded-xl w-fit">
              <button
                onClick={() => setShowEarnedBadges(true)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center ${
                  showEarnedBadges
                    ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <FontAwesomeIcon icon={faCheck} className="w-3 h-3 mr-1" /> Obtenus ({badges.earned.filter(b => badgeCategory === 'all' || b.condition?.type === badgeCategory).length})
              </button>
              <button
                onClick={() => setShowEarnedBadges(false)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center ${
                  !showEarnedBadges
                    ? 'bg-gray-500/20 text-gray-300 border border-gray-500/30'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <FontAwesomeIcon icon={faClock} className="w-3 h-3 mr-1" /> À débloquer ({badges.available.filter(b => badgeCategory === 'all' || b.condition?.type === badgeCategory).length})
              </button>
            </div>

            {/* Badge Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(showEarnedBadges ? badges.earned : badges.available)
                .filter(badge => badgeCategory === 'all' || badge.condition?.type === badgeCategory)
                .sort((a, b) => {
                  const rarityOrder = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
                  return rarityOrder.indexOf(b.rarity) - rarityOrder.indexOf(a.rarity);
                })
                .map((badge) => {
                  const rarityColor = badges.rarityColors[badge.rarity] || '#9ca3af';
                  const isMythic = badge.rarity === 'mythic';
                  const isLegendary = badge.rarity === 'legendary';
                  const isEpic = badge.rarity === 'epic';

                  return (
                    <div
                      key={badge.id}
                      className={`relative group rounded-2xl border overflow-hidden transition-all duration-300 ${
                        showEarnedBadges ? 'cursor-default' : 'opacity-60 hover:opacity-80'
                      } ${rarityGlowClasses[badge.rarity] || ''} ${
                        isMythic ? 'bg-gradient-to-br from-red-950/50 via-red-900/30 to-orange-950/50' :
                        isLegendary ? 'bg-gradient-to-br from-amber-950/50 via-yellow-900/30 to-orange-950/50' :
                        isEpic ? 'bg-gradient-to-br from-purple-950/50 via-violet-900/30 to-purple-950/50' :
                        'bg-gradient-to-br from-[#1a1a2e] to-[#151525]'
                      }`}
                      style={{ borderColor: `${rarityColor}30` }}
                    >
                      {/* Mythic animated border */}
                      {isMythic && showEarnedBadges && (
                        <div className="absolute inset-0 rounded-2xl animate-pulse" style={{ boxShadow: `inset 0 0 20px ${rarityColor}30` }} />
                      )}

                      {/* Rarity Tag */}
                      <div
                        className={`absolute top-0 right-0 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-bl-xl ${
                          isMythic ? 'animate-pulse' : ''
                        }`}
                        style={{
                          backgroundColor: rarityColor,
                          boxShadow: (isLegendary || isMythic) ? `0 0 15px ${rarityColor}60` : 'none'
                        }}
                      >
                        {rarityLabels[badge.rarity] || badge.rarity}
                      </div>

                      {/* Category Tag */}
                      {badge.condition?.type && categoryLabels[badge.condition.type] && (
                        <div className="absolute top-0 left-0 px-2 py-1 text-[10px] text-gray-400 bg-black/30 rounded-br-lg flex items-center gap-1">
                          <FontAwesomeIcon icon={categoryLabels[badge.condition.type].icon} className="w-3 h-3" />
                          {categoryLabels[badge.condition.type].label}
                        </div>
                      )}

                      <div className="p-5 pt-8">
                        <div className="flex items-start gap-4">
                          {/* Badge Icon */}
                          <div
                            className={`relative w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110 ${
                              showEarnedBadges ? '' : 'grayscale opacity-50'
                            } ${isMythic && showEarnedBadges ? 'animate-bounce' : ''}`}
                            style={{
                              backgroundColor: `${rarityColor}20`,
                              boxShadow: showEarnedBadges ? `0 0 20px ${rarityColor}30` : 'none'
                            }}
                          >
                            {iconMap[badge.icon] ? (
                              <FontAwesomeIcon
                                icon={iconMap[badge.icon]}
                                className="w-8 h-8"
                                style={{ color: showEarnedBadges ? rarityColor : undefined }}
                              />
                            ) : (
                              <FontAwesomeIcon icon={faStar} className="w-8 h-8" style={{ color: rarityColor }} />
                            )}
                            {/* Sparkle effect for legendary+ */}
                            {showEarnedBadges && (isLegendary || isMythic) && (
                              <div className="absolute -top-1 -right-1 animate-ping">
                                <FontAwesomeIcon icon={faWandSparkles} className="w-3 h-3 text-yellow-400" />
                              </div>
                            )}
                          </div>

                          {/* Badge Info */}
                          <div className="flex-1 min-w-0">
                            <h4
                              className={`font-bold text-lg truncate ${showEarnedBadges ? 'text-white' : 'text-gray-400'}`}
                              style={{ color: showEarnedBadges ? rarityColor : undefined }}
                            >
                              {badge.name}
                            </h4>
                            <p className="text-sm text-gray-400 mt-1 line-clamp-2">
                              {badge.description}
                            </p>

                            {/* Progress Bar for available badges */}
                            {!showEarnedBadges && badge.progress !== undefined && (
                              <div className="mt-3">
                                <div className="flex justify-between items-center text-xs mb-1">
                                  <span className="text-gray-500">Progression</span>
                                  <span style={{ color: rarityColor }}>{badge.progress}%</span>
                                </div>
                                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${badge.progress}%`,
                                      background: `linear-gradient(90deg, ${rarityColor}80, ${rarityColor})`
                                    }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* Earned checkmark */}
                            {showEarnedBadges && (
                              <div className="flex items-center gap-1 mt-2">
                                <FontAwesomeIcon icon={faCheck} className="w-3 h-3 text-green-400" />
                                <span className="text-xs text-green-400/70">Obtenu</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bottom glow for mythic */}
                      {isMythic && showEarnedBadges && (
                        <div
                          className="absolute bottom-0 left-0 right-0 h-1 animate-pulse"
                          style={{ background: `linear-gradient(90deg, transparent, ${rarityColor}, transparent)` }}
                        />
                      )}
                    </div>
                  );
                })}
            </div>

            {/* Empty State */}
            {(showEarnedBadges ? badges.earned : badges.available)
              .filter(badge => badgeCategory === 'all' || badge.condition?.type === badgeCategory).length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <FontAwesomeIcon icon={faTrophy} className="w-12 h-12 mb-4 text-gray-600" />
                <p className="text-lg font-medium">
                  {showEarnedBadges
                    ? 'Aucun badge obtenu dans cette catégorie'
                    : 'Tous les badges de cette catégorie sont débloqués !'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {!loading && activeTab === 'history' && (
          <div>
            <h3 className="text-xl font-bold text-white mb-4">Historique de lecture</h3>
            {history.length > 0 ? (
              <div className="space-y-3">
                {history.map((item, index) => (
                  <Link
                    key={index}
                    href={`/read/${item.mangaSlug}/${item.chapterNumber}`}
                    className="flex items-center gap-4 p-4 bg-white/5 rounded-xl hover:bg-white/10 transition-colors"
                  >
                    <div className="relative w-16 h-20 rounded-lg overflow-hidden flex-shrink-0">
                      <Image
                        src={item.mangaCover}
                        alt={item.mangaTitle}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold truncate">{item.mangaTitle}</p>
                      <p className="text-[#4a9bc4]">Chapitre {item.chapterNumber}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-500 text-sm">{formatDate(item.readAt)}</p>
                      <button className="text-xs text-[#3A80A3] hover:underline mt-1">
                        Continuer →
                      </button>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white/5 rounded-xl">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-gray-400">Aucun historique de lecture</p>
                <Link href="/" className="inline-block mt-4 text-[#3A80A3] hover:underline">
                  Commencer à lire →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Favorites Tab */}
        {!loading && activeTab === 'favorites' && (
          <div className="space-y-6">
            {/* Header with filters */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                  <span className="text-red-500">
                    <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    </svg>
                  </span>
                  Mes Favoris
                  <span className="text-lg font-normal text-gray-500">({favorites.length})</span>
                </h3>
                <p className="text-gray-500 text-sm mt-1">Votre collection personnelle de mangas</p>
              </div>

              {/* View Toggle */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFavoritesView('grid')}
                  className={`p-2 rounded-lg transition-all ${
                    favoritesView === 'grid'
                      ? 'bg-[#3A80A3] text-white'
                      : 'bg-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </button>
                <button
                  onClick={() => setFavoritesView('list')}
                  className={`p-2 rounded-lg transition-all ${
                    favoritesView === 'list'
                      ? 'bg-[#3A80A3] text-white'
                      : 'bg-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Filters & Sort */}
            <div className="flex flex-wrap items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/10">
              {/* Filter pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-gray-500 text-sm mr-1">Filtrer:</span>
                {[
                  { value: 'all', label: 'Tous' },
                  { value: 'ongoing', label: 'En cours' },
                  { value: 'completed', label: 'Terminé' },
                  { value: 'manga', label: 'Manga' },
                  { value: 'webtoon', label: 'Webtoon' },
                ].map((filter) => (
                  <button
                    key={filter.value}
                    onClick={() => setFavoritesFilter(filter.value as FavoritesFilter)}
                    className={`px-3 py-1.5 text-sm rounded-full transition-all ${
                      favoritesFilter === filter.value
                        ? 'bg-[#3A80A3] text-white'
                        : 'bg-white/10 text-gray-400 hover:text-white hover:bg-white/20'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              <div className="h-6 w-px bg-white/10 hidden sm:block" />

              {/* Sort */}
              <div className="flex items-center gap-2">
                <span className="text-gray-500 text-sm">Trier:</span>
                <select
                  value={favoritesSort}
                  onChange={(e) => setFavoritesSort(e.target.value as FavoritesSort)}
                  className="px-3 py-1.5 bg-white/10 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-[#3A80A3]"
                >
                  <option value="recent">Récent</option>
                  <option value="title">Titre A-Z</option>
                  <option value="chapters">Nb chapitres</option>
                </select>
              </div>
            </div>

            {/* Content */}
            {favoritesLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <div className="relative w-16 h-16 mx-auto mb-4">
                    <div className="absolute inset-0 border-4 border-[#3A80A3]/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-transparent border-t-[#3A80A3] rounded-full animate-spin"></div>
                  </div>
                  <p className="text-gray-400">Chargement de vos favoris...</p>
                </div>
              </div>
            ) : favorites.length === 0 ? (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 p-12">
                {/* Background decoration */}
                <div className="absolute inset-0 opacity-5">
                  <div className="absolute top-10 left-10 w-32 h-32 bg-red-500 rounded-full blur-3xl"></div>
                  <div className="absolute bottom-10 right-10 w-40 h-40 bg-[#3A80A3] rounded-full blur-3xl"></div>
                </div>

                <div className="relative text-center">
                  <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-red-500/20 to-pink-500/20 flex items-center justify-center">
                    <svg className="w-12 h-12 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </div>
                  <h4 className="text-2xl font-bold text-white mb-2">Votre liste est vide</h4>
                  <p className="text-gray-400 mb-6 max-w-md mx-auto">
                    Commencez a explorer notre catalogue et ajoutez vos mangas preferes en cliquant sur le coeur
                  </p>
                  <Link
                    href="/catalogue"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3A80A3] text-white font-semibold rounded-xl transition-all shadow-lg shadow-[#3A80A3]/20 hover:shadow-[#3A80A3]/40 hover:scale-105"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    Explorer le catalogue
                  </Link>
                </div>
              </div>
            ) : favoritedMangas.length === 0 ? (
              <div className="text-center py-12 bg-white/5 rounded-xl border border-white/10">
                <svg className="w-12 h-12 mx-auto mb-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <p className="text-gray-400">Aucun resultat pour ce filtre</p>
                <button
                  onClick={() => setFavoritesFilter('all')}
                  className="mt-3 text-[#3A80A3] hover:underline text-sm"
                >
                  Reinitialiser les filtres
                </button>
              </div>
            ) : favoritesView === 'grid' ? (
              /* Grid View */
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {favoritedMangas.map((manga) => {
                  const chapters = manga.chapters || [];
                  const latestChapter = chapters.length > 0
                    ? chapters.reduce((a, b) => a.number > b.number ? a : b)
                    : null;

                  return (
                    <Link
                      key={manga.slug}
                      href={`/manga/${manga.slug}`}
                      className="group relative bg-[#1a1a1a] rounded-xl overflow-hidden border border-white/5 hover:border-[#3A80A3]/50 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-[#3A80A3]/10"
                    >
                      {/* Cover */}
                      <div className="relative aspect-[3/4] overflow-hidden">
                        <Image
                          src={manga.cover}
                          alt={manga.title}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />

                        {/* Gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80" />

                        {/* Type badge */}
                        <div className="absolute top-2 left-2">
                          <span className={`px-2 py-0.5 text-xs font-bold rounded-md ${
                            manga.type === 'webtoon'
                              ? 'bg-purple-500/90 text-white'
                              : 'bg-[#3A80A3]/90 text-white'
                          }`}>
                            {manga.type === 'webtoon' ? 'Manhwa' : 'Manga'}
                          </span>
                        </div>

                        {/* Status badge */}
                        <div className="absolute top-2 right-2">
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-md ${
                            manga.status === 'ongoing'
                              ? 'bg-green-500/90 text-white'
                              : manga.status === 'completed'
                              ? 'bg-blue-500/90 text-white'
                              : 'bg-yellow-500/90 text-white'
                          }`}>
                            {manga.status === 'ongoing' ? 'En cours' : manga.status === 'completed' ? 'Fini' : 'Pause'}
                          </span>
                        </div>

                        {/* Heart icon overlay on hover */}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-12 h-12 rounded-full bg-red-500/20 backdrop-blur-sm flex items-center justify-center">
                            <svg className="w-6 h-6 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                            </svg>
                          </div>
                        </div>

                        {/* Info at bottom of cover */}
                        <div className="absolute bottom-0 left-0 right-0 p-3">
                          <h4 className="text-white font-bold text-sm line-clamp-2 mb-1 drop-shadow-lg">
                            {manga.title}
                          </h4>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-300">
                              {chapters.length} ch.
                            </span>
                            {latestChapter && (
                              <span className="text-[#4a9bc4]">
                                Ch. {latestChapter.number}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              /* List View */
              <div className="space-y-3">
                {favoritedMangas.map((manga) => {
                  const chapters = manga.chapters || [];
                  const latestChapter = chapters.length > 0
                    ? chapters.reduce((a, b) => a.number > b.number ? a : b)
                    : null;

                  return (
                    <Link
                      key={manga.slug}
                      href={`/manga/${manga.slug}`}
                      className="group flex items-center gap-4 p-4 bg-gradient-to-r from-[#1a1a1a] to-[#0f0f0f] rounded-xl border border-white/5 hover:border-[#3A80A3]/30 transition-all hover:shadow-lg hover:shadow-[#3A80A3]/5"
                    >
                      {/* Cover */}
                      <div className="relative w-16 h-22 sm:w-20 sm:h-28 rounded-lg overflow-hidden flex-shrink-0 ring-2 ring-white/10 group-hover:ring-[#3A80A3]/50 transition-all">
                        <Image
                          src={manga.cover}
                          alt={manga.title}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-white font-bold text-sm sm:text-base truncate group-hover:text-[#4a9bc4] transition-colors">
                              {manga.title}
                            </h4>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                                manga.type === 'webtoon'
                                  ? 'bg-purple-500/20 text-purple-400'
                                  : 'bg-[#3A80A3]/20 text-[#4a9bc4]'
                              }`}>
                                {manga.type === 'webtoon' ? 'Manhwa' : 'Manga'}
                              </span>
                              <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                                manga.status === 'ongoing'
                                  ? 'bg-green-500/20 text-green-400'
                                  : manga.status === 'completed'
                                  ? 'bg-blue-500/20 text-blue-400'
                                  : 'bg-yellow-500/20 text-yellow-400'
                              }`}>
                                {manga.status === 'ongoing' ? 'En cours' : manga.status === 'completed' ? 'Termine' : 'En pause'}
                              </span>
                            </div>
                          </div>

                          {/* Heart icon */}
                          <div className="flex-shrink-0">
                            <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                            </svg>
                          </div>
                        </div>

                        {/* Stats */}
                        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                            {chapters.length} chapitres
                          </span>
                          {latestChapter && (
                            <span className="flex items-center gap-1 text-[#4a9bc4]">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                              </svg>
                              Dernier: Ch. {latestChapter.number}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Arrow indicator */}
                      <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <svg className="w-5 h-5 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Stats footer */}
            {favorites.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-6 pt-6 border-t border-white/5">
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{favorites.length}</p>
                  <p className="text-xs text-gray-500">Favoris</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-[#3A80A3]">
                    {favoritedMangas.reduce((acc, m) => acc + (m.chapters?.length || 0), 0)}
                  </p>
                  <p className="text-xs text-gray-500">Chapitres disponibles</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-400">
                    {favoritedMangas.filter(m => m.status === 'ongoing').length}
                  </p>
                  <p className="text-xs text-gray-500">En cours</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Appearance Tab */}
        {!loading && activeTab === 'appearance' && (
          <div className="space-y-6">
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h3 className="text-xl font-bold text-white mb-2">Personnalisation</h3>
              <p className="text-gray-400 text-sm">Niveau {customization?.userLevel || 1}</p>
              {customization?.canUploadCustom && (
                <p className="text-green-400 text-sm mt-1 flex items-center gap-1">
                  <FontAwesomeIcon icon={faCheck} className="w-3 h-3" /> Upload personnalisé débloqué (Niveau 10+)
                </p>
              )}
            </div>

            {/* Sub-tabs */}
            <div className="flex gap-2">
              <button
                onClick={() => setCustomizationTab('banners')}
                className={`flex-1 py-3 rounded-lg font-medium transition-all ${
                  customizationTab === 'banners'
                    ? 'bg-[#3A80A3] text-white'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                Bannières
              </button>
              <button
                onClick={() => setCustomizationTab('avatars')}
                className={`flex-1 py-3 rounded-lg font-medium transition-all ${
                  customizationTab === 'avatars'
                    ? 'bg-[#3A80A3] text-white'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                Avatars
              </button>
            </div>

            {/* Custom Upload Section */}
            <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] rounded-xl p-4 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-bold">Image Personnalisée</h4>
                  <p className="text-gray-500 text-sm">
                    {customization?.canUploadCustom
                      ? 'Uploadez votre propre image'
                      : 'Débloqué au niveau 10'}
                  </p>
                </div>
              </div>

              {customization?.canUploadCustom ? (
                <div className="space-y-3">
                  {/* Current Custom Image */}
                  {(customizationTab === 'banners' ? customization.customBanner : customization.customAvatar) && (
                    <div className="relative rounded-lg overflow-hidden border-2 border-purple-500/50">
                      <div className={`relative ${customizationTab === 'banners' ? 'aspect-[3/1]' : 'aspect-square max-h-32'} bg-[#0a0a0a]`}>
                        <Image
                          src={(customizationTab === 'banners' ? customization.customBanner : customization.customAvatar)!}
                          alt="Custom"
                          fill
                          className="object-cover"
                        />
                        <div className="absolute top-2 right-2 flex gap-2">
                          <span className="px-2 py-1 rounded text-xs font-medium bg-purple-500 text-white">
                            Personnalisé
                          </span>
                          <button
                            onClick={() => handleRemoveCustom(customizationTab === 'banners' ? 'banner' : 'avatar')}
                            className="p-1 rounded bg-red-500/80 hover:bg-red-500 text-white transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Upload Button */}
                  <label className="flex items-center justify-center gap-2 px-4 py-3 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-lg cursor-pointer transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingCustom}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleCustomUpload(customizationTab === 'banners' ? 'banner' : 'avatar', file);
                        }
                      }}
                    />
                    {uploadingCustom ? (
                      <>
                        <div className="w-5 h-5 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin"></div>
                        <span className="text-purple-400 font-medium">Upload en cours...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        <span className="text-purple-400 font-medium">
                          {(customizationTab === 'banners' ? customization.customBanner : customization.customAvatar)
                            ? 'Changer l\'image'
                            : 'Uploader une image'}
                        </span>
                      </>
                    )}
                  </label>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <span className="text-gray-500 text-sm">Atteignez le niveau 10 pour uploader vos propres images</span>
                </div>
              )}
            </div>

            {/* Predefined Items Grid */}
            <div>
              <h4 className="text-white font-bold mb-3">Éléments prédéfinis</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {(customizationTab === 'banners' ? customization?.banners : customization?.avatars)?.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => item.isUnlocked && handleSelectCustomization(
                      customizationTab === 'banners' ? 'banner' : 'avatar',
                      item.isSelected ? null : item.id
                    )}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all ${
                      item.isSelected
                        ? 'border-[#3A80A3] ring-2 ring-[#3A80A3]/50'
                        : item.isUnlocked
                          ? 'border-white/10 hover:border-white/30 cursor-pointer'
                          : 'border-white/5 opacity-60'
                    }`}
                  >
                    {/* Image */}
                    <div className={`relative ${customizationTab === 'banners' ? 'aspect-[3/1]' : 'aspect-square'} bg-[#1a1a1a]`}>
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          className={`object-cover ${!item.isUnlocked ? 'blur-sm' : ''}`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a]">
                          <span className="text-gray-600">Pas d&apos;image</span>
                        </div>
                      )}

                      {/* Lock overlay */}
                      {!item.isUnlocked && (
                        <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                          <span className="text-xs text-gray-400">Niv. {item.requiredLevel}</span>
                        </div>
                      )}

                      {/* Selected checkmark */}
                      {item.isSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-[#3A80A3] rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Name */}
                    <div className="p-3 bg-[#1a1a1a]">
                      <p className="text-white font-medium text-sm truncate">{item.name}</p>
                      <p className="text-gray-500 text-xs flex items-center gap-1">
                        {item.isSelected ? (
                          <><FontAwesomeIcon icon={faCheck} className="w-3 h-3 text-green-400" /> Sélectionné</>
                        ) : item.isUnlocked ? (
                          'Disponible'
                        ) : (
                          `Niveau ${item.requiredLevel}`
                        )}
                      </p>
                    </div>
                  </div>
                ))}

                {/* Empty state */}
                {(customizationTab === 'banners' ? customization?.banners : customization?.avatars)?.length === 0 && (
                  <div className="col-span-full py-12 text-center text-gray-400">
                    <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p>Aucun {customizationTab === 'banners' ? 'bannière' : 'avatar'} disponible</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {!loading && activeTab === 'settings' && (
          <div className="max-w-2xl space-y-6">
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h3 className="text-lg font-bold text-white mb-4">Informations du compte</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Nom d&apos;utilisateur</label>
                  <input
                    type="text"
                    value={user.username}
                    disabled
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Email</label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h3 className="text-lg font-bold text-white mb-4">Préférences de lecture</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">Mode de lecture par défaut</p>
                    <p className="text-sm text-gray-500">Choisir entre défilement vertical ou page par page</p>
                  </div>
                  <select className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white">
                    <option value="auto">Automatique</option>
                    <option value="vertical">Vertical</option>
                    <option value="horizontal">Page par page</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h3 className="text-lg font-bold text-white mb-4">Notifications</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">Notifications XP</p>
                    <p className="text-sm text-gray-500">Afficher les pop-ups de gain d&apos;XP (chapitres, favoris, commentaires...)</p>
                  </div>
                  <button
                    onClick={toggleXPNotifications}
                    className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                      preferences.xpNotificationsEnabled
                        ? 'bg-[#3A80A3]'
                        : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`absolute left-1 top-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-300 ${
                        preferences.xpNotificationsEnabled
                          ? 'translate-x-6'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <button
                onClick={handleLogout}
                className="px-6 py-2.5 min-h-[44px] bg-red-500/20 hover:bg-red-500/30 active:bg-red-500/40 text-red-400 font-medium rounded-lg transition-colors border border-red-500/30"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
