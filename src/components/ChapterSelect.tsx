'use client';

import { useRouter } from 'next/navigation';
import { Chapter } from '@/types';

interface ChapterSelectProps {
  chapters: Chapter[];
  currentChapter: number;
  mangaSlug: string;
}

export default function ChapterSelect({ chapters, currentChapter, mangaSlug }: ChapterSelectProps) {
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    router.push(`/read/${mangaSlug}/${e.target.value}`);
  };

  return (
    <select
      defaultValue={currentChapter}
      onChange={handleChange}
      className="h-11 sm:h-10 px-4 sm:px-3 py-2 text-base sm:text-sm bg-[#1a1a1a] text-white rounded-xl sm:rounded-lg border border-white/10 focus:outline-none focus:border-[#3A80A3] cursor-pointer font-semibold"
    >
      {chapters.map((ch) => (
        <option key={ch.number} value={ch.number}>
          Chapitre {ch.number}
        </option>
      ))}
    </select>
  );
}
