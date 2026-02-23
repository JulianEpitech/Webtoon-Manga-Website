'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Manga } from '@/types';
import ImageUploader from '@/components/ImageUploader';

export default function AddChapterPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;

  const [manga, setManga] = useState<Manga | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Form data
  const [chapterNumber, setChapterNumber] = useState<number>(1);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterThumbnail, setChapterThumbnail] = useState('');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [fetchingThumbnail, setFetchingThumbnail] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Scheduling
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('now');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('12:00');

  // Chapter type (normal or premium)
  const [chapterType, setChapterType] = useState<'normal' | 'premium'>('normal');
  const [patreonUrl, setPatreonUrl] = useState('https://www.patreon.com/c/RIMUSCAN');

  // Premium to free scheduling
  const [scheduleFreeRelease, setScheduleFreeRelease] = useState(false);
  const [scheduledFreeDate, setScheduledFreeDate] = useState('');
  const [scheduledFreeTime, setScheduledFreeTime] = useState('12:00');

  useEffect(() => {
    // Récupérer les données du manga depuis l'API pour avoir les infos à jour (naverSourceUrl)
    const fetchManga = async () => {
      try {
        const res = await fetch(`/api/admin/manga?slug=${slug}`);
        const data = await res.json();
        if (data.success && data.manga) {
          setManga(data.manga);
          // Suggérer le prochain numéro de chapitre
          const maxChapter = data.manga.chapters.reduce(
            (max: number, ch: any) => Math.max(max, ch.number),
            0
          );
          setChapterNumber(maxChapter + 1);
        }
      } catch (error) {
        console.error('Error fetching manga:', error);
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchManga();
    }
  }, [slug]);

  const handleUploadComplete = (paths: string[]) => {
    setUploadedImages(prev => [...prev, ...paths]);
    setMessage({ type: 'success', text: `${paths.length} image(s) uploadée(s)` });
  };

  const handleUploadError = (error: string) => {
    setMessage({ type: 'error', text: error });
  };

  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= uploadedImages.length) return;
    setUploadedImages(prev => {
      const newImages = [...prev];
      const [removed] = newImages.splice(fromIndex, 1);
      newImages.splice(toIndex, 0, removed);
      return newImages;
    });
  };

  // Drag & Drop handlers
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== dropIndex) {
      setUploadedImages(prev => {
        const newImages = [...prev];
        const [removed] = newImages.splice(draggedIndex, 1);
        newImages.splice(dropIndex, 0, removed);
        return newImages;
      });
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Récupérer la thumbnail depuis Naver
  const fetchThumbnailFromNaver = async () => {
    if (!manga?.naverSourceUrl) {
      setMessage({ type: 'error', text: 'Aucune URL Naver configurée pour ce manga' });
      return;
    }

    setFetchingThumbnail(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/admin/naver-thumbnails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fetch-single',
          naverUrl: manga.naverSourceUrl,
          chapterNumber: chapterNumber,
          mangaSlug: slug,
        }),
      });

      const data = await res.json();

      if (res.ok && data.thumbnail) {
        setChapterThumbnail(data.thumbnail);
        setMessage({ type: 'success', text: 'Thumbnail téléchargée et sauvegardée !' });
      } else {
        setMessage({ type: 'error', text: data.error || 'Thumbnail non trouvée sur Naver' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la récupération de la thumbnail' });
    }

    setFetchingThumbnail(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage({ type: '', text: '' });

    // Validation based on chapter type
    if (chapterType === 'normal' && uploadedImages.length === 0) {
      setMessage({ type: 'error', text: 'Veuillez ajouter au moins une image' });
      setSubmitting(false);
      return;
    }

    if (chapterType === 'premium' && !patreonUrl) {
      setMessage({ type: 'error', text: 'Veuillez entrer l\'URL Patreon' });
      setSubmitting(false);
      return;
    }

    try {
      // Helper function to convert Paris time to ISO string
      const parisTimeToISO = (date: string, time: string): string => {
        const [year, month, day] = date.split('-').map(Number);
        // Simple DST check for Europe/Paris
        // DST starts last Sunday of March, ends last Sunday of October
        const isDST = (() => {
          if (month > 3 && month < 10) return true; // Apr-Sep always DST
          if (month < 3 || month > 10) return false; // Jan-Feb, Nov-Dec never DST
          // March or October - need to check the day
          const lastSunday = new Date(year, month, 0); // Last day of month
          while (lastSunday.getDay() !== 0) lastSunday.setDate(lastSunday.getDate() - 1);
          if (month === 3) return day >= lastSunday.getDate(); // After last Sunday of March
          return day < lastSunday.getDate(); // Before last Sunday of October
        })();
        const offset = isDST ? '+02:00' : '+01:00';
        const dateTimeStr = `${date}T${time}:00${offset}`;
        return new Date(dateTimeStr).toISOString();
      };

      // Build request body
      const requestBody: {
        mangaSlug: string;
        chapterNumber: number;
        chapterTitle: string;
        images: string[];
        thumbnail?: string;
        scheduledAt?: string;
        scheduledFreeAt?: string;
        type?: 'NORMAL' | 'PREMIUM';
        patreonUrl?: string;
      } = {
        mangaSlug: slug,
        chapterNumber,
        chapterTitle: chapterTitle || `Chapitre ${chapterNumber}`,
        images: chapterType === 'premium' ? [] : uploadedImages,
        thumbnail: chapterThumbnail || undefined,
        type: chapterType === 'premium' ? 'PREMIUM' : 'NORMAL',
        patreonUrl: chapterType === 'premium' ? patreonUrl : undefined,
      };

      // Add scheduling if in schedule mode (using Paris timezone)
      if (publishMode === 'schedule' && scheduledDate) {
        requestBody.scheduledAt = parisTimeToISO(scheduledDate, scheduledTime);
      }

      // Add scheduledFreeAt for premium chapters if enabled
      if (chapterType === 'premium' && scheduleFreeRelease && scheduledFreeDate) {
        requestBody.scheduledFreeAt = parisTimeToISO(scheduledFreeDate, scheduledFreeTime);
      }

      const res = await fetch('/api/admin/chapters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
        setTimeout(() => {
          router.push(`/admin/manga/edit/${slug}`);
        }, 1500);
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de l\'ajout' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'ajout du chapitre' });
    }

    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  if (!manga) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Manga non trouvé</p>
        <Link href="/admin/manga/list" className="text-[#3A80A3] hover:underline mt-4 inline-block">
          Retour à la liste
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
          <Link href="/admin/manga/list" className="hover:text-white">
            Mangas
          </Link>
          <span>/</span>
          <Link href={`/admin/manga/edit/${slug}`} className="hover:text-white">
            {manga.title}
          </Link>
          <span>/</span>
          <span className="text-white">Ajouter un chapitre</span>
        </div>
        <h1 className="text-3xl font-bold text-white">Ajouter un chapitre</h1>
        <p className="text-gray-400 mt-1">
          Ajouter un nouveau chapitre à <span className="text-white">{manga.title}</span>
        </p>
        {manga.naverSourceUrl && (
          <p className="text-green-400 text-sm mt-2 flex items-center gap-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Thumbnail Naver automatique activée
          </p>
        )}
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

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-8 space-y-6">
        {/* Chapter Number */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-white font-semibold mb-2">
              Numéro du chapitre *
            </label>
            <input
              type="number"
              value={chapterNumber}
              onChange={(e) => setChapterNumber(parseFloat(e.target.value) || 0)}
              min={0}
              step="any"
              className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#3A80A3]"
              required
            />
            <p className="text-gray-500 text-xs mt-1">Accepte les décimales (ex: 0, 1.5, 10.5)</p>
          </div>

          <div>
            <label className="block text-white font-semibold mb-2">
              Titre du chapitre (optionnel)
            </label>
            <input
              type="text"
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder={`Chapitre ${chapterNumber}`}
              className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#3A80A3]"
            />
          </div>
        </div>

        {/* Chapter Type */}
        <div>
          <label className="block text-white font-semibold mb-3">
            Type de chapitre
          </label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setChapterType('normal')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                chapterType === 'normal'
                  ? 'border-green-500 bg-green-500/20 text-green-400'
                  : 'border-[#3a3a3a] bg-[#0f0f0f] text-gray-400 hover:border-[#4a4a4a]'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Normal
            </button>
            <button
              type="button"
              onClick={() => setChapterType('premium')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                chapterType === 'premium'
                  ? 'border-orange-500 bg-orange-500/20 text-orange-400'
                  : 'border-[#3a3a3a] bg-[#0f0f0f] text-gray-400 hover:border-[#4a4a4a]'
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
              Premium (Patreon)
            </button>
          </div>

          {/* Patreon URL for premium chapters */}
          {chapterType === 'premium' && (
            <div className="mt-4 p-4 bg-orange-500/10 border border-orange-500/30 rounded-lg space-y-4">
              <div>
                <label className="block text-orange-400 text-sm font-medium mb-2">
                  URL Patreon *
                </label>
                <input
                  type="url"
                  value={patreonUrl}
                  onChange={(e) => setPatreonUrl(e.target.value)}
                  placeholder="https://www.patreon.com/posts/..."
                  className="w-full bg-[#1a1a1a] border border-orange-500/30 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-orange-500"
                  required={chapterType === 'premium'}
                />
                <p className="text-gray-500 text-xs mt-2">
                  Les lecteurs seront redirigés vers cette URL quand ils cliqueront sur le chapitre.
                </p>
              </div>

              {/* Schedule free release */}
              <div className="pt-3 border-t border-orange-500/20">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scheduleFreeRelease}
                    onChange={(e) => setScheduleFreeRelease(e.target.checked)}
                    className="w-5 h-5 rounded border-orange-500/50 bg-[#1a1a1a] text-orange-500 focus:ring-orange-500 focus:ring-offset-0"
                  />
                  <div>
                    <span className="text-white font-medium">Planifier le passage en gratuit</span>
                    <p className="text-gray-500 text-xs">Le chapitre deviendra automatiquement accessible à tous à la date prévue</p>
                  </div>
                </label>

                {scheduleFreeRelease && (
                  <div className="mt-4 p-3 bg-[#1a1a1a] rounded-lg border border-orange-500/20">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-gray-400 text-sm mb-2">
                          Date de passage en gratuit
                        </label>
                        <input
                          type="date"
                          value={scheduledFreeDate}
                          onChange={(e) => setScheduledFreeDate(e.target.value)}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full bg-[#0f0f0f] border border-[#3a3a3a] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-orange-500"
                          required={scheduleFreeRelease}
                        />
                      </div>
                      <div>
                        <label className="block text-gray-400 text-sm mb-2">
                          Heure
                        </label>
                        <input
                          type="time"
                          value={scheduledFreeTime}
                          onChange={(e) => setScheduledFreeTime(e.target.value)}
                          className="w-full bg-[#0f0f0f] border border-[#3a3a3a] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-orange-500"
                        />
                      </div>
                    </div>
                    {scheduledFreeDate && (
                      <p className="mt-3 text-sm text-orange-400 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Passage en gratuit prévu le {(() => {
                          const [year, month, day] = scheduledFreeDate.split('-').map(Number);
                          const [hours, minutes] = scheduledFreeTime.split(':').map(Number);
                          const weekdays = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
                          const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
                          const d = new Date(year, month - 1, day);
                          return `${weekdays[d.getDay()]} ${day} ${months[month - 1]} ${year} à ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                        })()} (heure de Paris)
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Publication Mode - only for normal chapters */}
        {chapterType === 'normal' && (
        <div>
          <label className="block text-white font-semibold mb-3">
            Mode de publication
          </label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setPublishMode('now')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                publishMode === 'now'
                  ? 'border-green-500 bg-green-500/20 text-green-400'
                  : 'border-[#3a3a3a] bg-[#0f0f0f] text-gray-400 hover:border-[#4a4a4a]'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Publier maintenant
            </button>
            <button
              type="button"
              onClick={() => setPublishMode('schedule')}
              className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                publishMode === 'schedule'
                  ? 'border-[#3A80A3] bg-[#3A80A3]/20 text-[#4a9bc4]'
                  : 'border-[#3a3a3a] bg-[#0f0f0f] text-gray-400 hover:border-[#4a4a4a]'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Planifier
            </button>
          </div>

          {/* Schedule Date/Time Picker */}
          {publishMode === 'schedule' && (
            <div className="mt-4 p-4 bg-[#0f0f0f] rounded-lg border border-[#3A80A3]/30">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-sm mb-2">
                    Date de publication
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full bg-[#1a1a1a] border border-[#3a3a3a] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#3A80A3]"
                    required={publishMode === 'schedule'}
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-2">
                    Heure de publication
                  </label>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full bg-[#1a1a1a] border border-[#3a3a3a] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#3A80A3]"
                  />
                </div>
              </div>
              {scheduledDate && (
                <p className="mt-3 text-sm text-[#4a9bc4] flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Publication prevue le {(() => {
                    const [year, month, day] = scheduledDate.split('-').map(Number);
                    const [hours, minutes] = scheduledTime.split(':').map(Number);
                    const weekdays = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
                    const months = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
                    const d = new Date(year, month - 1, day);
                    return `${weekdays[d.getDay()]} ${day} ${months[month - 1]} ${year} a ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                  })()} (heure de Paris)
                </p>
              )}
            </div>
          )}
        </div>
        )}

        {/* Thumbnail - available for both normal and premium chapters */}
        <div>
          <label className="block text-white font-semibold mb-2">
            Thumbnail du chapitre (optionnel)
          </label>

          {manga?.naverSourceUrl ? (
            <div className="space-y-3">
              {!chapterThumbnail ? (
                <button
                  type="button"
                  onClick={fetchThumbnailFromNaver}
                  disabled={fetchingThumbnail}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {fetchingThumbnail ? (
                    <>
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Récupération en cours...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Ajouter Thumbnail (Chapitre {chapterNumber})
                    </>
                  )}
                </button>
              ) : (
                <div className="flex items-start gap-4">
                  <div className="w-40 h-24 rounded-lg overflow-hidden bg-[#2a2a2a] border-2 border-green-500">
                    <img
                      src={chapterThumbnail}
                      alt="Thumbnail preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/placeholder.png';
                      }}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-green-400 text-sm flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Thumbnail ajoutée
                    </span>
                    <button
                      type="button"
                      onClick={() => setChapterThumbnail('')}
                      className="text-red-400 hover:text-red-300 text-sm flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Supprimer
                    </button>
                    <button
                      type="button"
                      onClick={fetchThumbnailFromNaver}
                      disabled={fetchingThumbnail}
                      className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Actualiser
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
              <p className="text-yellow-400 text-sm flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                URL Naver non configurée
              </p>
              <p className="text-gray-400 text-xs mt-1">
                Allez dans l'onglet "Thumbnails Naver" de la page d'édition du manga pour configurer l'URL.
              </p>
            </div>
          )}
        </div>

        {/* Images Upload - for normal chapters OR premium with scheduled free release */}
        {(chapterType === 'normal' || (chapterType === 'premium' && scheduleFreeRelease)) && (
        <>
        <div>
          <label className="block text-white font-semibold mb-2">
            Images du chapitre *
          </label>
          <p className="text-gray-400 text-sm mb-3">
            {chapterType === 'premium'
              ? 'Uploadez les images qui seront affichées une fois le chapitre passé en gratuit.'
              : 'Uploadez les images du chapitre (fichiers ou URLs). Les images seront téléchargées sur le serveur.'}
          </p>
          <ImageUploader
            type="chapter"
            mangaSlug={slug}
            chapterNumber={String(chapterNumber)}
            multiple={true}
            onUploadComplete={handleUploadComplete}
            onError={handleUploadError}
          />
        </div>

        {/* Uploaded Images Preview */}
        {uploadedImages.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-semibold">
                Images uploadées ({uploadedImages.length})
              </h3>
              <button
                type="button"
                onClick={() => setUploadedImages([])}
                className="text-red-400 hover:text-red-300 text-sm"
              >
                Tout supprimer
              </button>
            </div>
            <p className="text-gray-500 text-xs mb-2">
              Glissez-déposez les images pour les réorganiser
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-96 overflow-y-auto p-2 bg-[#0f0f0f] rounded-lg">
              {uploadedImages.map((path, index) => (
                <div
                  key={index}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`aspect-[3/4] bg-[#2a2a2a] rounded overflow-hidden relative group cursor-grab active:cursor-grabbing transition-all ${
                    draggedIndex === index ? 'opacity-50 scale-95' : ''
                  } ${
                    dragOverIndex === index && draggedIndex !== index
                      ? 'ring-2 ring-[#3A80A3] scale-105'
                      : ''
                  }`}
                >
                  <img
                    src={path}
                    alt={`Page ${index + 1}`}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                  {/* Page number */}
                  <span className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs text-center py-1">
                    {index + 1}
                  </span>
                  {/* Drag indicator */}
                  <div className="absolute top-1 left-1 p-1 bg-black/50 rounded opacity-50 group-hover:opacity-100">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm0 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-2 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm8-14a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-2 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm2 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm6-12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-2 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm2 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"/>
                    </svg>
                  </div>
                  {/* Action buttons on hover */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                    {/* Move up */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); moveImage(index, index - 1); }}
                      disabled={index === 0}
                      className="p-1 bg-white/20 rounded hover:bg-white/30 disabled:opacity-30"
                      title="Déplacer vers la gauche"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    {/* Move down */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); moveImage(index, index + 1); }}
                      disabled={index === uploadedImages.length - 1}
                      className="p-1 bg-white/20 rounded hover:bg-white/30 disabled:opacity-30"
                      title="Déplacer vers la droite"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    {/* Delete */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeImage(index); }}
                      className="p-1 bg-red-500/50 rounded hover:bg-red-500/70"
                      title="Supprimer"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </>
        )}

        {/* Actions */}
        <div className="flex gap-4 pt-4">
          <button
            type="submit"
            disabled={
              submitting ||
              (chapterType === 'normal' && uploadedImages.length === 0) ||
              (chapterType === 'normal' && publishMode === 'schedule' && !scheduledDate) ||
              (chapterType === 'premium' && !patreonUrl) ||
              (chapterType === 'premium' && scheduleFreeRelease && !scheduledFreeDate)
            }
            className={`flex-1 font-bold py-3 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
              chapterType === 'premium'
                ? 'bg-gradient-to-br from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 text-white'
                : publishMode === 'schedule'
                ? 'bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3A80A3] text-white'
                : 'bg-gradient-to-br from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 text-white'
            }`}
          >
            {submitting ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {chapterType === 'premium' ? 'Ajout en cours...' : publishMode === 'schedule' ? 'Planification en cours...' : 'Publication en cours...'}
              </>
            ) : chapterType === 'premium' ? (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
                Ajouter chapitre Premium
              </>
            ) : publishMode === 'schedule' ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Planifier le chapitre ({uploadedImages.length} images)
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Publier le chapitre ({uploadedImages.length} images)
              </>
            )}
          </button>
          <Link
            href={`/admin/manga/edit/${slug}`}
            className="px-6 py-3 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-bold rounded-lg transition-colors"
          >
            Annuler
          </Link>
        </div>
      </form>
    </div>
  );
}
