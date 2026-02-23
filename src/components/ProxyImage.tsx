'use client';

import { useState, CSSProperties } from 'react';

interface ProxyImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  fallbackText?: string;
  style?: CSSProperties;
  draggable?: boolean;
}

export function getProxyUrl(url: string): string {
  if (!url) return '';
  // If it's already a local URL or data URL, return as is
  if (url.startsWith('/') || url.startsWith('data:')) return url;
  // Proxy external images
  return `/api/image?url=${encodeURIComponent(url)}`;
}

export default function ProxyImage({
  src,
  alt,
  width,
  height,
  fill,
  className,
  fallbackText,
  style,
  draggable = true
}: ProxyImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const proxyUrl = getProxyUrl(src);

  const imgStyle: CSSProperties = fill
    ? { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', ...style }
    : { width, height, ...style };

  if (hasError || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] border border-[#3A80A3]/30 ${className || ''}`}
        style={fill ? { position: 'absolute', inset: 0 } : { width, height }}
      >
        <div className="text-center p-4">
          <div className="text-[#3A80A3] text-4xl mb-2 font-bold opacity-50">
            {fallbackText || alt?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 3) || '?'}
          </div>
          <div className="text-gray-500 text-xs line-clamp-2">{alt}</div>
        </div>
      </div>
    );
  }

  return (
    <>
      {isLoading && (
        <div
          className={`animate-pulse bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] ${className || ''}`}
          style={fill ? { position: 'absolute', inset: 0 } : { width, height }}
        />
      )}
      <img
        src={proxyUrl}
        alt={alt}
        className={className}
        style={imgStyle}
        onError={() => setHasError(true)}
        onLoad={() => setIsLoading(false)}
        draggable={draggable}
      />
    </>
  );
}
