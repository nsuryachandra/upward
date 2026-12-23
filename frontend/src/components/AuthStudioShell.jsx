import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import gsap from 'gsap';
import BrandLogo from './BrandLogo';
import { ARCHITECTURAL_EASE, TACTILE_SPRING } from './MotionPrimitives';

/**
 * Full-viewport kinetic Porcelain Auth Studio with GSAP architectural ribbon reveals,
 * pointer depth parallax, and a spring-animated Sign In / Create Account mode switch.
 */
export default function AuthStudioShell({ kicker, headline, subtitle, highlights, children }) {
  const location = useLocation();
  const reducedMotion = Boolean(useReducedMotion());
  const rootRef = useRef(null);
  const bgLayerRef = useRef(null);

  const isRegister = location.pathname === '/register';

  useEffect(() => {
    if (reducedMotion || !rootRef.current) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.fromTo(
        '.auth-bg-arc',
        { strokeDasharray: 1400, strokeDashoffset: 1400, opacity: 0 },
        { strokeDashoffset: 0, opacity: 1, duration: 1.25, stagger: 0.14, ease: 'power3.out' },
        0.05
      );

      tl.fromTo(
        '.auth-bg-compass',
        { scale: 0.88, opacity: 0, rotate: -12 },
        { scale: 1, opacity: 1, rotate: 0, duration: 1.35, ease: 'expo.out' },
        0.1
      );

      tl.fromTo(
        '.auth-crest-bar',
        { strokeDasharray: 60, strokeDashoffset: 60 },
        { strokeDashoffset: 0, duration: 0.65, stagger: 0.12, ease: 'power3.out' },
        0.15
      );

      tl.fromTo(
        '.auth-reveal-line',
        { yPercent: 110, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: 'power4.out' },
        0.18
      );

      tl.fromTo(
        '.auth-form-panel',
        { y: 20, opacity: 0, scale: 0.985 },
        { y: 0, opacity: 1, scale: 1, duration: 0.58, ease: 'power3.out' },
        0.22
      );

      tl.fromTo(
        '.auth-stagger-item',
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.055, ease: 'power3.out' },
        0.34
      );
    }, rootRef);

    // Subtle pointer parallax on the background architectural ribbon SVG
    const layer = bgLayerRef.current;
    let xTo = null;
    let yTo = null;
    if (layer) {
      xTo = gsap.quickTo(layer, 'x', { duration: 0.8, ease: 'power3.out' });
      yTo = gsap.quickTo(layer, 'y', { duration: 0.8, ease: 'power3.out' });
    }

    const onPointerMove = (e) => {
      if (!xTo || !yTo || e.pointerType === 'touch') return;
      const nx = (e.clientX / window.innerWidth - 0.5) * -22;
      const ny = (e.clientY / window.innerHeight - 0.5) * -14;
      xTo(nx);
      yTo(ny);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      ctx.revert();
    };
  }, [location.pathname, reducedMotion]);

  return (
    <div
      ref={rootRef}
      className="min-h-screen relative overflow-hidden flex flex-col justify-between px-5 sm:px-8 py-6 sm:py-8"
    >
      {/* Full-Canvas Kinetic Architectural SVG Backdrop */}
      <div
        ref={bgLayerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-[-24px] overflow-hidden select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="auth-ribbon-cobalt" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.06" />
              <stop offset="55%" stopColor="#2563EB" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.32" />
            </linearGradient>
          </defs>

          <circle
            className="auth-bg-compass"
            cx="720"
            cy="450"
            r="360"
            stroke="rgba(15, 23, 42, 0.055)"
            strokeWidth="1"
            strokeDasharray="4 8"
            style={{ transformOrigin: '720px 450px' }}
          />
          <circle
            className="auth-bg-compass"
            cx="720"
            cy="450"
            r="510"
            stroke="rgba(29, 78, 216, 0.055)"
            strokeWidth="1"
            style={{ transformOrigin: '720px 450px' }}
          />

          {/* Ascending architectural stepped turns spanning the canvas */}
          <path
            className="auth-bg-arc"
            d="M 140 760 V 560 C 140 524 168 496 204 496 H 520"
            stroke="url(#auth-ribbon-cobalt)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            className="auth-bg-arc"
            d="M 380 790 V 410 C 380 374 408 346 444 346 H 820"
            stroke="rgba(15, 23, 42, 0.075)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            className="auth-bg-arc"
            d="M 920 680 V 260 C 920 224 948 196 984 196 H 1310"
            stroke="url(#auth-ribbon-cobalt)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 w-full max-w-[1160px] mx-auto flex items-center justify-between gap-4">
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

      {/* Main Centered Architectural Composition */}
      <main className="relative z-10 w-full max-w-[1040px] mx-auto my-auto py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Open Editorial Typography + Animated Kinetic Crest (No dark rectangle!) */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            {/* Machined Obsidian Kinetic Crest Tile */}
            <motion.div
              whileHover={reducedMotion ? undefined : { y: -3, scale: 1.03 }}
              transition={TACTILE_SPRING}
              className="inline-flex items-center gap-3.5 px-4 py-3 rounded-[16px] bg-[#0B0F19] text-white shadow-lg mx-auto lg:mx-0"
            >
              <svg
                width="34"
                height="34"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect x="1" y="1" width="30" height="30" rx="9" fill="#131B2E" stroke="rgba(255,255,255,0.12)" />
                <path
                  className="auth-crest-bar"
                  d="M8.5 22.5V16.5C8.5 15.3954 9.39543 14.5 10.5 14.5H13.5"
                  stroke="#60A5FA"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  className="auth-crest-bar"
                  d="M13.5 22.5V12.5C13.5 11.3954 14.3954 10.5 15.5 10.5H18.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  className="auth-crest-bar"
                  d="M18.5 22.5V8.5C18.5 7.67157 19.1716 7 20 7H22C22.8284 7 23.5 7.67157 23.5 8.5V22.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
              <div className="text-left leading-tight">
                <p className="font-mono-num text-[9.5px] font-bold tracking-[0.18em] uppercase text-[#60A5FA]">
                  {kicker}
                </p>
                <p className="text-xs font-semibold text-slate-200 mt-0.5">
                  Upward Workspace Access
                </p>
              </div>
            </motion.div>

            {/* Masked Headline Reveal */}
            <h1 className="font-display text-[clamp(30px,4.2vw,50px)] font-bold text-[var(--ui-ink)] leading-[1.01] tracking-[-0.038em]">
              <span className="block overflow-hidden pb-1">
                <span className="auth-reveal-line block">{headline}</span>
              </span>
            </h1>

            <div className="overflow-hidden">
              <p className="auth-reveal-line text-sm sm:text-[15.5px] text-[var(--ui-ink-soft)] leading-relaxed max-w-[460px] mx-auto lg:mx-0">
                {subtitle}
              </p>
            </div>

            {highlights && highlights.length > 0 && (
              <div className="hidden lg:block pt-5 border-t border-[var(--ui-line)] space-y-2.5 max-w-[440px]">
                {highlights.map((item, idx) => (
                  <div
                    key={item}
                    className="auth-stagger-item flex items-center gap-3 text-xs font-medium text-[var(--ui-ink-soft)]"
                  >
                    <span className="font-mono-num text-[10px] font-bold text-[var(--ui-accent)]">
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Elevated Porcelain Auth Console with Seamless Sign In / Register Switch */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="auth-form-panel ui-card w-full max-w-[440px] overflow-hidden">
              {/* Top Royal Cobalt Specular Hairline */}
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
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-[1160px] mx-auto text-center lg:text-left text-[11px] font-mono-num text-[var(--ui-muted)]">
        Upward — Learning Management System
      </footer>
    </div>
  );
}
