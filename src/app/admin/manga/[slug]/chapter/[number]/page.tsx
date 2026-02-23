'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Manga, Chapter } from '@/types';
import ImageUploader from '@/components/ImageUploader';

export default function EditChapterPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;
  const chapterNum = parseInt(params?.number as string);

  const [manga, setManga] = useState<Manga | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingThumbnail, setRefreshingThumbnail] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Form data
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterThumbnail, setChapterThumbnail] = useState('');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [convertToNormal, setConvertToNormal] = useState(false);

  // Premium to free scheduling
  const [hasScheduledFreeAt, setHasScheduledFreeAt] = useState(false);
  const [scheduledFreeDate, setScheduledFreeDate] = useState('');
  const [scheduledFreeTime, setScheduledFreeTime] = useState('12:00');

  useEffect(() => {
    const fetchManga = async () => {
      try {
        // Use admin API to include scheduled chapters
        const res = await fetch(`/api/admin/manga?slug=${slug}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.manga) {
            setManga(data.manga);
            const foundChapter = data.manga.chapters.find((ch: Chapter) => ch.number === chapterNum);
            if (foundChapter) {
              setChapter(foundChapter);
              setChapterTitle(foundChapter.title);
              setChapterThumbnail(foundChapter.thumbnail || '');
              setUploadedImages(foundChapter.images.map((img: { url: string }) => img.url));
              setIsPremium(foundChapter.type === 'PREMIUM');

              // Load scheduledFreeAt if present
              if (foundChapter.scheduledFreeAt) {
                const date = new Date(foundChapter.scheduledFreeAt);
                setHasScheduledFreeAt(true);
                setScheduledFreeDate(date.toISOString().split('T')[0]);
                setScheduledFreeTime(date.toTimeString().slice(0, 5));
              }
            }
          }
        }
      } catch (error) {
        console.error('Error fetching manga:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchManga();
  }, [slug, chapterNum]);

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

  // Rafraîchir la thumbnail depuis Naver
  const refreshThumbnailFromNaver = async () => {
    if (!manga?.naverSourceUrl) {
      setMessage({ type: 'error', text: 'Aucune URL Naver configurée pour ce manga' });
      return;
    }

    setRefreshingThumbnail(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/admin/naver-thumbnails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fetch-single',
          naverUrl: manga.naverSourceUrl,
          chapterNumber: chapterNum,
        }),
      });

      const data = await res.json();

      if (res.ok && data.thumbnail) {
        setChapterThumbnail(data.thumbnail);
        setMessage({ type: 'success', text: 'Thumbnail récupérée depuis Naver !' });
      } else {
        setMessage({ type: 'error', text: data.error || 'Impossible de récupérer la thumbnail' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la récupération de la thumbnail' });
    }

    setRefreshingThumbnail(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage({ type: '', text: '' });

    // For premium chapters being converted to normal, images are required
    if ((convertToNormal || !isPremium) && uploadedImages.length === 0) {
      setMessage({ type: 'error', text: 'Veuillez ajouter au moins une image' });
      setSubmitting(false);
      return;
    }

    try {
      // Helper function to convert Paris time to ISO string
      const parisTimeToISO = (date: string, time: string): string => {
        const [year, month, day] = date.split('-').map(Number);
        const isDST = (() => {
          if (month > 3 && month < 10) return true;
          if (month < 3 || month > 10) return false;
          const lastSunday = new Date(year, month, 0);
          while (lastSunday.getDay() !== 0) lastSunday.setDate(lastSunday.getDate() - 1);
          if (month === 3) return day >= lastSunday.getDate();
          return day < lastSunday.getDate();
        })();
        const offset = isDST ? '+02:00' : '+01:00';
        const dateTimeStr = `${date}T${time}:00${offset}`;
        return new Date(dateTimeStr).toISOString();
      };

      // Build updates object
      const updates: {
        title: string;
        thumbnail?: string;
        images: string[];
        scheduledFreeAt?: string | null;
      } = {
        title: chapterTitle || `Chapitre ${chapterNum}`,
        thumbnail: chapterThumbnail || undefined,
        images: uploadedImages,
      };

      // Handle scheduledFreeAt for premium chapters (only if not converting to normal)
      if (isPremium && !convertToNormal) {
        if (hasScheduledFreeAt && scheduledFreeDate) {
          updates.scheduledFreeAt = parisTimeToISO(scheduledFreeDate, scheduledFreeTime);
        } else {
          updates.scheduledFreeAt = null;
        }
      }

      const res = await fetch('/api/admin/chapters', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mangaSlug: slug,
          chapterNumber: chapterNum,
          convertToNormal: isPremium && convertToNormal,
          updates,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
        setTimeout(() => {
          router.push(`/admin/manga/edit/${slug}`);
        }, 1500);
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la modification' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la modification du chapitre' });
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

  if (!manga || !chapter) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Chapitre non trouvé</p>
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
          <span className="text-white">Modifier le chapitre {chapterNum}</span>
        </div>
        <h1 className="text-3xl font-bold text-white">Modifier le chapitre {chapterNum}</h1>
        <p className="text-gray-400 mt-1">
          Modifier le chapitre de <span className="text-white">{manga.title}</span>
        </p>
        {manga.naverSourceUrl && (
          <p className="text-green-400 text-sm mt-2 flex items-center gap-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Thumbnail Naver automatique disponible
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
        {/* Chapter Number (read-only) */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-white font-semibold mb-2">
              Numéro du chapitre
            </label>
            <input
              type="number"
              value={chapterNum}
              disabled
              className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-3 text-gray-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-white font-semibold mb-2">
              Titre du chapitre (optionnel)
            </label>
            <input
              type="text"
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder={`Chapitre ${chapterNum}`}
              className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#3A80A3]"
            />
          </div>
        </div>

        {/* Premium Chapter Notice */}
        {isPremium && (
          <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-lg space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-r from-orange-500 to-amber-500 rounded-lg">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <div>
                <h3 className="text-orange-400 font-bold">Chapitre Premium</h3>
                <p className="text-gray-400 text-sm">Ce chapitre redirige actuellement vers Patreon</p>
              </div>
            </div>

            {/* Schedule free release */}
            {!convertToNormal && (
              <div className="pt-3 border-t border-orange-500/20">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasScheduledFreeAt}
                    onChange={(e) => setHasScheduledFreeAt(e.target.checked)}
                    className="w-5 h-5 rounded border-orange-500/50 bg-[#1a1a1a] text-orange-500 focus:ring-orange-500 focus:ring-offset-0"
                  />
                  <div>
                    <span className="text-white font-medium">Planifier le passage en gratuit</span>
                    <p className="text-gray-500 text-xs">Le chapitre deviendra automatiquement accessible à tous à la date prévue</p>
                  </div>
                </label>

                {hasScheduledFreeAt && (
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
                          required={hasScheduledFreeAt}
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
            )}

            {/* Convert to normal section */}
            <div className={`pt-3 ${!convertToNormal && hasScheduledFreeAt ? 'border-t border-orange-500/20' : ''}`}>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={convertToNormal}
                  onChange={(e) => setConvertToNormal(e.target.checked)}
                  className="w-5 h-5 rounded border-orange-500/50 bg-[#0a0a0a] text-green-500 focus:ring-green-500 focus:ring-offset-0"
                />
                <span className="text-white font-medium group-hover:text-green-400 transition-colors">
                  Passer en chapitre public maintenant
                </span>
              </label>

              {convertToNormal && (
                <p className="mt-3 text-green-400 text-sm flex items-center gap-2">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Ajoutez les images ci-dessous pour convertir ce chapitre en chapitre normal
                </p>
              )}
            </div>
          </div>
        )}

        {/* Thumbnail */}
        <div>
          <label className="block text-white font-semibold mb-2">
            Thumbnail du chapitre
          </label>
          <div className="flex gap-4">
            <div className="flex-1">
              <input
                type="text"
                value={chapterThumbnail}
                onChange={(e) => setChapterThumbnail(e.target.value)}
                placeholder="URL de la thumbnail (optionnel)"
                className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#3A80A3]"
              />
            </div>
            {manga.naverSourceUrl && (
              <button
                type="button"
                onClick={refreshThumbnailFromNaver}
                disabled={refreshingThumbnail}
                className="px-4 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
              >
                {refreshingThumbnail ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Récupération...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Récupérer depuis Naver
                  </>
                )}
              </button>
            )}
          </div>
          {chapterThumbnail && (
            <div className="mt-3 w-40 h-24 rounded-lg overflow-hidden bg-[#0f0f0f]">
              <img
                src={chapterThumbnail}
                alt="Thumbnail preview"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          )}
        </div>

        {/* Images Upload */}
        <div>
          <label className="block text-white font-semibold mb-2">
            Images du chapitre *
          </label>
          <p className="text-gray-400 text-sm mb-3">
            Ajoutez ou modifiez les images du chapitre. Vous pouvez réorganiser ou supprimer des images existantes.
          </p>
          <ImageUploader
            type="chapter"
            mangaSlug={slug}
            chapterNumber={String(chapterNum)}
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
                Images du chapitre ({uploadedImages.length})
              </h3>
              <button
                type="button"
                onClick={() => setUploadedImages([])}
                className="text-red-400 hover:text-red-300 text-sm"
              >
                Tout supprimer
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-96 overflow-y-auto p-2 bg-[#0f0f0f] rounded-lg">
              {uploadedImages.map((path, index) => (
                <div
                  key={index}
                  className="aspect-[3/4] bg-[#2a2a2a] rounded overflow-hidden relative group"
                >
                  <img
                    src={path}
                    alt={`Page ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {/* Page number */}
                  <span className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs text-center py-1">
                    {index + 1}
                  </span>
                  {/* Action buttons on hover */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                    {/* Move up */}
                    <button
                      type="button"
                      onClick={() => moveImage(index, index - 1)}
                      disabled={index === 0}
                      className="p-1 bg-white/20 rounded hover:bg-white/30 disabled:opacity-30"
                      title="Déplacer vers le haut"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    {/* Move down */}
                    <button
                      type="button"
                      onClick={() => moveImage(index, index + 1)}
                      disabled={index === uploadedImages.length - 1}
                      className="p-1 bg-white/20 rounded hover:bg-white/30 disabled:opacity-30"
                      title="Déplacer vers le bas"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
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

        {/* Actions */}
        <div className="flex gap-4 pt-4">
          <button
            type="submit"
            disabled={submitting || uploadedImages.length === 0 || (isPremium && hasScheduledFreeAt && !scheduledFreeDate)}
            className="flex-1 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] hover:from-[#3A80A3] hover:to-[#1a5a7a] text-white font-bold py-3 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Modification en cours...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Sauvegarder les modifications ({uploadedImages.length} images)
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
