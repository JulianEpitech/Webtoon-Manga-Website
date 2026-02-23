import { Suspense } from 'react';
import SearchPageContent from '@/components/SearchPageContent';

export const metadata = {
  title: 'Recherche - Rimu Scans',
  description: 'Recherchez vos mangas et webtoons preferes sur Rimu Scans',
};

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#3A80A3]"></div>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  );
}
