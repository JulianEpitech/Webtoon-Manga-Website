'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface ChapterData {
  id: string;
  number: number;
  title: string;
  status: 'SCHEDULED' | 'PUBLISHED';
  type?: 'NORMAL' | 'PREMIUM';
  releaseDate: string;
  scheduledAt: string | null;
  manga: {
    slug: string;
    title: string;
    cover: string;
  };
}

interface CalendarData {
  year: number;
  month: number;
  chapters: ChapterData[];
  chaptersByDay: Record<string, ChapterData[]>;
}

const DAYS_OF_WEEK = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTHS = [
  'Janvier', 'Fevrier', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Aout', 'Septembre', 'Octobre', 'Novembre', 'Decembre'
];

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<CalendarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChapter, setSelectedChapter] = useState<ChapterData | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  useEffect(() => {
    fetchCalendarData(false);

    // Auto-refresh every 60 seconds to update chapter statuses (silent refresh)
    const interval = setInterval(() => {
      fetchCalendarData(true);
    }, 60000);

    return () => clearInterval(interval);
  }, [year, month]);

  const fetchCalendarData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/admin/calendar?year=${year}&month=${month}`);
      const data = await res.json();
      if (data.success) {
        setCalendarData(data);
      }
    } catch (error) {
      console.error('Error fetching calendar:', error);
    }
    if (!silent) setLoading(false);
  };

  const navigateMonth = (direction: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + direction);
      return newDate;
    });
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handlePublishNow = async (chapter: ChapterData) => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/chapters', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mangaSlug: chapter.manga.slug,
          chapterNumber: chapter.number,
          action: 'publish-now',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setMessage({ type: 'success', text: `Chapitre ${chapter.number} publie!` });
        setSelectedChapter(null);
        fetchCalendarData();
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la publication' });
    }
    setActionLoading(false);
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  // Generate calendar grid
  const generateCalendarDays = () => {
    const firstDayOfMonth = new Date(year, month - 1, 1);
    const lastDayOfMonth = new Date(year, month, 0);
    const daysInMonth = lastDayOfMonth.getDate();

    // Get the day of week (0 = Sunday, we need Monday = 0)
    let startDay = firstDayOfMonth.getDay() - 1;
    if (startDay < 0) startDay = 6; // Sunday becomes 6

    const days: (number | null)[] = [];

    // Add empty cells for days before the first day
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }

    // Add the actual days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }

    return days;
  };

  const getChaptersForDay = (day: number): ChapterData[] => {
    if (!calendarData?.chaptersByDay) return [];
    return calendarData.chaptersByDay[day.toString()] || [];
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      month === today.getMonth() + 1 &&
      year === today.getFullYear()
    );
  };

  const days = generateCalendarDays();

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <svg className="w-8 h-8 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Calendrier des Publications
        </h1>
        <p className="text-gray-400 mt-1">
          Gerez vos publications de chapitres planifiees et passees
        </p>
      </div>

      {/* Message */}
      {message.text && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.type === 'success'
            ? 'bg-green-500/20 border border-green-500/50 text-green-400'
            : 'bg-red-500/20 border border-red-500/50 text-red-400'
        }`}>
          {message.text}
        </div>
      )}

      {/* Calendar Navigation */}
      <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4 mb-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigateMonth(-1)}
            className="p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-bold text-white">
              {MONTHS[month - 1]} {year}
            </h2>
            <button
              onClick={goToToday}
              className="px-3 py-1.5 text-sm bg-[#3A80A3]/20 hover:bg-[#3A80A3]/30 text-[#4a9bc4] rounded-lg transition-colors"
            >
              Aujourd&apos;hui
            </button>
          </div>

          <button
            onClick={() => navigateMonth(1)}
            className="p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-6 mt-4 pt-4 border-t border-[#2a2a2a]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span className="text-sm text-gray-400">Publie</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#3A80A3]"></span>
            <span className="text-sm text-gray-400">Planifie</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-orange-500"></span>
            <span className="text-sm text-gray-400">Premium</span>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
        </div>
      ) : (
        <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] overflow-hidden">
          {/* Days of week header */}
          <div className="grid grid-cols-7 bg-[#0f0f0f] border-b border-[#2a2a2a]">
            {DAYS_OF_WEEK.map((day) => (
              <div
                key={day}
                className="py-3 text-center text-sm font-semibold text-gray-400"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar days grid */}
          <div className="grid grid-cols-7">
            {days.map((day, index) => {
              const chapters = day ? getChaptersForDay(day) : [];
              const todayClass = day && isToday(day);
              const hasMultipleChapters = chapters.length > 3;

              return (
                <div
                  key={index}
                  onClick={() => {
                    if (day && chapters.length > 0) {
                      setSelectedDay(day);
                    }
                  }}
                  className={`min-h-[120px] border-b border-r border-[#2a2a2a] p-2 ${
                    day ? 'bg-[#1a1a1a] hover:bg-[#222]' : 'bg-[#0f0f0f]'
                  } ${day && chapters.length > 0 ? 'cursor-pointer' : ''} transition-colors`}
                >
                  {day && (
                    <>
                      {/* Day number */}
                      <div className={`text-sm font-semibold mb-2 ${
                        todayClass
                          ? 'w-7 h-7 rounded-full bg-[#3A80A3] text-white flex items-center justify-center'
                          : 'text-gray-400'
                      }`}>
                        {day}
                      </div>

                      {/* Chapters for this day */}
                      <div className="space-y-1">
                        {chapters.slice(0, 3).map((chapter) => (
                          <button
                            key={chapter.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChapter(chapter);
                            }}
                            className={`w-full text-left px-2 py-1 rounded text-xs truncate transition-colors ${
                              chapter.type === 'PREMIUM'
                                ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30'
                                : chapter.status === 'PUBLISHED'
                                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                                : 'bg-[#3A80A3]/20 text-[#4a9bc4] hover:bg-[#3A80A3]/30'
                            }`}
                            title={`${chapter.manga.title} - Ch. ${chapter.number}${chapter.type === 'PREMIUM' ? ' (Premium)' : ''}`}
                          >
                            <span className="font-medium">Ch.{chapter.number}</span>
                            {chapter.type === 'PREMIUM' && <span className="ml-1 text-orange-500">★</span>}
                            <span className="text-gray-500 ml-1">- {chapter.manga.title}</span>
                          </button>
                        ))}
                        {hasMultipleChapters && (
                          <div className="text-xs text-[#4a9bc4] px-2 py-1 bg-[#3A80A3]/10 rounded hover:bg-[#3A80A3]/20 transition-colors text-center">
                            +{chapters.length - 3} autres - Voir tout
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day chapters modal */}
      {selectedDay && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            {/* Modal header */}
            <div className="flex items-center justify-between p-4 border-b border-[#2a2a2a] flex-shrink-0">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <svg className="w-5 h-5 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {selectedDay} {MONTHS[month - 1]} {year}
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  {getChaptersForDay(selectedDay).length} chapitre{getChaptersForDay(selectedDay).length > 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={() => setSelectedDay(null)}
                className="p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Chapters list */}
            <div className="p-4 overflow-y-auto flex-1">
              <div className="space-y-3">
                {getChaptersForDay(selectedDay).map((chapter) => (
                  <button
                    key={chapter.id}
                    onClick={() => {
                      setSelectedDay(null);
                      setSelectedChapter(chapter);
                    }}
                    className={`w-full flex items-center gap-4 p-3 rounded-xl border transition-all hover:scale-[1.01] ${
                      chapter.type === 'PREMIUM'
                        ? 'bg-orange-500/5 border-orange-500/20 hover:border-orange-500/40'
                        : chapter.status === 'PUBLISHED'
                        ? 'bg-green-500/5 border-green-500/20 hover:border-green-500/40'
                        : 'bg-[#3A80A3]/5 border-[#3A80A3]/20 hover:border-[#3A80A3]/40'
                    }`}
                  >
                    {/* Cover */}
                    <div className="w-12 h-16 rounded-lg overflow-hidden bg-[#2a2a2a] flex-shrink-0">
                      <img
                        src={chapter.manga.cover}
                        alt={chapter.manga.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder.png';
                        }}
                      />
                    </div>

                    {/* Info */}
                    <div className="flex-1 text-left min-w-0">
                      <h4 className="font-semibold text-white truncate">{chapter.manga.title}</h4>
                      <p className="text-[#4a9bc4] font-bold">Chapitre {chapter.number}</p>
                      {chapter.title && chapter.title !== `Chapitre ${chapter.number}` && (
                        <p className="text-gray-500 text-sm truncate">{chapter.title}</p>
                      )}
                    </div>

                    {/* Status badge */}
                    <div className="flex-shrink-0">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                        chapter.type === 'PREMIUM'
                          ? 'bg-orange-500/20 text-orange-400'
                          : chapter.status === 'PUBLISHED'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-[#3A80A3]/20 text-[#4a9bc4]'
                      }`}>
                        {chapter.type === 'PREMIUM' ? 'Premium' : chapter.status === 'PUBLISHED' ? 'Publie' : 'Planifie'}
                      </span>
                    </div>

                    {/* Time */}
                    <div className="flex-shrink-0 text-right">
                      <p className="text-gray-400 text-sm">
                        {(() => {
                          const dateStr = chapter.status === 'SCHEDULED' && chapter.scheduledAt
                            ? chapter.scheduledAt
                            : chapter.releaseDate;
                          return new Date(dateStr).toLocaleTimeString('fr-FR', {
                            timeZone: 'Europe/Paris',
                            hour: '2-digit',
                            minute: '2-digit',
                          });
                        })()}
                      </p>
                    </div>

                    {/* Arrow icon */}
                    <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chapter detail modal */}
      {selectedChapter && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] w-full max-w-md overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between p-4 border-b border-[#2a2a2a]">
              <h3 className="text-lg font-bold text-white">Details du chapitre</h3>
              <button
                onClick={() => setSelectedChapter(null)}
                className="p-1 hover:bg-[#2a2a2a] rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal content */}
            <div className="p-4">
              {/* Manga info */}
              <div className="flex items-start gap-3 mb-4">
                <div className="w-16 h-20 rounded-lg overflow-hidden bg-[#2a2a2a] flex-shrink-0">
                  <img
                    src={selectedChapter.manga.cover}
                    alt={selectedChapter.manga.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder.png';
                    }}
                  />
                </div>
                <div>
                  <h4 className="font-semibold text-white">{selectedChapter.manga.title}</h4>
                  <p className="text-[#4a9bc4] text-lg font-bold">
                    Chapitre {selectedChapter.number}
                  </p>
                  <p className="text-gray-500 text-sm">{selectedChapter.title}</p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2 mb-4">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  selectedChapter.type === 'PREMIUM'
                    ? 'bg-orange-500/20 text-orange-400'
                    : selectedChapter.status === 'PUBLISHED'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-[#3A80A3]/20 text-[#4a9bc4]'
                }`}>
                  {selectedChapter.type === 'PREMIUM' ? 'Premium' : selectedChapter.status === 'PUBLISHED' ? 'Publie' : 'Planifie'}
                </span>
              </div>

              {/* Dates */}
              <div className="space-y-2 mb-4 text-sm">
                {selectedChapter.status === 'SCHEDULED' && selectedChapter.scheduledAt && (
                  <div className="flex items-center gap-2 text-[#4a9bc4]">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Publication prevue: {new Date(selectedChapter.scheduledAt).toLocaleString('fr-FR', {
                      timeZone: 'Europe/Paris',
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })} (Paris)
                  </div>
                )}
                {selectedChapter.status === 'PUBLISHED' && (
                  <div className="flex items-center gap-2 text-green-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Publie le: {new Date(selectedChapter.releaseDate).toLocaleString('fr-FR', {
                      timeZone: 'Europe/Paris',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })} (Paris)
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-[#2a2a2a]">
                {selectedChapter.status === 'SCHEDULED' && (
                  <button
                    onClick={() => handlePublishNow(selectedChapter)}
                    disabled={actionLoading}
                    className="flex-1 py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {actionLoading ? (
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                    Publier maintenant
                  </button>
                )}
                <Link
                  href={`/rimu-ctrl-x7k9/manga/${selectedChapter.manga.slug}/chapter/${selectedChapter.number}`}
                  className="flex-1 py-2.5 px-4 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Modifier
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats summary */}
      {calendarData && (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4">
            <div className="text-3xl font-bold text-white">
              {calendarData.chapters.length}
            </div>
            <div className="text-sm text-gray-400">Total ce mois</div>
          </div>
          <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4">
            <div className="text-3xl font-bold text-green-400">
              {calendarData.chapters.filter(c => c.status === 'PUBLISHED').length}
            </div>
            <div className="text-sm text-gray-400">Publies</div>
          </div>
          <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4">
            <div className="text-3xl font-bold text-[#4a9bc4]">
              {calendarData.chapters.filter(c => c.status === 'SCHEDULED').length}
            </div>
            <div className="text-sm text-gray-400">Planifies</div>
          </div>
          <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4">
            <div className="text-3xl font-bold text-white">
              {new Set(calendarData.chapters.map(c => c.manga.slug)).size}
            </div>
            <div className="text-sm text-gray-400">Mangas actifs</div>
          </div>
        </div>
      )}
    </div>
  );
}
