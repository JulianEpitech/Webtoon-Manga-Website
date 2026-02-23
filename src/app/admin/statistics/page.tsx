'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface Statistics {
  users: {
    total: number;
    admins: number;
    regularUsers: number;
    last7Days: number;
    last30Days: number;
    perDay: { date: string; count: number }[];
  };
  mangas: {
    total: number;
    mangas: number;
    webtoons: number;
    ongoing: number;
    completed: number;
    hiatus: number;
    topViewed: {
      title: string;
      slug: string;
      cover: string;
      views: number;
      type: string;
    }[];
    topFavorited: {
      title: string;
      slug: string;
      cover: string;
      type: string;
      favoriteCount: number;
    }[];
  };
  chapters: {
    total: number;
    premium: number;
    normal: number;
    last7Days: number;
    last30Days: number;
    perDay: { date: string; count: number }[];
  };
  engagement: {
    totalFavorites: number;
    totalComments: number;
    totalMangaViews: number;
    totalChapterViews: number;
    commentsPerDay: { date: string; count: number }[];
    totalReadingHistories: number;
    totalChaptersRead: number;
    activeReaders: number;
  };
  xp: {
    totalXPAwarded: number;
    averageXP: number;
    averageLevel: number;
    maxXP: number;
    maxLevel: number;
    usersByLevel: { range: string; count: number }[];
    topUsers: {
      username: string;
      avatar: string | null;
      totalXP: number;
      level: number;
    }[];
  };
  notifications: {
    total: number;
    unread: number;
    readRate: number;
  };
}

const COLORS = ['#3A80A3', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function StatisticsPage() {
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/statistics');
      const data = await res.json();
      if (data.success) {
        setStats(data.statistics);
      } else {
        // Show detailed error in development
        const errorMsg = data.details?.message
          ? `${data.error}: ${data.details.message}`
          : data.error || 'Erreur lors du chargement';
        setError(errorMsg);
        if (data.details) {
          console.error('Statistics API Error Details:', data.details);
        }
      }
    } catch (err) {
      setError('Erreur de connexion');
      console.error(err);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#3A80A3] mx-auto mb-4"></div>
          <p className="text-gray-400">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center max-w-lg">
          <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-red-400 mb-2">{error}</p>
          <p className="text-gray-500 text-sm mb-4">Consultez la console pour plus de détails</p>
          <button
            onClick={fetchStatistics}
            className="mt-4 px-4 py-2 bg-[#3A80A3] text-white rounded-lg hover:bg-[#2d6a8a] transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  // Format date for display
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  };

  // Format number with K/M suffix
  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  const mangaTypeData = [
    { name: 'Webtoons', value: stats.mangas.webtoons, color: '#3A80A3' },
    { name: 'Mangas', value: stats.mangas.mangas, color: '#8b5cf6' },
  ];

  const mangaStatusData = [
    { name: 'En cours', value: stats.mangas.ongoing, color: '#10b981' },
    { name: 'Terminé', value: stats.mangas.completed, color: '#3b82f6' },
    { name: 'En pause', value: stats.mangas.hiatus, color: '#f59e0b' },
  ];

  const chapterTypeData = [
    { name: 'Normal', value: stats.chapters.normal, color: '#10b981' },
    { name: 'Premium', value: stats.chapters.premium, color: '#f59e0b' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Statistiques</h1>
          <p className="text-gray-400 mt-1">Vue d'ensemble de votre plateforme</p>
        </div>
        <button
          onClick={fetchStatistics}
          className="flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-gray-400 hover:text-white hover:border-[#3A80A3] transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Actualiser
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Utilisateurs"
          value={stats.users.total}
          subtitle={`+${stats.users.last7Days} cette semaine`}
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
          color="#3A80A3"
        />
        <StatCard
          title="Séries"
          value={stats.mangas.total}
          subtitle={`${stats.mangas.webtoons} webtoons, ${stats.mangas.mangas} mangas`}
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
          color="#8b5cf6"
        />
        <StatCard
          title="Chapitres"
          value={stats.chapters.total}
          subtitle={`+${stats.chapters.last7Days} cette semaine`}
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>}
          color="#10b981"
        />
        <StatCard
          title="Vues totales"
          value={stats.engagement.totalMangaViews + stats.engagement.totalChapterViews}
          subtitle={`${formatNumber(stats.engagement.totalChapterViews)} sur chapitres`}
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>}
          color="#f59e0b"
        />
      </div>

      {/* Second row of cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Favoris"
          value={stats.engagement.totalFavorites}
          icon={<svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>}
          color="#ec4899"
        />
        <StatCard
          title="Commentaires"
          value={stats.engagement.totalComments}
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>}
          color="#6366f1"
        />
        <StatCard
          title="Lecteurs actifs"
          value={stats.engagement.activeReaders}
          subtitle="7 derniers jours"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
          color="#14b8a6"
        />
        <StatCard
          title="Chapitres lus"
          value={stats.engagement.totalChaptersRead}
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
          color="#22c55e"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* New Users Chart */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Nouveaux utilisateurs (30 jours)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={stats.users.perDay}>
              <defs>
                <linearGradient id="userGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3A80A3" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3A80A3" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis dataKey="date" tickFormatter={formatDate} stroke="#666" fontSize={12} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px' }}
                labelFormatter={formatDate}
              />
              <Area type="monotone" dataKey="count" stroke="#3A80A3" fill="url(#userGradient)" name="Utilisateurs" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* New Chapters Chart */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Nouveaux chapitres (30 jours)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={stats.chapters.perDay}>
              <defs>
                <linearGradient id="chapterGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis dataKey="date" tickFormatter={formatDate} stroke="#666" fontSize={12} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px' }}
                labelFormatter={formatDate}
              />
              <Area type="monotone" dataKey="count" stroke="#10b981" fill="url(#chapterGradient)" name="Chapitres" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 - Pie Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Manga Type Distribution */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Types de séries</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={mangaTypeData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {mangaTypeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-4">
            {mangaTypeData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-gray-400 text-sm">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Manga Status Distribution */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Statut des séries</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={mangaStatusData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {mangaStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-4 flex-wrap">
            {mangaStatusData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-gray-400 text-sm">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Chapter Type Distribution */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Types de chapitres</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={chapterTypeData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {chapterTypeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-4">
            {chapterTypeData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-gray-400 text-sm">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Comments Chart */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">Commentaires (30 jours)</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={stats.engagement.commentsPerDay}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis dataKey="date" tickFormatter={formatDate} stroke="#666" fontSize={12} />
            <YAxis stroke="#666" fontSize={12} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px' }}
              labelFormatter={formatDate}
            />
            <Bar dataKey="count" fill="#6366f1" name="Commentaires" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Viewed Mangas */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-[#f59e0b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Top 10 - Plus vues
          </h3>
          <div className="space-y-3">
            {stats.mangas.topViewed.map((manga, index) => (
              <Link
                key={manga.slug}
                href={`/manga/${manga.slug}`}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#2a2a2a] transition-colors"
              >
                <span className="text-gray-500 font-bold w-6 text-center">{index + 1}</span>
                <div className="relative w-10 h-14 rounded overflow-hidden flex-shrink-0">
                  <Image src={manga.cover} alt={manga.title} fill className="object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{manga.title}</p>
                  <p className="text-gray-500 text-sm">{manga.type === 'WEBTOON' ? 'Webtoon' : 'Manga'}</p>
                </div>
                <span className="text-[#f59e0b] font-bold">{formatNumber(manga.views)}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Top Favorited Mangas */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-pink-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
            </svg>
            Top 10 - Plus de favoris
          </h3>
          <div className="space-y-3">
            {stats.mangas.topFavorited.map((manga, index) => (
              <Link
                key={manga.slug}
                href={`/manga/${manga.slug}`}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#2a2a2a] transition-colors"
              >
                <span className="text-gray-500 font-bold w-6 text-center">{index + 1}</span>
                <div className="relative w-10 h-14 rounded overflow-hidden flex-shrink-0">
                  <Image src={manga.cover} alt={manga.title} fill className="object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{manga.title}</p>
                  <p className="text-gray-500 text-sm">{manga.type === 'WEBTOON' ? 'Webtoon' : 'Manga'}</p>
                </div>
                <span className="text-pink-500 font-bold flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                  </svg>
                  {manga.favoriteCount}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* XP Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* XP Overview */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            Système XP
          </h3>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-[#0a0a0a] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-yellow-500">{formatNumber(stats.xp.totalXPAwarded)}</p>
              <p className="text-gray-500 text-sm">XP total distribué</p>
            </div>
            <div className="bg-[#0a0a0a] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-white">{stats.xp.averageLevel}</p>
              <p className="text-gray-500 text-sm">Niveau moyen</p>
            </div>
            <div className="bg-[#0a0a0a] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-[#3A80A3]">{formatNumber(stats.xp.averageXP)}</p>
              <p className="text-gray-500 text-sm">XP moyen</p>
            </div>
            <div className="bg-[#0a0a0a] rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-purple-500">{stats.xp.maxLevel}</p>
              <p className="text-gray-500 text-sm">Niveau max atteint</p>
            </div>
          </div>

          {/* Users by Level */}
          <h4 className="text-white font-semibold mb-3">Répartition par niveau</h4>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={stats.xp.usersByLevel} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis type="number" stroke="#666" fontSize={12} />
              <YAxis type="category" dataKey="range" stroke="#666" fontSize={12} width={50} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px' }} />
              <Bar dataKey="count" fill="#8b5cf6" name="Utilisateurs" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top XP Users */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
            </svg>
            Top 10 - XP
          </h3>
          <div className="space-y-3">
            {stats.xp.topUsers.map((user, index) => (
              <div
                key={user.username}
                className="flex items-center gap-3 p-2 rounded-lg bg-[#0a0a0a]"
              >
                <span className={`font-bold w-6 text-center ${
                  index === 0 ? 'text-yellow-500' :
                  index === 1 ? 'text-gray-400' :
                  index === 2 ? 'text-orange-600' : 'text-gray-600'
                }`}>
                  {index + 1}
                </span>
                <div className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-[#2a2a2a]">
                  {user.avatar ? (
                    <Image src={user.avatar} alt={user.username} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{user.username}</p>
                  <p className="text-gray-500 text-sm">Niveau {user.level}</p>
                </div>
                <span className="text-yellow-500 font-bold">{formatNumber(user.totalXP)} XP</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Notifications Stats */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          Notifications
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#0a0a0a] rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-white">{formatNumber(stats.notifications.total)}</p>
            <p className="text-gray-500 text-sm">Total envoyées</p>
          </div>
          <div className="bg-[#0a0a0a] rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-orange-500">{formatNumber(stats.notifications.unread)}</p>
            <p className="text-gray-500 text-sm">Non lues</p>
          </div>
          <div className="bg-[#0a0a0a] rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-green-500">{stats.notifications.readRate}%</p>
            <p className="text-gray-500 text-sm">Taux de lecture</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
}) {
  const formatValue = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  return (
    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{formatValue(value)}</p>
          {subtitle && (
            <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
          )}
        </div>
        <div
          className="p-2 rounded-lg"
          style={{ backgroundColor: `${color}20`, color }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
