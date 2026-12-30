import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BrandLogo from '../BrandLogo';

const TITLE_LETTERS = 'Upward'.split('');
const AUTO_EXIT_DELAY_MS = 4500;

const SPARKLE_PALETTE = [
  '79, 70, 229',   // Electric indigo (#4F46E5)
  '99, 102, 241',  // Soft indigo (#6366F1)
  '6, 182, 212',   // Cyan (#06B6D4)
  '56, 189, 248',  // Sky cyan (#38BDF8)
];

function drawFourPointStar(ctx, x, y, outerR, innerR, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const radius = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * 5/5 Modern SaaS Launch Experience for Upward — Learning Management System.
 * Features an atmospheric #F8FAFC canvas with drifting indigo & cyan aurora orbs,
 * translucent glassmorphic ascending pillars, faint architectural dot-grid,
 * unified centered hero lockup, glowing top progress bar, and zoom-fade exit.
 */
export default function IntroExperience({ onComplete }) {
  const canvasRef = useRef(null);
  const [exiting, setExiting] = useState(false);

  // Subtle pointer depth parallax across pillars & orbs
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 100, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 100, damping: 24 });

  const pillar1X = useTransform(smoothX, [-1, 1], [-12, 12]);
  const pillar2X = useTransform(smoothX, [-1, 1], [-20, 20]);
  const pillar3X = useTransform(smoothX, [-1, 1], [-28, 28]);
  const heroShiftX = useTransform(smoothX, [-1, 1], [8, -8]);
  const heroShiftY = useTransform(smoothY, [-1, 1], [6, -6]);

  const triggerExit = useCallback(() => {
    setExiting((prev) => (prev ? prev : true));
  }, []);

  // Auto-advance smoothly after progress completes
  useEffect(() => {
    const timer = window.setTimeout(triggerExit, AUTO_EXIT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [triggerExit]);

  // Keyboard & scroll gestures for instant dismissal
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit();
      }
    };
    const onWheel = (e) => {
      if (e.deltaY > 12) triggerExit();
    };
    let touchStartY = null;
    const onTouchStart = (e) => {
      touchStartY = e.touches?.[0]?.clientY ?? null;
    };
    const onTouchMove = (e) => {
      if (touchStartY === null) return;
      const currentY = e.touches?.[0]?.clientY ?? touchStartY;
      if (touchStartY - currentY > 24) triggerExit();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [triggerExit]);

  // Subtle 60fps indigo/cyan cursor sparkle & ambient mote canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const motes = [];
    const sparkles = [];
    const ripples = [];

    const moteCount = Math.min(34, Math.max(16, Math.floor((width * height) / 42000)));
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.28 + Math.random() * 0.45),
        size: 1.8 + Math.random() * 2.6,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.02,
        alpha: 0.16 + Math.random() * 0.22,
        color: SPARKLE_PALETTE[i % SPARKLE_PALETTE.length],
        star: i % 2 === 0,
      });
    }

    const spawnSparkles = (x, y, count, speedBoost = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.55 + Math.random() * 2.1) * speedBoost;
        sparkles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.55,
          size: 3 + Math.random() * 5.2,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.12,
          life: 0,
          maxLife: 32 + Math.random() * 24,
          alpha: 0.72 + Math.random() * 0.24,
          color: SPARKLE_PALETTE[Math.floor(Math.random() * SPARKLE_PALETTE.length)],
          star: Math.random() > 0.25,
        });
      }
      if (sparkles.length > 220) {
        sparkles.splice(0, sparkles.length - 220);
      }
    };

    const pointer = {
      x: width / 2,
      y: height / 2,
      smoothX: width / 2,
      smoothY: height / 2,
      active: false,
    };
    let lastSpawn = 0;

    const onPointerMove = (e) => {
      const px = e.clientX;
      const py = e.clientY;
      pointer.x = px;
      pointer.y = py;
      pointer.active = true;

      pointerX.set((px / Math.max(1, width) - 0.5) * 2);
      pointerY.set((py / Math.max(1, height) - 0.5) * 2);

      const now = performance.now();
      if (now - lastSpawn > 18) {
        spawnSparkles(px, py, 2, 0.85);
        lastSpawn = now;
      }
    };

    const onPointerDown = (e) => {
      const px = e.clientX;
      const py = e.clientY;
      spawnSparkles(px, py, 16, 1.45);
      ripples.push({ x: px, y: py, r: 6, maxR: 120, alpha: 0.36 });
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = null;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.14;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.14;

      if (pointer.active) {
        const glow = ctx.createRadialGradient(
          pointer.smoothX,
          pointer.smoothY,
          0,
          pointer.smoothX,
          pointer.smoothY,
          190
        );
        glow.addColorStop(0, 'rgba(79, 70, 229, 0.08)');
        glow.addColorStop(0.5, 'rgba(6, 182, 212, 0.04)');
        glow.addColorStop(1, 'rgba(248, 250, 252, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, 190, 0, Math.PI * 2);
        ctx.fill();
      }

      const now = performance.now();
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx;
        m.y += m.vy;
        m.rot += m.vRot;

        if (m.y < -16) {
          m.y = height + 16;
          m.x = Math.random() * width;
        }
        if (m.x < -16) m.x = width + 16;
        if (m.x > width + 16) m.x = -16;

        const twinkle = 0.65 + 0.35 * Math.sin(now * 0.0028 + i);
        ctx.fillStyle = `rgba(${m.color}, ${(m.alpha * twinkle).toFixed(3)})`;
        if (m.star) {
          drawFourPointStar(ctx, m.x, m.y, m.size, m.size * 0.32, m.rot);
        } else {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += (r.maxR - r.r) * 0.1 + 1.2;
        r.alpha *= 0.92;
        if (r.alpha < 0.015 || r.r >= r.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(79, 70, 229, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const p = sparkles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.965;
        p.vy = p.vy * 0.965 - 0.018;
        p.rot += p.vRot;
        p.life += 1;

        if (p.life >= p.maxLife) {
          sparkles.splice(i, 1);
          continue;
        }
        const t = p.life / p.maxLife;
        const opacity = Math.sin(Math.min(1, t) * Math.PI) * p.alpha;
        const s = p.size * (1 - t * 0.32);

        ctx.fillStyle = `rgba(${p.color}, ${opacity.toFixed(3)})`;
        if (p.star) {
          drawFourPointStar(ctx, p.x, p.y, s, s * 0.3, p.rot);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, s * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pointerX, pointerY]);

  return (
    <motion.div
      role="region"
      aria-label="Upward introduction"
      initial={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      animate={
        exiting
          ? { opacity: 0, scale: 1.045, filter: 'blur(6px)' }
          : { opacity: 1, scale: 1, filter: 'blur(0px)' }
      }
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={() => {
        if (exiting) onComplete?.();
      }}
      className="fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#F8FAFC] select-none"
    >
      {/* Atmospheric Radial Aurora Orbs (Electric Indigo #4F46E5 + Cyan #06B6D4) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            x: ['-4%', '5%', '-2%', '-4%'],
            y: ['-3%', '4%', '-5%', '-3%'],
            scale: [1, 1.08, 0.96, 1],
          }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-[18%] left-[12%] h-[58vw] w-[58vw] max-h-[680px] max-w-[680px] rounded-full blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(79, 70, 229, 0.16) 0%, rgba(79, 70, 229, 0.05) 52%, transparent 74%)',
          }}
        />
        <motion.div
          animate={{
            x: ['4%', '-6%', '3%', '4%'],
            y: ['4%', '-4%', '6%', '4%'],
            scale: [1, 0.95, 1.08, 1],
          }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-[20%] right-[10%] h-[56vw] w-[56vw] max-h-[660px] max-w-[660px] rounded-full blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(6, 182, 212, 0.16) 0%, rgba(6, 182, 212, 0.04) 52%, transparent 74%)',
          }}
        />
      </div>

      {/* Faint Architectural Dot-Grid Texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.42]"
        style={{
          backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.13) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage:
            'radial-gradient(ellipse 78% 72% at 50% 50%, black 35%, transparent 92%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 78% 72% at 50% 50%, black 35%, transparent 92%)',
        }}
      />

      {/* 3 Translucent Glassmorphic Ascending Pillars with Specular Top Highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center gap-[3.5vw] sm:gap-[2.8vw] px-[6vw] overflow-hidden"
      >
        {/* Pillar 1 */}
        <motion.div
          style={{ x: pillar1X }}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 0.62, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-[24vw] max-w-[290px] h-[38vh] rounded-t-[26px] border border-b-0 border-white/90 bg-gradient-to-b from-white/75 via-[#EEF2FF]/45 to-[#F8FAFC]/15 backdrop-blur-md shadow-[0_-20px_50px_-24px_rgba(79,70,229,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
        >
          <div className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#06B6D4]/55 to-transparent" />
        </motion.div>

        {/* Pillar 2 */}
        <motion.div
          style={{ x: pillar2X }}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 0.66, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-[24vw] max-w-[290px] h-[56vh] rounded-t-[26px] border border-b-0 border-white/90 bg-gradient-to-b from-white/80 via-[#F1F5F9]/55 to-[#F8FAFC]/20 backdrop-blur-md shadow-[0_-24px_56px_-22px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,1)]"
        >
          <div className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#4F46E5]/55 to-transparent" />
        </motion.div>

        {/* Pillar 3 */}
        <motion.div
          style={{ x: pillar3X }}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 0.72, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-[24vw] max-w-[290px] h-[74vh] rounded-t-[26px] border border-b-0 border-white/95 bg-gradient-to-b from-white/88 via-[#ECFEFF]/45 to-[#F8FAFC]/20 backdrop-blur-md shadow-[0_-28px_64px_-22px_rgba(6,182,212,0.22),inset_0_1px_0_rgba(255,255,255,1)]"
        >
          <div className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#4F46E5]/65 to-[#06B6D4]/65" />
        </motion.div>
      </div>

      {/* Subtle Cursor Sparkle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
      />

      {/* Slim Glowing Indigo-to-Cyan Top Progress Bar */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: AUTO_EXIT_DELAY_MS / 1000, ease: 'linear' }}
        style={{ transformOrigin: '0% 50%' }}
        className="absolute top-0 left-0 right-0 h-[2.5px] z-30 bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#06B6D4] shadow-[0_0_14px_rgba(79,70,229,0.55)]"
      />

      {/* Top Navigation Chrome: Brand Logo Left + Frosted Skip Right */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-12 pt-5 sm:pt-7">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <BrandLogo size="sm" showTagline={false} />
        </motion.div>

        <motion.button
          type="button"
          onClick={triggerExit}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="group inline-flex items-center gap-1.5 rounded-full bg-white/75 backdrop-blur-md border border-slate-200/90 px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-xs hover:bg-white hover:border-slate-300 hover:text-slate-900 transition-all cursor-pointer"
        >
          <span>Skip</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-[3px]" />
        </motion.button>
      </header>

      {/* Unified Centered Hero Lockup */}
      <main className="relative z-20 flex flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
        <motion.div
          style={{ x: heroShiftX, y: heroShiftY }}
          className="flex max-w-4xl flex-col items-center"
        >
          {/* Top Eyebrow Pill with Pulsing Indigo/Cyan Dot */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 inline-flex items-center gap-2.5 rounded-full bg-white/80 backdrop-blur-md border border-indigo-200/70 px-4 py-1.5 shadow-[0_6px_20px_-8px_rgba(79,70,229,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#06B6D4] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-tr from-[#4F46E5] to-[#06B6D4]" />
            </span>
            <span
              className="text-[11px] font-semibold tracking-[0.2em] uppercase text-slate-700"
              style={{ fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              Learning Management System
            </span>
          </motion.div>

          {/* Commanding Gradient Title: Staggered Lift Under 1.0s */}
          <h1
            className="font-display flex items-baseline justify-center overflow-hidden font-extrabold tracking-[-0.045em] leading-[0.94] text-[16vw] sm:text-8xl lg:text-[7.75rem]"
            aria-label="Upward"
          >
            {TITLE_LETTERS.map((letter, idx) => (
              <motion.span
                key={`${letter}-${idx}`}
                aria-hidden="true"
                initial={{ y: 42, opacity: 0, filter: 'blur(8px)' }}
                animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                transition={{
                  duration: 0.48,
                  delay: 0.32 + idx * 0.045,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="inline-block bg-gradient-to-br from-[#0B1120] via-[#1E293B] to-[#4F46E5] bg-clip-text text-transparent pb-2"
              >
                {letter}
              </motion.span>
            ))}
          </h1>

          {/* Punchy 1-Line Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.68, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-xl text-base sm:text-lg font-medium text-slate-600 tracking-[-0.01em]"
            style={{ fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Track progress, master skills, and move learning forward.
          </motion.p>

          {/* Centered High-Contrast Primary CTA */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.82, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8"
          >
            <button
              type="button"
              onClick={triggerExit}
              className="group relative overflow-hidden inline-flex items-center gap-2.5 rounded-full bg-gradient-to-b from-[#0F172A] to-[#1E1B4B] px-7 py-3.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_18px_38px_-12px_rgba(79,70,229,0.52)] hover:-translate-y-[1.5px] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_22px_44px_-12px_rgba(79,70,229,0.62)] active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              />
              <span className="relative">Enter Platform</span>
              <ArrowRight className="relative w-4 h-4 transition-transform duration-200 group-hover:translate-x-[4px]" />
            </button>
          </motion.div>
        </motion.div>
      </main>
    </motion.div>
  );
}
