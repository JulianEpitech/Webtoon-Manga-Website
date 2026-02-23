'use client';

import { useState, useEffect } from 'react';
import { CommentWithUser, UserSession } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useXPNotification } from '@/context/XPNotificationContext';
import Link from 'next/link';

interface CommentsProps {
  mangaSlug: string;
  chapterNumber?: number;
  themeColor?: string;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return 'À l\'instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (hours < 24) return `Il y a ${hours}h`;
  if (days < 7) return `Il y a ${days}j`;
  return date.toLocaleDateString('fr-FR');
}

// Helper: Format milliseconds to readable time (ex: "5h 23min")
function formatTimeUntilReset(ms: number): string {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) {
    return `${hours}h ${minutes}min`;
  }
  return `${minutes}min`;
}

function CommentItem({
  comment,
  user,
  onReply,
  onLike,
  onDelete,
  onEdit,
  depth = 0,
  themeColor = '#3A80A3',
}: {
  comment: CommentWithUser;
  user: UserSession | null;
  onReply: (parentId: string) => void;
  onLike: (commentId: string) => void;
  onDelete: (commentId: string) => void;
  onEdit: (commentId: string, content: string) => void;
  depth?: number;
  themeColor?: string;
}) {
  // Color helper
  const darkenColor = (color: string, percent: number) => {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - Math.round(((num >> 16) * percent) / 100));
    const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round((((num >> 8) & 0x00FF) * percent) / 100));
    const b = Math.max(0, (num & 0x0000FF) - Math.round(((num & 0x0000FF) * percent) / 100));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  };

  const darkerTheme = darkenColor(themeColor, 15);

  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const isOwner = user?.id === comment.userId;
  const isAdmin = user?.role === 'admin';
  const hasLiked = user && comment.likes?.includes(user.id);
  const likesCount = comment.likes?.length || 0;

  const handleSaveEdit = () => {
    if (editContent.trim()) {
      onEdit(comment.id, editContent.trim());
      setIsEditing(false);
    }
  };

  const isAdminComment = comment.user.role === 'admin' || comment.user.role === 'ADMIN';

  return (
    <div className={`${depth > 0 ? 'ml-6 sm:ml-12 border-l-2 pl-4 sm:pl-6' : ''}`} style={depth > 0 ? { borderColor: `${themeColor}4d` } : {}}>
      <div
        className="group rounded-xl p-4 sm:p-5 mb-3 transition-all duration-300 hover:shadow-lg bg-gradient-to-br from-black to-black border border-black"
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = `${themeColor}66`;
          e.currentTarget.style.boxShadow = `0 10px 15px -3px ${themeColor}0d`;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'black';
          e.currentTarget.style.boxShadow = '';
        }}
      >
        {/* Header */}
        <div className="flex items-start gap-3 sm:gap-4">
          {/* Avatar - Clickable to view profile */}
          <Link href={`/profile/${comment.user.username}`} className="relative flex-shrink-0 group">
            <div
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center overflow-hidden ring-2 ring-black transition-all cursor-pointer group-hover:scale-105"
              style={{ background: `linear-gradient(to bottom right, ${themeColor}, ${darkerTheme})` }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px ${themeColor}80`; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 0 0 2px black'; }}
            >
              {(comment.user.customAvatar || comment.user.avatar) ? (
                <img
                  src={comment.user.customAvatar || comment.user.avatar}
                  alt={comment.user.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white font-bold text-lg sm:text-xl">
                  {comment.user.username.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            {/* Badge Online */}
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-black"></div>
          </Link>

          <div className="flex-1 min-w-0">
            {/* Username, level, role badge, and date */}
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Link href={`/profile/${comment.user.username}`} className="font-bold text-white text-sm sm:text-base hover:underline hover:text-[#4a9bc4] transition-colors">
                {comment.user.username}
              </Link>
              {comment.user.xpData?.currentLevel && (
                <span className="px-1.5 py-0.5 bg-[#3A80A3]/20 text-[#4a9bc4] text-[10px] font-bold rounded">
                  Niv.{comment.user.xpData.currentLevel}
                </span>
              )}
              {(comment.user.role === 'admin' || comment.user.role === 'ADMIN') ? (
                <span className="px-2 py-0.5 text-white text-xs font-bold rounded-full bg-gradient-to-r from-red-600 to-red-500 shadow-sm">
                  ADMIN
                </span>
              ) : (
                <span className="px-2 py-0.5 bg-black text-gray-300 text-xs font-semibold rounded-full">
                  {comment.user.title || 'Debutant'}
                </span>
              )}
              <span className="text-gray-500 text-xs sm:text-sm">
                {formatDate(comment.createdAt)}
              </span>
              {comment.updatedAt !== comment.createdAt && (
                <span className="text-gray-600 text-xs italic">(modifié)</span>
              )}
            </div>

            {/* Content */}
            {isEditing ? (
              <div className="mt-3">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full bg-black border-2 rounded-lg px-4 py-3 text-white text-sm resize-none focus:outline-none focus:ring-2 transition-all"
                  style={{
                    borderColor: `${themeColor}80`,
                    '--focus-border-color': themeColor,
                    '--focus-ring-color': `${themeColor}33`
                  } as React.CSSProperties}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = themeColor;
                    e.currentTarget.style.boxShadow = `0 0 0 2px ${themeColor}33`;
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = `${themeColor}80`;
                    e.currentTarget.style.boxShadow = '';
                  }}
                  rows={3}
                  maxLength={2000}
                  autoFocus
                />
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleSaveEdit}
                    className="px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity shadow-lg"
                    style={{
                      background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`,
                      boxShadow: `0 10px 15px -3px ${themeColor}33`
                    }}
                  >
                    Sauvegarder
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setEditContent(comment.content);
                    }}
                    className="px-4 py-2 bg-black text-gray-400 text-sm rounded-lg hover:bg-black transition-colors"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-gray-200 mt-2 whitespace-pre-wrap break-words text-sm sm:text-base leading-relaxed">
                {comment.content}
              </p>
            )}

            {/* Actions */}
            {!isEditing && (
              <div className="flex items-center gap-4 sm:gap-6 mt-4 pt-3 border-t border-black/50">
                {/* Like */}
                <button
                  onClick={() => user && onLike(comment.id)}
                  disabled={!user}
                  className={`flex items-center gap-1.5 text-sm font-medium transition-all ${
                    hasLiked
                      ? 'text-red-400 scale-110'
                      : 'text-gray-500 hover:text-red-400 hover:scale-105'
                  } ${!user ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  <svg className="w-4 h-4" fill={hasLiked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {likesCount > 0 && <span>{likesCount}</span>}
                  <span className="hidden sm:inline">J'aime</span>
                </button>

                {/* Reply */}
                {user && depth < 3 && (
                  <button
                    onClick={() => onReply(comment.id)}
                    className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:scale-105 transition-all"
                    onMouseEnter={(e) => { e.currentTarget.style.color = themeColor; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = '#6b7280'; }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                    </svg>
                    Répondre
                  </button>
                )}

                {/* Edit (owner only) */}
                {isOwner && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-blue-400 hover:scale-105 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    <span className="hidden sm:inline">Modifier</span>
                  </button>
                )}

                {/* Delete (owner or admin) */}
                {(isOwner || isAdmin) && (
                  <button
                    onClick={() => {
                      if (confirm('Supprimer ce commentaire ?')) {
                        onDelete(comment.id);
                      }
                    }}
                    className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-red-400 hover:scale-105 transition-all ml-auto"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span className="hidden sm:inline">Supprimer</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-2">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              user={user}
              onReply={onReply}
              onLike={onLike}
              onDelete={onDelete}
              onEdit={onEdit}
              depth={depth + 1}
              themeColor={themeColor}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Comments({ mangaSlug, chapterNumber, themeColor = '#3A80A3' }: CommentsProps) {
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');

  // Utiliser le contexte d'authentification
  const { user, loading: authLoading } = useAuth();
  const { showXPNotification } = useXPNotification();

  // Color helper
  const darkenColor = (color: string, percent: number) => {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - Math.round(((num >> 16) * percent) / 100));
    const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round((((num >> 8) & 0x00FF) * percent) / 100));
    const b = Math.max(0, (num & 0x0000FF) - Math.round(((num & 0x0000FF) * percent) / 100));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  };

  const darkerTheme = darkenColor(themeColor, 15);

  // Charger les commentaires
  useEffect(() => {
    if (!authLoading) {
      loadComments();
    }
  }, [mangaSlug, chapterNumber, authLoading]);

  const loadComments = async () => {
    try {
      const params = new URLSearchParams({ mangaSlug });
      if (chapterNumber !== undefined) {
        params.append('chapterNumber', String(chapterNumber));
      }

      const res = await fetch(`/api/comments?${params}`);
      const data = await res.json();

      if (data.success) {
        setComments(data.comments);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          mangaSlug,
          chapterNumber,
          content: newComment.trim(),
        }),
      });

      const data = await res.json();

      if (data.success) {
        setComments([data.comment, ...comments]);
        setNewComment('');

        // Afficher la notification XP
        if (data.xpGained > 0) {
          // XP gained successfully
          showXPNotification({
            type: 'comment',
            xpGained: data.xpGained,
            message: 'Commentaire publié !',
            subMessage: `${data.dailyCount}/${data.dailyLimit} commentaires XP aujourd'hui`,
            icon: 'chat',
            level: data.leveledUp ? data.newLevel : undefined,
            title: data.leveledUp ? data.newTitle : undefined
          });
        } else if (data.dailyLimitReached) {
          // Daily limit reached - show countdown
          showXPNotification({
            type: 'comment',
            message: 'Limite quotidienne atteinte',
            subMessage: `Reset dans ${formatTimeUntilReset(data.resetInMs)}`,
            icon: 'chat'
          });
        }
        // Note: if alreadyRewarded, no notification (already got XP for this manga/chapter before)
      }
    } catch (error) {
      console.error('Error posting comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!user || !replyContent.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          mangaSlug,
          chapterNumber,
          content: replyContent.trim(),
          parentId,
        }),
      });

      const data = await res.json();

      if (data.success) {
        await loadComments();
        setReplyingTo(null);
        setReplyContent('');

        // Afficher la notification XP
        if (data.xpGained > 0) {
          // XP gained successfully
          showXPNotification({
            type: 'comment',
            xpGained: data.xpGained,
            message: 'Réponse publiée !',
            subMessage: `${data.dailyCount}/${data.dailyLimit} commentaires XP aujourd'hui`,
            icon: 'chat',
            level: data.leveledUp ? data.newLevel : undefined,
            title: data.leveledUp ? data.newTitle : undefined
          });
        } else if (data.dailyLimitReached) {
          // Daily limit reached - show countdown
          showXPNotification({
            type: 'comment',
            message: 'Limite quotidienne atteinte',
            subMessage: `Reset dans ${formatTimeUntilReset(data.resetInMs)}`,
            icon: 'chat'
          });
        }
        // Note: if alreadyRewarded, no notification (already got XP for this manga/chapter before)
      }
    } catch (error) {
      console.error('Error posting reply:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (commentId: string) => {
    if (!user) return;

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'like',
          commentId,
          userId: user.id,
        }),
      });

      if (res.ok) {
        await loadComments();
      }
    } catch (error) {
      console.error('Error liking comment:', error);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!user) return;

    try {
      const params = new URLSearchParams({
        id: commentId,
        userId: user.id,
        isAdmin: String(user.role === 'admin'),
      });

      const res = await fetch(`/api/comments?${params}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        await loadComments();
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  const handleEdit = async (commentId: string, content: string) => {
    if (!user) return;

    try {
      const res = await fetch('/api/comments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentId,
          userId: user.id,
          content,
        }),
      });

      if (res.ok) {
        await loadComments();
      }
    } catch (error) {
      console.error('Error editing comment:', error);
    }
  };

  // Trier les commentaires
  const sortedComments = [...comments].sort((a, b) => {
    if (sortBy === 'popular') {
      return (b.likes?.length || 0) - (a.likes?.length || 0);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="relative">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-black" style={{ borderTopColor: themeColor }}></div>
          <div className="absolute inset-0 rounded-full blur-xl animate-pulse" style={{ backgroundColor: `${themeColor}33` }}></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-black to-black rounded-2xl border-2 border-black p-4 sm:p-6 lg:p-8 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 sm:mb-8 pb-4 sm:pb-6 border-b border-black">
        <h3 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: `linear-gradient(to bottom right, ${themeColor}, ${darkerTheme})` }}>
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <span>
            Commentaires
            <span className="ml-2 text-base sm:text-lg text-gray-400 font-normal">
              ({comments.length})
            </span>
          </span>
        </h3>

        {/* Sort buttons - Hidden on mobile */}
        {comments.length > 1 && (
          <div className="hidden sm:flex gap-2 bg-black rounded-lg p-1 border border-black">
            <button
              onClick={() => setSortBy('recent')}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all ${
                sortBy === 'recent'
                  ? 'text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
              style={sortBy === 'recent' ? {
                background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`,
                boxShadow: `0 10px 15px -3px ${themeColor}33`
              } : {}}
            >
              Récents
            </button>
            <button
              onClick={() => setSortBy('popular')}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all ${
                sortBy === 'popular'
                  ? 'text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
              style={sortBy === 'popular' ? {
                background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`,
                boxShadow: `0 10px 15px -3px ${themeColor}33`
              } : {}}
            >
              Populaires
            </button>
          </div>
        )}
      </div>

      {/* New Comment Form - Connecté seulement */}
      {user ? (
        <form onSubmit={handleSubmitComment} className="mb-6 sm:mb-8">
          <div className="flex gap-3 sm:gap-4">
            <div className="flex-shrink-0">
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center overflow-hidden ring-2 ring-black transition-all"
                style={{ background: `linear-gradient(to bottom right, ${themeColor}, ${darkerTheme})` }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px ${themeColor}80`; }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 0 0 2px black'; }}
              >
                {(user.customAvatar || user.avatar) ? (
                  <img src={user.customAvatar || user.avatar} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-white font-bold text-lg sm:text-xl">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            </div>
            <div className="flex-1">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Partagez votre avis sur ce chapitre..."
                className="w-full bg-black border-2 rounded-xl px-4 py-3 sm:px-5 sm:py-4 text-white resize-none focus:outline-none focus:ring-4 min-h-[120px] transition-all placeholder:text-gray-600"
                style={{
                  borderColor: `${themeColor}4d`,
                  '--focus-border-color': themeColor,
                  '--focus-ring-color': `${themeColor}33`
                } as React.CSSProperties}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = themeColor;
                  e.currentTarget.style.boxShadow = `0 0 0 4px ${themeColor}33`;
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = `${themeColor}4d`;
                  e.currentTarget.style.boxShadow = '';
                }}
                maxLength={2000}
              />
              <div className="flex items-center justify-between mt-3">
                <span className="text-gray-500 text-xs sm:text-sm flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {newComment.length}/2000 caractères
                </span>
                <button
                  type="submit"
                  disabled={!newComment.trim() || submitting}
                  className="px-5 py-2.5 sm:px-6 sm:py-3 hover:opacity-90 text-white font-semibold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg disabled:shadow-none flex items-center gap-2"
                  style={{
                    background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`,
                    boxShadow: `0 10px 15px -3px ${themeColor}4d`
                  }}
                  onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.boxShadow = `0 10px 15px -3px ${themeColor}80`; }}
                  onMouseLeave={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.boxShadow = `0 10px 15px -3px ${themeColor}4d`; }}
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Envoi...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      Publier
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="mb-6 sm:mb-8 bg-gradient-to-br from-black to-black rounded-xl border-2 p-6 sm:p-8 text-center backdrop-blur-sm" style={{ borderColor: `${themeColor}4d` }}>
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: `linear-gradient(to bottom right, ${themeColor}33, ${darkerTheme}33)` }}>
            <svg className="w-8 h-8" style={{ color: themeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h4 className="text-lg sm:text-xl font-bold text-white mb-2">
            Connexion Requise
          </h4>
          <p className="text-gray-400 mb-5">
            Vous devez être connecté pour laisser un commentaire
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/login"
              className="px-6 py-3 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg"
              style={{
                background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`,
                boxShadow: `0 10px 15px -3px ${themeColor}4d`
              }}
            >
              Se Connecter
            </Link>
            <Link
              href="/register"
              className="px-6 py-3 bg-black text-white font-semibold rounded-xl hover:bg-black transition-colors"
            >
              S'inscrire
            </Link>
          </div>
        </div>
      )}

      {/* Comments List */}
      {comments.length === 0 ? (
        <div className="text-center py-12 sm:py-16">
          <div className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-black border-2 border-black mb-4">
            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <p className="text-gray-400 text-lg sm:text-xl font-medium mb-2">
            Aucun commentaire pour le moment
          </p>
          <p className="text-gray-600 text-sm sm:text-base">
            Soyez le premier à partager votre avis !
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedComments.map((comment) => (
            <div key={comment.id}>
              <CommentItem
                comment={comment}
                user={user}
                onReply={(parentId) => {
                  setReplyingTo(parentId);
                  setReplyContent('');
                }}
                onLike={handleLike}
                onDelete={handleDelete}
                onEdit={handleEdit}
                themeColor={themeColor}
              />

              {/* Reply form */}
              {replyingTo === comment.id && user && (
                <div className="ml-6 sm:ml-12 mt-2 mb-4 animate-slide-in">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden ring-2 ring-black" style={{ background: `linear-gradient(to bottom right, ${themeColor}, ${darkerTheme})` }}>
                      {(user.customAvatar || user.avatar) ? (
                        <img src={user.customAvatar || user.avatar} alt={user.username} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white font-bold text-sm">
                          {user.username.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1">
                      <textarea
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder={`Répondre à ${comment.user.username}...`}
                        className="w-full bg-black border-2 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:ring-4 transition-all"
                        style={{
                          borderColor: `${themeColor}80`,
                          '--focus-border-color': themeColor,
                          '--focus-ring-color': `${themeColor}33`
                        } as React.CSSProperties}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = themeColor;
                          e.currentTarget.style.boxShadow = `0 0 0 4px ${themeColor}33`;
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = `${themeColor}80`;
                          e.currentTarget.style.boxShadow = '';
                        }}
                        rows={2}
                        maxLength={2000}
                        autoFocus
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => handleSubmitReply(comment.id)}
                          disabled={!replyContent.trim() || submitting}
                          className="px-4 py-2 hover:opacity-90 text-white text-sm font-medium rounded-lg transition-opacity disabled:opacity-40 shadow-lg"
                          style={{
                            background: `linear-gradient(to right, ${themeColor}, ${darkerTheme})`,
                            boxShadow: `0 10px 15px -3px ${themeColor}33`
                          }}
                        >
                          {submitting ? 'Envoi...' : 'Répondre'}
                        </button>
                        <button
                          onClick={() => {
                            setReplyingTo(null);
                            setReplyContent('');
                          }}
                          className="px-4 py-2 bg-black hover:bg-black text-gray-400 text-sm rounded-lg transition-colors"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
