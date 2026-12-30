import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BrandLogo from '../BrandLogo';

const TITLE_LETTERS = 'Upward'.split('');
const AUTO_EXIT_DELAY_MS = 4200;

const SPARKLE_PALETTE = [
  '29, 78, 216',   // Royal cobalt (#1d4ed8)
  '37, 99, 235',   // Bright cobalt (#2563eb)
  '14, 165, 233',  // Sky spark (#0ea5e9)
  '96, 165, 250',  // Soft sky (#60a5fa)
  '11, 15, 25',    // Obsidian glint (#0b0f19)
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
 * Full-viewport (100vw x 100vh) light-themed brand introduction for Upward.
 * Combines edge-to-edge ascending architectural columns, monumental kinetic
 * typography spanning the screen, and a 60fps cursor-sparkle constellation canvas.
 * Plays fresh on every browser reload and glides upward seamlessly into LandingPage.
 */
export default function IntroExperience({ onComplete }) {
  const canvasRef = useRef(null);
  const [exiting, setExiting] = useState(false);

  // Smooth normalized cursor coordinates (-1..1) for subtle full-screen depth parallax
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 24 });

  const col1X = useTransform(smoothX, [-1, 1], [-18, 18]);
  const col2X = useTransform(smoothX, [-1, 1], [-28, 28]);
  const col3X = useTransform(smoothX, [-1, 1], [-40, 40]);
  const titleOffsetX = useTransform(smoothX, [-1, 1], [12, -12]);
  const titleOffsetY = useTransform(smoothY, [-1, 1], [8, -8]);

  const triggerExit = useCallback(() => {
    setExiting((prev) => (prev ? prev : true));
  }, []);

  // Auto-advance smoothly into LandingPage after the full sequence plays
  useEffect(() => {
    const timer = window.setTimeout(triggerExit, AUTO_EXIT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [triggerExit]);

  // Keyboard & scroll gestures for immediate entry
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit();
      }
    };
    const onWheel = (e) => {
      if (e.deltaY > 10) triggerExit();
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

  // 60fps full-screen interactive sparkle, ascending streak & constellation canvas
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

    const ambientNodes = [];
    const sparkles = [];
    const ripples = [];
    const trail = [];
    const streaks = [];

    // Full-viewport ascending star nodes (form constellations near pointer)
    const nodeCount = Math.min(64, Math.max(28, Math.floor((width * height) / 26000)));
    for (let i = 0; i < nodeCount; i++) {
      ambientNodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(0.35 + Math.random() * 0.6),
        size: 1.8 + Math.random() * 3.4,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.025,
        alpha: 0.22 + Math.random() * 0.32,
        color: SPARKLE_PALETTE[i % 4],
        star: i % 2 === 0,
      });
    }

    // Subtle ascending vertical light filaments across the entire screen width
    const streakCount = Math.min(18, Math.max(8, Math.floor(width / 110)));
    for (let i = 0; i < streakCount; i++) {
      streaks.push({
        x: (i + 0.5) * (width / streakCount) + (Math.random() - 0.5) * 40,
        y: Math.random() * height,
        len: 70 + Math.random() * 140,
        speed: 1.2 + Math.random() * 1.9,
        alpha: 0.09 + Math.random() * 0.14,
      });
    }

    const spawnSparkles = (x, y, count, velocityBoost = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.7 + Math.random() * 2.8) * velocityBoost;
        sparkles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.85,
          size: 3.5 + Math.random() * 7.5,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.14,
          life: 0,
          maxLife: 34 + Math.random() * 28,
          alpha: 0.78 + Math.random() * 0.22,
          color: SPARKLE_PALETTE[Math.floor(Math.random() * SPARKLE_PALETTE.length)],
          star: Math.random() > 0.22,
        });
      }
      if (sparkles.length > 320) {
        sparkles.splice(0, sparkles.length - 320);
      }
    };

    // Initial full-screen wave burst across the headline
    for (let i = 0; i < 6; i++) {
      spawnSparkles(width * (0.18 + i * 0.13), height * 0.5, 8, 1.35);
    }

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

      trail.push({ x: px, y: py, life: 0, maxLife: 22 });
      if (trail.length > 26) trail.shift();

      const now = performance.now();
      if (now - lastSpawn > 14) {
        spawnSparkles(px, py, 3, 0.95);
        lastSpawn = now;
      }
    };

    const onPointerDown = (e) => {
      const px = e.clientX;
      const py = e.clientY;
      spawnSparkles(px, py, 24, 1.65);
      ripples.push({ x: px, y: py, r: 8, maxR: 150, alpha: 0.45 });
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = null;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.14;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.14;

      // Ambient rising vertical light streaks
      for (const s of streaks) {
        s.y -= s.speed;
        if (s.y + s.len < 0) {
          s.y = height + s.len;
        }
        const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.len);
        grad.addColorStop(0, 'rgba(37, 99, 235, 0)');
        grad.addColorStop(0.4, `rgba(37, 99, 235, ${s.alpha})`);
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x, s.y + s.len);
        ctx.stroke();
      }

      // Cursor atmospheric aura
      if (pointer.active) {
        const aura = ctx.createRadialGradient(
          pointer.smoothX,
          pointer.smoothY,
          0,
          pointer.smoothX,
          pointer.smoothY,
          240
        );
        aura.addColorStop(0, 'rgba(37, 99, 235, 0.12)');
        aura.addColorStop(0.45, 'rgba(14, 165, 233, 0.055)');
        aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, 240, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update ambient ascending nodes + draw constellation links near pointer
      const now = performance.now();
      for (let i = 0; i < ambientNodes.length; i++) {
        const n = ambientNodes[i];
        n.x += n.vx;
        n.y += n.vy;
        n.rot += n.vRot;

        if (n.y < -20) {
          n.y = height + 20;
          n.x = Math.random() * width;
        }
        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;

        let boost = 0;
        if (pointer.active) {
          const dx = pointer.smoothX - n.x;
          const dy = pointer.smoothY - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 190) {
            boost = 1 - dist / 190;
            // Subtle magnetic attraction toward cursor
            n.x += dx * 0.008 * boost;
            n.y += dy * 0.008 * boost;

            ctx.strokeStyle = `rgba(29, 78, 216, ${(boost * 0.24).toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.smoothX, pointer.smoothY);
            ctx.stroke();
          }
        }

        const twinkle = 0.65 + 0.35 * Math.sin(now * 0.003 + i);
        const a = Math.min(0.95, n.alpha * twinkle + boost * 0.55);
        ctx.fillStyle = `rgba(${n.color}, ${a.toFixed(3)})`;
        if (n.star) {
          drawFourPointStar(
            ctx,
            n.x,
            n.y,
            n.size * (1 + boost * 0.7),
            n.size * 0.34,
            n.rot
          );
        } else {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.size * 0.48 * (1 + boost * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Silky cursor ribbon
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life += 1;
        if (trail[i].life >= trail[i].maxLife) trail.splice(i, 1);
      }
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const fade = Math.max(0, 1 - curr.life / curr.maxLife);
          ctx.strokeStyle = `rgba(29, 78, 216, ${(fade * 0.34).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.7, fade * 3.8);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      // Click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += (r.maxR - r.r) * 0.1 + 1.4;
        r.alpha *= 0.92;
        if (r.alpha < 0.015 || r.r >= r.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(29, 78, 216, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Cursor sparkle particles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const p = sparkles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.965;
        p.vy = p.vy * 0.965 - 0.02;
        p.rot += p.vRot;
        p.life += 1;

        if (p.life >= p.maxLife) {
          sparkles.splice(i, 1);
          continue;
        }
        const t = p.life / p.maxLife;
        const opacity = Math.sin(Math.min(1, t) * Math.PI) * p.alpha;
        const s = p.size * (1 - t * 0.3);

        ctx.fillStyle = `rgba(${p.color}, ${opacity.toFixed(3)})`;
        if (p.star) {
          drawFourPointStar(ctx, p.x, p.y, s, s * 0.28, p.rot);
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
      initial={{ y: '0%', opacity: 1 }}
      animate={exiting ? { y: '-100%', opacity: 0.98 } : { y: '0%', opacity: 1 }}
      transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={() => {
        if (exiting) onComplete?.();
      }}
      className="fixed inset-0 z-50 flex h-screen w-screen flex-col justify-between overflow-hidden bg-[#f6f8fc] select-none"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 85% 65% at 15% 15%, rgba(255,255,255,0.98) 0%, transparent 62%), radial-gradient(ellipse 75% 60% at 85% 80%, rgba(37,99,235,0.08) 0%, transparent 65%), linear-gradient(135deg, #eef3fb 0%, #f9fbff 52%, #e9f0fb 100%)',
      }}
    >
      {/* Full-Viewport Ascending Architectural Monolith Bars (echoing the Upward mark at full room scale) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-end justify-center gap-[4vw] sm:gap-[3.5vw] px-[6vw] overflow-hidden"
      >
        <motion.div
          style={{ x: col1X }}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 0.95, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="w-[24vw] max-w-[320px] h-[44vh] rounded-t-[28px] border border-b-0 border-[rgba(37,99,235,0.16)] bg-gradient-to-t from-[rgba(37,99,235,0.08)] via-[rgba(96,165,250,0.05)] to-white/65 backdrop-blur-[2px]"
        />
        <motion.div
          style={{ x: col2X }}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 1.05, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="w-[24vw] max-w-[320px] h-[64vh] rounded-t-[28px] border border-b-0 border-[rgba(15,23,42,0.07)] bg-gradient-to-t from-[rgba(255,255,255,0.65)] via-[rgba(255,255,255,0.82)] to-white/90 shadow-[0_-20px_50px_-24px_rgba(15,23,42,0.12)]"
        />
        <motion.div
          style={{ x: col3X }}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 1.15, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="w-[24vw] max-w-[320px] h-[84vh] rounded-t-[28px] border border-b-0 border-[rgba(29,78,216,0.14)] bg-gradient-to-t from-[rgba(29,78,216,0.06)] via-white/75 to-white/95 shadow-[0_-24px_60px_-24px_rgba(29,78,216,0.16)]"
        />
      </div>

      {/* Subtle architectural dot backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.12) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Full-Viewport 60fps Sparkle & Constellation Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
      />

      {/* Top Auto-Advance Progress Line */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: AUTO_EXIT_DELAY_MS / 1000, ease: 'linear' }}
        style={{ transformOrigin: '0% 50%' }}
        className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#60a5fa] via-[#1d4ed8] to-[#0ea5e9] z-30"
      />

      {/* Top Chrome Bar: Brand Mark Left + Skip Right */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-12 pt-6 sm:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <BrandLogo size="sm" showTagline={false} />
        </motion.div>

        <motion.button
          type="button"
          onClick={triggerExit}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="group inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-md border border-[rgba(15,23,42,0.12)] px-4 py-2 text-xs font-semibold text-[#0b0f19] shadow-xs hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition-colors cursor-pointer"
        >
          <span>Skip</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-[3px]" />
        </motion.button>
      </header>

      {/* Center Stage: Full-Width Monumental Typography */}
      <main className="relative z-20 flex flex-1 flex-col items-center justify-center px-4 sm:px-10">
        <motion.div
          style={{ x: titleOffsetX, y: titleOffsetY }}
          className="w-full max-w-[1440px] flex flex-col items-center text-center"
        >
          {/* Full-screen masked letter-by-letter rise */}
          <h1
            className="font-display flex items-baseline justify-center overflow-hidden font-extrabold tracking-[-0.05em] leading-[0.88] text-[20vw] sm:text-[17vw] lg:text-[14.5vw] text-[#0b0f19] drop-shadow-[0_14px_32px_rgba(15,23,42,0.06)]"
            aria-label="Upward"
          >
            {TITLE_LETTERS.map((letter, idx) => (
              <motion.span
                key={`${letter}-${idx}`}
                aria-hidden="true"
                initial={{ y: '115%', opacity: 0, filter: 'blur(10px)' }}
                animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                transition={{
                  duration: 0.72,
                  delay: 0.25 + idx * 0.065,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="inline-block"
              >
                {letter}
              </motion.span>
            ))}
          </h1>

          {/* Full-width sweeping cobalt hairline */}
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.75, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '50% 50%' }}
            className="mt-5 sm:mt-7 w-[68vw] max-w-[680px] h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#1d4ed8] to-transparent"
          />
        </motion.div>
      </main>

      {/* Bottom Editorial Bar: Official Tagline Left + Enter Action Right */}
      <footer className="relative z-20 flex flex-col sm:flex-row items-center justify-between gap-4 px-6 sm:px-12 pb-7 sm:pb-9">
        <div className="overflow-hidden">
          <motion.p
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="text-xs sm:text-sm font-semibold tracking-[0.26em] uppercase text-[#334155]"
            style={{ fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Learning Management System
          </motion.p>
        </div>

        <motion.button
          type="button"
          onClick={triggerExit}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.15, ease: [0.22, 1, 0.36, 1] }}
          className="group relative overflow-hidden inline-flex items-center gap-2.5 rounded-full bg-[#0b0f19] px-7 py-3 text-xs sm:text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(29,78,216,0.5)] hover:bg-[#1d4ed8] transition-colors cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          />
          <span className="relative">Enter Platform</span>
          <ArrowRight className="relative w-4 h-4 transition-transform duration-200 group-hover:translate-x-[4px]" />
        </motion.button>
      </footer>
    </motion.div>
  );
}
