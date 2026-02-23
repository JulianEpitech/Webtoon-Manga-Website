'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface BannerSettings {
  imageUrl: string;
  backgroundImage: string;
  link: string;
  title: string;
  subtitle: string;
  price: string;
  buttonText: string;
  mainDescription: string;
  featureBadge: string;
  featureTitle: string;
  featureDescription: string;
}

export default function EditBannerPage() {
  const params = useParams();
  const bannerId = params.id as string;

  const [settings, setSettings] = useState<BannerSettings>({
    imageUrl: '',
    backgroundImage: '',
    link: 'https://www.patreon.com/cw/RIMUSCAN',
    title: 'Débloquer vos mangas préférés',
    subtitle: 'Accès premium: Chapitres en accès anticipé',
    price: '8.99€',
    buttonText: 'Rejoindre',
    mainDescription: 'Accès premium : Chapitres en accès anticipé',
    featureBadge: 'Avant tout le monde',
    featureTitle: 'Soyez les premiers à lire',
    featureDescription: 'Les nouveaux chapitres avant la sortie officielle',
  });

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('');

  // Load settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch('/api/admin/settings');
        if (response.ok) {
          const data = await response.json();
          if (bannerId === 'patreon') {
            setSettings(data.patreonBanner);
          }
        }
      } catch (error) {
        console.error('Erreur lors du chargement:', error);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [bannerId]);

  const handleInputChange = (field: string, value: string) => {
    setSettings({
      ...settings,
      [field]: value,
    });
  };

  const handleSave = async () => {
    try {
      setMessage('');
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        throw new Error('Erreur lors de la sauvegarde');
      }

      setMessageType('success');
      setMessage('✓ Bannière sauvegardée avec succès !');
      setTimeout(() => {
        setMessage('');
        window.location.reload();
      }, 2000);
    } catch (error) {
      setMessageType('error');
      setMessage('✗ Erreur lors de la sauvegarde');
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  const bannerNames: { [key: string]: string } = {
    patreon: 'Patreon',
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <Link
        href="/rimu-ctrl-x7k9/other"
        className="flex items-center gap-2 text-[#3A80A3] hover:text-[#4a9bc4] transition-colors mb-8"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Retour
      </Link>

      <h1 className="text-3xl font-bold text-white mb-2">
        Modifier la bannière {bannerNames[bannerId] || bannerId}
      </h1>
      <p className="text-gray-400 mb-8">Personnalisez tous les éléments de la bannière Premium</p>

      {/* Message */}
      {message && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            messageType === 'success'
              ? 'bg-green-500/20 text-green-400 border border-green-500/50'
              : 'bg-red-500/20 text-red-400 border border-red-500/50'
          }`}
        >
          {message}
        </div>
      )}

      {/* Banner Settings */}
      <div className="bg-[#1a1a1a] rounded-lg p-8 border border-[#2a2a2a] space-y-8">
        {/* Background Image Upload */}
        <div>
          <label className="block text-white font-semibold mb-3">Image de fond</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onloadend = () => {
                  setSettings({ ...settings, backgroundImage: reader.result as string });
                };
                reader.readAsDataURL(file);
              }
            }}
            className="block w-full text-gray-300 border border-[#2a2a2a] rounded-lg p-3 bg-[#0a0a0a] cursor-pointer hover:border-[#3A80A3] transition-colors"
          />
          <p className="text-sm text-gray-500 mt-2">JPG, PNG, WebP - Optionnel. Si vide, couleur de dégradé.</p>
          {settings.backgroundImage && (
            <div className="relative rounded-lg overflow-hidden bg-[#0a0a0a] border border-[#2a2a2a] h-32 mt-3">
              <img src={settings.backgroundImage} alt="Fond" className="w-full h-full object-cover" />
            </div>
          )}
        </div>

        <hr className="border-[#2a2a2a]" />

        {/* Section Gauche */}
        <div>
          <h3 className="text-lg font-bold text-white mb-6">Contenu Gauche</h3>
          <div className="space-y-6">
            <div>
              <label className="block text-white font-semibold mb-2">Titre principal</label>
              <input
                type="text"
                value={settings.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3]"
              />
              <p className="text-xs text-gray-500 mt-1">Texte principal (grand et gras)</p>
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">Description</label>
              <input
                type="text"
                value={settings.mainDescription}
                onChange={(e) => handleInputChange('mainDescription', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3]"
              />
              <p className="text-xs text-gray-500 mt-1">Texte descriptif sous le titre</p>
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">Prix</label>
              <input
                type="text"
                value={settings.price}
                onChange={(e) => handleInputChange('price', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3]"
                placeholder="8.99€"
              />
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">Bouton</label>
              <input
                type="text"
                value={settings.buttonText}
                onChange={(e) => handleInputChange('buttonText', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3]"
                placeholder="Rejoindre"
              />
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">Lien</label>
              <input
                type="text"
                value={settings.link}
                onChange={(e) => handleInputChange('link', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3]"
              />
            </div>
          </div>
        </div>

        <hr className="border-[#2a2a2a]" />

        {/* Section Droite */}
        <div>
          <h3 className="text-lg font-bold text-white mb-6">Boîte de Fonctionnalités (Droite)</h3>
          <div className="space-y-6">
            <div>
              <label className="block text-white font-semibold mb-2">Badge</label>
              <input
                type="text"
                value={settings.featureBadge}
                onChange={(e) => handleInputChange('featureBadge', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3]"
              />
              <p className="text-xs text-gray-500 mt-1">Petit texte en haut (cyan)</p>
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">Titre de la boîte</label>
              <input
                type="text"
                value={settings.featureTitle}
                onChange={(e) => handleInputChange('featureTitle', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3]"
              />
            </div>

            <div>
              <label className="block text-white font-semibold mb-2">Description de la boîte</label>
              <textarea
                value={settings.featureDescription}
                onChange={(e) => handleInputChange('featureDescription', e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#3A80A3] resize-none"
                rows={3}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="mt-8 flex gap-4">
        <button
          onClick={handleSave}
          className="px-6 py-3 bg-gradient-to-r from-[#3A80A3] to-[#4a9bc4] text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-[#3A80A3]/50"
        >
          Sauvegarder
        </button>
        <Link
          href="/rimu-ctrl-x7k9/other"
          className="px-6 py-3 bg-[#2a2a2a] text-white font-semibold rounded-lg hover:bg-[#3a3a3a]"
        >
          Annuler
        </Link>
      </div>
    </div>
  );
}
