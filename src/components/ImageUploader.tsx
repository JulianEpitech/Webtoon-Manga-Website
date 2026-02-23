'use client';

import { useState, useRef, useCallback } from 'react';

interface ImageUploaderProps {
  type: 'cover' | 'banner' | 'chapter';
  mangaSlug?: string;
  chapterNumber?: string;
  multiple?: boolean;
  onUploadComplete: (paths: string[]) => void;
  onUploadStart?: () => void;
  onError?: (error: string) => void;
  className?: string;
}

export default function ImageUploader({
  type,
  mangaSlug,
  chapterNumber,
  multiple = false,
  onUploadComplete,
  onUploadStart,
  onError,
  className = '',
}: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [urlInput, setUrlInput] = useState('');
  const [mode, setMode] = useState<'file' | 'url'>('file');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const uploadFiles = async (files: FileList | File[]) => {
    if (files.length === 0) return;

    setUploading(true);
    setProgress(0);
    onUploadStart?.();

    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append('files', file);
      });
      formData.append('type', type);
      if (mangaSlug) formData.append('mangaSlug', mangaSlug);
      if (chapterNumber) formData.append('chapterNumber', chapterNumber);

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        onUploadComplete(data.paths);
      } else {
        onError?.(data.error || 'Erreur lors de l\'upload');
      }
    } catch (error) {
      onError?.('Erreur lors de l\'upload');
    } finally {
      setUploading(false);
      setProgress(100);
    }
  };

  const uploadUrls = async () => {
    const urls = urlInput
      .split('\n')
      .map((url) => url.trim())
      .filter((url) => url.length > 0);

    if (urls.length === 0) {
      onError?.('Aucune URL valide');
      return;
    }

    setUploading(true);
    setProgress(0);
    onUploadStart?.();

    try {
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          urls,
          type,
          mangaSlug,
          chapterNumber,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        onUploadComplete(data.paths);
        setUrlInput('');
        if (data.errors && data.errors.length > 0) {
          onError?.(`${data.errors.length} image(s) n'ont pas pu être téléchargées`);
        }
      } else {
        onError?.(data.error || 'Erreur lors du téléchargement');
      }
    } catch (error) {
      onError?.('Erreur lors du téléchargement');
    } finally {
      setUploading(false);
      setProgress(100);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        if (!multiple && files.length > 1) {
          onError?.('Un seul fichier autorisé');
          return;
        }
        uploadFiles(files);
      }
    },
    [multiple, type, mangaSlug, chapterNumber]
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      uploadFiles(files);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Mode Toggle */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode('file')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            mode === 'file'
              ? 'bg-[#3A80A3] text-white'
              : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
          }`}
        >
          Fichiers
        </button>
        <button
          type="button"
          onClick={() => setMode('url')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            mode === 'url'
              ? 'bg-[#3A80A3] text-white'
              : 'bg-[#2a2a2a] text-gray-400 hover:text-white'
          }`}
        >
          URLs
        </button>
      </div>

      {mode === 'file' ? (
        /* File Upload Zone */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={openFileDialog}
          className={`
            relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all
            ${isDragging
              ? 'border-[#3A80A3] bg-[#3A80A3]/10'
              : 'border-[#3a3a3a] hover:border-[#3A80A3]/50 bg-[#0f0f0f]'
            }
            ${uploading ? 'pointer-events-none opacity-50' : ''}
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.zip"
            multiple={multiple}
            onChange={handleFileSelect}
            className="hidden"
          />

          {uploading ? (
            <div className="space-y-3">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#3A80A3] mx-auto" />
              <p className="text-gray-400">Upload en cours...</p>
            </div>
          ) : (
            <>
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
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-white font-medium mb-1">
                {isDragging
                  ? 'Déposez les images ici'
                  : 'Glissez-déposez vos images ici'}
              </p>
              <p className="text-gray-500 text-sm">
                ou cliquez pour sélectionner {multiple ? 'des fichiers' : 'un fichier'}
              </p>
              <p className="text-gray-600 text-xs mt-2">
                JPG, PNG, WebP, GIF, ZIP - Max 100MB
              </p>
            </>
          )}
        </div>
      ) : (
        /* URL Upload */
        <div className="space-y-3">
          <textarea
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            rows={multiple ? 8 : 3}
            placeholder={
              multiple
                ? "Collez les URLs des images (une par ligne)\nhttps://exemple.com/image1.jpg\nhttps://exemple.com/image2.jpg"
                : "Collez l'URL de l'image\nhttps://exemple.com/image.jpg"
            }
            className="w-full bg-[#0f0f0f] border border-[#3A80A3]/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#3A80A3] font-mono text-sm resize-none"
            disabled={uploading}
          />

          {urlInput.trim() && (
            <p className="text-gray-500 text-sm">
              {urlInput.split('\n').filter((url) => url.trim().length > 0).length} URL(s)
            </p>
          )}

          <button
            type="button"
            onClick={uploadUrls}
            disabled={uploading || !urlInput.trim()}
            className="w-full px-4 py-3 bg-[#3A80A3] hover:bg-[#2d6a8a] text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Téléchargement en cours...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                  />
                </svg>
                Télécharger {multiple ? 'les images' : "l'image"}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
