export interface ChapterImage {
  order: number;  // 1, 2, 3, etc.
  url: string;
}

export interface Chapter {
  number: number;
  title: string;
  releaseDate: string;
  images: ChapterImage[];
  thumbnail?: string; // URL de la thumbnail du chapitre (depuis Naver, etc.)
  views?: number; // Nombre de vues du chapitre
  type?: 'NORMAL' | 'PREMIUM'; // Type de chapitre
  patreonUrl?: string; // URL Patreon pour les chapitres premium
}

export interface Manga {
  id: string;
  slug: string;
  title: string;
  alternativeTitles?: string[]; // Titres alternatifs pour la recherche
  description?: string;
  cover: string;
  banner?: string;
  type: 'manga' | 'webtoon';
  status: 'ongoing' | 'completed' | 'hiatus';
  author?: string;
  artist?: string;
  genres: string[];
  chapters: Chapter[];
  chapterCount?: number; // Real total chapter count (for display when chapters array is limited)
  favoriteCount?: number; // Number of users who have this manga in favorites
  views: number;
  createdAt: string;
  updatedAt: string;
  pinned?: boolean;
  naverSourceUrl?: string; // URL source Naver pour récupérer les thumbnails
  themeColor?: string; // Couleur de thème personnalisée pour la page du manga (hex color)
  isAdult?: boolean; // Contenu pour adultes (+18)
}

export interface SearchFilters {
  query: string;
  type: 'all' | 'manga' | 'webtoon';
  status: 'all' | 'ongoing' | 'completed' | 'hiatus';
  genres: string[];
  sortBy: 'title' | 'views' | 'updatedAt' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  avatar?: string;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  mangaSlug: string;
  chapterNumber?: number;
  content: string;
  parentId?: string; // Pour les réponses (type Disqus)
  likes?: string[]; // Liste des userId qui ont liké
  createdAt: string;
  updatedAt: string;
}

// Comment avec infos utilisateur (pour l'affichage)
export interface CommentWithUser extends Comment {
  user: {
    id: string;
    username: string;
    avatar?: string;
    customAvatar?: string;
    role?: 'user' | 'admin' | 'USER' | 'ADMIN';
    xpData?: { currentLevel: number } | null;
    title?: string; // Grade/titre du niveau (Slime Puant, etc.)
  };
  replies?: CommentWithUser[];
}

export interface UserSession {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  customAvatar?: string;
  customBanner?: string;
  role: 'user' | 'admin';
}

// Types pour les réactions emoji
export type ReactionType = 'upvote' | 'funny' | 'love' | 'surprised' | 'angry' | 'sad';

export interface Reaction {
  mangaSlug: string;
  chapterNumber?: number;
  reactions: {
    upvote: number;
    funny: number;
    love: number;
    surprised: number;
    angry: number;
    sad: number;
  };
}

// Types pour le système XP/Niveaux
export interface LevelConfig {
  level: number;
  xpRequired: number;
  title: string;
  tier?: string;
}

export interface TierConfig {
  id: string;
  name: string;
  startLevel: number;
  endLevel: number;
  startXP: number;
  xpPerLevel: number;
  rewards: string[];
  color: string;
  icon: string;
}

export interface XPRewards {
  chapterRead: number;
  activeTime30min: number;
  addFavorite: number;
  postComment: number;
}

export interface AntiCheatConfig {
  chapterReadMinSeconds: number;
  heartbeatIntervalSeconds: number;
  inactivityTimeoutMinutes: number;
  minTimeBetweenHeartbeatsSeconds: number;
}

export interface LevelsConfig {
  xpRewards: XPRewards;
  antiCheat: AntiCheatConfig;
  tiers: TierConfig[];
  levels: LevelConfig[];
}

export interface ChapterReadRecord {
  chapterKey: string; // format: "mangaSlug-chapterNumber"
  readAt: string;
  xpAwarded: boolean;
}

export interface DailyXPAction {
  date: string; // format: YYYY-MM-DD
  count: number;
}

export interface UserXPData {
  odysId: string;
  totalXP: number;
  currentLevel: number;
  chaptersRead: ChapterReadRecord[];
  activeTimeMinutes: number;
  lastHeartbeat: string | null;
  lastActiveTimeCredit: string | null;
  accumulatedActiveSeconds: number;
  favoritedMangasXP?: string[]; // Mangas qui ont déjà donné de l'XP (une fois par manga)
  commentedXP?: string[]; // Format: "mangaSlug" ou "mangaSlug-chapterNumber" (une fois par manga/chapitre)
  dailyFavorites?: DailyXPAction; // Limite quotidienne pour les favoris
  dailyComments?: DailyXPAction; // Limite quotidienne pour les commentaires
  createdAt: string;
  updatedAt: string;
}

export interface UserXPStorage {
  [userId: string]: UserXPData;
}
