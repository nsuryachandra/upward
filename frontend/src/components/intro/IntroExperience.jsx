import { useEffect, useRef, useCallback } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import IntroSculpture from './IntroSculpture';
import './intro.css';

/**
 * Full-viewport Three.js + GSAP Brand Introduction ("The Art of Progress")
 * placed before the preserved Upward public landing page.
 */
export default function IntroExperience({ onComplete }) {
  const reducedMotion = Boolean(useReducedMotion());
  const stageRef = useRef(null);
  const sculptureRef = useRef(null);
  const logoGroupRef = useRef(null);
  const copyGroupRef = useRef(null);
  const scrollCueRef = useRef(null);
  const scrollHairlineRef = useRef(null);

  const exitingRef = useRef(false);
  const completedRef = useRef(false);
  const scrollProgressRef = useRef(0);
  const touchStartYRef = useRef(null);
  const relaxTweenRef = useRef(null);
  const exitFallbackRef = useRef(null);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    exitingRef.current = true;
    if (exitFallbackRef.current) clearTimeout(exitFallbackRef.current);
    window.scrollTo({ top: 0, behavior: 'auto' });
    onComplete?.();
    requestAnimationFrame(() => {
      const mainEl = document.querySelector('main');
      if (mainEl) {
        if (!mainEl.hasAttribute('tabindex')) mainEl.setAttribute('tabindex', '-1');
        mainEl.focus({ preventScroll: true });
      }
    });
  }, [onComplete]);

  const triggerExit = useCallback(
    (mode = 'enter') => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      if (relaxTweenRef.current) relaxTweenRef.current.kill();

      if (reducedMotion || !stageRef.current) {
        finishIntro();
        return;
      }

      if (mode === 'enter') {
        sculptureRef.current?.playExit();
      }

      const tl = gsap.timeline({
        onComplete: finishIntro,
      });

      if (mode === 'skip') {
        tl.to(stageRef.current, { opacity: 0, duration: 0.28, ease: 'power2.out' }, 0);
      } else {
        tl.to(
          [copyGroupRef.current, scrollCueRef.current, logoGroupRef.current],
          {
            y: -32,
            opacity: 0,
            duration: 0.34,
            stagger: 0.03,
            ease: 'power3.in',
          },
          0
        );
        // Smooth upward clip-path reveal + subtle opacity fade so ZERO edges ever linger behind the navbar
        tl.to(
          stageRef.current,
          {
            clipPath: 'inset(0% 0% 100% 0%)',
            opacity: 0,
            duration: 0.62,
            ease: 'power4.inOut',
          },
          0.14
        );
      }

      exitFallbackRef.current = setTimeout(finishIntro, mode === 'skip' ? 380 : 860);
    },
    [finishIntro, reducedMotion]
  );

  // Lock body scroll strictly while intro stage is active, restoring cleanly on unmount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (exitFallbackRef.current) clearTimeout(exitFallbackRef.current);
    };
  }, []);

  // GSAP Opening Timeline (Phase A Logo -> Phase B/C 3D Sweep -> Phase D/E Typography & Dock)
  useEffect(() => {
    if (reducedMotion || !stageRef.current) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // Phase A: Logo geometric stroke construction
      tl.fromTo(
        '.upward-logo-box',
        { opacity: 0, scale: 0.85 },
        { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out' },
        0.05
      );
      tl.fromTo(
        '.upward-logo-stroke',
        { strokeDasharray: 40, strokeDashoffset: 40 },
        { strokeDashoffset: 0, duration: 0.52, stagger: 0.1, ease: 'power3.out' },
        0.15
      );
      tl.fromTo(
        '.upward-logo-wordmark',
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.48, ease: 'power3.out' },
        0.24
      );

      // Phase D: Kicker & hairline reveal synchronized cleanly with 3D assembly
      tl.fromTo(
        '.upward-intro-kicker-line',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.45, ease: 'power3.out' },
        0.65
      );
      tl.fromTo(
        '.upward-intro-kicker-text',
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
        0.68
      );

      // Line-by-line masked headline reveal
      tl.fromTo(
        '.upward-hero-line',
        { yPercent: 112, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.65, stagger: 0.12, ease: 'power4.out' },
        0.8
      );
      tl.fromTo(
        '.upward-hero-underline',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.52, ease: 'power3.out' },
        1.18
      );

      // Phase E: Supporting copy, Experience Upward CTA & scroll cue
      tl.fromTo(
        '.upward-intro-support',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out' },
        1.12
      );
      tl.fromTo(
        '.upward-intro-cta-wrap',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out' },
        1.28
      );
      tl.fromTo(
        scrollCueRef.current,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
        1.45
      );

      // Subtle perpetual scroll dot cue
      gsap.to('.upward-intro-scroll-dot', {
        y: 8,
        opacity: 0.3,
        duration: 0.9,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.75,
      });
    }, stageRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  // Wheel, touch, and keyboard entry listeners
  useEffect(() => {
    let relaxTimer = null;

    const applyScrollVisual = (p) => {
      scrollProgressRef.current = p;
      sculptureRef.current?.setScrollProgress(p);
      if (scrollHairlineRef.current) {
        gsap.set(scrollHairlineRef.current, { scaleX: p });
      }
      if (copyGroupRef.current) {
        gsap.set(copyGroupRef.current, { y: -p * 32, opacity: 1 - p * 0.75 });
      }
    };

    const scheduleRelax = () => {
      if (relaxTimer) clearTimeout(relaxTimer);
      relaxTimer = setTimeout(() => {
        if (exitingRef.current) return;
        const proxy = { p: scrollProgressRef.current };
        relaxTweenRef.current = gsap.to(proxy, {
          p: 0,
          duration: 0.35,
          ease: 'power3.out',
          onUpdate: () => applyScrollVisual(proxy.p),
        });
      }, 160);
    };

    const handleWheel = (e) => {
      if (exitingRef.current || e.deltaY <= 0) return;
      e.preventDefault();

      if (reducedMotion) {
        triggerExit('enter');
        return;
      }

      if (relaxTweenRef.current) relaxTweenRef.current.kill();
      const next = Math.min(1, scrollProgressRef.current + Math.min(e.deltaY, 120) / 220);
      applyScrollVisual(next);

      if (next >= 0.42) {
        triggerExit('enter');
      } else {
        scheduleRelax();
      }
    };

    const handleTouchStart = (e) => {
      if (exitingRef.current || !e.touches?.[0]) return;
      touchStartYRef.current = e.touches[0].clientY;
    };

    const handleTouchMove = (e) => {
      if (exitingRef.current || touchStartYRef.current === null || !e.touches?.[0]) return;
      const dy = touchStartYRef.current - e.touches[0].clientY;
      if (dy <= 6) return;
      e.preventDefault();

      if (reducedMotion) {
        triggerExit('enter');
        return;
      }

      const next = Math.min(1, dy / 170);
      applyScrollVisual(next);
      if (next >= 0.4) {
        triggerExit('enter');
      }
    };

    const handleTouchEnd = () => {
      touchStartYRef.current = null;
      if (!exitingRef.current && scrollProgressRef.current > 0 && scrollProgressRef.current < 0.4) {
        const proxy = { p: scrollProgressRef.current };
        relaxTweenRef.current = gsap.to(proxy, {
          p: 0,
          duration: 0.32,
          ease: 'power3.out',
          onUpdate: () => applyScrollVisual(proxy.p),
        });
      }
    };

    const handleKeyDown = (e) => {
      if (exitingRef.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerExit('skip');
      } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        triggerExit('enter');
      } else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        triggerExit('enter');
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (relaxTimer) clearTimeout(relaxTimer);
      if (relaxTweenRef.current) relaxTweenRef.current.kill();
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reducedMotion, triggerExit]);

  return (
    <section
      ref={stageRef}
      aria-label="Upward Brand Introduction"
      className="upward-intro-stage fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden"
    >
      {/* Full-Stage Three.js PBR 3D Sculpture Canvas */}
      <IntroSculpture ref={sculptureRef} reducedMotion={reducedMotion} />

      {/* Top Brand Header + Skip Intro */}
      <header className="w-full max-w-[1360px] mx-auto px-5 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between gap-4 shrink-0 relative z-20">
        <div ref={logoGroupRef} className="inline-flex items-center gap-3 select-none">
          <svg
            width="34"
            height="34"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              className="upward-logo-box"
              x="1"
              y="1"
              width="30"
              height="30"
              rx="9"
              fill="#18181B"
            />
            <rect
              x="1.5"
              y="1.5"
              width="29"
              height="29"
              rx="8.5"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
            />
            <path
              className="upward-logo-stroke"
              d="M8.5 22.5V16.5C8.5 15.3954 9.39543 14.5 10.5 14.5H13.5"
              stroke="#F08A65"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              className="upward-logo-stroke"
              d="M13.5 22.5V12.5C13.5 11.3954 14.3954 10.5 15.5 10.5H18.5"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              className="upward-logo-stroke"
              d="M18.5 22.5V8.5C18.5 7.67157 19.1716 7 20 7H22C22.8284 7 23.5 7.67157 23.5 8.5V22.5"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </svg>

          <div className="overflow-hidden">
            <div className="upward-logo-wordmark leading-none">
              <span className="font-display text-[17px] font-bold tracking-tight text-[var(--ui-ink)] block">
                Upward
              </span>
              <span className="block text-[9.5px] font-semibold tracking-[0.06em] text-[var(--ui-muted)] mt-0.5">
                Learning Management System
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => triggerExit('skip')}
          aria-label="Skip brand introduction and enter Upward"
          className="group inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-[var(--ui-line)] text-[11px] font-bold tracking-[0.12em] uppercase text-[var(--ui-ink-soft)] hover:text-[var(--ui-ink)] hover:border-[var(--ui-line-strong)] transition-all cursor-pointer"
        >
          <span>Skip Intro</span>
          <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </header>

      {/* Editorial Foreground (Leaves center-right 3D studio stage completely open on desktop, upper half open on mobile) */}
      <div className="flex-1 w-full max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-col justify-end pb-4 sm:pb-8 relative z-20 pointer-events-none min-h-0">
        <div
          ref={copyGroupRef}
          className="w-full max-w-[540px] mx-auto lg:mx-0 text-center lg:text-left pointer-events-auto"
        >
          <div className="inline-flex items-center gap-2.5 mb-3 sm:mb-4">
            <span className="upward-intro-kicker-line w-7 h-[1.5px] bg-[var(--ui-accent)] origin-left" />
            <span className="upward-intro-kicker-text font-mono-num text-[10.5px] sm:text-[11px] font-semibold tracking-[0.22em] uppercase text-[var(--ui-accent)]">
              The Art of Progress
            </span>
          </div>

          <h1 className="font-display text-[clamp(36px,5.4vw,72px)] font-bold text-[var(--ui-ink)] leading-[0.95] tracking-[-0.042em] select-none">
            <span className="block overflow-hidden pb-1">
              <span className="upward-hero-line block">Great things</span>
            </span>
            <span className="block overflow-hidden pb-1.5">
              <span className="upward-hero-line inline-block">
                grow{' '}
                <span className="relative inline-block text-[var(--ui-accent)]">
                  upward.
                  <span className="upward-hero-underline absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full bg-[var(--ui-accent)] origin-left" />
                </span>
              </span>
            </span>
          </h1>

          <p className="upward-intro-support text-sm sm:text-[16px] text-[var(--ui-ink-soft)] max-w-[400px] mx-auto lg:mx-0 mt-3.5 sm:mt-4 leading-relaxed">
            Every lesson. Every challenge. Every milestone.
          </p>

          <div className="upward-intro-cta-wrap mt-5 sm:mt-6 flex justify-center lg:justify-start">
            <button
              type="button"
              onClick={() => triggerExit('enter')}
              className="group upward-intro-cta px-7 py-3.5 text-sm font-semibold inline-flex items-center gap-3 cursor-pointer"
            >
              <span>Experience Upward</span>
              <ArrowRight className="w-4 h-4 text-[#F08A65] transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Scroll Cue */}
      <footer className="w-full pb-4 sm:pb-6 pt-1 flex flex-col items-center justify-center shrink-0 relative z-20">
        <button
          ref={scrollCueRef}
          type="button"
          onClick={() => triggerExit('enter')}
          aria-label="Scroll or click to enter Upward"
          className="group inline-flex flex-col items-center gap-1.5 text-[10px] font-mono-num font-semibold tracking-[0.22em] uppercase text-[var(--ui-muted)] hover:text-[var(--ui-ink)] transition-colors cursor-pointer"
        >
          <span>Scroll to enter</span>
          <span className="w-[18px] h-[28px] rounded-full border border-[var(--ui-line-strong)] flex justify-center pt-1.5 bg-white/75 backdrop-blur-xs">
            <span className="upward-intro-scroll-dot w-1 h-1.5 rounded-full bg-[var(--ui-accent)]" />
          </span>
        </button>
      </footer>
    </section>
  );
}
