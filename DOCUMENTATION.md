# Documentation Complète - Rimu Scans

## Table des Matières

1. [Vue d'ensemble du Projet](#1-vue-densemble-du-projet)
2. [Architecture Technique](#2-architecture-technique)
3. [Structure des Dossiers](#3-structure-des-dossiers)
4. [Configuration](#4-configuration)
5. [Types de Données](#5-types-de-données)
6. [API Endpoints](#6-api-endpoints)
7. [Pages Publiques](#7-pages-publiques)
8. [Pages Admin](#8-pages-admin)
9. [Composants](#9-composants)
10. [Système de Styles](#10-système-de-styles)
11. [Authentification et Sécurité](#11-authentification-et-sécurité)
12. [Base de Données](#12-base-de-données)
13. [Gestion des Images](#13-gestion-des-images)
14. [Scripts et Commandes](#14-scripts-et-commandes)
15. [Dépendances](#15-dépendances)

---

## 1. Vue d'ensemble du Projet

**Rimu Scans** est une plateforme complète de lecture de mangas et webtoons développée avec Next.js 16. Le site permet aux utilisateurs de lire des mangas en ligne, de commenter, et offre un panneau d'administration complet pour gérer le contenu.

### Caractéristiques Principales

- **Lecture de Mangas/Webtoons** : Double mode de lecture (vertical pour webtoons, horizontal pour mangas)
- **Système de Commentaires** : Commentaires imbriqués avec système de likes (type Disqus)
- **Gestion Admin** : Panneau d'administration complet pour gérer mangas, chapitres, utilisateurs, commentaires
- **Recherche Avancée** : Filtres par type, statut, genres, tri personnalisé
- **Authentification** : Système JWT avec rôles (user/admin)
- **Tracking des Vues** : Comptage des vues par manga et par chapitre

### Stack Technologique

- **Framework** : Next.js 16.0.10 avec App Router
- **Runtime** : React 19.2.1
- **Langage** : TypeScript 5
- **UI** : Tailwind CSS v4 + shadcn/ui (Radix UI)
- **Authentification** : JWT + bcryptjs
- **Base de Données** : PostgreSQL avec Prisma ORM

---

## 2. Architecture Technique

### Architecture Globale

Le projet suit l'architecture **Next.js App Router** avec les principes suivants :

- **Server Components** par défaut pour les pages
- **Client Components** pour l'interactivité (marqués avec `'use client'`)
- **API Routes** pour le backend REST
- **Static Generation** pour les pages de contenu
- **File-based Routing** pour la navigation

### Patterns Utilisés

1. **Component-Based Architecture** : Composants réutilisables et modulaires
2. **Context API** : Gestion de l'état d'authentification globale
3. **Server-Side Data Fetching** : Lecture des données JSON côté serveur
4. **API Layer** : Séparation claire entre frontend et backend

---

## 3. Structure des Dossiers

```
rimu-scans/
├── public/                          # Fichiers statiques
│   ├── uploads/                     # Images uploadées
│   │   └── mangas/                  # Images de mangas
│   │       └── [slug]/              # Dossier par manga
│   │           ├── cover.jpg        # Couverture
│   │           ├── banner.jpg       # Bannière
│   │           └── chapters/        # Images des chapitres
│   │               └── [number]/    # Dossier par chapitre
│   └── logo.png                     # Logo du site
│
├── src/
│   ├── app/                         # Next.js App Router
│   │   ├── api/                     # Routes API (Backend)
│   │   │   ├── auth/                # Endpoints d'authentification
│   │   │   │   ├── login/route.ts
│   │   │   │   ├── register/route.ts
│   │   │   │   └── me/route.ts
│   │   │   ├── admin/               # Endpoints admin
│   │   │   │   ├── manga/route.ts
│   │   │   │   ├── chapters/route.ts
│   │   │   │   ├── upload/route.ts
│   │   │   │   ├── settings/route.ts
│   │   │   │   ├── sliders/route.ts
│   │   │   │   └── naver-thumbnails/route.ts
│   │   │   ├── comments/route.ts
│   │   │   ├── views/route.ts
│   │   │   └── image/route.ts
│   │   │
│   │   ├── admin/                   # Pages Admin (Protégées)
│   │   │   ├── page.tsx             # Dashboard admin
│   │   │   ├── layout.tsx           # Layout admin
│   │   │   ├── manga/
│   │   │   │   ├── add/page.tsx
│   │   │   │   ├── list/page.tsx
│   │   │   │   ├── edit/[slug]/page.tsx
│   │   │   │   └── [slug]/
│   │   │   │       ├── add-chapter/page.tsx
│   │   │   │       └── chapter/[number]/page.tsx
│   │   │   ├── comments/page.tsx
│   │   │   ├── users/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   └── other/
│   │   │       ├── page.tsx
│   │   │       ├── [id]/page.tsx
│   │   │       └── sliders/page.tsx
│   │   │
│   │   ├── manga/[slug]/page.tsx    # Page détail manga
│   │   ├── read/[slug]/[chapter]/page.tsx  # Lecteur
│   │   ├── search/page.tsx          # Recherche avancée
│   │   ├── login/page.tsx           # Connexion
│   │   ├── register/page.tsx        # Inscription
│   │   ├── profile/page.tsx         # Profil utilisateur
│   │   ├── page.tsx                 # Page d'accueil
│   │   ├── layout.tsx               # Layout racine
│   │   └── globals.css              # Styles globaux
│   │
│   ├── components/                  # Composants React
│   │   ├── ui/                      # Composants UI shadcn
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── carousel.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── separator.tsx
│   │   │   └── tabs.tsx
│   │   ├── Header.tsx               # En-tête du site
│   │   ├── Footer.tsx               # Pied de page
│   │   ├── Layout.tsx               # Layout global
│   │   ├── BannerCarousel.tsx       # Carrousel de bannières
│   │   ├── FeaturedScroller.tsx     # Slider de mangas
│   │   ├── PopularSection.tsx       # Section populaire
│   │   ├── Top10Section.tsx         # Widget Top 10
│   │   ├── MangaCard.tsx            # Carte manga
│   │   ├── SearchBar.tsx            # Barre de recherche
│   │   ├── SearchModal.tsx          # Modal de recherche
│   │   ├── SearchPageContent.tsx    # Contenu page recherche
│   │   ├── Reader.tsx               # Lecteur de manga
│   │   ├── ChapterList.tsx          # Liste des chapitres
│   │   ├── ChapterSelect.tsx        # Sélecteur de chapitre
│   │   ├── ViewTracker.tsx          # Tracking des vues
│   │   ├── Comments.tsx             # Système de commentaires
│   │   ├── PremiumBanner.tsx        # Bannière premium
│   │   ├── ImageUploader.tsx        # Upload d'images
│   │   ├── ProxyImage.tsx           # Proxy d'images
│   │   └── Slider.tsx               # Carrousel Embla
│   │
│   ├── context/                     # React Context
│   │   └── AuthContext.tsx          # Contexte d'authentification
│   │
│   ├── lib/                         # Utilitaires
│   │   ├── auth.ts                  # Fonctions d'authentification
│   │   ├── db.ts                    # Accès base de données JSON
│   │   ├── prisma.ts                # Client Prisma
│   │   └── utils.ts                 # Utilitaires divers
│   │
│   ├── types/                       # Définitions TypeScript
│   │   └── index.ts                 # Types principaux
│   │
│   └── data/                        # Base de données JSON
│       ├── manga.json               # Catalogue de mangas
│       ├── users.json               # Utilisateurs
│       ├── comments.json            # Commentaires
│       ├── views.json               # Statistiques de vues
│       ├── banners.json             # Bannières
│       ├── sliders.json             # Sliders featured
│       └── settings.json            # Paramètres du site
│
├── package.json                     # Dépendances npm
├── tsconfig.json                    # Configuration TypeScript
├── next.config.ts                   # Configuration Next.js
├── postcss.config.mjs               # Configuration PostCSS
├── components.json                  # Configuration shadcn/ui
└── eslint.config.mjs                # Configuration ESLint
```

---

## 4. Configuration

### 4.1 Next.js Configuration (`next.config.ts`)

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',  // Permet toutes les images HTTPS
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
    dangerouslyAllowSVG: true,  // Autorise les SVG
  },
};

export default nextConfig;
```

**Détails** :
- **Images distantes** : Autorise le chargement d'images depuis n'importe quel domaine HTTPS
- **Support SVG** : Activé pour les logos et icônes
- **Optimisation automatique** : Next.js optimise toutes les images

### 4.2 TypeScript Configuration (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "paths": {
      "@/*": ["./src/*"]  // Alias pour imports
    }
  }
}
```

**Détails** :
- **Mode strict** : Activé pour une meilleure sécurité de type
- **Alias de chemin** : `@/` pointe vers `./src/`
- **Support JSON** : Import direct de fichiers JSON
- **JSX** : Mode react-jsx moderne

### 4.3 PostCSS Configuration (`postcss.config.mjs`)

```javascript
export default {
  plugins: {
    '@tailwindcss/postcss': {}
  }
}
```

**Détails** :
- **Tailwind CSS v4** : Utilise le nouveau plugin PostCSS
- **Compilation automatique** : Traitement des styles à la volée

### 4.4 shadcn/ui Configuration (`components.json`)

```json
{
  "style": "new-york",
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/app/globals.css"
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

**Détails** :
- **Style** : Variante "new-york" des composants
- **Icônes** : Lucide React
- **Alias** : Configuration des chemins pour shadcn/ui

---

## 5. Types de Données

### 5.1 Interface Manga

```typescript
export interface Manga {
  id: string;                    // Identifiant unique
  slug: string;                  // URL-friendly (ex: "one-piece")
  title: string;                 // Titre du manga
  description: string;           // Synopsis
  cover: string;                 // URL de la couverture
  banner?: string;               // URL de la bannière (optionnel)
  type: 'manga' | 'webtoon';     // Type de publication
  status: 'ongoing' | 'completed' | 'hiatus';  // Statut
  author: string;                // Auteur
  artist: string;                // Artiste/Dessinateur
  genres: string[];              // Liste des genres
  chapters: Chapter[];           // Chapitres
  views: number;                 // Nombre total de vues
  createdAt: string;             // Date de création (ISO)
  updatedAt: string;             // Date de mise à jour (ISO)
  pinned?: boolean;              // Épinglé en haut (optionnel)
  naverSourceUrl?: string;       // URL source Naver (optionnel)
}
```

### 5.2 Interface Chapter

```typescript
export interface Chapter {
  number: number;                // Numéro du chapitre
  title: string;                 // Titre du chapitre
  releaseDate: string;           // Date de sortie (ISO)
  images: ChapterImage[];        // Images du chapitre
  thumbnail?: string;            // Miniature du chapitre (optionnel)
  views?: number;                // Nombre de vues (optionnel)
}
```

### 5.3 Interface ChapterImage

```typescript
export interface ChapterImage {
  order: number;                 // Ordre de la page (1, 2, 3...)
  url: string;                   // URL de l'image
}
```

### 5.4 Interface User

```typescript
export interface User {
  id: string;                    // Identifiant unique
  username: string;              // Nom d'utilisateur
  email: string;                 // Email
  password: string;              // Hash du mot de passe (bcrypt)
  avatar?: string;               // URL de l'avatar (optionnel)
  role: 'user' | 'admin';        // Rôle de l'utilisateur
  createdAt: string;             // Date de création (ISO)
  updatedAt: string;             // Date de mise à jour (ISO)
}
```

### 5.5 Interface UserSession

```typescript
export interface UserSession {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  role: 'user' | 'admin';
}
```

**Note** : UserSession est utilisé dans les tokens JWT (pas de mot de passe).

### 5.6 Interface Comment

```typescript
export interface Comment {
  id: string;                    // Identifiant unique
  userId: string;                // ID de l'auteur
  mangaSlug: string;             // Slug du manga
  chapterNumber?: number;        // Numéro du chapitre (optionnel)
  content: string;               // Contenu du commentaire
  parentId?: string;             // ID du parent (pour réponses)
  likes?: string[];              // Liste des userId qui ont liké
  createdAt: string;             // Date de création (ISO)
  updatedAt: string;             // Date de mise à jour (ISO)
}
```

### 5.7 Interface CommentWithUser

```typescript
export interface CommentWithUser extends Comment {
  user: {
    id: string;
    username: string;
    avatar?: string;
  };
  replies?: CommentWithUser[];   // Réponses imbriquées
}
```

### 5.8 Interface SearchFilters

```typescript
export interface SearchFilters {
  query: string;                 // Terme de recherche
  type: 'all' | 'manga' | 'webtoon';
  status: 'all' | 'ongoing' | 'completed' | 'hiatus';
  genres: string[];              // Genres sélectionnés
  sortBy: 'title' | 'views' | 'updatedAt' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}
```

---

## 6. API Endpoints

### 6.1 Endpoints d'Authentification

#### POST `/api/auth/register`

**Description** : Inscription d'un nouvel utilisateur

**Body** :
```json
{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

**Réponse (200)** :
```json
{
  "token": "jwt_token",
  "user": {
    "id": "string",
    "username": "string",
    "email": "string",
    "avatar": "string | undefined",
    "role": "user"
  }
}
```

**Erreurs** :
- `400` : Champs manquants ou email déjà utilisé
- `500` : Erreur serveur

---

#### POST `/api/auth/login`

**Description** : Connexion d'un utilisateur

**Body** :
```json
{
  "email": "string",
  "password": "string"
}
```

**Réponse (200)** :
```json
{
  "token": "jwt_token",
  "user": {
    "id": "string",
    "username": "string",
    "email": "string",
    "avatar": "string | undefined",
    "role": "user | admin"
  }
}
```

**Erreurs** :
- `400` : Email et mot de passe requis
- `401` : Identifiants incorrects
- `500` : Erreur serveur

**Détails** :
- Utilise `bcrypt.compare()` pour vérifier le mot de passe
- Génère un JWT valide 7 jours
- Le token doit être stocké côté client (cookie ou localStorage)

---

#### GET `/api/auth/me`

**Description** : Récupère les informations de l'utilisateur connecté

**Headers** :
```
Authorization: Bearer {token}
```

**Réponse (200)** :
```json
{
  "user": {
    "id": "string",
    "username": "string",
    "email": "string",
    "avatar": "string | undefined",
    "role": "user | admin"
  }
}
```

**Erreurs** :
- `401` : Token manquant ou invalide
- `500` : Erreur serveur

---

### 6.2 Endpoints de Commentaires

#### GET `/api/comments`

**Description** : Récupère les commentaires

**Query Parameters** :
- `mangaSlug` (optionnel) : Filtrer par manga
- `chapterNumber` (optionnel) : Filtrer par chapitre
- `countOnly` (optionnel) : Si `true`, retourne uniquement les comptages

**Réponse (200)** :
```json
{
  "success": true,
  "comments": [
    {
      "id": "string",
      "userId": "string",
      "mangaSlug": "string",
      "chapterNumber": 1,
      "content": "string",
      "parentId": "string | undefined",
      "likes": ["userId1", "userId2"],
      "createdAt": "ISO date",
      "updatedAt": "ISO date",
      "user": {
        "id": "string",
        "username": "string",
        "avatar": "string | undefined"
      },
      "replies": []
    }
  ],
  "count": 42
}
```

**Réponse avec `countOnly=true`** :
```json
{
  "success": true,
  "countByChapter": {
    "1": 5,
    "2": 3,
    "3": 7
  },
  "total": 15
}
```

**Détails** :
- Les commentaires sont organisés en arbre (parent/enfants)
- Les commentaires racine sont triés du plus récent au plus ancien
- Les réponses sont triées du plus ancien au plus récent
- Supprime automatiquement les infos sensibles des utilisateurs

---

#### POST `/api/comments`

**Description** : Crée un nouveau commentaire ou like un commentaire

**Body (créer un commentaire)** :
```json
{
  "userId": "string",
  "mangaSlug": "string",
  "chapterNumber": 1,
  "content": "string",
  "parentId": "string | undefined"
}
```

**Body (liker/unliker)** :
```json
{
  "action": "like",
  "commentId": "string",
  "userId": "string"
}
```

**Réponse (200 - nouveau commentaire)** :
```json
{
  "success": true,
  "comment": {
    "id": "string",
    "userId": "string",
    "mangaSlug": "string",
    "content": "string",
    "likes": [],
    "createdAt": "ISO date",
    "updatedAt": "ISO date",
    "user": {
      "id": "string",
      "username": "string",
      "avatar": "string | undefined"
    },
    "replies": []
  }
}
```

**Réponse (200 - like/unlike)** :
```json
{
  "success": true,
  "liked": true,
  "likesCount": 5
}
```

**Erreurs** :
- `400` : Champs requis manquants ou contenu trop long (max 2000 caractères)
- `404` : Commentaire parent non trouvé
- `500` : Erreur serveur

**Détails** :
- Les commentaires peuvent être imbriqués (réponses)
- Limite de 2000 caractères par commentaire
- Le système de like est un toggle (like/unlike)

---

#### PUT `/api/comments`

**Description** : Modifie un commentaire existant

**Body** :
```json
{
  "commentId": "string",
  "userId": "string",
  "content": "string"
}
```

**Réponse (200)** :
```json
{
  "success": true,
  "comment": {
    "id": "string",
    "content": "string",
    "updatedAt": "ISO date"
  }
}
```

**Erreurs** :
- `400` : Champs requis manquants
- `403` : Non autorisé (pas l'auteur)
- `404` : Commentaire non trouvé
- `500` : Erreur serveur

---

#### DELETE `/api/comments`

**Description** : Supprime un commentaire (et ses réponses)

**Query Parameters** :
- `id` (requis) : ID du commentaire
- `userId` (requis) : ID de l'utilisateur
- `isAdmin` (optionnel) : `true` si admin

**Réponse (200)** :
```json
{
  "success": true,
  "message": "Commentaire supprime",
  "deletedCount": 5
}
```

**Erreurs** :
- `400` : ID manquant
- `403` : Non autorisé
- `404` : Commentaire non trouvé
- `500` : Erreur serveur

**Détails** :
- Supprime en cascade toutes les réponses
- Seul l'auteur ou un admin peut supprimer
- Retourne le nombre total de commentaires supprimés

---

### 6.3 Endpoints de Vues

#### GET `/api/views`

**Description** : Récupère les statistiques de vues

**Query Parameters** :
- `mangaSlug` (optionnel) : Filtrer par manga
- `chapterNumber` (optionnel) : Filtrer par chapitre

**Réponse (200)** :
```json
{
  "views": {
    "one-piece": {
      "total": 1000,
      "chapters": {
        "1": 100,
        "2": 150
      }
    }
  }
}
```

---

#### POST `/api/views`

**Description** : Incrémente le compteur de vues

**Body** :
```json
{
  "mangaSlug": "string",
  "chapterNumber": 1
}
```

**Réponse (200)** :
```json
{
  "success": true,
  "views": {
    "total": 1001,
    "chapter": 101
  }
}
```

**Détails** :
- Incrémente le total du manga
- Incrémente le compteur du chapitre spécifique
- Crée automatiquement les entrées si elles n'existent pas

---

### 6.4 Endpoints Admin - Manga

#### GET `/api/admin/manga`

**Description** : Récupère tous les mangas ou un manga spécifique

**Query Parameters** :
- `slug` (optionnel) : Slug du manga spécifique

**Réponse (200 - tous les mangas)** :
```json
{
  "success": true,
  "mangas": [...]
}
```

**Réponse (200 - manga spécifique)** :
```json
{
  "success": true,
  "manga": {...}
}
```

**Erreurs** :
- `404` : Manga non trouvé
- `500` : Erreur serveur

---

#### POST `/api/admin/manga`

**Description** : Crée un nouveau manga

**Body** :
```json
{
  "title": "string",
  "slug": "string",
  "description": "string",
  "cover": "string",
  "banner": "string",
  "type": "manga | webtoon",
  "status": "ongoing | completed | hiatus",
  "author": "string",
  "artist": "string",
  "genres": ["string"]
}
```

**Réponse (201)** :
```json
{
  "success": true,
  "manga": {...}
}
```

**Erreurs** :
- `400` : Champs requis manquants ou slug déjà existant
- `500` : Erreur serveur

---

#### PUT `/api/admin/manga`

**Description** : Met à jour un manga existant

**Body** :
```json
{
  "slug": "string",
  "title": "string",
  "description": "string",
  ...
}
```

**Réponse (200)** :
```json
{
  "success": true,
  "manga": {...}
}
```

---

#### DELETE `/api/admin/manga`

**Description** : Supprime un manga

**Query Parameters** :
- `slug` (requis) : Slug du manga

**Réponse (200)** :
```json
{
  "success": true,
  "message": "Manga supprime"
}
```

**Détails** :
- Supprime également toutes les images associées
- Supprime les commentaires liés au manga

---

### 6.5 Endpoints Admin - Chapitres

#### POST `/api/admin/chapters`

**Description** : Crée ou met à jour un chapitre

**Body** :
```json
{
  "mangaSlug": "string",
  "number": 1,
  "title": "string",
  "releaseDate": "ISO date",
  "images": [
    {
      "order": 1,
      "url": "/uploads/mangas/slug/chapters/1/page-1.jpg"
    }
  ]
}
```

**Réponse (200)** :
```json
{
  "success": true,
  "chapter": {...}
}
```

**Erreurs** :
- `400` : Champs requis manquants
- `404` : Manga non trouvé
- `500` : Erreur serveur

---

### 6.6 Endpoints Admin - Upload

#### POST `/api/admin/upload`

**Description** : Upload des images (fichiers, ZIP, ou URLs)

**Content-Type** : `multipart/form-data`

**FormData** :
- `files` : Fichiers à uploader
- `mangaSlug` : Slug du manga
- `chapterNumber` : Numéro du chapitre
- `uploadType` : `'file' | 'zip' | 'url'`
- `imageUrls` : JSON array d'URLs (si uploadType = 'url')

**Réponse (200)** :
```json
{
  "success": true,
  "images": [
    {
      "order": 1,
      "url": "/uploads/mangas/slug/chapters/1/page-1.jpg"
    }
  ]
}
```

**Erreurs** :
- `400` : Paramètres manquants
- `500` : Erreur serveur

**Détails** :
- Supporte les fichiers individuels (JPG, PNG, WebP, JPEG)
- Supporte les archives ZIP (extraction automatique)
- Supporte le téléchargement depuis URLs
- Nomme automatiquement les fichiers : `page-{order}.{ext}`
- Crée les dossiers automatiquement

---

#### DELETE `/api/admin/upload`

**Description** : Supprime des images uploadées

**Query Parameters** :
- `mangaSlug` (requis) : Slug du manga
- `chapterNumber` (requis) : Numéro du chapitre
- `imageUrl` (optionnel) : URL spécifique à supprimer

**Réponse (200)** :
```json
{
  "success": true,
  "message": "Images supprimees"
}
```

---

### 6.7 Endpoints Admin - Settings

#### GET `/api/admin/settings`

**Description** : Récupère les paramètres du site

**Réponse (200)** :
```json
{
  "success": true,
  "settings": {
    "siteName": "Rimu Scans",
    "siteDescription": "...",
    "contactEmail": "contact@rimu-scans.com",
    ...
  }
}
```

---

#### POST `/api/admin/settings`

**Description** : Met à jour les paramètres

**Body** :
```json
{
  "siteName": "string",
  "siteDescription": "string",
  ...
}
```

**Réponse (200)** :
```json
{
  "success": true,
  "settings": {...}
}
```

---

### 6.9 Endpoints Admin - Sliders

#### GET `/api/admin/sliders`

**Description** : Récupère la configuration des sliders

**Réponse (200)** :
```json
{
  "success": true,
  "sliders": [
    {
      "id": "string",
      "mangaSlug": "string",
      "title": "string",
      "subtitle": "string",
      "image": "string",
      "order": 1
    }
  ]
}
```

---

#### POST `/api/admin/sliders`

**Description** : Met à jour la configuration des sliders

**Body** :
```json
{
  "sliders": [...]
}
```

**Réponse (200)** :
```json
{
  "success": true,
  "sliders": [...]
}
```

---

### 6.10 Endpoints Admin - Naver Thumbnails

#### GET `/api/admin/naver-thumbnails`

**Description** : Récupère les miniatures depuis Naver

**Query Parameters** :
- `url` : URL de la série Naver

**Réponse (200)** :
```json
{
  "success": true,
  "thumbnails": [
    {
      "chapter": 1,
      "thumbnail": "https://..."
    }
  ]
}
```

---

## 7. Pages Publiques

### 7.1 Page d'Accueil (`/`)

**Fichier** : `src/app/page.tsx`

**Composants utilisés** :
- `BannerCarousel` : Carrousel de bannières en haut
- `FeaturedScroller` : Slider horizontal de mangas en vedette
- `PopularSection` : Grille de mangas populaires
- `Top10Section` : Widget sidebar Top 10

**Fonctionnalités** :
- Affiche les derniers mangas ajoutés
- Affiche les mangas les plus populaires
- Section Top 10 basée sur les vues
- Liens vers tous les mangas

**Data Fetching** :
- Server Component
- Lit directement depuis `manga.json`
- Tri par date de mise à jour

---

### 7.2 Page Manga (`/manga/[slug]`)

**Fichier** : `src/app/manga/[slug]/page.tsx`

**Fonctionnalités** :
- Affiche la bannière ou couverture
- Synopsis complet
- Informations (auteur, artiste, genres, statut)
- Liste de tous les chapitres avec miniatures
- Système de commentaires
- Compteur de vues total
- Bouton "Commencer la lecture"

**Composants** :
- `ChapterList` : Liste des chapitres
- `Comments` : Section commentaires

**Metadata dynamique** :
- Titre : `{manga.title} - Rimu Scans`
- Description : Synopsis du manga

---

### 7.3 Page Lecteur (`/read/[slug]/[chapter]`)

**Fichier** : `src/app/read/[slug]/[chapter]/page.tsx`

**Fonctionnalités** :
- **Mode de lecture** :
  - Vertical (webtoon) : Scroll infini
  - Horizontal (manga) : Page par page avec navigation
- **Navigation** :
  - Boutons Précédent/Suivant
  - Sélecteur de chapitre
  - Miniatures des pages en bas
- **Tracking** :
  - Incrémente les vues automatiquement
  - Sauvegarde la progression (localStorage)
- **Commentaires** :
  - Système de commentaires par chapitre

**Composants** :
- `Reader` : Lecteur principal
- `ChapterSelect` : Sélecteur de chapitre
- `ViewTracker` : Client component pour tracking
- `Comments` : Commentaires du chapitre

**Raccourcis clavier** :
- `←` : Page précédente
- `→` : Page suivante
- `Esc` : Retour à la liste des chapitres

---

### 7.4 Page Recherche (`/search`)

**Fichier** : `src/app/search/page.tsx`

**Fonctionnalités** :
- **Filtres** :
  - Recherche textuelle (titre)
  - Type (manga/webtoon/tous)
  - Statut (en cours/terminé/pause/tous)
  - Genres (multi-sélection)
  - Tri (titre, vues, date de mise à jour, date de création)
  - Ordre (ascendant/descendant)
- **Affichage** :
  - Grille de cartes de mangas
  - Nombre de résultats
  - Message si aucun résultat

**Composants** :
- `SearchPageContent` : Contenu avec filtres

**State Management** :
- Client Component avec useState
- Filtrage en temps réel
- URL parameters pour partager les recherches

---

### 7.5 Page Login (`/login`)

**Fichier** : `src/app/login/page.tsx`

**Fonctionnalités** :
- Formulaire de connexion (email + mot de passe)
- Validation des champs
- Affichage des erreurs
- Redirection après connexion réussie
- Lien vers la page d'inscription

**API utilisée** :
- `POST /api/auth/login`

**Redirection** :
- Utilisateur : `/`
- Admin : `/admin`

---

### 7.6 Page Register (`/register`)

**Fichier** : `src/app/register/page.tsx`

**Fonctionnalités** :
- Formulaire d'inscription (username, email, mot de passe)
- Validation des champs
- Vérification de la force du mot de passe
- Affichage des erreurs
- Lien vers la page de connexion

**API utilisée** :
- `POST /api/auth/register`

---

### 7.7 Page Profile (`/profile`)

**Fichier** : `src/app/profile/page.tsx`

**Protection** : Page protégée (utilisateur connecté requis)

**Fonctionnalités** :
- Affichage des informations utilisateur
- Modification du profil (nom, email, avatar)
- Historique de lecture
- Commentaires postés
- Statistiques personnelles

---

## 8. Pages Admin

**Protection** : Toutes les pages admin nécessitent le rôle `admin`

**Layout** : `src/app/admin/layout.tsx` (sidebar de navigation)

### 8.1 Dashboard Admin (`/admin`)

**Fichier** : `src/app/admin/page.tsx`

**Fonctionnalités** :
- Statistiques générales (total mangas, chapitres, utilisateurs)
- Graphiques de vues
- Activité récente
- Raccourcis vers les actions principales

---

### 8.2 Ajouter un Manga (`/admin/manga/add`)

**Fichier** : `src/app/admin/manga/add/page.tsx`

**Fonctionnalités** :
- Formulaire complet de création
- Upload de couverture et bannière
- Sélection multiple de genres
- Génération automatique du slug
- Prévisualisation

**API utilisée** :
- `POST /api/admin/manga`

---

### 8.3 Liste des Mangas (`/admin/manga/list`)

**Fichier** : `src/app/admin/manga/list/page.tsx`

**Fonctionnalités** :
- Tableau de tous les mangas
- Recherche et filtrage
- Actions rapides (éditer, supprimer)
- Tri par colonnes
- Pagination

---

### 8.4 Éditer un Manga (`/admin/manga/edit/[slug]`)

**Fichier** : `src/app/admin/manga/edit/[slug]/page.tsx`

**Fonctionnalités** :
- Formulaire de modification
- Upload de nouvelles images
- Modification des métadonnées
- Gestion des chapitres

**API utilisée** :
- `PUT /api/admin/manga`

---

### 8.5 Ajouter un Chapitre (`/admin/manga/[slug]/add-chapter`)

**Fichier** : `src/app/admin/manga/[slug]/add-chapter/page.tsx`

**Fonctionnalités** :
- Formulaire de création de chapitre
- Upload multiple d'images :
  - Fichiers individuels
  - Archive ZIP
  - URLs d'images
- Numérotation automatique
- Prévisualisation des images
- Ordre des pages (drag & drop)

**Composants** :
- `ImageUploader` : Upload d'images

**API utilisée** :
- `POST /api/admin/chapters`
- `POST /api/admin/upload`

---

### 8.6 Éditer un Chapitre (`/admin/manga/[slug]/chapter/[number]`)

**Fichier** : `src/app/admin/manga/[slug]/chapter/[number]/page.tsx`

**Fonctionnalités** :
- Modification du titre et date
- Réorganisation des pages (drag & drop)
- Ajout/suppression de pages
- Remplacement d'images

---

### 8.7 Gestion des Commentaires (`/admin/comments`)

**Fichier** : `src/app/admin/comments/page.tsx`

**Fonctionnalités** :
- Liste de tous les commentaires
- Filtrage par manga/chapitre
- Recherche textuelle
- Modération (approuver/supprimer)
- Vue détaillée avec contexte

**API utilisée** :
- `GET /api/comments`
- `DELETE /api/comments`

---

### 8.8 Gestion des Utilisateurs (`/admin/users`)

**Fichier** : `src/app/admin/users/page.tsx`

**Fonctionnalités** :
- Liste de tous les utilisateurs
- Modification des rôles
- Bannissement/débannissement
- Statistiques par utilisateur
- Suppression de comptes

---

### 8.9 Paramètres (`/admin/settings`)

**Fichier** : `src/app/admin/settings/page.tsx`

**Fonctionnalités** :
- Configuration du site (nom, description)
- Paramètres SEO
- Configuration email
- Paramètres de sécurité
- Sauvegarde/restauration

**API utilisée** :
- `GET /api/admin/settings`
- `POST /api/admin/settings`

---

### 8.10 Gestion des Sliders (`/admin/other/sliders`)

**Fichier** : `src/app/admin/other/sliders/page.tsx`

**Fonctionnalités** :
- Configuration du slider d'accueil
- Ajout/suppression de slides
- Réorganisation (drag & drop)
- Upload d'images custom
- Liens vers mangas

**API utilisée** :
- `GET /api/admin/sliders`
- `POST /api/admin/sliders`

---

## 9. Composants

### 9.1 Layout & Navigation

#### Header (`src/components/Header.tsx`)

**Type** : Client Component

**Fonctionnalités** :
- Logo et titre du site
- Navigation principale (Accueil, Catalogue)
- Bouton de recherche avec raccourci (Ctrl+K)
- Menu utilisateur :
  - Avatar/initiales
  - Nom et email
  - Lien Panel Admin (si admin)
  - Lien Profil
  - Bouton Déconnexion
- Menu mobile responsive
- Sticky en haut de page

**State** :
- `isMenuOpen` : Menu mobile
- `isSearchOpen` : Modal de recherche
- `isUserMenuOpen` : Menu dropdown utilisateur

**Hooks** :
- `useAuth()` : Contexte d'authentification
- `useEffect` : Keyboard shortcuts, click outside

**Styles** :
- Gradient background avec backdrop blur
- Border avec ombre colorée
- Transitions smooth

---

#### Footer (`src/components/Footer.tsx`)

**Fonctionnalités** :
- Liens utiles
- Informations de contact
- Liens sociaux
- Copyright

---

#### Layout (`src/components/Layout.tsx`)

**Type** : Client Component

**Rôle** :
- Wrapper global avec AuthProvider
- Inclut Header et Footer
- Structure de page

---

### 9.2 Homepage Components

#### BannerCarousel (`src/components/BannerCarousel.tsx`)

**Fonctionnalités** :
- Carrousel auto-play de bannières
- Navigation manuelle (points)
- Transitions smooth
- Liens vers les mangas

**Props** :
```typescript
{
  banners: {
    id: string;
    mangaSlug: string;
    image: string;
    title: string;
    subtitle: string;
  }[]
}
```

---

#### FeaturedScroller (`src/components/FeaturedScroller.tsx`)

**Fonctionnalités** :
- Slider horizontal de mangas
- Navigation avec flèches
- Cartes de mangas featured
- Responsive

**Library** : Embla Carousel

---

#### PopularSection (`src/components/PopularSection.tsx`)

**Fonctionnalités** :
- Grille de mangas populaires
- Tri par nombre de vues
- Limite configurable

---

#### Top10Section (`src/components/Top10Section.tsx`)

**Fonctionnalités** :
- Widget sidebar
- Top 10 des mangas par vues
- Numérotation stylisée
- Miniatures et titres

---

### 9.3 Manga Display

#### MangaCard (`src/components/MangaCard.tsx`)

**Props** :
```typescript
{
  manga: Manga;
  priority?: boolean; // Pour lazy loading
}
```

**Fonctionnalités** :
- Affichage de la couverture
- Titre et genres
- Badge de statut (En cours/Terminé/Pause)
- Badge de type (Manga/Webtoon)
- Dernier chapitre publié
- Nombre de vues
- Hover effect (lift + glow)
- Lien vers la page manga

**Styles** :
- Card avec border et background
- Image avec zoom au hover
- Badges colorés selon le statut

---

### 9.4 Search Components

#### SearchBar (`src/components/SearchBar.tsx`)

**Fonctionnalités** :
- Input de recherche inline
- Suggestions en temps réel
- Navigation au clavier
- Highlighting des résultats

---

#### SearchModal (`src/components/SearchModal.tsx`)

**Type** : Client Component

**Props** :
```typescript
{
  isOpen: boolean;
  onClose: () => void;
  mangas: Manga[];
}
```

**Fonctionnalités** :
- Modal full-screen
- Recherche en temps réel
- Affichage des résultats
- Navigation clavier
- Fermeture avec Esc
- Overlay avec backdrop blur

**Raccourcis** :
- `Ctrl+K` ou `Cmd+K` : Ouvrir
- `Esc` : Fermer
- `↑↓` : Naviguer dans les résultats
- `Enter` : Sélectionner

---

#### SearchPageContent (`src/components/SearchPageContent.tsx`)

**Type** : Client Component

**Fonctionnalités** :
- Formulaire de filtres :
  - Recherche textuelle
  - Type de publication
  - Statut
  - Genres (checkboxes)
  - Tri et ordre
- Grille de résultats
- Compteur de résultats
- État vide si aucun résultat

**State** :
```typescript
const [filters, setFilters] = useState<SearchFilters>({
  query: '',
  type: 'all',
  status: 'all',
  genres: [],
  sortBy: 'updatedAt',
  sortOrder: 'desc'
});
```

---

### 9.5 Reader Components

#### Reader (`src/components/Reader.tsx`)

**Type** : Client Component

**Props** :
```typescript
{
  manga: Manga;
  chapter: Chapter;
  currentPage: number;
  onPageChange: (page: number) => void;
}
```

**Modes de lecture** :

**1. Mode Vertical (Webtoon)** :
- Scroll continu
- Images empilées
- Lazy loading progressif
- Indicateur de progression

**2. Mode Horizontal (Manga)** :
- Page par page
- Navigation avec boutons
- Affichage centré
- Transitions entre pages

**Fonctionnalités communes** :
- Barre de progression en haut
- Navigation chapitre précédent/suivant
- Miniatures en bas (toggleable)
- Plein écran
- Zoom sur les images

**Raccourcis clavier** :
- `←` : Page précédente
- `→` : Page suivante
- `F` : Plein écran
- `Esc` : Sortir du plein écran
- `M` : Toggle mode de lecture

**State** :
```typescript
const [readingMode, setReadingMode] = useState<'vertical' | 'horizontal'>('vertical');
const [isFullscreen, setIsFullscreen] = useState(false);
const [showThumbnails, setShowThumbnails] = useState(false);
```

---

#### ChapterList (`src/components/ChapterList.tsx`)

**Props** :
```typescript
{
  chapters: Chapter[];
  mangaSlug: string;
  currentChapter?: number;
}
```

**Fonctionnalités** :
- Liste de tous les chapitres
- Miniature si disponible
- Titre et date
- Nombre de vues
- Nombre de commentaires
- Highlight du chapitre actuel
- Tri inversé (dernier en premier)

---

#### ChapterSelect (`src/components/ChapterSelect.tsx`)

**Props** :
```typescript
{
  chapters: Chapter[];
  currentChapter: number;
  mangaSlug: string;
  onChange: (chapter: number) => void;
}
```

**Fonctionnalités** :
- Dropdown sélecteur
- Navigation rapide entre chapitres
- Affichage du chapitre actuel

---

#### ViewTracker (`src/components/ViewTracker.tsx`)

**Type** : Client Component

**Props** :
```typescript
{
  mangaSlug: string;
  chapterNumber: number;
}
```

**Fonctionnalités** :
- Incrémente les vues au chargement
- Appel API unique (pas de spam)
- useEffect avec deps

**API** :
- `POST /api/views`

---

### 9.6 Comments Component

#### Comments (`src/components/Comments.tsx`)

**Type** : Client Component

**Props** :
```typescript
{
  mangaSlug: string;
  chapterNumber?: number;
}
```

**Fonctionnalités** :
- Affichage des commentaires en arbre
- Formulaire de nouveau commentaire
- Répondre aux commentaires (nested)
- Like/Unlike
- Édition (si auteur)
- Suppression (si auteur ou admin)
- Pagination
- Tri (récent/ancien, populaire)

**Structure** :
```
<Comments>
  <CommentForm /> (nouveau commentaire)
  <CommentList>
    <CommentItem>
      <CommentContent />
      <CommentActions />
      <ReplyForm />
      <RepliesList>
        <CommentItem /> (récursif)
      </RepliesList>
    </CommentItem>
  </CommentList>
</Comments>
```

**State** :
```typescript
const [comments, setComments] = useState<CommentWithUser[]>([]);
const [newComment, setNewComment] = useState('');
const [replyingTo, setReplyingTo] = useState<string | null>(null);
const [editingComment, setEditingComment] = useState<string | null>(null);
```

**API utilisée** :
- `GET /api/comments`
- `POST /api/comments`
- `PUT /api/comments`
- `DELETE /api/comments`

---

### 9.7 Admin Components

#### ImageUploader (`src/components/ImageUploader.tsx`)

**Type** : Client Component

**Props** :
```typescript
{
  mangaSlug: string;
  chapterNumber: number;
  onUploadComplete: (images: ChapterImage[]) => void;
}
```

**Modes d'upload** :
1. **Fichiers** : Drag & drop ou sélection
2. **ZIP** : Archive contenant les images
3. **URLs** : Liste d'URLs à télécharger

**Fonctionnalités** :
- Drag & drop zone
- Preview des images
- Barre de progression
- Réorganisation (drag & drop)
- Suppression d'images
- Validation des formats
- Gestion des erreurs

**Formats supportés** :
- Images : JPG, JPEG, PNG, WebP
- Archives : ZIP

**State** :
```typescript
const [uploadMode, setUploadMode] = useState<'file' | 'zip' | 'url'>('file');
const [files, setFiles] = useState<File[]>([]);
const [imageUrls, setImageUrls] = useState<string>('');
const [uploading, setUploading] = useState(false);
const [progress, setProgress] = useState(0);
```

**API** :
- `POST /api/admin/upload`

---

### 9.8 UI Components (shadcn/ui)

#### Button (`src/components/ui/button.tsx`)

**Variants** :
- `default` : Bouton principal
- `destructive` : Action dangereuse (rouge)
- `outline` : Bouton avec bordure
- `secondary` : Bouton secondaire
- `ghost` : Transparent
- `link` : Style de lien

**Sizes** :
- `default`, `sm`, `lg`, `icon`

**Usage** :
```tsx
<Button variant="default" size="lg">
  Click me
</Button>
```

---

#### Card (`src/components/ui/card.tsx`)

**Composants** :
- `Card` : Container principal
- `CardHeader` : En-tête
- `CardTitle` : Titre
- `CardDescription` : Description
- `CardContent` : Contenu
- `CardFooter` : Pied

**Usage** :
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

---

#### Skeleton (`src/components/ui/skeleton.tsx`)

**Usage** : États de chargement

```tsx
<Skeleton className="w-full h-48" />
```

---

#### Autres composants UI

- **Avatar** : Affichage d'avatars
- **Badge** : Labels et tags
- **Carousel** : Carrousels (Embla)
- **ScrollArea** : Zone de scroll personnalisée
- **Separator** : Séparateurs
- **Tabs** : Onglets

---

## 10. Système de Styles

### 10.1 Tailwind CSS Configuration

**Version** : Tailwind CSS v4 (PostCSS)

**Fichier** : `src/app/globals.css`

### 10.2 Variables CSS

```css
:root {
  /* Couleurs principales */
  --background: #0a0a0a;        /* Noir profond */
  --foreground: #ededed;        /* Blanc cassé */
  --card-bg: #1a1a1a;           /* Gris très foncé */
  --card-border: #2a2a2a;       /* Gris foncé */

  /* Couleurs accent (bleu) */
  --accent: #3A80A3;            /* Bleu principal */
  --accent-hover: #2d6a8a;      /* Bleu hover */
  --accent-light: #4a9bc4;      /* Bleu clair */
  --accent-dark: #1e5570;       /* Bleu foncé */

  /* Border radius */
  --radius: 0.625rem;           /* 10px */
}
```

### 10.3 Thème Dark

Le site utilise un thème **dark by default** :

```css
.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --primary: oklch(0.922 0 0);
  --secondary: oklch(0.269 0 0);
  --muted: oklch(0.269 0 0);
  --accent: oklch(0.269 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  ...
}
```

### 10.4 Animations Personnalisées

#### slideIn
```css
@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
```
**Usage** : `.animate-slide-in`

---

#### fadeInUp
```css
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```
**Usage** : `.animate-fade-in-up`

---

#### scaleIn
```css
@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
```
**Usage** : `.animate-scale-in`

---

#### shimmer (Loading)
```css
@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
```
**Usage** : `.animate-shimmer`

---

#### pulse-glow
```css
@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 0 20px rgba(58, 128, 163, 0.3);
  }
  50% {
    box-shadow: 0 0 40px rgba(58, 128, 163, 0.6);
  }
}
```
**Usage** : `.animate-pulse-glow`

---

### 10.5 Classes Utilitaires

#### Hover Effects

**.hover-lift** :
```css
.hover-lift {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.hover-lift:hover {
  transform: translateY(-8px);
  box-shadow: 0 20px 40px rgba(58, 128, 163, 0.3);
}
```

**.hover-scale** :
```css
.hover-scale {
  transition: transform 0.3s ease;
}
.hover-scale:hover {
  transform: scale(1.05);
}
```

**.hover-glow** :
```css
.hover-glow {
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}
.hover-glow:hover {
  box-shadow: 0 0 30px rgba(58, 128, 163, 0.4);
  border-color: #3A80A3;
}
```

---

#### Image Effects

**.img-hover-zoom** :
```css
.img-hover-zoom {
  overflow: hidden;
}
.img-hover-zoom img {
  transition: transform 0.5s ease;
}
.img-hover-zoom:hover img {
  transform: scale(1.1);
}
```

---

#### Button Effects

**.btn-animated** :
```css
.btn-animated {
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;
}
.btn-animated::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}
.btn-animated:hover::before {
  left: 100%;
}
```

---

#### Staggered Animation

**.stagger-animation** :
```css
.stagger-animation > * {
  opacity: 0;
  animation: fadeInUp 0.5s ease-out forwards;
}
.stagger-animation > *:nth-child(1) { animation-delay: 0.1s; }
.stagger-animation > *:nth-child(2) { animation-delay: 0.2s; }
...
.stagger-animation > *:nth-child(10) { animation-delay: 1s; }
```

**Usage** : Appliqué à un container, anime les enfants séquentiellement

---

### 10.6 Scrollbar Styling

```css
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: #1a1a1a;
}

::-webkit-scrollbar-thumb {
  background: #3A80A3;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #4a9bc4;
}
```

**Résultat** : Scrollbar personnalisée bleu/noir

---

### 10.7 Palette de Couleurs Complète

| Nom | Hex | Usage |
|-----|-----|-------|
| Background | `#0a0a0a` | Fond principal |
| Foreground | `#ededed` | Texte principal |
| Card BG | `#1a1a1a` | Fond des cartes |
| Card Border | `#2a2a2a` | Bordures |
| Accent | `#3A80A3` | Couleur principale (bleu) |
| Accent Hover | `#2d6a8a` | État hover |
| Accent Light | `#4a9bc4` | Variante claire |
| Accent Dark | `#1e5570` | Variante foncée |
| Destructive | `#ef4444` | Actions dangereuses (rouge) |
| Muted | `#2a2a2a` | Éléments désactivés |
| Muted Foreground | `#888888` | Texte secondaire |

---

### 10.8 Responsive Breakpoints

Tailwind CSS utilise les breakpoints suivants :

| Breakpoint | Min Width | Usage |
|------------|-----------|-------|
| `sm` | 640px | Téléphones en paysage |
| `md` | 768px | Tablettes |
| `lg` | 1024px | Ordinateurs portables |
| `xl` | 1280px | Grands écrans |
| `2xl` | 1536px | Très grands écrans |

**Exemple** :
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
  {/* 1 colonne mobile, 2 tablette, 3 laptop, 4 desktop */}
</div>
```

---

## 11. Authentification et Sécurité

### 11.1 Système d'Authentification

**Technologie** : JWT (JSON Web Tokens)

**Librairies** :
- `jsonwebtoken` : Génération et vérification des tokens
- `bcryptjs` : Hashing des mots de passe

### 11.2 Fichier `src/lib/auth.ts`

#### hashPassword()
```typescript
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}
```
- Utilise bcrypt avec 10 rounds de salting
- Hash sécurisé irréversible

---

#### verifyPassword()
```typescript
export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}
```
- Compare le mot de passe en clair avec le hash
- Retourne true si correct

---

#### generateToken()
```typescript
export function generateToken(user: User): string {
  const payload: UserSession = {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    role: user.role,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}
```
- Crée un JWT contenant les infos utilisateur (sans mot de passe)
- Expire après 7 jours
- Signé avec une clé secrète

---

#### verifyToken()
```typescript
export function verifyToken(token: string): UserSession | null {
  try {
    return jwt.verify(token, JWT_SECRET) as UserSession;
  } catch {
    return null;
  }
}
```
- Vérifie la signature et l'expiration du token
- Retourne les données utilisateur ou null si invalide

---

#### generateId()
```typescript
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
```
- Génère un ID unique basé sur le timestamp + random

---

### 11.3 Context d'Authentification

**Fichier** : `src/context/AuthContext.tsx`

**State** :
```typescript
{
  user: UserSession | null;
  loading: boolean;
  isAdmin: boolean;
}
```

**Fonctions** :
- `login(email, password)` : Connexion
- `register(username, email, password)` : Inscription
- `logout()` : Déconnexion
- `checkAuth()` : Vérification du token au chargement

**Storage** :
- Le token est stocké dans les cookies (`auth-token`)
- Durée : 7 jours
- httpOnly : false (accessible en JS)

**Hook** :
```tsx
const { user, login, logout, isAdmin } = useAuth();
```

---

### 11.4 Protection des Routes

#### Pages Admin

Toutes les pages sous `/admin` vérifient le rôle :

```tsx
'use client';

export default function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAdmin) {
      router.push('/login');
    }
  }, [user, isAdmin, loading, router]);

  if (loading) return <div>Chargement...</div>;
  if (!isAdmin) return null;

  return (
    // Contenu admin
  );
}
```

---

#### Pages Utilisateur

Pages comme `/profile` vérifient l'authentification :

```tsx
useEffect(() => {
  if (!loading && !user) {
    router.push('/login');
  }
}, [user, loading, router]);
```

---

### 11.5 Sécurité des API

#### Vérification Admin

```typescript
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;

  if (!token) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 401 });
  }

  const session = verifyToken(token);

  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Acces refuse' }, { status: 403 });
  }

  // Logique admin
}
```

---

### 11.6 Clé Secrète JWT

**Variable d'environnement** :
```
JWT_SECRET=rimu-scans-secret-key-change-in-production
```

**IMPORTANT** : Changer cette clé en production !

**Fichier** : `.env.local` (à créer)
```env
JWT_SECRET=votre-cle-secrete-super-longue-et-aleatoire
```

---

### 11.7 Bonnes Pratiques de Sécurité

1. **Mots de passe** :
   - Jamais stockés en clair
   - Hash avec bcrypt (10 rounds)
   - Validation de force côté client

2. **Tokens JWT** :
   - Durée limitée (7 jours)
   - Contiennent uniquement les infos nécessaires
   - Pas de données sensibles dans le payload

3. **Cookies** :
   - SameSite pour CSRF protection
   - Secure en production (HTTPS only)

4. **Validation** :
   - Validation côté serveur de toutes les entrées
   - Sanitization des inputs
   - Vérification des types TypeScript

5. **Autorisation** :
   - Vérification du rôle sur chaque route admin
   - Middleware de protection
   - Redirection si non autorisé

---

## 12. Base de Données

### 12.1 Système de Stockage

**Type** : Base de données JSON (File System)

**Emplacement** : `src/data/`

**Avantages** :
- Simple à mettre en place
- Pas de serveur de BDD requis
- Facile à sauvegarder
- Portable

**Inconvénients** :
- Pas de transactions
- Performance limitée avec beaucoup de données
- Pas de requêtes complexes
- Concurrence limitée

---

### 12.2 Fichiers de Données

#### manga.json
```json
[
  {
    "id": "uuid",
    "slug": "one-piece",
    "title": "One Piece",
    "description": "...",
    "cover": "/uploads/mangas/one-piece/cover.jpg",
    "banner": "/uploads/mangas/one-piece/banner.jpg",
    "type": "manga",
    "status": "ongoing",
    "author": "Eiichiro Oda",
    "artist": "Eiichiro Oda",
    "genres": ["Action", "Aventure", "Comedie"],
    "chapters": [...],
    "views": 10000,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-12-16T00:00:00.000Z",
    "pinned": true
  }
]
```

---

#### users.json
```json
[
  {
    "id": "uuid",
    "username": "admin",
    "email": "admin@rimu-scans.com",
    "password": "$2a$10$hashed...",
    "avatar": "/avatars/admin.png",
    "role": "admin",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

#### comments.json
```json
[
  {
    "id": "uuid",
    "userId": "user-id",
    "mangaSlug": "one-piece",
    "chapterNumber": 1,
    "content": "Super chapitre !",
    "parentId": null,
    "likes": ["user-id-1", "user-id-2"],
    "createdAt": "2024-12-16T10:00:00.000Z",
    "updatedAt": "2024-12-16T10:00:00.000Z"
  }
]
```

---

#### views.json
```json
{
  "one-piece": {
    "total": 10000,
    "chapters": {
      "1": 500,
      "2": 450
    }
  }
}
```

---

#### banners.json
```json
[
  {
    "id": "uuid",
    "mangaSlug": "one-piece",
    "image": "/uploads/banners/one-piece.jpg",
    "title": "One Piece",
    "subtitle": "Le manga le plus populaire",
    "order": 1
  }
]
```

---

#### sliders.json
```json
[
  {
    "id": "uuid",
    "mangaSlug": "one-piece",
    "title": "One Piece",
    "subtitle": "Nouveau chapitre",
    "image": "/uploads/sliders/one-piece.jpg",
    "order": 1
  }
]
```

---

#### settings.json
```json
{
  "siteName": "Rimu Scans",
  "siteDescription": "Votre source de mangas et webtoons",
  "contactEmail": "contact@rimu-scans.com",
  "discordUrl": "https://discord.gg/...",
  "twitterUrl": "https://twitter.com/...",
  "enableComments": true,
  "enableRegistration": true,
  "maintenanceMode": false
}
```

---

### 12.3 Fichier `src/lib/db.ts`

**Fonctions** :

#### Manga
- `getMangas()` : Récupère tous les mangas
- `getMangaBySlug(slug)` : Récupère un manga
- `saveManga(manga)` : Crée/met à jour un manga
- `deleteManga(slug)` : Supprime un manga

#### Users
- `getUsers()` : Récupère tous les utilisateurs
- `getUserById(id)` : Récupère un utilisateur par ID
- `getUserByEmail(email)` : Récupère par email
- `saveUser(user)` : Crée/met à jour
- `deleteUser(id)` : Supprime

#### Comments
- `getComments()` : Récupère tous les commentaires
- `saveComments(comments)` : Sauvegarde la liste
- `deleteComment(id)` : Supprime un commentaire

#### Views
- `getViews()` : Récupère les statistiques
- `incrementView(mangaSlug, chapterNumber)` : Incrémente
- `saveViews(views)` : Sauvegarde

#### Settings
- `getSettings()` : Récupère les paramètres
- `saveSettings(settings)` : Sauvegarde

**Exemple d'implémentation** :
```typescript
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'src/data');

export function getMangas(): Manga[] {
  const filePath = path.join(DATA_DIR, 'manga.json');
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

export function saveManga(manga: Manga): void {
  const mangas = getMangas();
  const index = mangas.findIndex(m => m.slug === manga.slug);

  if (index !== -1) {
    mangas[index] = manga;
  } else {
    mangas.push(manga);
  }

  const filePath = path.join(DATA_DIR, 'manga.json');
  fs.writeFileSync(filePath, JSON.stringify(mangas, null, 2));
}
```

---

### 12.4 Sauvegarde et Restauration

**Sauvegarde** :
```bash
# Copier le dossier data
cp -r src/data /backup/data-$(date +%Y%m%d)

# Copier les uploads
cp -r public/uploads /backup/uploads-$(date +%Y%m%d)
```

**Restauration** :
```bash
# Restaurer les données
cp -r /backup/data-20241216/* src/data/

# Restaurer les uploads
cp -r /backup/uploads-20241216/* public/uploads/
```

---

## 13. Gestion des Images

### 13.1 Stockage des Images

**Emplacement** : `public/uploads/`

**Structure** :
```
public/uploads/
├── mangas/
│   └── [slug]/
│       ├── cover.jpg        # Couverture
│       ├── banner.jpg       # Bannière
│       └── chapters/
│           └── [number]/
│               ├── page-1.jpg
│               ├── page-2.jpg
│               └── ...
├── avatars/                 # Avatars utilisateurs
├── banners/                 # Bannières homepage
└── sliders/                 # Images sliders
```

---

### 13.2 Upload API

**Endpoint** : `POST /api/admin/upload`

**Types d'upload** :

#### 1. Fichiers individuels
```typescript
const formData = new FormData();
formData.append('file', file);
formData.append('mangaSlug', 'one-piece');
formData.append('chapterNumber', '1');
formData.append('uploadType', 'file');

await fetch('/api/admin/upload', {
  method: 'POST',
  body: formData
});
```

#### 2. Archive ZIP
```typescript
const formData = new FormData();
formData.append('file', zipFile);
formData.append('mangaSlug', 'one-piece');
formData.append('chapterNumber', '1');
formData.append('uploadType', 'zip');

await fetch('/api/admin/upload', {
  method: 'POST',
  body: formData
});
```

**Traitement côté serveur** :
```typescript
import AdmZip from 'adm-zip';

const zip = new AdmZip(buffer);
const zipEntries = zip.getEntries();

zipEntries.forEach((entry, index) => {
  if (!entry.isDirectory && /\.(jpg|jpeg|png|webp)$/i.test(entry.name)) {
    const ext = path.extname(entry.name);
    const filename = `page-${index + 1}${ext}`;
    const filepath = path.join(uploadDir, filename);

    fs.writeFileSync(filepath, entry.getData());
  }
});
```

#### 3. URLs d'images
```typescript
const formData = new FormData();
formData.append('imageUrls', JSON.stringify([
  'https://example.com/page1.jpg',
  'https://example.com/page2.jpg'
]));
formData.append('mangaSlug', 'one-piece');
formData.append('chapterNumber', '1');
formData.append('uploadType', 'url');

await fetch('/api/admin/upload', {
  method: 'POST',
  body: formData
});
```

**Téléchargement** :
```typescript
async function downloadFromUrl(url: string, filepath: string) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': new URL(url).origin
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to download: ${response.statusText}`);
  }

  const buffer = await response.arrayBuffer();
  fs.writeFileSync(filepath, Buffer.from(buffer));
}
```

---

### 13.3 Optimisation des Images

**Next.js Image Component** :

```tsx
import Image from 'next/image';

<Image
  src="/uploads/mangas/one-piece/cover.jpg"
  alt="One Piece"
  width={300}
  height={400}
  priority={true}  // Pour les images above-the-fold
  quality={85}     // Qualité JPEG (1-100)
  placeholder="blur"
  blurDataURL="data:image/..."
/>
```

**Avantages** :
- Lazy loading automatique
- Formats modernes (WebP, AVIF)
- Responsive images
- Optimisation taille

---

### 13.4 Proxy d'Images

**Composant** : `ProxyImage.tsx`

**Utilité** : Charger des images depuis des sources externes en contournant CORS

```tsx
<ProxyImage
  src="https://external-site.com/image.jpg"
  alt="External Image"
  width={300}
  height={400}
/>
```

**API** : `GET /api/image?url={encodedUrl}`

**Implémentation** :
```typescript
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');

  if (!imageUrl) {
    return new Response('URL required', { status: 400 });
  }

  const response = await fetch(imageUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0...',
      'Referer': new URL(imageUrl).origin
    }
  });

  const blob = await response.blob();

  return new Response(blob, {
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000'
    }
  });
}
```

---

### 13.5 Formats Supportés

**Images** :
- JPEG / JPG
- PNG
- WebP
- SVG (avec `dangerouslyAllowSVG`)

**Archives** :
- ZIP

---

### 13.6 Validation

```typescript
const ALLOWED_FORMATS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function validateImage(file: File): boolean {
  const ext = path.extname(file.name).toLowerCase();

  if (!ALLOWED_FORMATS.includes(ext)) {
    throw new Error('Format non supporte');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Fichier trop volumineux (max 10MB)');
  }

  return true;
}
```

---

### 13.7 Suppression d'Images

**Endpoint** : `DELETE /api/admin/upload`

```typescript
export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mangaSlug = searchParams.get('mangaSlug');
  const chapterNumber = searchParams.get('chapterNumber');
  const imageUrl = searchParams.get('imageUrl');

  const dirPath = path.join(
    process.cwd(),
    'public/uploads/mangas',
    mangaSlug,
    'chapters',
    chapterNumber
  );

  if (imageUrl) {
    // Supprimer une image spécifique
    const filepath = path.join(process.cwd(), 'public', imageUrl);
    fs.unlinkSync(filepath);
  } else {
    // Supprimer tout le dossier
    fs.rmSync(dirPath, { recursive: true, force: true });
  }

  return NextResponse.json({ success: true });
}
```

---

## 14. Scripts et Commandes

### 14.1 Scripts package.json

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  }
}
```

---

### 14.2 Commandes de Développement

#### Démarrer le serveur de développement
```bash
npm run dev
```
- Lance Next.js sur `http://localhost:3000`
- Hot reload activé
- Messages d'erreur détaillés

---

#### Build de production
```bash
npm run build
```
- Compile l'application
- Optimise les assets
- Génère les pages statiques
- Crée le dossier `.next/`

---

#### Démarrer en production
```bash
npm run start
```
- Lance le serveur optimisé
- Port : 3000 (configurable)
- Mode production

---

#### Linter
```bash
npm run lint
```
- Vérifie le code avec ESLint
- Applique les règles Next.js

---

### 14.3 Commandes Git

#### Initialiser le repository
```bash
git init
git add .
git commit -m "Initial commit"
```

#### Créer une branche
```bash
git checkout -b feature/nouvelle-fonctionnalite
```

#### Push vers GitHub
```bash
git remote add origin https://github.com/username/rimu-scans.git
git push -u origin main
```

---

### 14.4 Variables d'Environnement

**Fichier** : `.env.local`

```env
# JWT Secret (CHANGER EN PRODUCTION !)
JWT_SECRET=rimu-scans-secret-key-change-in-production

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5433/rimu_scans

# Next.js
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Upload
MAX_FILE_SIZE=10485760
```

**Utilisation** :
```typescript
const jwtSecret = process.env.JWT_SECRET;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
```

**Note** : Les variables préfixées `NEXT_PUBLIC_` sont accessibles côté client.

---

## 15. Dépendances

### 15.1 Dépendances de Production

```json
{
  "dependencies": {
    "@prisma/client": "^5.22.0",
    "@radix-ui/react-avatar": "^1.1.11",
    "@radix-ui/react-scroll-area": "^1.2.10",
    "@radix-ui/react-separator": "^1.1.8",
    "@radix-ui/react-slot": "^1.2.4",
    "@radix-ui/react-tabs": "^1.1.13",
    "adm-zip": "^0.5.16",
    "bcryptjs": "^3.0.3",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "embla-carousel-react": "^8.6.0",
    "js-cookie": "^3.0.5",
    "jsonwebtoken": "^9.0.3",
    "lucide-react": "^0.561.0",
    "next": "16.0.10",
    "prisma": "^5.22.0",
    "react": "19.2.1",
    "react-dom": "19.2.1",
    "tailwind-merge": "^3.4.0",
    "uuid": "^13.0.0"
  }
}
```

**Détails** :

| Package | Version | Usage |
|---------|---------|-------|
| @prisma/client | ^5.22.0 | Client ORM Prisma |
| @radix-ui/* | ^1.x | Composants UI primitives |
| adm-zip | ^0.5.16 | Extraction d'archives ZIP |
| bcryptjs | ^3.0.3 | Hashing de mots de passe |
| class-variance-authority | ^0.7.1 | Gestion des variants de classes |
| clsx | ^2.1.1 | Conditional classNames |
| embla-carousel-react | ^8.6.0 | Carrousels/sliders |
| js-cookie | ^3.0.5 | Gestion des cookies |
| jsonwebtoken | ^9.0.3 | JWT auth |
| lucide-react | ^0.561.0 | Icônes |
| next | 16.0.10 | Framework React |
| prisma | ^5.22.0 | ORM pour PostgreSQL |
| react | 19.2.1 | Library UI |
| react-dom | 19.2.1 | DOM rendering |
| tailwind-merge | ^3.4.0 | Merge Tailwind classes |
| uuid | ^13.0.0 | Génération d'UUIDs |

---

### 15.2 Dépendances de Développement

```json
{
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/adm-zip": "^0.5.7",
    "@types/bcryptjs": "^2.4.6",
    "@types/js-cookie": "^3.0.6",
    "@types/jsonwebtoken": "^9.0.10",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "@types/uuid": "^10.0.0",
    "eslint": "^9",
    "eslint-config-next": "16.0.10",
    "tailwindcss": "^4",
    "tw-animate-css": "^1.4.0",
    "typescript": "^5"
  }
}
```

**Détails** :

| Package | Version | Usage |
|---------|---------|-------|
| @tailwindcss/postcss | ^4 | Plugin PostCSS Tailwind |
| @types/* | Various | Définitions TypeScript |
| eslint | ^9 | Linter JavaScript |
| eslint-config-next | 16.0.10 | Config ESLint Next.js |
| tailwindcss | ^4 | Framework CSS |
| tw-animate-css | ^1.4.0 | Animations Tailwind |
| typescript | ^5 | Langage TypeScript |

---

### 15.3 Installation

```bash
# Installation de toutes les dépendances
npm install

# Installation d'une dépendance spécifique
npm install package-name

# Installation en dev
npm install -D package-name
```

---

### 15.4 Mise à Jour

```bash
# Vérifier les packages obsolètes
npm outdated

# Mettre à jour tous les packages
npm update

# Mettre à jour un package spécifique
npm update package-name

# Mettre à jour vers la dernière version majeure
npm install package-name@latest
```

---

## Conclusion

Cette documentation couvre l'ensemble du projet **Rimu Scans** en détail. Elle inclut :

- **Architecture complète** : Structure, patterns, technologies
- **Tous les endpoints API** : Documentation exhaustive avec exemples
- **Toutes les pages** : Publiques et admin
- **Tous les composants** : Props, fonctionnalités, usage
- **Système de styles complet** : Variables, animations, classes utilitaires
- **Authentification** : JWT, sécurité, protection des routes
- **Base de données** : PostgreSQL avec Prisma ORM
- **Gestion des images** : Upload, optimisation, stockage
- **Configuration** : Next.js, TypeScript, Tailwind, etc.
- **Scripts et commandes** : Développement, production, Docker

Pour toute question ou besoin de précision, référez-vous aux fichiers source ou contactez l'équipe de développement.

---

**Version** : 1.0.0
**Date** : 16 décembre 2024
**Auteur** : Équipe Rimu Scans
**License** : MIT
