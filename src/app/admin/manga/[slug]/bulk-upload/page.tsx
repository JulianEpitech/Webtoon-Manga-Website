'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Manga } from '@/types';

interface ZipFile {
  file: File;
  chapterNumber: number | null;
  status: 'pending' | 'uploading' | 'processing' | 'success' | 'error';
  error?: string;
}

// Extract chapter number from filename
function extractChapterNumber(filename: string): number | null {
  // Remove extension
  const nameWithoutExt = filename.replace(/\.zip$/i, '');
  
  // Try various patterns:
  // "5.zip" -> 5
  // "Chapter 5.zip" -> 5
  // "Chapitre 5.zip" -> 5
  // "Chapter_5.zip" -> 5
  // "Ch.5.zip" -> 5
  // "Ch 5.zip" -> 5
  // "05.zip" -> 5
  // "Chapter 5.5.zip" -> 5.5
  
  const patterns = [
    /^(\d+(?:\.\d+)?)$/,                           // Just a number: "5" or "5.5"
    /(?:chapitre|chapter|ch)[\s._-]*(\d+(?:\.\d+)?)/i,  // Chapter/Chapitre followed by number
    /(\d+(?:\.\d+)?)\s*$/,                         // Number at the end
  ];
  
  for (const pattern of patterns) {
    const match = nameWithoutExt.match(pattern);
    if (match) {
      return parseFloat(match[1]);
    }
  }
  
  return null;
}

export default function BulkUploadPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;

  const [manga, setManga] = useState<Manga | null>(null);
  const [loading, setLoading] = useState(true);
  const [zipFiles, setZipFiles] = useState<ZipFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [currentUploadIndex, setCurrentUploadIndex] = useState<number | null>(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchManga = async () => {
      try {
        const res = await fetch(`/api/admin/manga?slug=${slug}`);
        const data = await res.json();
        if (data.success && data.manga) {
          setManga(data.manga);
        }
      } catch (error) {
        console.error('Error fetching manga:', error);
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchManga();
    }
  }, [slug]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newZipFiles: ZipFile[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.name.toLowerCase().endsWith('.zip')) continue;
      
      const chapterNumber = extractChapterNumber(file.name);
      newZipFiles.push({
        file,
        chapterNumber,
        status: 'pending',
      });
    }

    // Sort by chapter number
    newZipFiles.sort((a, b) => {
      if (a.chapterNumber === null && b.chapterNumber === null) return 0;
      if (a.chapterNumber === null) return 1;
      if (b.chapterNumber === null) return -1;
      return a.chapterNumber - b.chapterNumber;
    });

    setZipFiles(prev => [...prev, ...newZipFiles]);
    setMessage({ type: 'success', text: `${newZipFiles.length} fichier(s) ZIP ajouté(s)` });
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const updateChapterNumber = (index: number, value: string) => {
    const num = parseFloat(value);
    setZipFiles(prev => {
      const newFiles = [...prev];
      newFiles[index] = {
        ...newFiles[index],
        chapterNumber: isNaN(num) ? null : num,
      };
      return newFiles;
    });
  };

  const removeZipFile = (index: number) => {
    setZipFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setZipFiles([]);
    setMessage({ type: '', text: '' });
  };

  const uploadSingleChapter = async (zipFile: ZipFile, index: number): Promise<boolean> => {
    if (zipFile.chapterNumber === null) {
      setZipFiles(prev => {
        const newFiles = [...prev];
        newFiles[index] = { ...newFiles[index], status: 'error', error: 'Numéro de chapitre manquant' };
        return newFiles;
      });
      return false;
    }

    // Update status to uploading
    setZipFiles(prev => {
      const newFiles = [...prev];
      newFiles[index] = { ...newFiles[index], status: 'uploading' };
      return newFiles;
    });

    try {
      // Step 1: Upload the ZIP file
      const formData = new FormData();
      formData.append('files', zipFile.file);
      formData.append('type', 'chapter');
      formData.append('mangaSlug', slug);
      formData.append('chapterNumber', zipFile.chapterNumber.toString());

      const uploadRes = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) {
        throw new Error(uploadData.error || 'Erreur lors de l\'upload');
      }

      // Update status to processing
      setZipFiles(prev => {
        const newFiles = [...prev];
        newFiles[index] = { ...newFiles[index], status: 'processing' };
        return newFiles;
      });

      // Step 2: Create the chapter
      const chapterRes = await fetch('/api/admin/chapters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mangaSlug: slug,
          chapterNumber: zipFile.chapterNumber,
          chapterTitle: `Chapitre ${zipFile.chapterNumber}`,
          images: uploadData.paths,
          type: 'NORMAL',
        }),
      });

      const chapterData = await chapterRes.json();

      if (!chapterRes.ok) {
        throw new Error(chapterData.error || 'Erreur lors de la création du chapitre');
      }

      // Success
      setZipFiles(prev => {
        const newFiles = [...prev];
        newFiles[index] = { ...newFiles[index], status: 'success' };
        return newFiles;
      });

      return true;
    } catch (error) {
      setZipFiles(prev => {
        const newFiles = [...prev];
        newFiles[index] = {
          ...newFiles[index],
          status: 'error',
          error: error instanceof Error ? error.message : 'Erreur inconnue',
        };
        return newFiles;
      });
      return false;
    }
  };

  const startBulkUpload = async () => {
    // Validate all files have chapter numbers
    const invalidFiles = zipFiles.filter(f => f.chapterNumber === null && f.status === 'pending');
    if (invalidFiles.length > 0) {
      setMessage({
        type: 'error',
        text: `${invalidFiles.length} fichier(s) n'ont pas de numéro de chapitre valide`,
      });
      return;
    }

    // Check for duplicate chapter numbers
    const chapterNumbers = zipFiles.filter(f => f.status === 'pending').map(f => f.chapterNumber);
    const duplicates = chapterNumbers.filter((num, index) => chapterNumbers.indexOf(num) !== index);
    if (duplicates.length > 0) {
      setMessage({
        type: 'error',
        text: `Numéros de chapitre en double détectés: ${[...new Set(duplicates)].join(', ')}`,
      });
      return;
    }

    setIsUploading(true);
    setMessage({ type: '', text: '' });

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < zipFiles.length; i++) {
      if (zipFiles[i].status !== 'pending') continue;
      
      setCurrentUploadIndex(i);
      const success = await uploadSingleChapter(zipFiles[i], i);
      
      if (success) {
        successCount++;
      } else {
        errorCount++;
      }

      // Small delay between uploads
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setCurrentUploadIndex(null);
    setIsUploading(false);

    if (errorCount === 0) {
      setMessage({
        type: 'success',
        text: `✓ ${successCount} chapitre(s) uploadé(s) avec succès !`,
      });
    } else {
      setMessage({
        type: 'error',
        text: `${successCount} réussi(s), ${errorCount} échoué(s)`,
      });
    }
  };

  const getStatusIcon = (status: ZipFile['status']) => {
    switch (status) {
      case 'pending':
        return (
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'uploading':
        return (
          <svg className="w-5 h-5 text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        );
      case 'processing':
        return (
          <svg className="w-5 h-5 text-yellow-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        );
      case 'success':
        return (
          <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        );
      case 'error':
        return (
          <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        );
    }
  };

  const getStatusText = (status: ZipFile['status']) => {
    switch (status) {
      case 'pending': return 'En attente';
      case 'uploading': return 'Upload...';
      case 'processing': return 'Création...';
      case 'success': return 'Terminé';
      case 'error': return 'Erreur';
    }
  };

  const pendingCount = zipFiles.filter(f => f.status === 'pending').length;
  const successCount = zipFiles.filter(f => f.status === 'success').length;
  const errorCount = zipFiles.filter(f => f.status === 'error').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    );
  }

  if (!manga) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Manga non trouvé</p>
        <Link href="/admin/manga/list" className="text-[#3A80A3] hover:underline mt-4 inline-block">
          Retour à la liste
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
          <Link href="/admin/manga/list" className="hover:text-white">
            Mangas
          </Link>
          <span>/</span>
          <Link href={`/admin/manga/edit/${slug}`} className="hover:text-white">
            {manga.title}
          </Link>
          <span>/</span>
          <span className="text-white">Upload en masse</span>
        </div>
        <h1 className="text-3xl font-bold text-white">Upload en masse</h1>
        <p className="text-gray-400 mt-1">
          Uploader plusieurs chapitres ZIP pour <span className="text-white">{manga.title}</span>
        </p>
        <p className="text-gray-500 text-sm mt-2">
          Les numéros de chapitres sont extraits automatiquement des noms de fichiers (ex: &quot;5.zip&quot;, &quot;Chapter 5.zip&quot;, &quot;Chapitre_5.zip&quot;)
        </p>
      </div>

      {/* Message */}
      {message.text && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.type === 'success'
            ? 'bg-green-500/20 border border-green-500/50 text-green-400'
            : 'bg-red-500/20 border border-red-500/50 text-red-400'
        }`}>
          {message.text}
        </div>
      )}

      {/* File Input */}
      <div className="mb-8">
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all
            border-[#3a3a3a] hover:border-[#3A80A3]/50 bg-[#0f0f0f]
            ${isUploading ? 'pointer-events-none opacity-50' : ''}
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            disabled={isUploading}
          />
          <svg
            className="w-12 h-12 mx-auto text-gray-500 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <p className="text-white font-medium mb-1">
            Cliquez pour sélectionner des fichiers ZIP
          </p>
          <p className="text-gray-500 text-sm">
            ou glissez-déposez vos fichiers ici
          </p>
          <p className="text-gray-600 text-xs mt-2">
            Sélectionnez plusieurs fichiers ZIP contenant les images des chapitres
          </p>
        </div>
      </div>

      {/* ZIP Files List */}
      {zipFiles.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">
              Fichiers sélectionnés ({zipFiles.length})
            </h2>
            {!isUploading && (
              <button
                onClick={clearAll}
                className="text-red-400 hover:text-red-300 text-sm flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Tout effacer
              </button>
            )}
          </div>

          {/* Stats */}
          {(successCount > 0 || errorCount > 0) && (
            <div className="flex gap-4 mb-4 text-sm">
              <span className="text-gray-400">
                En attente: <span className="text-white">{pendingCount}</span>
              </span>
              <span className="text-green-400">
                Réussi: <span className="font-medium">{successCount}</span>
              </span>
              {errorCount > 0 && (
                <span className="text-red-400">
                  Erreurs: <span className="font-medium">{errorCount}</span>
                </span>
              )}
            </div>
          )}

          <div className="space-y-3">
            {zipFiles.map((zipFile, index) => (
              <div
                key={index}
                className={`
                  bg-[#1a1a1a] rounded-lg p-4 flex items-center gap-4
                  ${currentUploadIndex === index ? 'ring-2 ring-[#3A80A3]' : ''}
                  ${zipFile.status === 'success' ? 'opacity-60' : ''}
                `}
              >
                {/* Status Icon */}
                <div className="flex-shrink-0">
                  {getStatusIcon(zipFile.status)}
                </div>

                {/* File Info */}
                <div className="flex-grow min-w-0">
                  <p className="text-white font-medium truncate">{zipFile.file.name}</p>
                  <p className="text-gray-500 text-sm">
                    {(zipFile.file.size / 1024 / 1024).toFixed(2)} MB
                    {zipFile.error && (
                      <span className="text-red-400 ml-2">• {zipFile.error}</span>
                    )}
                  </p>
                </div>

                {/* Chapter Number Input */}
                <div className="flex-shrink-0 flex items-center gap-2">
                  <label className="text-gray-400 text-sm">Chapitre:</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={zipFile.chapterNumber ?? ''}
                    onChange={(e) => updateChapterNumber(index, e.target.value)}
                    disabled={isUploading || zipFile.status !== 'pending'}
                    className={`
                      w-20 bg-[#0f0f0f] border rounded px-2 py-1 text-white text-center
                      ${zipFile.chapterNumber === null ? 'border-red-500' : 'border-[#3a3a3a]'}
                      disabled:opacity-50
                    `}
                    placeholder="N°"
                  />
                </div>

                {/* Status Text */}
                <div className="flex-shrink-0 w-24 text-right">
                  <span className={`text-sm ${
                    zipFile.status === 'success' ? 'text-green-400' :
                    zipFile.status === 'error' ? 'text-red-400' :
                    zipFile.status === 'uploading' || zipFile.status === 'processing' ? 'text-blue-400' :
                    'text-gray-400'
                  }`}>
                    {getStatusText(zipFile.status)}
                  </span>
                </div>

                {/* Remove Button */}
                {!isUploading && zipFile.status === 'pending' && (
                  <button
                    onClick={() => removeZipFile(index)}
                    className="flex-shrink-0 p-1 text-gray-400 hover:text-red-400 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        <Link
          href={`/admin/manga/edit/${slug}`}
          className="px-6 py-3 bg-[#2a2a2a] text-white rounded-lg hover:bg-[#3a3a3a] transition-colors"
        >
          Retour
        </Link>
        
        <Link
          href={`/admin/manga/${slug}/add-chapter`}
          className="px-6 py-3 bg-[#2a2a2a] text-white rounded-lg hover:bg-[#3a3a3a] transition-colors"
        >
          Chapitre unique
        </Link>

        {zipFiles.length > 0 && pendingCount > 0 && (
          <button
            onClick={startBulkUpload}
            disabled={isUploading}
            className={`
              flex-grow px-6 py-3 bg-[#3A80A3] text-white font-semibold rounded-lg
              transition-colors flex items-center justify-center gap-2
              ${isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#2d6a8a]'}
            `}
          >
            {isUploading ? (
              <>
                <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Upload en cours... ({successCount + errorCount + 1}/{zipFiles.length})
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Uploader {pendingCount} chapitre(s)
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
