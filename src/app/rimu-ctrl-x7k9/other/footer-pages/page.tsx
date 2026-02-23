'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface FooterPage {
  id: string;
  slug: string;
  title: string;
  content: string;
  isVisible: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export default function FooterPagesAdmin() {
  const [pages, setPages] = useState<FooterPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPage, setEditingPage] = useState<FooterPage | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    isVisible: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadPages = async () => {
    try {
      const res = await fetch('/api/admin/footer-pages');
      if (res.ok) {
        const data = await res.json();
        setPages(data.pages || []);
      }
    } catch (error) {
      console.error('Error loading pages:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPages();
  }, []);

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    setFormData(prev => ({
      ...prev,
      title,
      slug: editingPage ? prev.slug : generateSlug(title),
    }));
  };

  const openCreateModal = () => {
    setEditingPage(null);
    setFormData({ title: '', slug: '', content: '', isVisible: true });
    setError('');
    setShowModal(true);
  };

  const openEditModal = (page: FooterPage) => {
    setEditingPage(page);
    setFormData({
      title: page.title,
      slug: page.slug,
      content: page.content,
      isVisible: page.isVisible,
    });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.title || !formData.slug || !formData.content) {
      setError('Tous les champs sont requis');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const url = editingPage
        ? `/api/admin/footer-pages/${editingPage.id}`
        : '/api/admin/footer-pages';
      const method = editingPage ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowModal(false);
        loadPages();
      } else {
        const data = await res.json();
        setError(data.error || 'Erreur lors de la sauvegarde');
      }
    } catch (error) {
      setError('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette page ?')) return;

    try {
      const res = await fetch(`/api/admin/footer-pages/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        loadPages();
      }
    } catch (error) {
      console.error('Error deleting page:', error);
    }
  };

  const toggleVisibility = async (page: FooterPage) => {
    try {
      const res = await fetch(`/api/admin/footer-pages/${page.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: !page.isVisible }),
      });
      if (res.ok) {
        loadPages();
      }
    } catch (error) {
      console.error('Error toggling visibility:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Link
            href="/rimu-ctrl-x7k9/other"
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-3xl font-bold text-white">Pages Footer</h1>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3A80A3] text-white rounded-lg transition-all"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nouvelle page
        </button>
      </div>

      {/* Pages List */}
      {pages.length === 0 ? (
        <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-12 text-center">
          <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-xl font-semibold text-white mb-2">Aucune page</h3>
          <p className="text-gray-400 mb-6">Creez votre premiere page d&apos;information</p>
          <button
            onClick={openCreateModal}
            className="px-6 py-2 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white rounded-lg transition-colors"
          >
            Creer une page
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {pages.map((page) => (
            <div
              key={page.id}
              className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4 hover:border-[#3A80A3]/50 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${page.isVisible ? 'bg-green-500' : 'bg-gray-500'}`} />
                  <div>
                    <h3 className="text-lg font-semibold text-white">{page.title}</h3>
                    <p className="text-sm text-gray-500">/info/{page.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleVisibility(page)}
                    className={`p-2 rounded-lg transition-colors ${
                      page.isVisible
                        ? 'text-green-400 hover:bg-green-500/10'
                        : 'text-gray-500 hover:bg-gray-500/10'
                    }`}
                    title={page.isVisible ? 'Masquer' : 'Afficher'}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {page.isVisible ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      )}
                    </svg>
                  </button>
                  <a
                    href={`/info/${page.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-400 hover:text-[#3A80A3] hover:bg-[#3A80A3]/10 rounded-lg transition-colors"
                    title="Voir la page"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                  <button
                    onClick={() => openEditModal(page)}
                    className="p-2 text-gray-400 hover:text-[#3A80A3] hover:bg-[#3A80A3]/10 rounded-lg transition-colors"
                    title="Modifier"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(page.id)}
                    className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Supprimer"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-[#2a2a2a]">
              <h2 className="text-xl font-bold text-white">
                {editingPage ? 'Modifier la page' : 'Nouvelle page'}
              </h2>
            </div>

            <div className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Titre</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={handleTitleChange}
                  className="w-full px-4 py-2 bg-black border border-[#2a2a2a] rounded-lg text-white focus:border-[#3A80A3] focus:outline-none transition-colors"
                  placeholder="Mentions legales"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Slug (URL)</label>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">/info/</span>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                    className="flex-1 px-4 py-2 bg-black border border-[#2a2a2a] rounded-lg text-white focus:border-[#3A80A3] focus:outline-none transition-colors"
                    placeholder="mentions-legales"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Contenu (HTML)</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  rows={12}
                  className="w-full px-4 py-2 bg-black border border-[#2a2a2a] rounded-lg text-white focus:border-[#3A80A3] focus:outline-none transition-colors font-mono text-sm"
                  placeholder="<h2>Titre</h2><p>Contenu de la page...</p>"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="isVisible"
                  checked={formData.isVisible}
                  onChange={(e) => setFormData(prev => ({ ...prev, isVisible: e.target.checked }))}
                  className="w-4 h-4 rounded border-[#2a2a2a] bg-black text-[#3A80A3] focus:ring-[#3A80A3]"
                />
                <label htmlFor="isVisible" className="text-gray-300">Visible dans le footer</label>
              </div>
            </div>

            <div className="p-6 border-t border-[#2a2a2a] flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2 bg-gradient-to-r from-[#3A80A3] to-[#2d6a8a] hover:from-[#4a9bc4] hover:to-[#3A80A3] text-white rounded-lg transition-all disabled:opacity-50"
              >
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
