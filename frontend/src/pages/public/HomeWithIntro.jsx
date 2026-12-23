import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import LandingPage from './LandingPage';
import IntroExperience from '../../components/intro/IntroExperience';

// Resets automatically on every full browser refresh while preserving smooth SPA navigation
let introDismissedThisLoad = false;

/**
 * Composes the Upward brand introduction ahead of the preserved public landing page.
 * Renders IntroExperience via a top-level document.body portal so it sits above PublicLayout's
 * header stacking context cleanly and never clips or leaks lines behind the navbar.
 */
export default function HomeWithIntro() {
  const [showIntro, setShowIntro] = useState(() => !introDismissedThisLoad);

  useEffect(() => {
    const handleReplay = () => {
      introDismissedThisLoad = false;
      window.scrollTo({ top: 0, behavior: 'auto' });
      setShowIntro(true);
    };

    window.addEventListener('upward:replay-intro', handleReplay);
    return () => window.removeEventListener('upward:replay-intro', handleReplay);
  }, []);

  const handleComplete = () => {
    introDismissedThisLoad = true;
    setShowIntro(false);
  };

  return (
    <>
      {showIntro &&
        typeof document !== 'undefined' &&
        createPortal(<IntroExperience onComplete={handleComplete} />, document.body)}
      <LandingPage />
    </>
  );
}
