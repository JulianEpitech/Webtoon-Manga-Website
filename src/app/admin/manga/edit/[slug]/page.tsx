'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Manga, Chapter } from '@/types';
import ImageUploader from '@/components/ImageUploader';

const DEFAULT_GENRES = [
  'Action', 'Aventure', 'Comedie', 'Drame', 'Fantasy',
  'Horreur', 'Mystere', 'Romance', 'Sci-Fi', 'Slice of Life',
  'Sports', 'Surnaturel', 'Thriller', 'Isekai', 'Martial Arts',
  'School Life', 'Psychological', 'Historical', 'Mecha', 'Ecchi'
];

interface ThumbnailData {
  number: number;
  title: string;
  thumbnail: string;
  date: string;
}

// Alias for backwards compatibility
type NaverThumbnail = ThumbnailData;

export default function EditMangaPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState<'info' | 'chapters' | 'thumbnails'>('info');

  // Form data
  const [formData, setFormData] = useState({
    title: '',
    alternativeTitles: [] as string[],
    slug: '',
    description: '',
    cover: '',
    banner: '',
    type: 'webtoon' as 'manga' | 'webtoon',
    status: 'ongoing' as 'ongoing' | 'completed' | 'hiatus',
    author: '',
    artist: '',
    genres: [] as string[],
    naverSourceUrl: '',
    themeColor: '#3A80A3',
    isAdult: false,
  });

  // Alternative titles input
  const [altTitleInput, setAltTitleInput] = useState('');

  // Custom genres
  const [customGenres, setCustomGenres] = useState<string[]>([]);
  const [newGenreInput, setNewGenreInput] = useState('');
  const [savingGenre, setSavingGenre] = useState(false);

  // Chapters data
  const [chapters, setChapters] = useState<Chapter[]>([]);

  // Chapter editing
  const [deletingChapter, setDeletingChapter] = useState<number | null>(null);

  // Comments data
  const [commentsCount, setCommentsCount] = useState<{[key: number]: number}>({});

  // Views data
  const [viewsCount, setViewsCount] = useState<{[key: string]: number}>({});

  // Naver thumbnails
  const [naverUrl, setNaverUrl] = useState('');
  const [scrapingThumbnails, setScrapingThumbnails] = useState(false);
  const [scrapedThumbnails, setScrapedThumbnails] = useState<NaverThumbnail[]>([]);
  const [applyingThumbnails, setApplyingThumbnails] = useState(false);

  // Kakao thumbnails
  const [kakaoUrl, setKakaoUrl] = useState('');
  const [scrapingKakaoThumbnails, setScrapingKakaoThumbnails] = useState(false);
  const [scrapedKakaoThumbnails, setScrapedKakaoThumbnails] = useState<ThumbnailData[]>([]);
  const [applyingKakaoThumbnails, setApplyingKakaoThumbnails] = useState(false);

  useEffect(() => {
    // Récupérer les données du manga depuis l'API pour avoir les infos à jour
    const fetchManga = async () => {
      try {
        const res = await fetch(`/api/admin/manga?slug=${slug}`);
        const data = await res.json();
        if (data.success && data.manga) {
          const manga = data.manga;
          setFormData({
            title: manga.title,
            alternativeTitles: manga.alternativeTitles || [],
            slug: manga.slug,
            description: manga.description || '',
            cover: manga.cover,
            banner: manga.banner || '',
            type: manga.type,
            status: manga.status,
            author: manga.author || '',
            artist: manga.artist || '',
            genres: manga.genres || [],
            naverSourceUrl: manga.naverSourceUrl || '',
            themeColor: manga.themeColor || '#3A80A3',
            isAdult: manga.isAdult || false,
          });
          setChapters(manga.chapters);
          if (manga.naverSourceUrl) {
            setNaverUrl(manga.naverSourceUrl);
          }
        }
      } catch (error) {
        console.error('Error fetching manga:', error);
      } finally {
        setLoading(false);
      }
    };

    // Charger les genres personnalisés
    const fetchCustomGenres = async () => {
      try {
        const res = await fetch('/api/admin/genres');
        const data = await res.json();
        if (data.success && data.genres) {
          const newGenres = data.genres.filter((g: string) => !DEFAULT_GENRES.includes(g));
          setCustomGenres(newGenres);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des genres:', error);
      }
    };

    if (slug) {
      fetchManga();
      fetchCustomGenres();
      fetchCommentsCount();
      fetchViewsCount();
    }
  }, [slug]);

  // Tous les genres disponibles (défauts + personnalisés)
  const allGenres = [...DEFAULT_GENRES, ...customGenres];

  const fetchCommentsCount = async () => {
    try {
      const res = await fetch(`/api/comments?mangaSlug=${slug}&countOnly=true`);
      if (res.ok) {
        const data = await res.json();
        setCommentsCount(data.countByChapter || {});
      }
    } catch (error) {
      console.error('Error fetching comments count:', error);
    }
  };

  const fetchViewsCount = async () => {
    try {
      const res = await fetch(`/api/views?mangaSlug=${slug}`);
      if (res.ok) {
        const data = await res.json();
        setViewsCount(data.views || {});
      }
    } catch (error) {
      console.error('Error fetching views count:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const toggleGenre = (genre: string) => {
    setFormData({
      ...formData,
      genres: formData.genres.includes(genre)
        ? formData.genres.filter((g) => g !== genre)
        : [...formData.genres, genre],
    });
  };

  // Alternative titles functions
  const addAlternativeTitle = () => {
    const title = altTitleInput.trim();
    if (title && !formData.alternativeTitles.includes(title)) {
      setFormData({
        ...formData,
        alternativeTitles: [...formData.alternativeTitles, title],
      });
      setAltTitleInput('');
    }
  };

  const removeAlternativeTitle = (title: string) => {
    setFormData({
      ...formData,
      alternativeTitles: formData.alternativeTitles.filter(t => t !== title),
    });
  };

  // Add custom genre function
  const addCustomGenre = async () => {
    const genre = newGenreInput.trim();
    if (genre && !allGenres.includes(genre)) {
      setSavingGenre(true);
      try {
        const res = await fetch('/api/admin/genres', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: genre }),
        });

        if (res.ok) {
          setCustomGenres([...customGenres, genre]);
          setFormData({
            ...formData,
            genres: [...formData.genres, genre],
          });
          setNewGenreInput('');
        } else {
          const data = await res.json();
          setMessage({ type: 'error', text: data.error || 'Erreur lors de l\'ajout du genre' });
        }
      } catch {
        setMessage({ type: 'error', text: 'Erreur serveur' });
      }
      setSavingGenre(false);
    }
  };

  // Delete custom genre function
  const deleteCustomGenre = async (genre: string) => {
    if (!confirm(`Supprimer le genre "${genre}" ? Il restera sur les mangas existants mais ne sera plus proposé.`)) return;

    try {
      const res = await fetch(`/api/admin/genres?name=${encodeURIComponent(genre)}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setCustomGenres(customGenres.filter(g => g !== genre));
        setMessage({ type: 'success', text: `Genre "${genre}" supprimé` });
      } else {
        const data = await res.json();
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la suppression' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Erreur serveur' });
    }
  };

  // Handle cover upload
  const handleCoverUpload = (paths: string[]) => {
    if (paths.length > 0) {
      setFormData(prev => ({ ...prev, cover: paths[0] }));
      setMessage({ type: 'success', text: 'Couverture uploadée !' });
    }
  };

  // Handle banner upload
  const handleBannerUpload = (paths: string[]) => {
    if (paths.length > 0) {
      setFormData(prev => ({ ...prev, banner: paths[0] }));
      setMessage({ type: 'success', text: 'Bannière uploadée !' });
    }
  };

  const handleUploadError = (error: string) => {
    setMessage({ type: 'error', text: error });
  };

  // Supprimer la cover (fichier + données)
  const deleteCover = async () => {
    if (!formData.cover) return;

    try {
      // Supprimer le fichier physique via l'API
      await fetch(`/api/admin/upload?path=${encodeURIComponent(formData.cover)}`, {
        method: 'DELETE',
      });
      setFormData(prev => ({ ...prev, cover: '' }));
      setMessage({ type: 'success', text: 'Cover supprimée' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la suppression' });
    }
  };

  // Supprimer la bannière (fichier + données)
  const deleteBanner = async () => {
    if (!formData.banner) return;

    try {
      // Supprimer le fichier physique via l'API
      await fetch(`/api/admin/upload?path=${encodeURIComponent(formData.banner)}`, {
        method: 'DELETE',
      });
      setFormData(prev => ({ ...prev, banner: '' }));
      setMessage({ type: 'success', text: 'Bannière supprimée' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la suppression' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/manga', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          originalSlug: slug,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: 'Manga modifié avec succès !' });
        setTimeout(() => {
          router.push('/admin/manga/list');
        }, 1500);
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la modification' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la modification' });
      console.error(error);
    }
    setSubmitting(false);
  };

  const deleteChapter = async (chapterNumber: number) => {
    if (!confirm(`Supprimer le chapitre ${chapterNumber} ?`)) return;

    setDeletingChapter(chapterNumber);
    try {
      const res = await fetch(`/api/admin/chapters?mangaSlug=${slug}&chapterNumber=${chapterNumber}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setChapters(chapters.filter(ch => ch.number !== chapterNumber));
        setMessage({ type: 'success', text: `Chapitre ${chapterNumber} supprimé` });
      } else {
        const data = await res.json();
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la suppression' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la suppression' });
    }
    setDeletingChapter(null);
  };

  // Sauvegarder l'URL Naver
  const saveNaverUrl = async (url: string) => {
    try {
      const res = await fetch('/api/admin/manga', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          naverSourceUrl: url,
          originalSlug: slug,
        }),
      });

      if (res.ok) {
        setFormData(prev => ({ ...prev, naverSourceUrl: url }));
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  };

  // Récupérer les thumbnails depuis Naver
  const scrapeNaverThumbnails = async () => {
    if (!naverUrl.trim()) {
      setMessage({ type: 'error', text: 'Veuillez entrer une URL Naver' });
      return;
    }

    setScrapingThumbnails(true);
    setMessage({ type: '', text: '' });

    try {
      // D'abord sauvegarder l'URL
      await saveNaverUrl(naverUrl);

      const res = await fetch('/api/admin/naver-thumbnails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'scrape', naverUrl }),
      });

      const data = await res.json();

      if (res.ok) {
        setScrapedThumbnails(data.thumbnails);
        setMessage({ type: 'success', text: `${data.count} thumbnails récupérées ! URL enregistrée.` });
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors du scraping' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors du scraping' });
    }

    setScrapingThumbnails(false);
  };

  // Appliquer les thumbnails aux chapitres
  const applyThumbnails = async () => {
    if (scrapedThumbnails.length === 0) {
      setMessage({ type: 'error', text: 'Aucune thumbnail à appliquer' });
      return;
    }

    setApplyingThumbnails(true);

    try {
      const res = await fetch('/api/admin/naver-thumbnails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply',
          mangaSlug: slug,
          thumbnails: scrapedThumbnails,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
        // Aussi sauvegarder l'URL Naver dans le manga
        await fetch('/api/admin/manga', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            naverSourceUrl: naverUrl,
            originalSlug: slug,
          }),
        });
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de l\'application' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'application' });
    }

    setApplyingThumbnails(false);
  };

  // Récupérer les thumbnails depuis Kakao
  const scrapeKakaoThumbnails = async () => {
    if (!kakaoUrl.trim()) {
      setMessage({ type: 'error', text: 'Veuillez entrer une URL Kakao' });
      return;
    }

    setScrapingKakaoThumbnails(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/admin/kakao-thumbnails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'scrape', kakaoUrl }),
      });

      const data = await res.json();

      if (res.ok) {
        setScrapedKakaoThumbnails(data.thumbnails);
        setMessage({ type: 'success', text: `${data.count} thumbnails Kakao récupérées !` });
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors du scraping Kakao' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors du scraping Kakao' });
    }

    setScrapingKakaoThumbnails(false);
  };

  // Appliquer les thumbnails Kakao aux chapitres
  const applyKakaoThumbnails = async () => {
    if (scrapedKakaoThumbnails.length === 0) {
      setMessage({ type: 'error', text: 'Aucune thumbnail Kakao à appliquer' });
      return;
    }

    setApplyingKakaoThumbnails(true);

    try {
      const res = await fetch('/api/admin/kakao-thumbnails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply',
          mangaSlug: slug,
          thumbnails: scrapedKakaoThumbnails,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de l\'application' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'application' });
    }

    setApplyingKakaoThumbnails(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  const sortedChapters = [...chapters].sort((a, b) => b.number - a.number);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Modifier un Manga</h1>
          <p className="text-gray-400">Modifiez les informations du manga</p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/admin/manga/${slug}/bulk-upload`}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            Upload en masse
          </Link>
          <Link
            href={`/admin/manga/${slug}/add-chapter`}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Ajouter un chapitre
          </Link>
        </div>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.type === 'success'
            ? 'bg-green-500/20 border border-green-500/50 text-green-400'
            : 'bg-red-500/20 border border-red-500/50 text-red-400'
        }`}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('info')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'info'
              ? 'bg-[#3A80A3] text-white'
              : 'bg-[#1a1a1a] text-gray-400 hover:text-white'
          }`}
        >
          Informations
        </button>
        <button
          onClick={() => setActiveTab('chapters')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
            activeTab === 'chapters'
              ? 'bg-[#3A80A3] text-white'
              : 'bg-[#1a1a1a] text-gray-400 hover:text-white'
          }`}
        >
          Liste des chapitres
          <span className="px-2 py-0.5 bg-black/20 rounded text-sm">{chapters.length}</span>
        </button>
        <button
          onClick={() => setActiveTab('thumbnails')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'thumbnails'
              ? 'bg-[#3A80A3] text-white'
              : 'bg-[#1a1a1a] text-gray-400 hover:text-white'
          }`}
        >
          Thumbnails
        </button>
      </div>

      {/* Tab: Informations */}
      {activeTab === 'info' && (
        <form onSubmit={handleSubmit} className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-8 space-y-6">
          {/* Title */}
          <div>
            <label className="block text-white font-semibold mb-2">Titre *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3]"
              required
            />
          </div>

          {/* Slug (read-only) */}
          <div>
            <label className="block text-white font-semibold mb-2">Slug (auto-généré)</label>
            <input
              type="text"
              value={formData.slug}
              disabled
              className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-gray-500 focus:outline-none cursor-not-allowed"
            />
          </div>

          {/* Alternative Titles */}
          <div>
            <label className="block text-white font-semibold mb-2">Titres alternatifs</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={altTitleInput}
                onChange={(e) => setAltTitleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addAlternativeTitle();
                  }
                }}
                placeholder="Ajouter un titre alternatif..."
                className="flex-1 bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3]"
              />
              <button
                type="button"
                onClick={addAlternativeTitle}
                className="px-4 py-2 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
            {formData.alternativeTitles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.alternativeTitles.map((title, index) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-[#2a2a2a] text-white rounded-full text-sm flex items-center gap-2"
                  >
                    {title}
                    <button
                      type="button"
                      onClick={() => removeAlternativeTitle(title)}
                      className="text-gray-400 hover:text-red-400"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="text-gray-500 text-xs mt-1">Titres en anglais, japonais, coréen, etc. pour améliorer la recherche</p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-white font-semibold mb-2">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={4}
              placeholder="Optionnel - Synopsis du manga"
              className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#3A80A3] resize-none"
            />
          </div>

          {/* Author and Artist */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-white font-semibold mb-2">Auteur</label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleInputChange}
                placeholder="Optionnel"
                className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#3A80A3]"
              />
            </div>
            <div>
              <label className="block text-white font-semibold mb-2">Artiste</label>
              <input
                type="text"
                name="artist"
                value={formData.artist}
                onChange={handleInputChange}
                placeholder="Optionnel"
                className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#3A80A3]"
              />
            </div>
          </div>

          {/* Theme Color */}
          <div>
            <label className="block text-white font-semibold mb-2">Couleur du thème</label>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formData.themeColor}
                  onChange={(e) => setFormData({ ...formData, themeColor: e.target.value })}
                  className="w-16 h-12 rounded-lg cursor-pointer bg-[#0f0f0f] border-2 border-[#3A80A3]/30"
                />
                <div>
                  <p className="text-xs text-gray-500 mb-1">Sélectionner une couleur</p>
                  <input
                    type="text"
                    value={formData.themeColor}
                    onChange={(e) => setFormData({ ...formData, themeColor: e.target.value })}
                    placeholder="#3A80A3"
                    className="w-32 px-3 py-2 bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg text-white text-sm focus:outline-none focus:border-[#3A80A3]"
                  />
                </div>
              </div>
              <div className="flex-1 flex items-center gap-3 p-3 bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg">
                <span className="text-sm text-gray-400">Aperçu:</span>
                <div
                  className="px-4 py-2 rounded-lg text-white font-semibold text-sm"
                  style={{ backgroundColor: formData.themeColor }}
                >
                  Bouton exemple
                </div>
                <div
                  className="w-12 h-12 rounded-full blur-xl opacity-60"
                  style={{ backgroundColor: formData.themeColor }}
                />
              </div>
            </div>
          </div>

          {/* Adult Content */}
          <div className="flex items-center gap-3 p-4 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg">
            <input
              type="checkbox"
              id="isAdult"
              checked={formData.isAdult}
              onChange={(e) => setFormData({ ...formData, isAdult: e.target.checked })}
              className="w-5 h-5 rounded border-[#2a2a2a] bg-[#1a1a1a] text-red-500 focus:ring-red-500 focus:ring-offset-0 cursor-pointer"
            />
            <label htmlFor="isAdult" className="flex items-center gap-2 cursor-pointer">
              <span className="text-white font-medium">Contenu pour adultes (+18)</span>
              <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full font-semibold">+18</span>
            </label>
          </div>

          {/* Cover Image Upload */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-white font-semibold mb-2">Couverture *</label>
              <div className="space-y-4">
                {formData.cover ? (
                  <div className="flex items-start gap-4">
                    <div className="w-24 h-36 rounded-lg overflow-hidden bg-[#0f0f0f] flex-shrink-0 border-2 border-green-500">
                      <img
                        src={formData.cover}
                        alt="Cover actuelle"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder.png';
                        }}
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-green-400 text-sm flex items-center gap-1">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Cover uploadée
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs mb-3 break-all">{formData.cover}</p>
                      <button
                        type="button"
                        onClick={deleteCover}
                        className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm rounded-lg flex items-center gap-1 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Supprimer la cover
                      </button>
                    </div>
                  </div>
                ) : (
                  <ImageUploader
                    type="cover"
                    mangaSlug={slug}
                    multiple={false}
                    onUploadComplete={handleCoverUpload}
                    onError={handleUploadError}
                  />
                )}
              </div>
            </div>

            {/* Banner Image Upload */}
            <div>
              <label className="block text-white font-semibold mb-2">Bannière (optionnel)</label>
              <div className="space-y-4">
                {formData.banner ? (
                  <div className="flex items-start gap-4">
                    <div className="w-48 h-24 rounded-lg overflow-hidden bg-[#0f0f0f] flex-shrink-0 border-2 border-green-500">
                      <img
                        src={formData.banner}
                        alt="Bannière actuelle"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder.png';
                        }}
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-green-400 text-sm flex items-center gap-1">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Bannière uploadée
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs mb-3 break-all">{formData.banner}</p>
                      <button
                        type="button"
                        onClick={deleteBanner}
                        className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm rounded-lg flex items-center gap-1 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Supprimer la bannière
                      </button>
                    </div>
                  </div>
                ) : (
                  <ImageUploader
                    type="banner"
                    mangaSlug={slug}
                    multiple={false}
                    onUploadComplete={handleBannerUpload}
                    onError={handleUploadError}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Type and Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-white font-semibold mb-2">Type *</label>
              <select
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3]"
              >
                <option value="manga">Manga</option>
                <option value="webtoon">Webtoon</option>
              </select>
            </div>
            <div>
              <label className="block text-white font-semibold mb-2">Statut *</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3]"
              >
                <option value="ongoing">En cours</option>
                <option value="completed">Terminé</option>
                <option value="hiatus">En pause</option>
              </select>
            </div>
          </div>

          {/* Genres */}
          <div>
            <label className="block text-white font-semibold mb-4">Genres</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {allGenres.map((genre) => {
                const isCustom = customGenres.includes(genre);
                return (
                  <div key={genre} className="relative group inline-flex">
                    <button
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                        formData.genres.includes(genre)
                          ? 'bg-[#3A80A3] text-white'
                          : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
                      } ${isCustom ? 'pr-7' : ''}`}
                    >
                      {genre}
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCustomGenre(genre);
                        }}
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-red-500/80 hover:bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Supprimer ce genre"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {/* Add custom genre */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newGenreInput}
                onChange={(e) => setNewGenreInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomGenre();
                  }
                }}
                placeholder="Ajouter un nouveau genre..."
                className="flex-1 px-4 py-2 bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg text-white placeholder-gray-600 text-sm focus:outline-none focus:border-[#3A80A3]"
              />
              <button
                type="button"
                onClick={addCustomGenre}
                disabled={savingGenre}
                className="px-4 py-2 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white rounded-lg transition-colors text-sm disabled:opacity-50"
              >
                {savingGenre ? 'Ajout...' : 'Ajouter'}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4 pt-6">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] hover:from-[#3A80A3] hover:to-[#1a5a7a] text-white font-bold py-3 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Modification en cours...' : 'Modifier le Manga'}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-bold rounded-lg transition-colors"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Tab: Liste des chapitres */}
      {activeTab === 'chapters' && (
        <div className="space-y-4">
          {/* Chapters List */}
          <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a]">
            <div className="p-4 border-b border-[#2a2a2a] flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Chapitres ({chapters.length})
              </h3>
              <div className="flex gap-2">
                <Link
                  href={`/admin/manga/${slug}/bulk-upload`}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  En masse
                </Link>
                <Link
                  href={`/admin/manga/${slug}/add-chapter`}
                  className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Ajouter
                </Link>
              </div>
            </div>

            {chapters.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-gray-500 mb-4">Aucun chapitre pour ce manga</p>
                <Link
                  href={`/admin/manga/${slug}/add-chapter`}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Ajouter le premier chapitre
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#2a2a2a] max-h-[600px] overflow-y-auto">
                {sortedChapters.map((chapter) => (
                  <div
                    key={chapter.number}
                    className="p-4 hover:bg-[#252525] transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      {/* Thumbnail */}
                      <div className="w-20 h-14 flex-shrink-0 rounded overflow-hidden bg-[#2a2a2a]">
                        {chapter.thumbnail ? (
                          <img
                            src={chapter.thumbnail}
                            alt={`Chapitre ${chapter.number}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-600">
                            <span className="text-lg font-bold">{chapter.number}</span>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-grow min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium">
                            Chapitre {chapter.number}
                          </span>
                          {chapter.type === 'PREMIUM' && (
                            <span className="px-2 py-0.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs rounded-full font-medium flex items-center gap-1">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                              Premium
                            </span>
                          )}
                          {!chapter.thumbnail && (
                            <span className="px-1.5 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded">
                              Sans thumbnail
                            </span>
                          )}
                        </div>
                        {chapter.title && chapter.title !== `Chapitre ${chapter.number}` && (
                          <p className="text-gray-400 text-sm truncate">{chapter.title}</p>
                        )}
                        <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                          <span>{chapter.images.length} pages</span>
                          <span>{new Date(chapter.releaseDate).toLocaleDateString('fr-FR')}</span>
                          <span className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            {viewsCount[String(chapter.number)] || 0} vues
                          </span>
                          {commentsCount[chapter.number] !== undefined && commentsCount[chapter.number] > 0 && (
                            <span className="flex items-center gap-1">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                              </svg>
                              {commentsCount[chapter.number]}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/read/${slug}/${chapter.number}`}
                          target="_blank"
                          className="p-2 text-gray-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
                          title="Voir le chapitre"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </Link>
                        <Link
                          href={`/admin/manga/${slug}/chapter/${chapter.number}`}
                          className="p-2 text-gray-400 hover:text-[#3A80A3] hover:bg-[#2a2a2a] rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </Link>
                        <button
                          onClick={() => deleteChapter(chapter.number)}
                          disabled={deletingChapter === chapter.number}
                          className="p-2 text-gray-400 hover:text-red-400 hover:bg-[#2a2a2a] rounded-lg transition-colors disabled:opacity-50"
                          title="Supprimer"
                        >
                          {deletingChapter === chapter.number ? (
                            <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                          ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Thumbnails Naver */}
      {activeTab === 'thumbnails' && (
        <div className="space-y-6">
          {/* Naver URL Input */}
          <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              {formData.naverSourceUrl ? (
                <svg className="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
              ) : (
                <svg className="w-6 h-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              )}
              Importer les Thumbnails depuis Naver Webtoon
            </h2>
            <p className="text-gray-400 mb-4 text-sm">
              Collez l&apos;URL de la page de liste des chapitres depuis Naver Webtoon pour récupérer automatiquement les thumbnails.
            </p>

            {/* URL Status */}
            {formData.naverSourceUrl && (
              <div className="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-green-400 text-sm">URL Naver enregistrée - Les thumbnails peuvent être récupérées automatiquement lors de l&apos;ajout de chapitres</span>
              </div>
            )}

            <div className="flex gap-3">
              <input
                type="url"
                value={naverUrl}
                onChange={(e) => setNaverUrl(e.target.value)}
                placeholder="https://comic.naver.com/webtoon/list?titleId=845002"
                className="flex-1 bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#3A80A3]"
              />
              <button
                onClick={scrapeNaverThumbnails}
                disabled={scrapingThumbnails || !naverUrl.trim()}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {scrapingThumbnails ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Scraping...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Récupérer
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-blue-400 text-xs">
                <strong>Exemple d&apos;URL:</strong> https://comic.naver.com/webtoon/list?titleId=845002&tab=fri
              </p>
            </div>
          </div>

          {/* Scraped Thumbnails Preview */}
          {scrapedThumbnails.length > 0 && (
            <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white">
                  Thumbnails récupérées ({scrapedThumbnails.length})
                </h3>
                <button
                  onClick={applyThumbnails}
                  disabled={applyingThumbnails}
                  className="px-4 py-2 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {applyingThumbnails ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Application...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Appliquer aux chapitres
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 max-h-[500px] overflow-y-auto">
                {scrapedThumbnails.map((thumb) => (
                  <div key={thumb.number} className="bg-[#0f0f0f] rounded-lg overflow-hidden border border-[#2a2a2a]">
                    <div className="aspect-video relative">
                      <img
                        src={thumb.thumbnail}
                        alt={`Chapitre ${thumb.number}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder-thumb.png';
                        }}
                      />
                    </div>
                    <div className="p-2">
                      <p className="text-white text-sm font-medium">Chapitre {thumb.number}</p>
                      {thumb.date && (
                        <p className="text-gray-500 text-xs">{thumb.date}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Kakao URL Input */}
          <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <svg className="w-6 h-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Importer les Thumbnails depuis Kakao Webtoon
            </h2>
            <p className="text-gray-400 mb-4 text-sm">
              Collez l&apos;URL de la page du webtoon depuis Kakao pour récupérer automatiquement les thumbnails.
            </p>

            <div className="flex gap-3">
              <input
                type="url"
                value={kakaoUrl}
                onChange={(e) => setKakaoUrl(e.target.value)}
                placeholder="https://webtoon.kakao.com/content/titre/4684?tab=episode"
                className="flex-1 bg-[#0f0f0f] border border-yellow-500/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-yellow-500"
              />
              <button
                onClick={scrapeKakaoThumbnails}
                disabled={scrapingKakaoThumbnails || !kakaoUrl.trim()}
                className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {scrapingKakaoThumbnails ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Scraping...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Récupérer
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <p className="text-yellow-400 text-xs">
                <strong>Exemple d&apos;URL:</strong> https://webtoon.kakao.com/content/%EB%AA%B0%EB%9D%BD%ED%95%9C-%EB%AA%85%EA%B0%80%EC%9D%98-%ED%94%8C%EB%A0%88%EC%9D%B4%EC%96%B4/4684?tab=episode
              </p>
            </div>
          </div>

          {/* Scraped Kakao Thumbnails Preview */}
          {scrapedKakaoThumbnails.length > 0 && (
            <div className="bg-[#1a1a1a] rounded-lg border border-yellow-500/30 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white">
                  Thumbnails Kakao récupérées ({scrapedKakaoThumbnails.length})
                </h3>
                <button
                  onClick={applyKakaoThumbnails}
                  disabled={applyingKakaoThumbnails}
                  className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {applyingKakaoThumbnails ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Application...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Appliquer aux chapitres
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 max-h-[500px] overflow-y-auto">
                {scrapedKakaoThumbnails.map((thumb) => (
                  <div key={thumb.number} className="bg-[#0f0f0f] rounded-lg overflow-hidden border border-yellow-500/20">
                    <div className="aspect-video relative">
                      <img
                        src={thumb.thumbnail}
                        alt={`Chapitre ${thumb.number}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder-thumb.png';
                        }}
                      />
                    </div>
                    <div className="p-2">
                      <p className="text-white text-sm font-medium">Chapitre {thumb.number}</p>
                      <p className="text-gray-500 text-xs truncate">{thumb.title}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Current Chapters with Thumbnails */}
          <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
            <h3 className="text-lg font-bold text-white mb-4">
              Chapitres actuels ({chapters.length})
            </h3>

            {chapters.length === 0 ? (
              <p className="text-gray-500">Aucun chapitre pour ce manga</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 max-h-[500px] overflow-y-auto">
                {chapters.map((chapter) => (
                  <div key={chapter.number} className="bg-[#0f0f0f] rounded-lg overflow-hidden border border-[#2a2a2a]">
                    <div className="aspect-video relative bg-[#1a1a1a]">
                      {chapter.thumbnail ? (
                        <img
                          src={chapter.thumbnail}
                          alt={`Chapitre ${chapter.number}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600">
                          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                      {chapter.thumbnail && (
                        <div className="absolute top-1 right-1">
                          <span className="px-1.5 py-0.5 bg-green-500/80 text-white text-xs rounded">
                            OK
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-white text-sm font-medium">Chapitre {chapter.number}</p>
                      <p className="text-gray-500 text-xs">{chapter.releaseDate}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
