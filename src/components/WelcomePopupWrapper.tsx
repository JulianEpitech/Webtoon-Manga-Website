'use client';

import { useAuth } from '@/context/AuthContext';
import WelcomePopup from './WelcomePopup';

export default function WelcomePopupWrapper() {
  const { user, showWelcomePopup, closeWelcomePopup } = useAuth();

  return (
    <WelcomePopup
      isOpen={showWelcomePopup}
      onClose={closeWelcomePopup}
      username={user?.username}
    />
  );
}
