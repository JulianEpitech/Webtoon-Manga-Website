'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ImageIcon, Plus, Edit2, Trash2, Lock, ArrowLeft, User, Image as ImageLucide } from 'lucide-react';

interface ProfileBanner {
  id: string;
  name: string;
  imageUrl: string;
  requiredLevel: number;
  isDefault: boolean;
}

interface ProfileAvatar {
  id: string;
  name: string;
  imageUrl: string;
  requiredLevel: number;
  isDefault: boolean;
}

type TabType = 'banners' | 'avatars';

export default function CustomizationAdminPage() {
  const [activeTab, setActiveTab] = useState<TabType>('banners');
  const [banners, setBanners] = useState<ProfileBanner[]>([]);
  const [avatars, setAvatars] = useState<ProfileAvatar[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ProfileBanner | ProfileAvatar | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    requiredLevel: 1,
    isDefault: false,
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/admin/customization');
      if (res.ok) {
        const data = await res.json();
        setBanners(data.banners);
        setAvatars(data.avatars);
      }
    } catch (error) {
      console.error('Error fetching customization data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({ name: '', requiredLevel: 1, isDefault: false });
    setSelectedFile(null);
    setPreviewUrl(null);
    setShowModal(true);
  };

  const openEditModal = (item: ProfileBanner | ProfileAvatar) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      requiredLevel: item.requiredLevel,
      isDefault: item.isDefault,
    });
    setSelectedFile(null);
    setPreviewUrl(item.imageUrl);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    if (!editingItem && !selectedFile) return;

    setSubmitting(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('type', activeTab === 'banners' ? 'banner' : 'avatar');
      formDataToSend.append('name', formData.name);
      formDataToSend.append('requiredLevel', formData.requiredLevel.toString());
      formDataToSend.append('isDefault', formData.isDefault.toString());

      if (selectedFile) {
        formDataToSend.append('file', selectedFile);
      }

      if (editingItem) {
        formDataToSend.append('id', editingItem.id);
      }

      const res = await fetch('/api/admin/customization', {
        method: editingItem ? 'PUT' : 'POST',
        body: formDataToSend,
      });

      if (res.ok) {
        await fetchData();
        setShowModal(false);
      } else {
        const error = await res.json();
        alert(error.error || 'Erreur lors de la sauvegarde');
      }
    } catch (error) {
      console.error('Error saving:', error);
      alert('Erreur lors de la sauvegarde');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet élément ?')) return;

    try {
      const type = activeTab === 'banners' ? 'banner' : 'avatar';
      const res = await fetch(`/api/admin/customization?type=${type}&id=${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        await fetchData();
      } else {
        alert('Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Error deleting:', error);
      alert('Erreur lors de la suppression');
    }
  };

  const currentItems = activeTab === 'banners' ? banners : avatars;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/rimu-ctrl-x7k9/other"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Link>
        <h1 className="text-3xl font-bold text-[#3A80A3]">Gestion des Personnalisations</h1>
        <p className="text-gray-400 mt-2">Créez et gérez les bannières et avatars déblocables par niveau</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('banners')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
            activeTab === 'banners'
              ? 'bg-[#3A80A3] text-white'
              : 'bg-[#1a1a1a] text-gray-400 hover:text-white'
          }`}
        >
          <ImageLucide className="w-4 h-4" />
          Bannières
          <span className="text-xs bg-black/30 px-2 py-0.5 rounded">{banners.length} items</span>
        </button>
        <button
          onClick={() => setActiveTab('avatars')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
            activeTab === 'avatars'
              ? 'bg-[#3A80A3] text-white'
              : 'bg-[#1a1a1a] text-gray-400 hover:text-white'
          }`}
        >
          <User className="w-4 h-4" />
          Avatars
          <span className="text-xs bg-black/30 px-2 py-0.5 rounded">{avatars.length} items</span>
        </button>

        <button
          onClick={openCreateModal}
          className="ml-auto flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium bg-green-600 hover:bg-green-700 text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Créer {activeTab === 'banners' ? 'un nouveau bannière' : 'un nouvel avatar'}
        </button>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {currentItems.map((item) => (
          <div
            key={item.id}
            className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] overflow-hidden group"
          >
            {/* Image */}
            <div className={`relative ${activeTab === 'banners' ? 'aspect-[3/1]' : 'aspect-square max-h-48'} bg-[#0a0a0a]`}>
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="w-12 h-12 text-gray-600" />
                </div>
              )}

              {/* Badges */}
              <div className="absolute top-2 right-2 flex gap-2">
                {item.isDefault && (
                  <span className="px-2 py-1 rounded text-xs font-medium bg-green-600 text-white">
                    Défaut
                  </span>
                )}
                <span className="px-2 py-1 rounded text-xs font-medium bg-[#3A80A3] text-white flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Niv. {item.requiredLevel}
                </span>
              </div>
            </div>

            {/* Info */}
            <div className="p-4">
              <h3 className="text-lg font-bold text-white mb-1">{item.name}</h3>
              <p className="text-sm text-gray-400">Débloqué au niveau {item.requiredLevel}</p>

              {/* Actions */}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => openEditModal(item)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#3A80A3] hover:bg-[#3A80A3]/80 text-white font-medium transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-500 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {currentItems.length === 0 && (
          <div className="col-span-2 py-12 text-center text-gray-400">
            <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Aucun {activeTab === 'banners' ? 'bannière' : 'avatar'} pour le moment</p>
            <button
              onClick={openCreateModal}
              className="mt-4 text-[#3A80A3] hover:underline"
            >
              Créer {activeTab === 'banners' ? 'une bannière' : 'un avatar'}
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] rounded-xl w-full max-w-lg border border-[#2a2a2a]">
            <div className="p-6 border-b border-[#2a2a2a]">
              <h2 className="text-xl font-bold text-white">
                {editingItem ? 'Modifier' : 'Créer'} {activeTab === 'banners' ? 'une bannière' : 'un avatar'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Image {!editingItem && <span className="text-red-500">*</span>}
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative ${activeTab === 'banners' ? 'aspect-[3/1]' : 'aspect-square max-h-48'} bg-[#0a0a0a] rounded-lg border-2 border-dashed border-[#3a3a3a] hover:border-[#3A80A3] transition-colors cursor-pointer overflow-hidden`}
                >
                  {previewUrl ? (
                    <Image
                      src={previewUrl}
                      alt="Preview"
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                      <ImageIcon className="w-8 h-8 mb-2" />
                      <span className="text-sm">Cliquez pour uploader</span>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Nom <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Bannière Bleue"
                  className="w-full px-4 py-3 rounded-lg bg-[#0a0a0a] border border-[#3a3a3a] text-white focus:outline-none focus:border-[#3A80A3]"
                  required
                />
              </div>

              {/* Required Level */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Niveau requis
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.requiredLevel}
                  onChange={(e) => setFormData({ ...formData, requiredLevel: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-3 rounded-lg bg-[#0a0a0a] border border-[#3a3a3a] text-white focus:outline-none focus:border-[#3A80A3]"
                />
              </div>

              {/* Is Default */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={formData.isDefault}
                  onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                  className="w-5 h-5 rounded bg-[#0a0a0a] border-[#3a3a3a] text-[#3A80A3] focus:ring-[#3A80A3]"
                />
                <label htmlFor="isDefault" className="text-gray-300">
                  Définir comme défaut pour les nouveaux utilisateurs
                </label>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-3 rounded-lg bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-medium transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting || (!editingItem && !selectedFile)}
                  className="flex-1 px-4 py-3 rounded-lg bg-[#3A80A3] hover:bg-[#3A80A3]/80 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Sauvegarde...' : 'Sauvegarder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
