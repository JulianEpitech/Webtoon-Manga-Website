'use client';

import { useState, useEffect } from 'react';
import Cookies from 'js-cookie';

interface PatreonSettings {
  title: string;
  subtitle: string;
  link: string;
  price?: string;
  imageUrl?: string;
  backgroundImage?: string;
}

const defaultSettings: PatreonSettings = {
  title: '',
  subtitle: '',
  link: '',
  price: '',
  imageUrl: '',
  backgroundImage: '',
};

export default function BannerSettingsPage() {
  const [settings, setSettings] = useState<PatreonSettings>(defaultSettings);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const token = Cookies.get('auth-token');
        const res = await fetch('/api/admin/settings', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.patreonBanner) {
            setSettings(data.patreonBanner);
          }
        }
      } catch (error) {
        console.error('Error fetching settings:', error);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSettings({
      ...settings,
      [name]: value,
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        // Pour une vraie solution, tu devrais avoir un endpoint pour uploader
        // Pour maintenant, on utilise une URL data
        const imageUrl = reader.result as string;
        setSettings({
          ...settings,
          imageUrl,
        });
        setMessage({ type: 'success', text: 'Image chargée ! Clique sur Enregistrer pour sauvegarder.' });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: 'Bannière mise à jour avec succès !' });
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la mise à jour' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la mise à jour' });
      console.error(error);
    }
    setLoading(false);
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Paramètres de la Bannière Patreon</h1>
        <p className="text-gray-400">Gérez l'image et le contenu de la bannière Patreon</p>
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

      <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-8 space-y-6">
        {/* Image Upload */}
        <div>
          <label className="block text-white font-semibold mb-2">Charger une nouvelle image</label>
          <div className="border-2 border-dashed border-[#3A80A3]/50 rounded-lg p-6 text-center hover:border-[#3A80A3] transition-colors cursor-pointer">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="image-upload"
            />
            <label htmlFor="image-upload" className="cursor-pointer">
              <svg className="w-12 h-12 mx-auto mb-2 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-300 font-medium">Clique pour charger une image</p>
              <p className="text-gray-500 text-sm mt-1">ou glisse-dépose une image ici</p>
            </label>
          </div>
        </div>

        {/* Lien */}
        <div>
          <label className="block text-white font-semibold mb-2">Lien Patreon</label>
          <input
            type="text"
            name="link"
            value={settings.link}
            onChange={handleInputChange}
            className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3]"
          />
        </div>

        {/* Titre */}
        <div>
          <label className="block text-white font-semibold mb-2">Titre</label>
          <input
            type="text"
            name="title"
            value={settings.title}
            onChange={handleInputChange}
            className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3]"
          />
        </div>

        {/* Sous-titre */}
        <div>
          <label className="block text-white font-semibold mb-2">Sous-titre</label>
          <textarea
            name="subtitle"
            value={settings.subtitle}
            onChange={handleInputChange}
            rows={3}
            className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3] resize-none"
          />
        </div>

        {/* Aperçu */}
        <div>
          <label className="block text-white font-semibold mb-2">Aperçu</label>
          <div 
            className="relative overflow-hidden rounded-xl h-48 bg-gradient-to-r from-[#0a1a3a] via-[#1a3a5a] to-[#0a1a3a] border border-[#3A80A3]/30"
            style={settings.imageUrl ? {
              backgroundImage: `url(${settings.imageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            } : {}}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-transparent flex items-center p-8">
              <div>
                <h3 className="text-2xl font-bold text-white mb-2">{settings.title}</h3>
                <p className="text-gray-300 text-sm">{settings.subtitle}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full bg-gradient-to-br from-[#3A80A3] to-[#2d6a8a] hover:from-[#3A80A3] hover:to-[#1a5a7a] text-white font-bold py-3 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </div>
    </div>
  );
}
