import { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import LandingPage from './LandingPage';
import IntroExperience from '../../components/intro/IntroExperience';

const INTRO_SESSION_KEY = 'upward_intro_seen';

function hasSeenIntroThisSession() {
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, 'true');
  } catch {
    // Ignore storage restrictions
  }
}

/**
 * Composes the scroll-scrubbed /bdfintro.mp4 introduction ahead of LandingPage.
 * - Skips straight to LandingPage if completed in this session or if prefers-reduced-motion is set.
 * - Renders a pinned 260vh scroll track driving the fixed full-screen stage seamlessly.
 */
export default function HomeWithIntro() {
  const reducedMotion = Boolean(useReducedMotion());
  const trackRef = useRef(null);
  const [showIntro, setShowIntro] = useState(
    () => !reducedMotion && !hasSeenIntroThisSession()
  );

  const handleComplete = useCallback((resetScroll = true) => {
    markIntroSeen();
    setShowIntro(false);
    if (resetScroll) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  // Skip immediately if reduced motion becomes active dynamically
  useEffect(() => {
    if (reducedMotion && showIntro) {
      handleComplete(false);
    }
  }, [reducedMotion, showIntro, handleComplete]);

  useEffect(() => {
    const handleReplay = () => {
      if (reducedMotion) return;
      try {
        window.sessionStorage.removeItem(INTRO_SESSION_KEY);
      } catch {
        // Ignore storage restrictions
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      setShowIntro(true);
    };

    window.addEventListener('upward:replay-intro', handleReplay);
    return () => window.removeEventListener('upward:replay-intro', handleReplay);
  }, [reducedMotion]);

  const activeIntro = showIntro && !reducedMotion;

  return (
    <>
      {activeIntro && (
        <div
          ref={trackRef}
          aria-hidden="true"
          className="relative w-full h-[260vh] pointer-events-none"
        />
      )}

      {activeIntro &&
        typeof document !== 'undefined' &&
        createPortal(
          <IntroExperience trackRef={trackRef} onComplete={handleComplete} />,
          document.body
        )}

      <LandingPage />
    </>
  );
}
