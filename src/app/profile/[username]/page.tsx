'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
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
  faComments as faCommentsIcon, faArrowLeft, faChevronDown,
  faBrain, faHandFist, faComments, faPenToSquare, faMicrophone,
  faHeartCirclePlus, faHeartCircleCheck, faBoxArchive, faBuildingColumns,
  faFireFlameCurved, faDiamond, faPersonRunning, faMeteor, faBullhorn,
  faSeedling, faCoins, faSackDollar, faStopwatch, faHourglassHalf,
  faHourglassEnd, faLandmark, faCircle, faLayerGroup, faGraduationCap
} from '@fortawesome/free-solid-svg-icons';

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
  'books': faBook,
  'sword': faShieldHalved,
  'folder-heart': faHeart,
};

interface PublicProfile {
  user: {
    username: string;
    avatar: string | null;
    customAvatar: string | null;
    profileBanner: string | null;
    profileAvatar: string | null;
    createdAt: string;
  };
  stats: {
    totalXP: number;
    currentLevel: number;
    levelName: string;
    chaptersRead: number;
    comments: number;
    favorites: number;
    activeTimeMinutes: number;
  };
  badges: {
    id: string;
    name: string;
    description: string;
    icon: string;
    rarity: string;
  }[];
  favorites: {
    slug: string;
    title: string;
    cover: string;
    type: string;
  }[];
}

const rarityColors: Record<string, string> = {
  common: '#6b7280',
  uncommon: '#22c55e',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#f59e0b',
  mythic: '#ef4444',
};

const FAVORITES_PER_PAGE = 8;

export default function PublicProfilePage() {
  const params = useParams();
  const username = params?.username as string;

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleFavorites, setVisibleFavorites] = useState(FAVORITES_PER_PAGE);

  const formatTime = (minutes: number) => {
    if (minutes < 60) return { value: minutes, unit: 'min' };
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours < 24) {
      return { value: hours, unit: 'h', extra: mins > 0 ? `${mins}min` : undefined };
    }
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return { value: days, unit: 'j', extra: remainingHours > 0 ? `${remainingHours}h` : undefined };
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(`/api/user/${encodeURIComponent(username)}`);
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
        } else if (res.status === 404) {
          setError('Utilisateur introuvable');
        } else {
          setError('Erreur de chargement');
        }
      } catch {
        setError('Erreur de chargement');
      } finally {
        setLoading(false);
      }
    };
    if (username) fetchProfile();
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#3A80A3] border-t-transparent"></div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-[#111] rounded-full flex items-center justify-center mx-auto mb-6">
            <FontAwesomeIcon icon={faUserNinja} className="w-10 h-10 text-gray-600" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">{error}</h1>
          <p className="text-gray-500 mb-8">Ce profil n&apos;existe pas.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[#3A80A3] hover:text-[#4a9bc4] transition-colors"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="w-4 h-4" />
            Retour a l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  const timeData = formatTime(profile.stats.activeTimeMinutes);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header avec banner */}
      <div className="relative">
        {/* Banner */}
        <div className="h-32 relative overflow-hidden">
          {profile.user.profileBanner ? (
            <>
              <Image
                src={profile.user.profileBanner}
                alt=""
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-[#0a0a0a]" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#3A80A3]/30 to-[#0a0a0a]" />
          )}
        </div>

        {/* Profile card */}
        <div className="max-w-2xl mx-auto px-4 -mt-16 relative z-10">
          <div className="bg-[#0f0f0f] rounded-2xl p-5 border border-white/10">
            <div className="flex items-center gap-4">
              {/* Avatar */}
              <div className="relative">
                <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-[#0f0f0f] shadow-xl bg-[#1a1a1a]">
                  {(profile.user.customAvatar || profile.user.profileAvatar || profile.user.avatar) ? (
                    <Image
                      src={profile.user.customAvatar || profile.user.profileAvatar || profile.user.avatar!}
                      alt={profile.user.username}
                      width={80}
                      height={80}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] flex items-center justify-center">
                      <span className="text-2xl font-bold text-white">
                        {profile.user.username[0].toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                {/* Level badge */}
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-[#3A80A3] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Niv. {profile.stats.currentLevel}
                </div>
              </div>

              {/* Info */}
              <div>
                <h1 className="text-xl font-bold text-white">{profile.user.username}</h1>
                <p className="text-[#4a9bc4] text-sm font-medium">{profile.stats.levelName}</p>
                <p className="text-gray-500 text-xs mt-1">Membre depuis le {formatDate(profile.user.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-5 gap-2">
          <div className="bg-[#0f0f0f] rounded-xl p-3 border border-white/10 text-center">
            <p className="text-[#4a9bc4] text-xl font-bold">{profile.stats.totalXP.toLocaleString()}</p>
            <p className="text-gray-500 text-[10px] uppercase tracking-wide">XP Total</p>
          </div>
          <div className="bg-[#0f0f0f] rounded-xl p-3 border border-white/10 text-center">
            <p className="text-white text-xl font-bold">{profile.stats.chaptersRead}</p>
            <p className="text-gray-500 text-[10px] uppercase tracking-wide">Chapitres lus</p>
          </div>
          <div className="bg-[#0f0f0f] rounded-xl p-3 border border-white/10 text-center">
            <p className="text-white text-xl font-bold">{profile.stats.comments}</p>
            <p className="text-gray-500 text-[10px] uppercase tracking-wide">Commentaires</p>
          </div>
          <div className="bg-[#0f0f0f] rounded-xl p-3 border border-white/10 text-center">
            <p className="text-white text-xl font-bold">{profile.stats.favorites}</p>
            <p className="text-gray-500 text-[10px] uppercase tracking-wide">Favoris</p>
          </div>
          <div className="bg-[#0f0f0f] rounded-xl p-3 border border-[#3A80A3]/30 text-center">
            <p className="text-[#4a9bc4] text-xl font-bold">
              {timeData.value}<span className="text-base">{timeData.unit}</span>
              {timeData.extra && <span className="text-base ml-0.5">{timeData.extra}</span>}
            </p>
            <p className="text-gray-500 text-[10px] uppercase tracking-wide">Temps sur le site</p>
          </div>
        </div>

        {/* Badges */}
        {profile.badges.length > 0 && (
          <div className="bg-[#0f0f0f] rounded-xl p-4 border border-white/10">
            <h2 className="text-white font-semibold mb-3">Badges obtenus</h2>
            <div className="flex flex-wrap gap-2">
              {profile.badges.map((badge) => {
                const color = rarityColors[badge.rarity] || rarityColors.common;
                return (
                  <div
                    key={badge.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1a1a] rounded-lg border border-white/5"
                    title={badge.description}
                  >
                    <FontAwesomeIcon
                      icon={iconMap[badge.icon] || faStar}
                      className="w-3.5 h-3.5"
                      style={{ color }}
                    />
                    <span className="text-white text-sm">{badge.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Favoris */}
        {profile.favorites.length > 0 && (
          <div className="bg-[#0f0f0f] rounded-xl p-4 border border-white/10">
            <div className="flex items-center gap-2 mb-4">
              <FontAwesomeIcon icon={faHeart} className="w-4 h-4 text-red-500" />
              <h2 className="text-white font-semibold">Favoris ({profile.favorites.length})</h2>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {profile.favorites.slice(0, visibleFavorites).map((manga) => (
                <Link
                  key={manga.slug}
                  href={`/manga/${manga.slug}`}
                  className="group relative aspect-[3/4] rounded-lg overflow-hidden bg-[#1a1a1a]"
                >
                  <Image
                    src={manga.cover}
                    alt={manga.title}
                    fill
                    className="object-cover"
                  />
                  {/* Overlay gradient permanent */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

                  {/* Type badge */}
                  {manga.type === 'webtoon' && (
                    <div className="absolute top-1.5 right-1.5">
                      <span className="px-1.5 py-0.5 text-[8px] font-bold bg-purple-600/90 text-white rounded">
                        Webtoon
                      </span>
                    </div>
                  )}

                  {/* Title */}
                  <div className="absolute bottom-0 left-0 right-0 p-2">
                    <p className="text-white text-[11px] font-medium line-clamp-2 leading-tight">
                      {manga.title}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {profile.favorites.length > visibleFavorites && (
              <button
                onClick={() => setVisibleFavorites(prev => prev + FAVORITES_PER_PAGE)}
                className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 bg-[#3A80A3]/20 hover:bg-[#3A80A3]/30 border border-[#3A80A3]/30 rounded-lg text-[#4a9bc4] text-sm font-medium transition-colors"
              >
                <FontAwesomeIcon icon={faChevronDown} className="w-3 h-3" />
                Afficher plus ({profile.favorites.length - visibleFavorites} restants)
              </button>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center pt-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-500 hover:text-white text-sm transition-colors"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="w-3 h-3" />
            Retour a l&apos;accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
