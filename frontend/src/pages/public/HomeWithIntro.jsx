import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import LandingPage from './LandingPage';
import IntroExperience from '../../components/intro/IntroExperience';

/**
 * Composes the interactive cursor-sparkle title introduction ahead of LandingPage.
 * Plays fresh on every page refresh (respecting prefers-reduced-motion).
 */
export default function HomeWithIntro() {
  const reducedMotion = Boolean(useReducedMotion());
  const [showIntro, setShowIntro] = useState(() => !reducedMotion);

  const handleComplete = useCallback(() => {
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (reducedMotion && showIntro) {
      handleComplete();
    }
  }, [reducedMotion, showIntro, handleComplete]);

  useEffect(() => {
    const handleReplay = () => {
      if (reducedMotion) return;
      window.scrollTo({ top: 0, behavior: 'auto' });
      setShowIntro(true);
    };

    window.addEventListener('upward:replay-intro', handleReplay);
    return () => window.removeEventListener('upward:replay-intro', handleReplay);
  }, [reducedMotion]);

  const activeIntro = showIntro && !reducedMotion;

  return (
    <>
      {activeIntro &&
        typeof document !== 'undefined' &&
        createPortal(<IntroExperience onComplete={handleComplete} />, document.body)}

      <LandingPage />
    </>
  );
}
