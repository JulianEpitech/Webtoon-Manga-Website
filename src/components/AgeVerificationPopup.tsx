'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface AgeVerificationPopupProps {
  isAdult: boolean;
}

export default function AgeVerificationPopup({ isAdult }: AgeVerificationPopupProps) {
  const router = useRouter();
  const [showPopup, setShowPopup] = useState(isAdult);

  const handleYes = () => {
    setShowPopup(false);
  };

  const handleNo = () => {
    router.push('/');
  };

  if (!showPopup) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center">
            <span className="text-4xl font-bold text-red-500">+18</span>
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-white text-center mb-4">
          Contenu reserve aux adultes
        </h2>

        {/* Message */}
        <p className="text-gray-400 text-center mb-8">
          Ce contenu est reserve a un public averti et peut contenir des elements non adaptes aux mineurs.
        </p>

        {/* Question */}
        <p className="text-white text-center font-semibold mb-6">
          Avez-vous plus de 18 ans ?
        </p>

        {/* Buttons */}
        <div className="flex gap-4">
          <button
            onClick={handleNo}
            className="flex-1 px-6 py-3 bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white font-semibold rounded-lg transition-colors"
          >
            Non
          </button>
          <button
            onClick={handleYes}
            className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
          >
            Oui, j'ai +18 ans
          </button>
        </div>

        {/* Warning */}
        <p className="text-gray-500 text-xs text-center mt-6">
          En cliquant sur "Oui", vous confirmez avoir l'age legal pour acceder a ce contenu.
        </p>
      </div>
    </div>
  );
}
