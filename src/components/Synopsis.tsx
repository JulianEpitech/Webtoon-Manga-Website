'use client';

import { useState } from 'react';

interface SynopsisProps {
  description: string;
  themeColor?: string;
}

export default function Synopsis({ description, themeColor = '#3A80A3' }: SynopsisProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  // Show button if description is longer than 150 characters
  const needsExpansion = description.length > 150;

  // Color helper
  const darkenColor = (color: string, percent: number) => {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - Math.round(((num >> 16) * percent) / 100));
    const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round((((num >> 8) & 0x00FF) * percent) / 100));
    const b = Math.max(0, (num & 0x0000FF) - Math.round(((num & 0x0000FF) * percent) / 100));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  };

  const darkerTheme = darkenColor(themeColor, 15);

  return (
    <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-[#2a2a2a] rounded-2xl p-6 sm:p-8 shadow-2xl">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <div
          className="w-1 h-8 rounded-full"
          style={{
            background: `linear-gradient(to bottom, ${themeColor}, ${darkerTheme})`
          }}
        ></div>
        <h2 className="text-2xl sm:text-3xl font-black text-white">Synopsis</h2>
      </div>

      <div>
        <p
          className={`text-gray-300 leading-relaxed text-sm sm:text-base ${
            !isExpanded ? 'line-clamp-3' : ''
          }`}
        >
          {description}
        </p>
      </div>

      {needsExpansion && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-3 flex items-center gap-1.5 text-sm font-medium transition-all active:scale-95"
          style={{ color: themeColor }}
        >
          <span>{isExpanded ? 'Voir moins' : 'Lire plus'}</span>
          <svg
            className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      )}
    </div>
  );
}
