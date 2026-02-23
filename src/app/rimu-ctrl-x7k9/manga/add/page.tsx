'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ImageUploader from '@/components/ImageUploader';

const DEFAULT_GENRES = [
  'Action', 'Aventure', 'Comedie', 'Drame', 'Fantasy',
  'Horreur', 'Mystere', 'Romance', 'Sci-Fi', 'Slice of Life',
  'Sports', 'Surnaturel', 'Thriller', 'Isekai', 'Martial Arts',
  'School Life', 'Psychological', 'Historical', 'Mecha', 'Ecchi'
];

export default function AddMangaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [customGenres, setCustomGenres] = useState<string[]>([]);
  const [availableDefaults, setAvailableDefaults] = useState<string[]>(DEFAULT_GENRES);
  const [hiddenDefaults, setHiddenDefaults] = useState<string[]>([]);
  const [newGenreInput, setNewGenreInput] = useState('');
  const [savingGenre, setSavingGenre] = useState(false);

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
    themeColor: '#3A80A3',
  });

  const [altTitleInput, setAltTitleInput] = useState('');

  // Charger les genres personnalises au chargement
  useEffect(() => {
    const fetchCustomGenres = async () => {
      try {
        const res = await fetch('/api/admin/genres');
        const data = await res.json();
        if (data.success) {
          setCustomGenres(data.genres || []);
          setAvailableDefaults(data.availableDefaults || DEFAULT_GENRES);
          setHiddenDefaults(data.hiddenDefaults || []);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des genres:', error);
      }
    };
    fetchCustomGenres();
  }, []);

  // Tous les genres disponibles (défauts disponibles + personnalisés)
  const allGenres = [...availableDefaults, ...customGenres];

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

  const addCustomGenre = async () => {
    const genre = newGenreInput.trim();
    if (genre && !allGenres.includes(genre)) {
      setSavingGenre(true);
      try {
        // Sauvegarder le genre dans la base de donnees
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

  // Delete any genre globally (custom or default)
  const deleteGenre = async (genre: string) => {
    const isDefault = DEFAULT_GENRES.includes(genre);
    const confirmMsg = isDefault
      ? `Supprimer définitivement le genre par défaut "${genre}" ? Il ne sera plus proposé lors de l'ajout de genres.`
      : `Supprimer le genre "${genre}" ? Il restera sur les mangas existants mais ne sera plus proposé.`;

    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(`/api/admin/genres?name=${encodeURIComponent(genre)}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        const data = await res.json();
        if (data.type === 'default') {
          setAvailableDefaults(availableDefaults.filter(g => g !== genre));
          setHiddenDefaults([...hiddenDefaults, genre]);
        } else {
          setCustomGenres(customGenres.filter(g => g !== genre));
        }
        setMessage({ type: 'success', text: `Genre "${genre}" supprimé définitivement` });
      } else {
        const data = await res.json();
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la suppression' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Erreur serveur' });
    }
  };

  // Restore a hidden default genre
  const restoreGenre = async (genre: string) => {
    try {
      const res = await fetch('/api/admin/genres', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: genre }),
      });

      if (res.ok) {
        setHiddenDefaults(hiddenDefaults.filter(g => g !== genre));
        setAvailableDefaults([...availableDefaults, genre].sort());
        setMessage({ type: 'success', text: `Genre "${genre}" restauré` });
      } else {
        const data = await res.json();
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la restauration' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Erreur serveur' });
    }
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    setFormData({
      ...formData,
      title,
      slug: generateSlug(title),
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/admin/manga', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: 'Manga ajoute avec succes!' });
        setTimeout(() => router.push('/rimu-ctrl-x7k9/manga/list'), 1500);
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de l\'ajout' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Erreur serveur' });
    }
    setLoading(false);
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mb-8">Ajouter un Manga/Webtoon</h1>

      {message.text && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.type === 'success'
            ? 'bg-green-500/10 border border-green-500/20 text-green-400'
            : 'bg-red-500/10 border border-red-500/20 text-red-400'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-2xl">
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6 space-y-6">
          {/* Title & Slug */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 text-sm mb-2">Titre *</label>
              <input
                type="text"
                value={formData.title}
                onChange={handleTitleChange}
                className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
                required
              />
            </div>
            <div>
              <label className="block text-gray-400 text-sm mb-2">Slug (URL)</label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
              />
            </div>
          </div>

          {/* Alternative Titles */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Titres alternatifs</label>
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
                className="flex-1 px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
              />
              <button
                type="button"
                onClick={addAlternativeTitle}
                className="px-4 py-3 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors"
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
            <p className="text-gray-500 text-xs mt-1">Titres en anglais, japonais, coreen, etc. pour ameliorer la recherche</p>
          </div>

          {/* Type & Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 text-sm mb-2">Type *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as 'manga' | 'webtoon' })}
                className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
              >
                <option value="webtoon">Webtoon</option>
                <option value="manga">Manga</option>
              </select>
            </div>
            <div>
              <label className="block text-gray-400 text-sm mb-2">Statut *</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'ongoing' | 'completed' | 'hiatus' })}
                className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
              >
                <option value="ongoing">En cours</option>
                <option value="completed">Termine</option>
                <option value="hiatus">En pause</option>
              </select>
            </div>
          </div>

          {/* Author & Artist */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 text-sm mb-2">Auteur</label>
              <input
                type="text"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                placeholder="Optionnel"
                className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-[#3A80A3]"
              />
            </div>
            <div>
              <label className="block text-gray-400 text-sm mb-2">Artiste</label>
              <input
                type="text"
                value={formData.artist}
                onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                placeholder="Optionnel"
                className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-[#3A80A3]"
              />
            </div>
          </div>

          {/* Theme Color */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Couleur du thème</label>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formData.themeColor}
                  onChange={(e) => setFormData({ ...formData, themeColor: e.target.value })}
                  className="w-16 h-12 rounded-lg cursor-pointer bg-[#0a0a0a] border-2 border-[#2a2a2a]"
                />
                <div>
                  <p className="text-xs text-gray-500 mb-1">Sélectionner une couleur</p>
                  <input
                    type="text"
                    value={formData.themeColor}
                    onChange={(e) => setFormData({ ...formData, themeColor: e.target.value })}
                    placeholder="#3A80A3"
                    className="w-32 px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white text-sm focus:outline-none focus:border-[#3A80A3]"
                  />
                </div>
              </div>
              <div className="flex-1 flex items-center gap-3 p-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg">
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

          {/* Cover */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Cover *</label>
            {formData.cover ? (
              <div className="flex items-start gap-4">
                <div className="w-32 h-44 rounded-lg overflow-hidden bg-[#2a2a2a] border-2 border-green-500">
                  <img
                    src={formData.cover}
                    alt="Cover preview"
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
                    Cover uploadée
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, cover: '' }))}
                    className="text-red-400 hover:text-red-300 text-sm flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Supprimer
                  </button>
                </div>
              </div>
            ) : !formData.slug ? (
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-400 text-sm">
                Veuillez d&apos;abord entrer un titre pour pouvoir uploader une cover
              </div>
            ) : (
              <ImageUploader
                type="cover"
                mangaSlug={formData.slug}
                multiple={false}
                onUploadComplete={(paths) => setFormData(prev => ({ ...prev, cover: paths[0] }))}
                onError={(error) => setMessage({ type: 'error', text: error })}
              />
            )}
          </div>

          {/* Banner */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Bannière (optionnel)</label>
            {formData.banner ? (
              <div className="flex items-start gap-4">
                <div className="w-64 h-24 rounded-lg overflow-hidden bg-[#2a2a2a] border-2 border-green-500">
                  <img
                    src={formData.banner}
                    alt="Banner preview"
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
                    Bannière uploadée
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, banner: '' }))}
                    className="text-red-400 hover:text-red-300 text-sm flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Supprimer
                  </button>
                </div>
              </div>
            ) : !formData.slug ? (
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-400 text-sm">
                Veuillez d&apos;abord entrer un titre pour pouvoir uploader une bannière
              </div>
            ) : (
              <ImageUploader
                type="banner"
                mangaSlug={formData.slug}
                multiple={false}
                onUploadComplete={(paths) => setFormData(prev => ({ ...prev, banner: paths[0] }))}
                onError={(error) => setMessage({ type: 'error', text: error })}
              />
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              placeholder="Optionnel - Synopsis du manga"
              className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-[#3A80A3] resize-none"
            />
          </div>

          {/* Genres */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Genres</label>
            <p className="text-gray-600 text-xs mb-3">Cliquez pour activer/désactiver. Survolez pour voir le bouton de suppression définitive.</p>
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
                      }`}
                    >
                      {genre}
                      {isCustom && <span className="ml-1 text-xs opacity-50">(custom)</span>}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteGenre(genre);
                      }}
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500/80 hover:bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      title={`Supprimer définitivement "${genre}"`}
                    >
                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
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
                className="flex-1 px-4 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white placeholder-gray-600 text-sm focus:outline-none focus:border-[#3A80A3]"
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

          {/* Genres supprimés (restauration) */}
          {hiddenDefaults.length > 0 && (
            <div>
              <label className="block text-gray-400 text-sm mb-2">Genres supprimés</label>
              <p className="text-gray-600 text-xs mb-3">Ces genres par défaut ont été supprimés. Cliquez pour les restaurer.</p>
              <div className="flex flex-wrap gap-2">
                {hiddenDefaults.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => restoreGenre(genre)}
                    className="px-3 py-1.5 rounded-full text-sm transition-colors bg-red-500/20 text-red-400 hover:bg-green-500/30 hover:text-green-400 border border-red-500/30 hover:border-green-500/30"
                    title={`Restaurer "${genre}"`}
                  >
                    {genre}
                    <span className="ml-1 text-xs opacity-70">+ restaurer</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Ajout en cours...' : 'Ajouter le manga'}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white rounded-lg transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
