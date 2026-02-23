'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface CommentUser {
  id: string;
  username: string;
  avatar?: string;
  customAvatar?: string;
}

interface Comment {
  id: string;
  userId: string;
  mangaSlug: string;
  chapterNumber?: number;
  content: string;
  parentId?: string;
  likes?: string[];
  createdAt: string;
  updatedAt: string;
  user: CommentUser;
  replies?: Comment[];
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CommentsModeration() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedManga, setSelectedManga] = useState<string>('');
  const [mangas, setMangas] = useState<{ slug: string; title: string }[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadMangas();
    loadComments();
  }, []);

  useEffect(() => {
    loadComments();
  }, [selectedManga]);

  const loadMangas = async () => {
    try {
      const res = await fetch('/api/admin/manga');
      const data = await res.json();
      if (data.success) {
        setMangas(data.mangas.map((m: any) => ({ slug: m.slug, title: m.title })));
      }
    } catch (error) {
      console.error('Error loading mangas:', error);
    }
  };

  const loadComments = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedManga) {
        params.append('mangaSlug', selectedManga);
      }

      const res = await fetch(`/api/comments?${params}`);
      const data = await res.json();

      if (data.success) {
        // Flatten the comments tree for easier moderation
        const flatComments: Comment[] = [];
        const flatten = (comments: Comment[]) => {
          comments.forEach(comment => {
            flatComments.push(comment);
            if (comment.replies) {
              flatten(comment.replies);
            }
          });
        };
        flatten(data.comments);

        // Sort by date (most recent first)
        flatComments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setComments(flatComments);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm('Supprimer ce commentaire et toutes ses reponses ?')) return;

    setDeleting(commentId);
    try {
      const params = new URLSearchParams({
        id: commentId,
        isAdmin: 'true',
      });

      const res = await fetch(`/api/comments?${params}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        await loadComments();
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
    } finally {
      setDeleting(null);
    }
  };

  const getMangaTitle = (slug: string) => {
    const manga = mangas.find(m => m.slug === slug);
    return manga?.title || slug;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Moderation des commentaires</h1>
        <p className="text-gray-400">Gerez les commentaires de votre site</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-4">
          <div className="text-3xl font-bold text-white">{comments.length}</div>
          <div className="text-gray-400 text-sm">Total commentaires</div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-4">
          <div className="text-3xl font-bold text-white">
            {comments.filter(c => !c.parentId).length}
          </div>
          <div className="text-gray-400 text-sm">Commentaires principaux</div>
        </div>
        <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-4">
          <div className="text-3xl font-bold text-white">
            {comments.filter(c => c.parentId).length}
          </div>
          <div className="text-gray-400 text-sm">Reponses</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-4 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="block text-gray-400 text-sm mb-1">Filtrer par manga</label>
            <select
              value={selectedManga}
              onChange={(e) => setSelectedManga(e.target.value)}
              className="bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#3A80A3]"
            >
              <option value="">Tous les mangas</option>
              {mangas.map(manga => (
                <option key={manga.slug} value={manga.slug}>{manga.title}</option>
              ))}
            </select>
          </div>
          <div className="ml-auto">
            <button
              onClick={loadComments}
              className="px-4 py-2 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white rounded-lg transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Actualiser
            </button>
          </div>
        </div>
      </div>

      {/* Comments List */}
      <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a]">
        <div className="p-4 border-b border-[#2a2a2a]">
          <h2 className="text-lg font-bold text-white">
            Commentaires ({comments.length})
          </h2>
        </div>

        {comments.length === 0 ? (
          <div className="p-8 text-center">
            <svg className="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="text-gray-500">Aucun commentaire</p>
          </div>
        ) : (
          <div className="divide-y divide-[#2a2a2a] max-h-[700px] overflow-y-auto">
            {comments.map(comment => (
              <div key={comment.id} className="p-4 hover:bg-[#252525] transition-colors">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-[#3A80A3] flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {(comment.user.customAvatar || comment.user.avatar) ? (
                      <img
                        src={comment.user.customAvatar || comment.user.avatar}
                        alt={comment.user.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-white font-bold">
                        {comment.user.username.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-white">{comment.user.username}</span>
                      {comment.parentId && (
                        <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded">
                          Reponse
                        </span>
                      )}
                      <span className="text-gray-500 text-sm">{formatDate(comment.createdAt)}</span>
                    </div>

                    {/* Manga/Chapter info */}
                    <div className="text-sm text-gray-400 mb-2">
                      <Link
                        href={`/manga/${comment.mangaSlug}`}
                        className="text-[#3A80A3] hover:underline"
                      >
                        {getMangaTitle(comment.mangaSlug)}
                      </Link>
                      {comment.chapterNumber !== undefined && (
                        <>
                          {' - '}
                          <Link
                            href={`/read/${comment.mangaSlug}/${comment.chapterNumber}`}
                            className="text-[#3A80A3] hover:underline"
                          >
                            Chapitre {comment.chapterNumber}
                          </Link>
                        </>
                      )}
                    </div>

                    {/* Comment content */}
                    <p className="text-gray-300 whitespace-pre-wrap break-words">
                      {comment.content}
                    </p>

                    {/* Stats */}
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                        {comment.likes?.length || 0} likes
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Link
                      href={comment.chapterNumber !== undefined
                        ? `/read/${comment.mangaSlug}/${comment.chapterNumber}`
                        : `/manga/${comment.mangaSlug}`
                      }
                      target="_blank"
                      className="p-2 text-gray-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
                      title="Voir"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    </Link>
                    <button
                      onClick={() => handleDelete(comment.id)}
                      disabled={deleting === comment.id}
                      className="p-2 text-gray-400 hover:text-red-400 hover:bg-[#2a2a2a] rounded-lg transition-colors disabled:opacity-50"
                      title="Supprimer"
                    >
                      {deleting === comment.id ? (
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
  );
}
