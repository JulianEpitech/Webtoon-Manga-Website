'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';

interface User {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  customAvatar: string | null;
  role: 'user' | 'admin';
  createdAt: string;
}

type SearchMode = 'all' | 'username' | 'email';
type RoleFilter = 'all' | 'user' | 'admin';

interface UserDetails {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  role: string;
  xp: number;
  level: number;
  activeTimeMinutes: number;
  chaptersRead: number;
  favoritesCount: number;
  customBanner: string | null;
  customAvatar: string | null;
  selectedProfileBannerId: string | null;
  selectedProfileAvatarId: string | null;
  favorites: { slug: string; title: string; cover: string }[];
}

interface ProfileItem {
  id: string;
  name: string;
  imageUrl: string;
  requiredLevel: number;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDetails | null>(null);
  const [banners, setBanners] = useState<ProfileItem[]>([]);
  const [avatars, setAvatars] = useState<ProfileItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [editTab, setEditTab] = useState<'stats' | 'appearance'>('stats');
  const bannerFileRef = useRef<HTMLInputElement>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<SearchMode>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);

  const [formData, setFormData] = useState({
    xp: 0,
    activeTimeMinutes: 0,
    role: 'user',
    selectedBannerId: null as string | null,
    selectedAvatarId: null as string | null,
    customBanner: null as string | null,
    customAvatar: null as string | null,
  });

  // Filtrage des utilisateurs
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      // Filtre par recherche
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        if (searchMode === 'username') {
          if (!user.username.toLowerCase().includes(query)) return false;
        } else if (searchMode === 'email') {
          if (!user.email.toLowerCase().includes(query)) return false;
        } else {
          // Mode 'all' - recherche dans username et email
          const usernameMatch = user.username.toLowerCase().includes(query);
          const emailMatch = user.email.toLowerCase().includes(query);
          if (!usernameMatch && !emailMatch) return false;
        }
      }

      // Filtre par role
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;

      return true;
    });
  }, [users, searchQuery, searchMode, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setError(null);
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      } else {
        setError(data.error || 'Erreur lors du chargement des utilisateurs');
        console.error('Error fetching users:', data.error);
      }
    } catch (err) {
      setError('Erreur de connexion au serveur');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`);
      const data = await res.json();
      if (res.ok) {
        setEditingUser(data.user);
        setBanners(data.banners || []);
        setAvatars(data.avatars || []);
        setFormData({
          xp: data.user.xp || 0,
          activeTimeMinutes: data.user.activeTimeMinutes || 0,
          role: data.user.role || 'user',
          selectedBannerId: data.user.selectedProfileBannerId || null,
          selectedAvatarId: data.user.selectedProfileAvatarId || null,
          customBanner: data.user.customBanner || null,
          customAvatar: data.user.customAvatar || null,
        });
        setShowEditModal(true);
        setEditTab('stats');
      } else {
        console.error('Error fetching user details:', data.error);
        alert(data.error || 'Erreur lors du chargement des détails utilisateur');
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
      alert('Erreur lors du chargement des détails utilisateur');
    }
  };

  const handleSave = async () => {
    if (!editingUser) return;
    setSaving(true);

    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        await fetchUsers();
        setShowEditModal(false);
      } else {
        const error = await res.json();
        alert(error.error || 'Erreur lors de la sauvegarde');
      }
    } catch (error) {
      console.error('Error saving user:', error);
      alert('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCustom = async (type: 'customBanner' | 'customAvatar', file: File) => {
    if (!editingUser) return;

    const formDataToSend = new FormData();
    formDataToSend.append('type', type);
    formDataToSend.append('file', file);

    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PUT',
        body: formDataToSend
      });

      if (res.ok) {
        // Refresh user data
        const userRes = await fetch(`/api/admin/users/${editingUser.id}`);
        if (userRes.ok) {
          const data = await userRes.json();
          setEditingUser(data.user);
          setFormData(prev => ({
            ...prev,
            customBanner: data.user.customBanner,
            customAvatar: data.user.customAvatar,
            selectedBannerId: data.user.selectedProfileBannerId,
            selectedAvatarId: data.user.selectedProfileAvatarId,
          }));
        }
      }
    } catch (error) {
      console.error('Error uploading:', error);
    }
  };

  const handleToggleRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!confirm(`Changer le role de cet utilisateur en ${newRole} ?`)) return;

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });

      if (res.ok) {
        await fetchUsers();
      }
    } catch (error) {
      console.error('Error toggling role:', error);
    }
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('Supprimer cet utilisateur ? Cette action est irréversible.')) return;

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        await fetchUsers();
      }
    } catch (error) {
      console.error('Error deleting user:', error);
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
    <div>
      <h1 className="text-3xl font-bold text-white mb-6">Utilisateurs</h1>

      {error && (
        <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400">
          {error}
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 mb-6">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Search input */}
          <div className="flex-1 min-w-[280px]">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchMode === 'username' ? 'Rechercher par nom...' : searchMode === 'email' ? 'Rechercher par email...' : 'Rechercher par nom ou email...'}
                className="w-full pl-10 pr-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#3A80A3]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Advanced search toggle */}
          <button
            onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
            className={`px-4 py-2.5 rounded-lg transition-colors flex items-center gap-2 ${
              showAdvancedSearch ? 'bg-[#3A80A3] text-white' : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            Options
          </button>

          {/* Role filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
            className="px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-white focus:outline-none focus:border-[#3A80A3]"
          >
            <option value="all">Tous les roles</option>
            <option value="user">Utilisateurs</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        {/* Advanced search options */}
        {showAdvancedSearch && (
          <div className="mt-4 pt-4 border-t border-[#2a2a2a]">
            <label className="block text-sm text-gray-400 mb-2">Rechercher dans:</label>
            <div className="flex gap-2">
              <button
                onClick={() => setSearchMode('all')}
                className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                  searchMode === 'all' ? 'bg-[#3A80A3] text-white' : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
                }`}
              >
                Tout
              </button>
              <button
                onClick={() => setSearchMode('username')}
                className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                  searchMode === 'username' ? 'bg-[#3A80A3] text-white' : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
                }`}
              >
                Nom d&apos;utilisateur
              </button>
              <button
                onClick={() => setSearchMode('email')}
                className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                  searchMode === 'email' ? 'bg-[#3A80A3] text-white' : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
                }`}
              >
                Email
              </button>
            </div>
          </div>
        )}

        {/* Results count */}
        <div className="mt-3 text-sm text-gray-500">
          {filteredUsers.length} utilisateur{filteredUsers.length > 1 ? 's' : ''} trouve{filteredUsers.length > 1 ? 's' : ''}
          {searchQuery && ` pour "${searchQuery}"`}
        </div>
      </div>

      {filteredUsers.length === 0 && !loading && !error && (
        <div className="mb-6 p-8 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-center text-gray-400">
          {searchQuery || roleFilter !== 'all'
            ? 'Aucun utilisateur ne correspond a vos criteres'
            : 'Aucun utilisateur trouve'
          }
        </div>
      )}

      {filteredUsers.length > 0 && (
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#2a2a2a]">
              <th className="text-left px-6 py-4 text-gray-400 font-medium">Utilisateur</th>
              <th className="text-left px-6 py-4 text-gray-400 font-medium">Email</th>
              <th className="text-left px-6 py-4 text-gray-400 font-medium">Role</th>
              <th className="text-left px-6 py-4 text-gray-400 font-medium">Inscrit le</th>
              <th className="text-right px-6 py-4 text-gray-400 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id} className="border-b border-[#2a2a2a] last:border-0 hover:bg-[#222]">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#3A80A3] flex items-center justify-center text-white font-medium overflow-hidden">
                      {(user.customAvatar || user.avatar) ? (
                        <Image src={user.customAvatar || user.avatar!} alt={user.username} width={40} height={40} className="object-cover" />
                      ) : (
                        user.username[0].toUpperCase()
                      )}
                    </div>
                    <span className="text-white font-medium">{user.username}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-400">{user.email}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 text-xs rounded ${
                    user.role === 'admin'
                      ? 'bg-purple-500/20 text-purple-400'
                      : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {user.role === 'admin' ? 'Admin' : 'Utilisateur'}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-400">
                  {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => openEditModal(user.id)}
                      className="p-2 text-gray-400 hover:text-[#4a9bc4] transition-colors"
                      title="Modifier"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleToggleRole(user.id, user.role)}
                      className="p-2 text-gray-400 hover:text-[#4a9bc4] transition-colors"
                      title="Changer le role"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                      title="Supprimer"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] rounded-xl w-full max-w-2xl border border-[#2a2a2a] max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-[#2a2a2a] flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Modifier {editingUser.username}</h2>
                <p className="text-gray-500 text-sm">Niveau {editingUser.level} • {editingUser.chaptersRead} chapitres lus</p>
              </div>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-white">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#2a2a2a]">
              <button
                onClick={() => setEditTab('stats')}
                className={`flex-1 py-3 font-medium transition-colors ${
                  editTab === 'stats' ? 'text-[#3A80A3] border-b-2 border-[#3A80A3]' : 'text-gray-400'
                }`}
              >
                Statistiques
              </button>
              <button
                onClick={() => setEditTab('appearance')}
                className={`flex-1 py-3 font-medium transition-colors ${
                  editTab === 'appearance' ? 'text-[#3A80A3] border-b-2 border-[#3A80A3]' : 'text-gray-400'
                }`}
              >
                Apparence
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {editTab === 'stats' && (
                <div className="space-y-6">
                  {/* XP */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">XP Total</label>
                    <input
                      type="number"
                      value={formData.xp}
                      onChange={(e) => setFormData({ ...formData, xp: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-3 rounded-lg bg-[#0a0a0a] border border-[#3a3a3a] text-white focus:outline-none focus:border-[#3A80A3]"
                    />
                  </div>

                  {/* Active Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Temps de lecture (minutes)</label>
                    <input
                      type="number"
                      value={formData.activeTimeMinutes}
                      onChange={(e) => setFormData({ ...formData, activeTimeMinutes: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-3 rounded-lg bg-[#0a0a0a] border border-[#3a3a3a] text-white focus:outline-none focus:border-[#3A80A3]"
                    />
                    <p className="text-gray-500 text-sm mt-1">
                      = {Math.floor(formData.activeTimeMinutes / 60)}h {formData.activeTimeMinutes % 60}m
                    </p>
                  </div>

                  {/* Role */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Rôle</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg bg-[#0a0a0a] border border-[#3a3a3a] text-white focus:outline-none focus:border-[#3A80A3]"
                    >
                      <option value="user">Utilisateur</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  {/* Favorites Count */}
                  <div className="bg-[#0a0a0a] rounded-lg p-4 border border-[#2a2a2a]">
                    <p className="text-gray-400 text-sm">Favoris: <span className="text-white font-bold">{editingUser.favoritesCount}</span></p>
                    <p className="text-gray-400 text-sm">Chapitres lus: <span className="text-white font-bold">{editingUser.chaptersRead}</span></p>
                  </div>
                </div>
              )}

              {editTab === 'appearance' && (
                <div className="space-y-6">
                  {/* Custom Banner Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Bannière personnalisée</label>
                    {formData.customBanner ? (
                      <div className="relative rounded-lg overflow-hidden border border-[#3a3a3a]">
                        <div className="relative aspect-[3/1]">
                          <Image src={formData.customBanner} alt="Banner" fill className="object-cover" />
                        </div>
                        <button
                          onClick={() => {
                            setFormData({ ...formData, customBanner: null });
                          }}
                          className="absolute top-2 right-2 p-1 bg-red-500/80 hover:bg-red-500 rounded text-white"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 px-4 py-8 border-2 border-dashed border-[#3a3a3a] hover:border-[#3A80A3] rounded-lg cursor-pointer transition-colors">
                        <input
                          ref={bannerFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadCustom('customBanner', file);
                          }}
                        />
                        <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-gray-500">Cliquez pour uploader une bannière</span>
                      </label>
                    )}
                  </div>

                  {/* Select Predefined Banner */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Ou choisir une bannière prédéfinie</label>
                    <select
                      value={formData.selectedBannerId || ''}
                      onChange={(e) => setFormData({ ...formData, selectedBannerId: e.target.value || null, customBanner: null })}
                      className="w-full px-4 py-3 rounded-lg bg-[#0a0a0a] border border-[#3a3a3a] text-white focus:outline-none focus:border-[#3A80A3]"
                    >
                      <option value="">Aucune</option>
                      {banners.map(b => (
                        <option key={b.id} value={b.id}>{b.name} (Niv. {b.requiredLevel})</option>
                      ))}
                    </select>
                  </div>

                  <hr className="border-[#2a2a2a]" />

                  {/* Custom Avatar Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Avatar personnalisé</label>
                    {formData.customAvatar ? (
                      <div className="relative w-32 h-32 rounded-lg overflow-hidden border border-[#3a3a3a]">
                        <Image src={formData.customAvatar} alt="Avatar" fill className="object-cover" />
                        <button
                          onClick={() => {
                            setFormData({ ...formData, customAvatar: null });
                          }}
                          className="absolute top-2 right-2 p-1 bg-red-500/80 hover:bg-red-500 rounded text-white"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 w-32 h-32 border-2 border-dashed border-[#3a3a3a] hover:border-[#3A80A3] rounded-lg cursor-pointer transition-colors">
                        <input
                          ref={avatarFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadCustom('customAvatar', file);
                          }}
                        />
                        <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </label>
                    )}
                  </div>

                  {/* Select Predefined Avatar */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Ou choisir un avatar prédéfini</label>
                    <select
                      value={formData.selectedAvatarId || ''}
                      onChange={(e) => setFormData({ ...formData, selectedAvatarId: e.target.value || null, customAvatar: null })}
                      className="w-full px-4 py-3 rounded-lg bg-[#0a0a0a] border border-[#3a3a3a] text-white focus:outline-none focus:border-[#3A80A3]"
                    >
                      <option value="">Aucun</option>
                      {avatars.map(a => (
                        <option key={a.id} value={a.id}>{a.name} (Niv. {a.requiredLevel})</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-[#2a2a2a] flex justify-end gap-3">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-6 py-2.5 rounded-lg bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-medium transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2.5 rounded-lg bg-[#3A80A3] hover:bg-[#3A80A3]/80 text-white font-medium transition-colors disabled:opacity-50"
              >
                {saving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
