import { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';

const ACTIVE_VIDEO_END_SECONDS = 5.0;
const SCRUB_SCROLL_END = 0.72;

/**
 * Keynote-grade scroll-scrubbed introduction powered by /bdfintro.mp4 (0.0s -> 5.0s).
 * Maps 0% -> 72% sticky scroll to active animation frames via RAF lerp interpolation,
 * reveals frame-synced editorial typography, and transitions seamlessly into LandingPage.
 */
export default function IntroExperience({ trackRef, onComplete }) {
  const videoRef = useRef(null);
  const targetTimeRef = useRef(0);
  const currentTimeRef = useRef(0);
  const rafRef = useRef(null);
  const [manualExiting, setManualExiting] = useState(false);

  // Sticky sequence progress across 0 -> 160vh (offset: start start -> end end)
  const { scrollYProgress: progress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  // Scroll-out upward curtain glide across remaining 100vh (offset: end end -> end start)
  const { scrollYProgress: exitProgress } = useScroll({
    target: trackRef,
    offset: ['end end', 'end start'],
  });

  // Update target video timestamp whenever scroll progress changes
  useMotionValueEvent(progress, 'change', (latest) => {
    const normalized = Math.min(1, Math.max(0, latest / SCRUB_SCROLL_END));
    targetTimeRef.current = normalized * ACTIVE_VIDEO_END_SECONDS;
  });

  // Auto-complete cleanly once the intro slides completely out of view
  useMotionValueEvent(exitProgress, 'change', (v) => {
    if (v >= 0.995 && !manualExiting) {
      onComplete?.(true);
    }
  });

  // 60fps RAF lerp loop scrubbing video.currentTime smoothly
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const handleLoaded = () => {
      video.pause();
      if (video.currentTime === 0) {
        video.currentTime = 0.01;
      }
    };

    video.addEventListener('loadedmetadata', handleLoaded);
    if (video.readyState >= 1) handleLoaded();

    const tick = () => {
      const maxPlayable = Math.min(
        ACTIVE_VIDEO_END_SECONDS,
        Number.isFinite(video.duration) && video.duration > 0
          ? video.duration
          : ACTIVE_VIDEO_END_SECONDS
      );

      const clampedTarget = Math.min(maxPlayable, Math.max(0, targetTimeRef.current));
      currentTimeRef.current += (clampedTarget - currentTimeRef.current) * 0.18;

      if (
        video.readyState >= 2 &&
        !video.seeking &&
        Math.abs(video.currentTime - currentTimeRef.current) > 0.012
      ) {
        video.currentTime = currentTimeRef.current;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoaded);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerManualExit = useCallback(() => {
    if (manualExiting) return;
    setManualExiting(true);
  }, [manualExiting]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') triggerManualExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerManualExit]);

  // Subtle top progress & initial scroll pill
  const progressBarScaleX = useTransform(progress, [0, 1], [0, 1]);
  const scrollCueOpacity = useTransform(progress, [0, 0.05], [1, 0]);
  const scrollCueY = useTransform(progress, [0, 0.05], [0, 8]);

  // Beat 1 (0% -> 24% scroll | 0.0s -> 1.4s): Top-left desktop / top-center mobile
  const beat1Opacity = useTransform(progress, [0, 0.03, 0.18, 0.24], [0, 1, 1, 0]);
  const beat1Y = useTransform(progress, [0, 0.05, 0.18, 0.24], [14, 0, 0, -10]);

  // Beat 2 (24% -> 48% scroll | 1.4s -> 3.0s): Top-left desktop / top-center mobile
  const beat2Opacity = useTransform(progress, [0.24, 0.29, 0.42, 0.48], [0, 1, 1, 0]);
  const beat2Y = useTransform(progress, [0.24, 0.29, 0.42, 0.48], [14, 0, 0, -10]);

  // Video lift during Final Lockup (72% -> 88%) so title fits cleanly underneath badge
  const videoShiftY = useTransform(progress, [0.72, 0.88], [0, -44]);

  // Stage 3: Final Brand Lockup (72% -> 100%)
  const lockupOpacity = useTransform(progress, [0.73, 0.83, 1], [0, 1, 1]);
  const lockupY = useTransform(progress, [0.73, 0.85], [20, 0]);
  const hairlineScaleX = useTransform(progress, [0.79, 0.93], [0, 1]);
  const enterOpacity = useTransform(progress, [0.85, 0.95], [0, 1]);
  const enterY = useTransform(progress, [0.85, 0.95], [10, 0]);

  // Upward exit glide past 100% into live LandingPage
  const curtainY = useTransform(exitProgress, [0, 1], ['0vh', '-100vh']);

  return (
    <motion.div
      style={{ y: manualExiting ? undefined : curtainY }}
      animate={manualExiting ? { y: '-100vh', opacity: 0 } : undefined}
      transition={manualExiting ? { duration: 0.48, ease: [0.22, 1, 0.36, 1] } : undefined}
      onAnimationComplete={() => {
        if (manualExiting) onComplete?.(true);
      }}
      className="fixed inset-0 z-50 h-screen w-full overflow-hidden bg-[#ECEEEF] pointer-events-none select-none"
    >
      {/* Razor-thin cobalt scroll progress bar */}
      <motion.div
        style={{ scaleX: progressBarScaleX, transformOrigin: '0% 50%' }}
        className="absolute top-0 left-0 right-0 h-[2px] bg-[#1D4ED8] z-50"
      />

      {/* Fixed Top-Right Skip Intro Button */}
      <button
        type="button"
        onClick={triggerManualExit}
        className="pointer-events-auto fixed top-5 right-5 sm:top-6 sm:right-8 z-50 group inline-flex items-center gap-1.5 rounded-full bg-white/88 backdrop-blur-md border border-[rgba(15,23,42,0.14)] px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-xs hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-all cursor-pointer"
      >
        <span>Skip Intro</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-[3px]" />
      </button>

      {/* Scroll-Scrubbed Centered Studio Video Stage */}
      <motion.div
        style={{ y: videoShiftY }}
        className="absolute inset-0 flex items-center justify-center px-2 sm:px-6 pt-12 pb-20 md:pt-0 md:pb-0"
      >
        <div className="relative w-full h-full max-w-[1160px] max-h-[82vh] flex items-center justify-center">
          <video
            ref={videoRef}
            src="/bdfintro.mp4"
            muted
            playsInline
            preload="auto"
            className="w-full h-full object-cover md:object-contain"
          />
          {/* Soft radial studio vignette blending seamlessly into #ECEEEF */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 84% 84% at 50% 48%, rgba(236, 238, 239, 0) 56%, rgba(236, 238, 239, 0.92) 92%, #ECEEEF 100%)',
            }}
          />
        </div>
      </motion.div>

      {/* BEAT 1 (0% – 24%): TOP-LEFT on desktop, centered above frame on mobile */}
      <motion.div
        style={{ opacity: beat1Opacity, y: beat1Y }}
        className="absolute top-16 left-5 right-5 text-center md:text-left md:right-auto md:top-16 md:left-14 lg:left-20 max-w-md z-20"
      >
        <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#1D4ED8]">
          Step 01
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0F172A] mt-1.5 leading-[1.08]">
          Every lesson builds
        </h2>
      </motion.div>

      {/* BEAT 2 (24% – 48%): TOP-LEFT on desktop, centered above frame on mobile */}
      <motion.div
        style={{ opacity: beat2Opacity, y: beat2Y }}
        className="absolute top-16 left-5 right-5 text-center md:text-left md:right-auto md:top-16 md:left-14 lg:left-20 max-w-md z-20"
      >
        <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#1D4ED8]">
          Step 02
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0F172A] mt-1.5 leading-[1.08]">
          Every challenge sharpens
        </h2>
      </motion.div>

      {/* STAGE 3 (72% – 100%): Final Brand Lockup directly beneath centered Upward badge */}
      <motion.div
        style={{ opacity: lockupOpacity, y: lockupY }}
        className="absolute inset-x-0 bottom-8 sm:bottom-11 md:bottom-12 flex flex-col items-center text-center px-6 z-20"
      >
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.035em] text-[#0F172A] leading-none">
          Upward
        </h1>
        <p
          className="text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-[#475569] mt-2"
          style={{ fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif" }}
        >
          Learning Management System
        </p>

        {/* Razor-thin cobalt hairline sweep */}
        <motion.div
          style={{ scaleX: hairlineScaleX, transformOrigin: '50% 50%' }}
          className="mt-4 w-48 sm:w-56 h-[1.5px] bg-gradient-to-r from-transparent via-[#1D4ED8] to-transparent"
        />

        {/* Enter Workspace CTA */}
        <motion.div style={{ opacity: enterOpacity, y: enterY }} className="mt-5">
          <button
            type="button"
            onClick={triggerManualExit}
            className="pointer-events-auto group ui-btn-primary px-6 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Enter Workspace</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-[4px]" />
          </button>
        </motion.div>
      </motion.div>

      {/* Bottom-Center "Scroll to climb" Pill Cue */}
      <motion.div
        style={{ opacity: scrollCueOpacity, y: scrollCueY }}
        className="absolute bottom-7 inset-x-0 flex justify-center z-20"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-white/88 backdrop-blur-md border border-[rgba(15,23,42,0.1)] px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-xs">
          <span>Scroll to climb</span>
          <motion.span
            animate={{ y: [0, 3, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex text-[#1D4ED8]"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </motion.span>
        </div>
      </motion.div>
    </motion.div>
  );
}
