import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';

const TITLE_LETTERS = 'Upward'.split('');
const AUTO_EXIT_DELAY_MS = 3800;

const SPARKLE_PALETTE = [
  '29, 78, 216',   // Royal cobalt (#1d4ed8)
  '37, 99, 235',   // Bright cobalt (#2563eb)
  '14, 165, 233',  // Sky spark (#0ea5e9)
  '96, 165, 250',  // Soft sky (#60a5fa)
  '15, 23, 42',    // Crisp obsidian tint (#0f172a)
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
 * Interactive light-theme brand introduction for Upward.
 * Renders a 60fps cursor-sparkle & ascending-mote canvas, 3D tilt emblem draw,
 * masked typographic title reveal, and smooth upward glide into LandingPage.
 * Replays cleanly on every browser refresh.
 */
export default function IntroExperience({ onComplete }) {
  const canvasRef = useRef(null);
  const [exiting, setExiting] = useState(false);

  // Subtle pointer-reactive 3D tilt for the centerpiece lockup
  const tiltXRaw = useMotionValue(0);
  const tiltYRaw = useMotionValue(0);
  const tiltX = useSpring(tiltXRaw, { stiffness: 160, damping: 22 });
  const tiltY = useSpring(tiltYRaw, { stiffness: 160, damping: 22 });

  const triggerExit = useCallback(() => {
    setExiting((prev) => (prev ? prev : true));
  }, []);

  // Automatically glide into the landing page after the intro sequence
  useEffect(() => {
    const timer = window.setTimeout(triggerExit, AUTO_EXIT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [triggerExit]);

  // Keyboard & scroll gestures for instant progression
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

  // 60fps interactive cursor sparkle + ambient rising starlight canvas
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

    const particles = [];
    const ripples = [];
    const trail = [];

    // Seed ambient upward-drifting motes
    const ambientCount = Math.min(36, Math.max(18, Math.floor(width / 42)));
    for (let i = 0; i < ambientCount; i++) {
      particles.push({
        ambient: true,
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.35 + Math.random() * 0.55),
        size: 2.2 + Math.random() * 3.8,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.025,
        life: Math.random(),
        maxLife: 1,
        alpha: 0.16 + Math.random() * 0.28,
        color: SPARKLE_PALETTE[i % 4],
        star: i % 2 === 0,
      });
    }

    const spawnSparkles = (x, y, count, speedScale = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.45 + Math.random() * 2.1) * speedScale;
        particles.push({
          ambient: false,
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.65,
          size: 3 + Math.random() * 5.5,
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.12,
          life: 0,
          maxLife: 36 + Math.random() * 28,
          alpha: 0.72 + Math.random() * 0.28,
          color: SPARKLE_PALETTE[Math.floor(Math.random() * SPARKLE_PALETTE.length)],
          star: Math.random() > 0.25,
        });
      }
      if (particles.length > 260) {
        let removed = 0;
        for (let i = particles.length - 1; i >= 0 && removed < 40; i--) {
          if (!particles[i].ambient) {
            particles.splice(i, 1);
            removed++;
          }
        }
      }
    };

    // Initial celebratory burst around the title center on load
    spawnSparkles(width / 2, height / 2 - 20, 26, 1.35);

    const pointer = { x: width / 2, y: height / 2, active: false };
    let lastSpawnAt = 0;

    const onPointerMove = (e) => {
      const px = e.clientX;
      const py = e.clientY;
      pointer.x = px;
      pointer.y = py;
      pointer.active = true;

      trail.push({ x: px, y: py, life: 0, maxLife: 18 });
      if (trail.length > 22) trail.shift();

      // Subtle 3D tilt mapped to viewport center
      const nx = (px / Math.max(1, width) - 0.5) * 2;
      const ny = (py / Math.max(1, height) - 0.5) * 2;
      tiltYRaw.set(nx * 5);
      tiltXRaw.set(-ny * 4);

      const now = performance.now();
      if (now - lastSpawnAt > 16) {
        spawnSparkles(px, py, 2, 0.85);
        lastSpawnAt = now;
      }
    };

    const onPointerDown = (e) => {
      const px = e.clientX;
      const py = e.clientY;
      spawnSparkles(px, py, 18, 1.5);
      ripples.push({
        x: px,
        y: py,
        radius: 6,
        maxRadius: 96,
        alpha: 0.42,
      });
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = null;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Soft cursor halo on light canvas
      if (pointer.active) {
        const halo = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          170
        );
        halo.addColorStop(0, 'rgba(37, 99, 235, 0.10)');
        halo.addColorStop(0.45, 'rgba(14, 165, 233, 0.05)');
        halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 170, 0, Math.PI * 2);
        ctx.fill();
      }

      // Silky fading cursor ribbon
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life += 1;
        if (trail[i].life >= trail[i].maxLife) {
          trail.splice(i, 1);
        }
      }
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const fade = Math.max(0, 1 - curr.life / curr.maxLife);
          ctx.strokeStyle = `rgba(37, 99, 235, ${(fade * 0.28).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, fade * 3.2);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      // Click ripple rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.11 + 1.1;
        r.alpha *= 0.92;
        if (r.alpha < 0.015 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(29, 78, 216, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Sparkles & ambient floating motes
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (p.ambient) {
          if (p.y < -16) {
            p.y = height + 16;
            p.x = Math.random() * width;
          }
          if (p.x < -16) p.x = width + 16;
          if (p.x > width + 16) p.x = -16;

          const twinkle = 0.65 + 0.35 * Math.sin(performance.now() * 0.003 + i);
          ctx.fillStyle = `rgba(${p.color}, ${(p.alpha * twinkle).toFixed(3)})`;
          if (p.star) {
            drawFourPointStar(ctx, p.x, p.y, p.size, p.size * 0.32, p.rotation);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          p.life += 1;
          p.vx *= 0.97;
          p.vy = p.vy * 0.97 - 0.015;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          const progress = p.life / p.maxLife;
          const opacity = Math.sin(Math.min(1, progress) * Math.PI) * p.alpha;
          const currentSize = p.size * (1 - progress * 0.35);

          ctx.fillStyle = `rgba(${p.color}, ${opacity.toFixed(3)})`;
          if (p.star) {
            drawFourPointStar(ctx, p.x, p.y, currentSize, currentSize * 0.3, p.rotation);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, currentSize * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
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
  }, [tiltXRaw, tiltYRaw]);

  return (
    <motion.div
      role="region"
      aria-label="Upward introduction"
      initial={{ y: '0%', opacity: 1 }}
      animate={exiting ? { y: '-100%', opacity: 0.96 } : { y: '0%', opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={() => {
        if (exiting) onComplete?.();
      }}
      className="fixed inset-0 z-50 flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#f6f8fc] px-6 select-none"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 72% 56% at 50% 42%, rgba(255,255,255,0.98) 0%, rgba(246,248,252,0.88) 58%, rgba(232,238,247,0.94) 100%)',
      }}
    >
      {/* Interactive Cursor Sparkle & Starlight Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      />

      {/* Subtle architectural dot backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.11) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage:
            'radial-gradient(ellipse 64% 60% at 50% 50%, black 22%, transparent 80%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 64% 60% at 50% 50%, black 22%, transparent 80%)',
        }}
      />

      {/* Orbiting fine architectural rings behind the centerpiece */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.78 }}
        animate={{ opacity: 1, scale: 1, rotate: 360 }}
        transition={{
          opacity: { duration: 0.8, ease: 'easeOut' },
          scale: { duration: 1.0, ease: [0.22, 1, 0.36, 1] },
          rotate: { duration: 36, repeat: Infinity, ease: 'linear' },
        }}
        className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] rounded-full border border-dashed border-[rgba(29,78,216,0.16)]"
      />
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.86 }}
        animate={{ opacity: 1, scale: 1, rotate: -360 }}
        transition={{
          opacity: { duration: 0.9, ease: 'easeOut' },
          scale: { duration: 1.1, ease: [0.22, 1, 0.36, 1] },
          rotate: { duration: 48, repeat: Infinity, ease: 'linear' },
        }}
        className="pointer-events-none absolute w-[480px] h-[480px] sm:w-[600px] sm:h-[600px] rounded-full border border-[rgba(15,23,42,0.06)]"
      />

      {/* Top animated progress hairline */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: AUTO_EXIT_DELAY_MS / 1000, ease: 'linear' }}
        style={{ transformOrigin: '0% 50%' }}
        className="absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#60a5fa] via-[#1d4ed8] to-[#0ea5e9] z-20"
      />

      {/* Top-right Skip button */}
      <motion.button
        type="button"
        onClick={triggerExit}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="group fixed top-5 right-5 sm:top-6 sm:right-8 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-md border border-[rgba(15,23,42,0.12)] px-4 py-2 text-xs font-semibold text-[#0b0f19] shadow-xs hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition-colors cursor-pointer"
      >
        <span>Skip</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-[3px]" />
      </motion.button>

      {/* Centerpiece Pointer-Tilted Brand Lockup */}
      <motion.div
        style={{
          rotateX: tiltX,
          rotateY: tiltY,
          transformPerspective: 900,
        }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        {/* Animated Ascending Emblem with Ambient Pulse Ring */}
        <div className="relative mb-6 flex items-center justify-center">
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.85, opacity: 0.5 }}
            animate={{ scale: [1, 1.32, 1.48], opacity: [0.45, 0.16, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-[22px] border border-[#2563eb]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.82, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-[18px] p-1 bg-white/95 shadow-[0_20px_44px_-14px_rgba(29,78,216,0.34)] border border-[rgba(15,23,42,0.08)]"
          >
            <svg
              width="66"
              height="66"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect x="1" y="1" width="30" height="30" rx="9" fill="#0B0F19" />
              <rect
                x="1.5"
                y="1.5"
                width="29"
                height="29"
                rx="8.5"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1"
              />
              <motion.path
                d="M8.5 22.5V16.5C8.5 15.3954 9.39543 14.5 10.5 14.5H13.5"
                stroke="#60A5FA"
                strokeWidth="2.1"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.48, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M13.5 22.5V12.5C13.5 11.3954 14.3954 10.5 15.5 10.5H18.5"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M18.5 22.5V8.5C18.5 7.67157 19.1716 7 20 7H22C22.8284 7 23.5 7.67157 23.5 8.5V22.5"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.48, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </motion.div>
        </div>

        {/* Letter-by-letter masked reveal + luminous gradient sweep for project title */}
        <h1
          className="font-display flex items-center justify-center overflow-hidden text-5xl sm:text-7xl font-extrabold tracking-[-0.04em] leading-[1.06]"
          aria-label="Upward"
        >
          {TITLE_LETTERS.map((letter, idx) => (
            <motion.span
              key={`${letter}-${idx}`}
              aria-hidden="true"
              initial={{ y: '115%', opacity: 0, filter: 'blur(8px)', scale: 0.9 }}
              animate={{ y: '0%', opacity: 1, filter: 'blur(0px)', scale: 1 }}
              transition={{
                duration: 0.56,
                delay: 0.34 + idx * 0.055,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-block text-[#0b0f19]"
            >
              {letter}
            </motion.span>
          ))}
        </h1>

        {/* Cobalt hairline sweep */}
        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.78, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: '50% 50%' }}
          className="mt-4 w-48 sm:w-60 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#1d4ed8] to-transparent"
        />

        {/* Official Tagline Reveal */}
        <div className="overflow-hidden mt-3.5">
          <motion.p
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 0.52, delay: 0.92, ease: [0.22, 1, 0.36, 1] }}
            className="text-xs sm:text-sm font-semibold tracking-[0.22em] uppercase text-[#475569]"
            style={{ fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Learning Management System
          </motion.p>
        </div>

        {/* Interactive Hint + Shimmer Enter CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 1.18, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 flex flex-col items-center gap-3"
        >
          <button
            type="button"
            onClick={triggerExit}
            className="group relative overflow-hidden inline-flex items-center gap-2 rounded-full bg-[#0b0f19] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-[0_12px_26px_-10px_rgba(29,78,216,0.45)] hover:bg-[#1d4ed8] transition-colors cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
            <span className="relative">Enter Platform</span>
            <ArrowRight className="relative w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-[3px]" />
          </button>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748b]">
            <Sparkles className="w-3 h-3 text-[#2563eb]" />
            Move cursor or click for sparkles
          </span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
