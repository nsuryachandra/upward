import { cloneElement, useRef } from 'react';
import { Link, useLocation, useOutlet } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from './BrandLogo';
import AuthMagneticCanvas from './AuthMagneticCanvas';

const HEADLINE_WORDS = ['Learning,', 'deliberately', 'structured.'];
const FLAGSHIP_SPRING = { type: 'spring', stiffness: 320, damping: 28, mass: 0.8 };
const LIQUID_PILL_SPRING = { type: 'spring', stiffness: 380, damping: 26, mass: 0.7 };
const REVEAL_EASE = [0.22, 1, 0.36, 1];

/**
 * Full-viewport Auth Studio synced strictly to Upward's Porcelain & Royal Cobalt system.
 * Features golden-ratio card proportions, fluid wave canvas backdrop, and elastic tab morphing.
 */
export default function AuthStudioShell() {
  const location = useLocation();
  const outlet = useOutlet();
  const reducedMotion = Boolean(useReducedMotion());
  const isRegister = location.pathname === '/register';
  const cardRef = useRef(null);

  // Mouse-tracking specular sheen across card border and frosted glass surface
  const spotX = useMotionValue(-400);
  const spotY = useMotionValue(-400);
  const spotOpacity = useMotionValue(0);
  const smoothSpotOpacity = useSpring(spotOpacity, { stiffness: 280, damping: 28 });

  const spotlightBorderBg = useMotionTemplate`radial-gradient(250px circle at ${spotX}px ${spotY}px, rgba(37, 99, 235, 0.5), rgba(2, 132, 199, 0.25) 45%, rgba(255, 255, 255, 0.85) 80%)`;
  const spotlightSurfaceGlow = useMotionTemplate`radial-gradient(300px circle at ${spotX}px ${spotY}px, rgba(37, 99, 235, 0.045), rgba(255, 255, 255, 0.32) 45%, transparent 72%)`;

  const handleCardMouseMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    spotX.set(e.clientX - rect.left);
    spotY.set(e.clientY - rect.top);
    spotOpacity.set(1);
  };

  const handleCardMouseLeave = () => {
    spotOpacity.set(0);
  };

  return (
    <div className="relative min-h-screen lg:h-screen lg:overflow-hidden w-full flex flex-col justify-between text-[var(--ui-ink)]">
      {/* 60fps Liquid-Wave, Shockwave & Subtle Constellation Canvas */}
      <AuthMagneticCanvas />

      {/* Minimal Fixed Top Header */}
      <motion.header
        initial={reducedMotion ? false : { opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: REVEAL_EASE }}
        className="relative z-20 w-full max-w-[1180px] mx-auto px-5 sm:px-8 pt-5 flex items-center justify-between gap-4 shrink-0"
      >
        <Link
          to="/"
          className="inline-flex items-center rounded-lg border-0 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-accent)]"
        >
          <BrandLogo size="md" />
        </Link>

        <Link
          to="/"
          className="group ui-btn-ghost px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-[3px]" />
          <span>Back to Home</span>
        </Link>
      </motion.header>

      {/* Main Centered Stage */}
      <main className="relative z-10 w-full max-w-[580px] mx-auto px-4 py-2 my-auto flex flex-col items-center">
        {/* Eyebrow + Single-Line Masked Word Reveal with Balanced Margin */}
        <div className="text-center mb-7">
          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.1, ease: REVEAL_EASE }}
            className="ui-kicker text-[var(--ui-accent)] mb-1.5"
          >
            Upward Workspace
          </motion.p>

          <h1 className="font-display text-[22px] sm:text-[27px] font-bold text-[var(--ui-ink)] leading-[1.15] flex flex-wrap sm:flex-nowrap sm:whitespace-nowrap items-center justify-center gap-x-2">
            {HEADLINE_WORDS.map((word, idx) => (
              <span key={word} className="inline-block overflow-hidden">
                <motion.span
                  className="inline-block"
                  initial={reducedMotion ? false : { y: '115%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{
                    duration: 0.46,
                    delay: 0.15 + idx * 0.075,
                    ease: REVEAL_EASE,
                  }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>
        </div>

        {/* Golden-Ratio Frosted Liquid Card */}
        <motion.div
          ref={cardRef}
          onMouseMove={handleCardMouseMove}
          onMouseLeave={handleCardMouseLeave}
          layout
          initial={
            reducedMotion
              ? false
              : { opacity: 0, scale: 0.96, y: 10, filter: 'blur(6px)' }
          }
          animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          transition={{
            opacity: { duration: 0.4, delay: 0.24, ease: REVEAL_EASE },
            filter: { duration: 0.42, delay: 0.24, ease: REVEAL_EASE },
            y: { ...FLAGSHIP_SPRING, delay: 0.24 },
            scale: { ...FLAGSHIP_SPRING, delay: 0.24 },
            layout: FLAGSHIP_SPRING,
          }}
          className="relative w-full max-w-[440px] rounded-[22px] p-[1px] border border-white/80"
          style={{
            boxShadow:
              '0 24px 54px -20px rgba(15, 23, 42, 0.12), 0 10px 30px -18px rgba(37, 99, 235, 0.18)',
          }}
        >
          {/* Reactive 1px Specular Spotlight Perimeter */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[22px] p-[1px]"
            style={{
              background: spotlightBorderBg,
              opacity: reducedMotion ? 0 : smoothSpotOpacity,
              mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              maskComposite: 'exclude',
              WebkitMaskComposite: 'xor',
            }}
          />

          {/* Balanced Frosted Liquid Inner Surface */}
          <motion.div
            layout
            transition={{ layout: FLAGSHIP_SPRING }}
            className="relative rounded-[21px] bg-white/75 backdrop-blur-2xl px-6 py-7 sm:px-8 sm:py-8 overflow-hidden"
          >
            {/* Gliding Specular Glass Sheen */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: spotlightSurfaceGlow,
                opacity: reducedMotion ? 0 : smoothSpotOpacity,
              }}
            />

            <div className="relative z-10">
              {/* Elastic Liquid Tab Switcher */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="ui-inset p-1 rounded-[12px] grid grid-cols-2 gap-1 mb-6"
              >
                <Link
                  to="/login"
                  role="tab"
                  aria-selected={!isRegister}
                  className={`relative py-2 text-center text-xs font-semibold rounded-[9px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-accent)] ${
                    !isRegister
                      ? 'text-[var(--ui-ink)]'
                      : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                  }`}
                >
                  {!isRegister && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={LIQUID_PILL_SPRING}
                      className="absolute inset-0 bg-white rounded-[9px] shadow-xs border border-black/5"
                    />
                  )}
                  <span className="relative z-10">Sign In</span>
                </Link>
                <Link
                  to="/register"
                  role="tab"
                  aria-selected={isRegister}
                  className={`relative py-2 text-center text-xs font-semibold rounded-[9px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-accent)] ${
                    isRegister
                      ? 'text-[var(--ui-ink)]'
                      : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                  }`}
                >
                  {isRegister && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={LIQUID_PILL_SPRING}
                      className="absolute inset-0 bg-white rounded-[9px] shadow-xs border border-black/5"
                    />
                  )}
                  <span className="relative z-10">Create Account</span>
                </Link>
              </div>

              {/* Smooth Wait Morph Between Sign In & Create Account */}
              <AnimatePresence mode="wait" initial={false}>
                {outlet ? cloneElement(outlet, { key: location.pathname }) : null}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      </main>

      {/* Crisp High-Contrast Footer */}
      <footer className="relative z-10 w-full text-center pb-4 px-4 text-[11.5px] font-medium text-[var(--ui-ink-soft)] shrink-0">
        Upward — Learning Management System
      </footer>
    </div>
  );
}
