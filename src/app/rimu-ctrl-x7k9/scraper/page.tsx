'use client';

import { useState, useEffect } from 'react';

interface ScrapedChapter {
  number: number;
  title: string;
  url: string;
  releaseDate: string;
  pages?: string[];
}

interface ScrapedManga {
  title: string;
  slug: string;
  cover: string;
  description: string;
  author: string;
  artist: string;
  status: 'ongoing' | 'completed' | 'hiatus';
  type: 'manga' | 'webtoon';
  genres: string[];
  chapters: ScrapedChapter[];
  sourceUrl: string;
}

interface TrackedSeries {
  id: string;
  title: string;
  slug: string;
  sourceUrl: string;
  cover: string | null;
  lastChapter: number;
  totalChapters: number;
  lastChecked: string;
  autoUpdate: boolean;
}

interface UpdateInfo {
  title: string;
  slug: string;
  newChapters: number;
  from: number;
  to: number;
}

type TabType = 'scraper' | 'tracked';

export default function ScraperPage() {
  const [activeTab, setActiveTab] = useState<TabType>('scraper');

  // Scraper state
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [scrapedManga, setScrapedManga] = useState<ScrapedManga | null>(null);
  const [importing, setImporting] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [scrapeWithPages, setScrapeWithPages] = useState(true);

  // Tracked series state
  const [trackedSeries, setTrackedSeries] = useState<TrackedSeries[]>([]);
  const [loadingTracked, setLoadingTracked] = useState(false);
  const [checkingAll, setCheckingAll] = useState(false);
  const [updates, setUpdates] = useState<UpdateInfo[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [coverError, setCoverError] = useState(false);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${message}`]);
  };

  // Fetch tracked series on mount and tab change
  useEffect(() => {
    if (activeTab === 'tracked') {
      fetchTrackedSeries();
    }
  }, [activeTab]);

  const fetchTrackedSeries = async () => {
    setLoadingTracked(true);
    try {
      const res = await fetch('/api/admin/tracked-series');
      const data = await res.json();
      if (data.success) {
        setTrackedSeries(data.series);
      }
    } catch (err) {
      console.error('Error fetching tracked series:', err);
    } finally {
      setLoadingTracked(false);
    }
  };

  const scrapeFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!url.trim()) {
      setError('Veuillez entrer une URL');
      return;
    }

    if (!url.includes('poseidon-scans.com') && !url.includes('rimuscans.com')) {
      setError('L\'URL doit provenir de poseidon-scans.com ou rimuscans.com');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setScrapedManga(null);
    setCoverError(false);

    const action = scrapeWithPages ? 'scrape-full' : 'scrape-url';
    addLog(`Scraping de l'URL: ${url}`);
    if (scrapeWithPages) {
      addLog(`Mode: Complet (avec pages des chapitres) - Cela peut prendre plusieurs minutes...`);
    } else {
      addLog(`Mode: Rapide (sans pages des chapitres)`);
    }

    try {
      const res = await fetch('/api/admin/scraper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, url }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors du scraping');
      }

      setScrapedManga(data.data);
      addLog(`Manga trouvé: ${data.data.title}`);
      addLog(`${data.data.chapters?.length || 0} chapitres trouvés`);

      const totalPages = data.data.chapters?.reduce((acc: number, ch: ScrapedChapter) => acc + (ch.pages?.length || 0), 0) || 0;
      if (totalPages > 0) {
        addLog(`${totalPages} pages récupérées au total`);
      }

      setSuccess(`Manga "${data.data.title}" récupéré avec succès!`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      addLog(`Erreur: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  const importManga = async (addToTracking: boolean = false) => {
    if (!scrapedManga) return;

    setImporting(true);
    addLog(`Importation de: ${scrapedManga.title}`);

    try {
      const res = await fetch('/api/admin/scraper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'import', manga: scrapedManga }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de l\'importation');
      }

      addLog(`${scrapedManga.title} importé avec succès!`);

      // Ajouter au suivi si demandé
      if (addToTracking) {
        await addToTracked(scrapedManga);
      }

      setSuccess(`"${scrapedManga.title}" importé avec succès dans votre base de données!`);
      setScrapedManga(null);
      setUrl('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      addLog(`Erreur: ${message}`);
      setError(message);
    } finally {
      setImporting(false);
    }
  };

  const addToTracked = async (manga: ScrapedManga) => {
    try {
      const res = await fetch('/api/admin/tracked-series', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add',
          sourceUrl: manga.sourceUrl || url,
          title: manga.title,
          slug: manga.slug,
          cover: manga.cover,
          totalChapters: manga.chapters.length,
        }),
      });

      const data = await res.json();
      if (data.success) {
        addLog(`${manga.title} ajouté au suivi automatique`);
      }
    } catch (err) {
      console.error('Error adding to tracking:', err);
    }
  };

  const checkAllUpdates = async () => {
    setCheckingAll(true);
    setUpdates([]);
    addLog('Vérification des mises à jour pour toutes les séries...');

    try {
      const res = await fetch('/api/admin/tracked-series', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check-all' }),
      });

      const data = await res.json();

      if (data.success) {
        addLog(`${data.checkedCount} série(s) vérifiée(s)`);

        if (data.updates && data.updates.length > 0) {
          setUpdates(data.updates);
          addLog(`${data.updates.length} série(s) avec des nouveaux chapitres!`);
          data.updates.forEach((u: UpdateInfo) => {
            addLog(`  - ${u.title}: ${u.newChapters} nouveau(x) chapitre(s) (${u.from} à ${u.to})`);
          });
        } else {
          addLog('Aucune mise à jour disponible');
        }

        // Rafraîchir la liste
        fetchTrackedSeries();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur';
      addLog(`Erreur: ${message}`);
    } finally {
      setCheckingAll(false);
    }
  };

  const downloadNewChapters = async (seriesId: string, title: string) => {
    setDownloadingId(seriesId);
    addLog(`Téléchargement des nouveaux chapitres pour ${title}...`);

    try {
      const res = await fetch('/api/admin/tracked-series', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'download-new', seriesId }),
      });

      const data = await res.json();

      if (data.success) {
        addLog(data.message);
        if (data.chapters && data.chapters.length > 0) {
          addLog(`  Chapitres ajoutés: ${data.chapters.join(', ')}`);
        }
        // Rafraîchir et effacer les updates pour cette série
        setUpdates(prev => prev.filter(u => u.slug !== trackedSeries.find(s => s.id === seriesId)?.slug));
        fetchTrackedSeries();
      } else {
        addLog(`Erreur: ${data.error}`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur';
      addLog(`Erreur: ${message}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const downloadAllChapters = async () => {
    setDownloadingAll(true);
    addLog('Téléchargement de tous les nouveaux chapitres...');

    try {
      const res = await fetch('/api/admin/tracked-series', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'download-all' }),
      });

      const data = await res.json();

      if (data.success) {
        addLog(data.message);
        if (data.results && data.results.length > 0) {
          data.results.forEach((r: { title: string; downloadedCount: number; chapters: number[]; error?: string }) => {
            if (r.error) {
              addLog(`  ❌ ${r.title}: ${r.error}`);
            } else {
              addLog(`  ✓ ${r.title}: ${r.downloadedCount} chapitre(s) (${r.chapters.join(', ')})`);
            }
          });
        }
        // Effacer toutes les mises à jour et rafraîchir
        setUpdates([]);
        fetchTrackedSeries();
      } else {
        addLog(`Erreur: ${data.error}`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur';
      addLog(`Erreur: ${message}`);
    } finally {
      setDownloadingAll(false);
    }
  };

  const removeFromTracking = async (id: string, title: string) => {
    if (!confirm(`Retirer "${title}" du suivi ?`)) return;

    try {
      const res = await fetch(`/api/admin/tracked-series?id=${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        addLog(`${title} retiré du suivi`);
        setTrackedSeries(prev => prev.filter(s => s.id !== id));
      }
    } catch (err) {
      console.error('Error removing:', err);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const getUpdateForSeries = (slug: string) => {
    return updates.find(u => u.slug === slug);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Scraper</h1>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm">
            Sources: Poseidon Scans, Rimu Scans
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#2a2a2a]">
        <button
          onClick={() => setActiveTab('scraper')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'scraper'
              ? 'text-[#3A80A3] border-b-2 border-[#3A80A3]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Importer
        </button>
        <button
          onClick={() => setActiveTab('tracked')}
          className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
            activeTab === 'tracked'
              ? 'text-[#3A80A3] border-b-2 border-[#3A80A3]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Séries Suivies
          {trackedSeries.length > 0 && (
            <span className="px-2 py-0.5 bg-[#3A80A3]/20 text-[#3A80A3] text-xs rounded-full">
              {trackedSeries.length}
            </span>
          )}
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400">
          {error}
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400">
          {success}
        </div>
      )}

      {/* Scraper Tab */}
      {activeTab === 'scraper' && (
        <>
          {/* URL Input Form */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Importer un manga</h2>
            <p className="text-gray-400 mb-4">
              Collez l&apos;URL d&apos;un manga de Poseidon Scans ou Rimu Scans pour le scraper et l&apos;importer.
            </p>

            <form onSubmit={scrapeFromUrl} className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm mb-2">URL du manga</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://poseidon-scans.com/serie/... ou https://rimuscans.com/manga/..."
                  className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3] transition-colors"
                  disabled={loading}
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="scrapeWithPages"
                  checked={scrapeWithPages}
                  onChange={(e) => setScrapeWithPages(e.target.checked)}
                  disabled={loading}
                  className="w-5 h-5 rounded border-[#2a2a2a] bg-[#0a0a0a] text-[#3A80A3] focus:ring-[#3A80A3]"
                />
                <label htmlFor="scrapeWithPages" className="text-gray-300 text-sm">
                  Scraper les pages des chapitres (plus long mais nécessaire pour lire)
                </label>
              </div>

              {scrapeWithPages && (
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <p className="text-yellow-400 text-xs">
                    <strong>Attention:</strong> Le scraping complet peut prendre plusieurs minutes selon le nombre de chapitres.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="px-6 py-3 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Scraping en cours...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Scraper ce manga
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Scraped Manga Result */}
          {scrapedManga && (
            <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Résultat du scraping</h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="aspect-[3/4] bg-[#0a0a0a] rounded-lg overflow-hidden">
                  {scrapedManga.cover && !coverError ? (
                    <img
                      src={scrapedManga.cover.startsWith('http') ? `/api/proxy-image?url=${encodeURIComponent(scrapedManga.cover)}` : scrapedManga.cover}
                      alt={scrapedManga.title}
                      className="w-full h-full object-cover"
                      onError={() => setCoverError(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500">
                      <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>

                <div className="md:col-span-2 space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold text-white">{scrapedManga.title}</h3>
                    <p className="text-gray-400 text-sm mt-1">{scrapedManga.slug}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-gray-400 text-sm">Type:</span>
                      <span className="text-white ml-2 capitalize">{scrapedManga.type}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Statut:</span>
                      <span className="text-white ml-2 capitalize">{scrapedManga.status}</span>
                    </div>
                    {scrapedManga.author && (
                      <div>
                        <span className="text-gray-400 text-sm">Auteur:</span>
                        <span className="text-white ml-2">{scrapedManga.author}</span>
                      </div>
                    )}
                    {scrapedManga.artist && (
                      <div>
                        <span className="text-gray-400 text-sm">Artiste:</span>
                        <span className="text-white ml-2">{scrapedManga.artist}</span>
                      </div>
                    )}
                  </div>

                  {scrapedManga.genres.length > 0 && (
                    <div>
                      <span className="text-gray-400 text-sm block mb-2">Genres:</span>
                      <div className="flex flex-wrap gap-2">
                        {scrapedManga.genres.map((genre) => (
                          <span key={genre} className="px-2 py-1 bg-[#2a2a2a] text-gray-300 text-xs rounded">
                            {genre}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {scrapedManga.description && (
                    <div>
                      <span className="text-gray-400 text-sm block mb-2">Description:</span>
                      <p className="text-gray-300 text-sm line-clamp-4">{scrapedManga.description}</p>
                    </div>
                  )}

                  <div className="pt-4 border-t border-[#2a2a2a]">
                    <span className="text-gray-400 text-sm">Chapitres trouvés:</span>
                    <span className="text-white ml-2 font-bold">{scrapedManga.chapters.length}</span>
                  </div>
                </div>
              </div>

              {/* Chapters list */}
              {scrapedManga.chapters.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-white font-semibold mb-2">
                    Liste des chapitres ({scrapedManga.chapters.length})
                  </h3>
                  <div className="max-h-48 overflow-y-auto space-y-1 bg-[#0a0a0a] rounded-lg p-2">
                    {scrapedManga.chapters.slice(0, 30).map((chapter) => (
                      <div
                        key={chapter.number}
                        className="flex items-center justify-between px-3 py-2 hover:bg-[#1a1a1a] rounded text-sm"
                      >
                        <span className="text-gray-300 flex items-center gap-2">
                          Chapitre {chapter.number}
                          {chapter.title !== `Chapitre ${chapter.number}` && (
                            <span className="text-gray-500">- {chapter.title}</span>
                          )}
                          {chapter.pages && chapter.pages.length > 0 && (
                            <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded">
                              {chapter.pages.length} pages
                            </span>
                          )}
                          {(!chapter.pages || chapter.pages.length === 0) && (
                            <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded">
                              0 pages
                            </span>
                          )}
                        </span>
                        <a
                          href={chapter.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#3A80A3] hover:underline text-xs"
                        >
                          Voir sur source
                        </a>
                      </div>
                    ))}
                    {scrapedManga.chapters.length > 30 && (
                      <p className="text-center text-gray-500 text-sm py-2">
                        ... et {scrapedManga.chapters.length - 30} autres chapitres
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Import buttons */}
              <div className="mt-6 flex gap-4 flex-wrap">
                <button
                  onClick={() => importManga(true)}
                  disabled={importing}
                  className="flex-1 min-w-[200px] px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {importing ? (
                    <>
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Importation...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Importer + Suivre
                    </>
                  )}
                </button>
                <button
                  onClick={() => importManga(false)}
                  disabled={importing}
                  className="px-6 py-3 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  Importer seulement
                </button>
                <button
                  onClick={() => setScrapedManga(null)}
                  className="px-6 py-3 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white rounded-lg transition-colors"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}

          {/* Info */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Comment utiliser</h2>
            <div className="text-gray-400 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#3A80A3] text-white text-xs flex items-center justify-center">1</span>
                <p>Allez sur <a href="https://poseidon-scans.com/series" target="_blank" rel="noopener noreferrer" className="text-[#3A80A3] hover:underline">poseidon-scans.com</a> ou <a href="https://rimuscans.com" target="_blank" rel="noopener noreferrer" className="text-[#3A80A3] hover:underline">rimuscans.com</a> et trouvez le manga</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#3A80A3] text-white text-xs flex items-center justify-center">2</span>
                <p>Copiez l&apos;URL de la page du manga</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#3A80A3] text-white text-xs flex items-center justify-center">3</span>
                <p>Collez l&apos;URL et cliquez sur &quot;Scraper ce manga&quot;</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#3A80A3] text-white text-xs flex items-center justify-center">4</span>
                <p>Cliquez sur &quot;Importer + Suivre&quot; pour l&apos;ajouter et recevoir les futures mises à jour</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Tracked Series Tab */}
      {activeTab === 'tracked' && (
        <>
          {/* Actions */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Séries Suivies</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={checkAllUpdates}
                  disabled={checkingAll || downloadingAll || trackedSeries.length === 0}
                  className="px-4 py-2 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {checkingAll ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Vérification...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Actualiser tout
                    </>
                  )}
                </button>
                {updates.length > 0 && (
                  <button
                    onClick={downloadAllChapters}
                    disabled={downloadingAll || checkingAll}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {downloadingAll ? (
                      <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Téléchargement...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Télécharger tout ({updates.reduce((acc, u) => acc + u.newChapters, 0)})
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Updates notification */}
            {updates.length > 0 && (
              <div className="mb-4 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <p className="text-green-400 font-medium mb-2">
                  {updates.length} série(s) avec des nouveaux chapitres!
                </p>
                <div className="space-y-1 text-sm">
                  {updates.map((u) => (
                    <div key={u.slug} className="text-green-300">
                      • {u.title}: {u.newChapters} chapitre(s) (du {u.from} au {u.to})
                    </div>
                  ))}
                </div>
              </div>
            )}

            {loadingTracked ? (
              <div className="text-center py-8 text-gray-400">
                <svg className="animate-spin h-8 w-8 mx-auto mb-2" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Chargement...
              </div>
            ) : trackedSeries.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <p>Aucune série suivie</p>
                <p className="text-sm mt-1">Importez un manga et cliquez sur &quot;Importer + Suivre&quot;</p>
              </div>
            ) : (
              <div className="space-y-3">
                {trackedSeries.map((series) => {
                  const update = getUpdateForSeries(series.slug);
                  const hasUpdate = !!update;

                  return (
                    <div
                      key={series.id}
                      className={`flex items-center gap-4 p-4 rounded-lg border transition-colors ${
                        hasUpdate
                          ? 'bg-green-500/5 border-green-500/30'
                          : 'bg-[#0a0a0a] border-[#2a2a2a]'
                      }`}
                    >
                      {/* Cover */}
                      <div className="w-16 h-20 flex-shrink-0 bg-[#1a1a1a] rounded overflow-hidden">
                        {series.cover ? (
                          <img
                            src={series.cover}
                            alt={series.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-600">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-white font-semibold truncate">{series.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-gray-400 mt-1">
                          <span>Chapitres: {series.lastChapter}</span>
                          {hasUpdate && (
                            <span className="text-green-400">
                              +{update.newChapters} nouveau(x)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Vérifié: {new Date(series.lastChecked).toLocaleString('fr-FR')}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {hasUpdate && (
                          <button
                            onClick={() => downloadNewChapters(series.id, series.title)}
                            disabled={downloadingId === series.id}
                            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1"
                          >
                            {downloadingId === series.id ? (
                              <>
                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                </svg>
                              </>
                            ) : (
                              <>
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                Télécharger
                              </>
                            )}
                          </button>
                        )}
                        <a
                          href={series.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-gray-400 hover:text-white transition-colors"
                          title="Voir sur la source"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                        <button
                          onClick={() => removeFromTracking(series.id, series.title)}
                          className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                          title="Retirer du suivi"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Comment ça marche</h2>
            <div className="text-gray-400 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#3A80A3] text-white text-xs flex items-center justify-center">1</span>
                <p>Les séries suivies sont automatiquement vérifiées pour les nouveaux chapitres</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#3A80A3] text-white text-xs flex items-center justify-center">2</span>
                <p>Cliquez sur &quot;Actualiser tout&quot; pour vérifier toutes les séries</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#3A80A3] text-white text-xs flex items-center justify-center">3</span>
                <p>Si des nouveaux chapitres sont détectés, cliquez sur &quot;Télécharger&quot; pour les ajouter</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Logs */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">Logs</h2>
          {logs.length > 0 && (
            <button onClick={clearLogs} className="text-sm text-gray-400 hover:text-white">
              Effacer
            </button>
          )}
        </div>
        <div className="bg-[#0a0a0a] rounded-lg p-4 font-mono text-sm max-h-64 overflow-y-auto">
          {logs.length === 0 ? (
            <p className="text-gray-500">Aucun log pour le moment...</p>
          ) : (
            logs.map((log, index) => (
              <div key={index} className="text-gray-300">
                {log}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
