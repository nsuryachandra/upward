import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import gsap from 'gsap';
import BrandLogo from './BrandLogo';
import AuthCompanion from './AuthCompanion';
import { ARCHITECTURAL_EASE, TACTILE_SPRING } from './MotionPrimitives';

/**
 * Full-viewport kinetic Porcelain Auth Studio with GSAP architectural ribbon reveals,
 * pointer depth parallax, expressive AuthCompanion character, and Sign In / Create Account toggle.
 */
export default function AuthStudioShell({
  companionMood = 'idle',
  typingProgress = 0,
  companionCaption = '',
  children,
}) {
  const location = useLocation();
  const reducedMotion = Boolean(useReducedMotion());
  const rootRef = useRef(null);
  const bgLayerRef = useRef(null);
  const isRegister = location.pathname === '/register';

  // GSAP geometric backdrop reveal & subtle pointer parallax
  useEffect(() => {
    if (reducedMotion || !rootRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.auth-ribbon', {
        strokeDashoffset: 700,
        opacity: 0,
        duration: 1.15,
        stagger: 0.14,
        ease: 'power3.out',
      });

      gsap.to('.auth-bg-compass', {
        rotation: 360,
        duration: 75,
        repeat: -1,
        ease: 'none',
      });
    }, rootRef);

    const handlePointerMove = (e) => {
      if (!bgLayerRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 18;
      const ny = (e.clientY / window.innerHeight - 0.5) * 14;
      gsap.to(bgLayerRef.current, {
        x: nx,
        y: ny,
        duration: 0.9,
        ease: 'power2.out',
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      ctx.revert();
    };
  }, [reducedMotion]);

  return (
    <div
      ref={rootRef}
      className="min-h-screen relative overflow-hidden flex flex-col justify-between px-5 sm:px-8 py-6 sm:py-8"
    >
      {/* Kinetic Porcelain Architectural Backdrop */}
      <div
        ref={bgLayerRef}
        aria-hidden="true"
        className="pointer-events-none fixed -inset-4 overflow-hidden select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full opacity-85"
        >
          <path
            className="auth-ribbon"
            d="M 110 800 V 580 C 110 544 138 516 174 516 H 460"
            stroke="rgba(37, 99, 235, 0.14)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="700"
          />
          <path
            className="auth-ribbon"
            d="M 960 690 V 250 C 960 214 988 186 1024 186 H 1345"
            stroke="rgba(37, 99, 235, 0.14)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="700"
          />
          <circle
            className="auth-bg-compass"
            cx="720"
            cy="450"
            r="350"
            stroke="rgba(15, 23, 42, 0.055)"
            strokeWidth="1"
            strokeDasharray="4 8"
            style={{ transformOrigin: '720px 450px' }}
          />
          <circle
            className="auth-bg-compass"
            cx="720"
            cy="450"
            r="500"
            stroke="rgba(29, 78, 216, 0.055)"
            strokeWidth="1"
            style={{ transformOrigin: '720px 450px' }}
          />
        </svg>
      </div>

      {/* Top Header */}
      <header className="relative z-10 w-full max-w-[1040px] mx-auto flex items-center justify-between gap-4">
        <Link to="/" className="inline-flex">
          <BrandLogo size="md" />
        </Link>
        <Link
          to="/"
          className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </Link>
      </header>

      {/* Main Centered Companion + Auth Form Stage */}
      <main className="relative z-10 w-full max-w-[960px] mx-auto my-auto py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Interactive Expressive Companion Column */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center text-center">
            <AuthCompanion mood={companionMood} typingProgress={typingProgress} />
            {companionCaption && (
              <motion.p
                key={companionCaption}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: ARCHITECTURAL_EASE }}
                className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[var(--ui-line)] shadow-xs font-mono-num text-[11px] font-semibold text-[var(--ui-ink-soft)]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--ui-accent)]" />
                <span>{companionCaption}</span>
              </motion.p>
            )}
          </div>

          {/* Auth Card Column */}
          <div className="lg:col-span-7 flex justify-center lg:justify-end">
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.42, ease: ARCHITECTURAL_EASE }}
              className="ui-card w-full max-w-[440px] overflow-hidden"
            >
              <div className="h-[3px] w-full bg-gradient-to-r from-[#1D4ED8] via-[#3B82F6] to-[#0EA5E9]" />

              <div className="p-6 sm:p-8">
                {/* Smooth Animated Mode Switcher */}
                <div className="ui-inset p-1 rounded-[12px] grid grid-cols-2 gap-1 mb-6">
                  <Link
                    to="/login"
                    className={`relative py-2 text-center text-xs font-semibold rounded-[9px] transition-colors ${
                      !isRegister
                        ? 'text-[var(--ui-ink)]'
                        : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                    }`}
                  >
                    {!isRegister && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={TACTILE_SPRING}
                        className="absolute inset-0 bg-white rounded-[9px] shadow-xs border border-black/5"
                      />
                    )}
                    <span className="relative z-10">Sign In</span>
                  </Link>
                  <Link
                    to="/register"
                    className={`relative py-2 text-center text-xs font-semibold rounded-[9px] transition-colors ${
                      isRegister
                        ? 'text-[var(--ui-ink)]'
                        : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                    }`}
                  >
                    {isRegister && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={TACTILE_SPRING}
                        className="absolute inset-0 bg-white rounded-[9px] shadow-xs border border-black/5"
                      />
                    )}
                    <span className="relative z-10">Create Account</span>
                  </Link>
                </div>

                {children}
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-[1040px] mx-auto text-center lg:text-left text-[11px] font-mono-num text-[var(--ui-muted)]">
        Upward — Learning Management System
      </footer>
    </div>
  );
}
