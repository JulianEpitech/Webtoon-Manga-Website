import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import AdmZip from 'adm-zip';
import { requireAdmin } from '@/lib/api-auth';

// Types d'upload supportés
type UploadType = 'cover' | 'banner' | 'chapter';

// Dossier de base pour tous les uploads de mangas
const MANGAS_DIR = 'uploads/mangas';

// Base uploads directory (ensure it exists)
const UPLOADS_BASE = path.join(process.cwd(), 'public', 'uploads');

// Extensions autorisées pour les images
const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

// Extensions autorisées pour les archives
const ALLOWED_ARCHIVE_EXTENSIONS = ['.zip'];

// Taille max en bytes (100MB)
const MAX_FILE_SIZE = 100 * 1024 * 1024;

// Ensure base uploads directory exists (needed in production after build)
function ensureUploadsDirectory() {
  if (!fs.existsSync(UPLOADS_BASE)) {
    console.log('[Upload] Creating base uploads directory:', UPLOADS_BASE);
    fs.mkdirSync(UPLOADS_BASE, { recursive: true });
  }
  const mangasDir = path.join(UPLOADS_BASE, 'mangas');
  if (!fs.existsSync(mangasDir)) {
    console.log('[Upload] Creating mangas directory:', mangasDir);
    fs.mkdirSync(mangasDir, { recursive: true });
  }
}

// Fonction pour télécharger une image depuis une URL
async function downloadImage(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': new URL(url).origin,
    },
  });

  if (!response.ok) {
    throw new Error(`Impossible de télécharger l'image: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// Fonction pour déterminer l'extension depuis le content-type ou l'URL
function getExtension(url: string, contentType?: string): string {
  if (contentType) {
    const typeMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
    };
    if (typeMap[contentType]) return typeMap[contentType];
  }

  // Essayer d'extraire l'extension de l'URL
  const urlPath = new URL(url).pathname;
  const ext = path.extname(urlPath).toLowerCase();
  if (ALLOWED_IMAGE_EXTENSIONS.includes(ext)) return ext;

  // Par défaut
  return '.jpg';
}

// Fonction pour extraire les images d'un fichier ZIP
async function extractImagesFromZip(
  zipBuffer: Buffer,
  targetDir: string,
  startIndex: number = 0
): Promise<string[]> {
  const zip = new AdmZip(zipBuffer);
  const zipEntries = zip.getEntries();
  const extractedPaths: string[] = [];

  // Filtrer et trier les entrées (images uniquement)
  const imageEntries = zipEntries
    .filter((entry) => {
      if (entry.isDirectory) return false;
      const ext = path.extname(entry.entryName).toLowerCase();
      return ALLOWED_IMAGE_EXTENSIONS.includes(ext);
    })
    .sort((a, b) => {
      // Trier par nom de fichier (naturel pour 1, 2, 10, etc.)
      const nameA = path.basename(a.entryName);
      const nameB = path.basename(b.entryName);
      return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: 'base' });
    });

  console.log(`[ZIP] Found ${imageEntries.length} images in ZIP`);

  // Créer le dossier cible si nécessaire
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // Extraire chaque image
  for (let i = 0; i < imageEntries.length; i++) {
    const entry = imageEntries[i];
    const ext = path.extname(entry.entryName).toLowerCase();
    const filename = `${String(startIndex + i + 1).padStart(3, '0')}${ext}`;
    const filePath = path.join(targetDir, filename);

    // Extraire le contenu
    const content = entry.getData();
    fs.writeFileSync(filePath, content);

    extractedPaths.push(filename);
    console.log(`[ZIP] Extracted: ${entry.entryName} -> ${filename}`);
  }

  return extractedPaths;
}

// POST: Upload d'images (fichiers, ZIP ou URLs)
export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    // Ensure uploads directory exists (important for production)
    ensureUploadsDirectory();
    
    const contentType = request.headers.get('content-type') || '';

    // Upload via FormData (fichiers directs ou ZIP)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const files = formData.getAll('files') as File[];
      const type = (formData.get('type') as UploadType) || 'chapter';
      const mangaSlug = formData.get('mangaSlug') as string;
      const chapterNumber = formData.get('chapterNumber') as string;

      if (!files || files.length === 0) {
        return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
      }

      // mangaSlug est requis pour tous les types d'upload
      if (!mangaSlug) {
        return NextResponse.json({ error: 'mangaSlug requis' }, { status: 400 });
      }

      const uploadedPaths: string[] = [];
      const baseMangaDir = path.join(process.cwd(), 'public', MANGAS_DIR, mangaSlug);

      // Déterminer le dossier cible selon le type
      let targetDir = baseMangaDir;
      if (type === 'chapter' && chapterNumber) {
        targetDir = path.join(baseMangaDir, 'chapters', chapterNumber);
      }

      // Créer le dossier si nécessaire
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      let imageIndex = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Vérifier la taille
        if (file.size > MAX_FILE_SIZE) {
          return NextResponse.json(
            { error: `Fichier trop volumineux: ${file.name} (max 100MB)` },
            { status: 400 }
          );
        }

        const ext = path.extname(file.name).toLowerCase();
        const buffer = Buffer.from(await file.arrayBuffer());

        // Traitement des fichiers ZIP
        if (ALLOWED_ARCHIVE_EXTENSIONS.includes(ext)) {
          console.log(`[Upload] Processing ZIP file: ${file.name}`);

          try {
            const extractedFilenames = await extractImagesFromZip(buffer, targetDir, imageIndex);

            for (const filename of extractedFilenames) {
              const relativePath = `/${MANGAS_DIR}/${mangaSlug}/chapters/${chapterNumber}/${filename}`;
              uploadedPaths.push(relativePath);
              imageIndex++;
            }

            console.log(`[Upload] Extracted ${extractedFilenames.length} images from ZIP`);
          } catch (zipError) {
            console.error(`[Upload] Error extracting ZIP:`, zipError);
            return NextResponse.json(
              { error: `Erreur lors de l'extraction du ZIP: ${file.name}` },
              { status: 400 }
            );
          }
          continue;
        }

        // Vérifier l'extension pour les images
        if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext)) {
          return NextResponse.json(
            { error: `Extension non autorisée: ${ext}. Formats acceptés: ${ALLOWED_IMAGE_EXTENSIONS.join(', ')}, .zip` },
            { status: 400 }
          );
        }

        // Générer un nom selon le type
        let filename: string;
        let relativePath: string;

        if (type === 'cover') {
          // Cover: /uploads/mangas/{slug}/cover.{ext}
          filename = `cover-${Date.now()}${ext}`;
          relativePath = `/${MANGAS_DIR}/${mangaSlug}/${filename}`;

          // Supprimer l'ancienne cover si elle existe avec une extension différente
          const existingFiles = fs.readdirSync(targetDir).filter(f => f.startsWith('cover'));
          existingFiles.forEach(f => fs.unlinkSync(path.join(targetDir, f)));
        } else if (type === 'banner') {
          // Banner: /uploads/mangas/{slug}/banner.{ext}
          filename = `banner-${Date.now()}${ext}`;
          relativePath = `/${MANGAS_DIR}/${mangaSlug}/${filename}`;

          // Supprimer l'ancienne banner si elle existe avec une extension différente
          const existingFiles = fs.readdirSync(targetDir).filter(f => f.startsWith('banner'));
          existingFiles.forEach(f => fs.unlinkSync(path.join(targetDir, f)));
        } else {
          // Chapter: /uploads/mangas/{slug}/chapters/{num}/001.{ext}
          filename = `${String(imageIndex + 1).padStart(3, '0')}${ext}`;
          relativePath = `/${MANGAS_DIR}/${mangaSlug}/chapters/${chapterNumber}/${filename}`;
        }

        const filePath = path.join(targetDir, filename);

        // Sauvegarder le fichier
        fs.writeFileSync(filePath, buffer);

        uploadedPaths.push(relativePath);
        imageIndex++;
      }

      return NextResponse.json({
        success: true,
        paths: uploadedPaths,
        count: uploadedPaths.length,
      });
    }

    // Upload via JSON (URLs à télécharger)
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const { urls, type = 'chapter', mangaSlug, chapterNumber } = body as {
        urls: string[];
        type: UploadType;
        mangaSlug?: string;
        chapterNumber?: string;
      };

      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return NextResponse.json({ error: 'URLs requises' }, { status: 400 });
      }

      // mangaSlug est requis pour tous les types d'upload
      if (!mangaSlug) {
        return NextResponse.json({ error: 'mangaSlug requis' }, { status: 400 });
      }

      const baseMangaDir = path.join(process.cwd(), 'public', MANGAS_DIR, mangaSlug);

      // Déterminer le dossier cible selon le type
      let targetDir = baseMangaDir;
      if (type === 'chapter' && chapterNumber) {
        targetDir = path.join(baseMangaDir, 'chapters', chapterNumber);
      }

      // Créer le dossier si nécessaire
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const uploadedPaths: string[] = [];
      const errors: string[] = [];

      for (let i = 0; i < urls.length; i++) {
        const url = urls[i];
        try {
          console.log(`[Upload] Téléchargement ${i + 1}/${urls.length}: ${url}`);

          const buffer = await downloadImage(url);
          const ext = getExtension(url);

          // Générer un nom selon le type
          let filename: string;
          let relativePath: string;

          if (type === 'cover') {
            filename = `cover-${Date.now()}${ext}`;
            relativePath = `/${MANGAS_DIR}/${mangaSlug}/${filename}`;

            // Supprimer l'ancienne cover si elle existe
            const existingFiles = fs.readdirSync(targetDir).filter(f => f.startsWith('cover'));
            existingFiles.forEach(f => fs.unlinkSync(path.join(targetDir, f)));
          } else if (type === 'banner') {
            filename = `banner-${Date.now()}${ext}`;
            relativePath = `/${MANGAS_DIR}/${mangaSlug}/${filename}`;

            // Supprimer l'ancienne banner si elle existe
            const existingFiles = fs.readdirSync(targetDir).filter(f => f.startsWith('banner'));
            existingFiles.forEach(f => fs.unlinkSync(path.join(targetDir, f)));
          } else {
            filename = `${String(i + 1).padStart(3, '0')}${ext}`;
            relativePath = `/${MANGAS_DIR}/${mangaSlug}/chapters/${chapterNumber}/${filename}`;
          }

          const filePath = path.join(targetDir, filename);
          fs.writeFileSync(filePath, buffer);

          uploadedPaths.push(relativePath);
        } catch (error) {
          console.error(`[Upload] Erreur pour ${url}:`, error);
          errors.push(url);
        }
      }

      return NextResponse.json({
        success: true,
        paths: uploadedPaths,
        count: uploadedPaths.length,
        errors: errors.length > 0 ? errors : undefined,
      });
    }

    return NextResponse.json({ error: 'Content-Type non supporté' }, { status: 400 });
  } catch (error) {
    console.error('[Upload] Erreur:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// DELETE: Supprimer une image
export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');

    if (!filePath) {
      return NextResponse.json({ error: 'Chemin requis' }, { status: 400 });
    }

    // Sécurité: s'assurer que le chemin est dans le dossier uploads
    if (!filePath.startsWith('/uploads/')) {
      return NextResponse.json({ error: 'Chemin invalide' }, { status: 400 });
    }

    const fullPath = path.join(process.cwd(), 'public', filePath);

    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Fichier non trouvé' }, { status: 404 });
  } catch (error) {
    console.error('[Upload] Delete error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
