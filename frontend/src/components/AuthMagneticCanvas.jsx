import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Full-viewport 60fps Liquid Wave & Fluid Physics Canvas synced to Upward's palette.
 * Renders multi-layer harmonic ribbon waves with real spring-damped fluid velocity ripples,
 * click shockwaves, and a subtle magnetic constellation overlay.
 */
export default function AuthMagneticCanvas() {
  const canvasRef = useRef(null);
  const reducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let dots = [];
    let rafId = null;

    // 4 atmospheric layered waves using Upward royal blue & slate-blue tokens
    const WAVE_SEGMENTS = 76;
    const waveConfigs = [
      {
        yRatio: 0.57,
        amp: 20,
        freq: 2.3,
        speed: 0.42,
        phase: 0.0,
        fill: 'rgba(37, 99, 235, 0.045)',
        crest: 'rgba(37, 99, 235, 0.13)',
      },
      {
        yRatio: 0.66,
        amp: 24,
        freq: 1.85,
        speed: -0.34,
        phase: 1.7,
        fill: 'rgba(2, 132, 199, 0.055)',
        crest: 'rgba(2, 132, 199, 0.14)',
      },
      {
        yRatio: 0.75,
        amp: 18,
        freq: 2.7,
        speed: 0.5,
        phase: 3.1,
        fill: 'rgba(29, 78, 216, 0.065)',
        crest: 'rgba(29, 78, 216, 0.16)',
      },
      {
        yRatio: 0.84,
        amp: 15,
        freq: 2.1,
        speed: -0.28,
        phase: 4.5,
        fill: 'rgba(100, 116, 139, 0.07)',
        crest: 'rgba(37, 99, 235, 0.12)',
      },
    ].map((cfg) => ({
      ...cfg,
      disp: new Float32Array(WAVE_SEGMENTS + 1),
      vel: new Float32Array(WAVE_SEGMENTS + 1),
    }));

    const shockwaves = [];

    const pointer = {
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      vx: 0,
      vy: 0,
      smoothX: -9999,
      smoothY: -9999,
      active: false,
      presence: 0,
    };

    const DOT_SPACING = 34;
    const DOT_RADIUS = 175;
    const LINK_DISTANCE = 54;

    const buildScene = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const cols = Math.ceil(width / DOT_SPACING) + 1;
      const rows = Math.ceil(height / DOT_SPACING) + 1;
      const offsetX = (width - (cols - 1) * DOT_SPACING) / 2;
      const offsetY = (height - (rows - 1) * DOT_SPACING) / 2;

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const bx = offsetX + c * DOT_SPACING;
          const by = offsetY + r * DOT_SPACING;
          dots.push({ bx, by, x: bx, y: by, vx: 0, vy: 0 });
        }
      }
    };

    const drawWaves = (timeSec, animatePhysics) => {
      const segW = width / WAVE_SEGMENTS;

      for (let w = 0; w < waveConfigs.length; w += 1) {
        const wave = waveConfigs[w];
        const baseY = height * wave.yRatio;

        if (animatePhysics) {
          // Spring + neighbor tension propagation for silky liquid physics
          for (let i = 0; i <= WAVE_SEGMENTS; i += 1) {
            const left = i > 0 ? wave.disp[i - 1] : wave.disp[i];
            const right = i < WAVE_SEGMENTS ? wave.disp[i + 1] : wave.disp[i];
            const neighborPull = (left + right - 2 * wave.disp[i]) * 0.14;
            const springForce = -wave.disp[i] * 0.045 + neighborPull;
            wave.vel[i] = (wave.vel[i] + springForce) * 0.91;
          }
          for (let i = 0; i <= WAVE_SEGMENTS; i += 1) {
            wave.disp[i] += wave.vel[i];
          }
        }

        const pts = new Array(WAVE_SEGMENTS + 1);
        for (let i = 0; i <= WAVE_SEGMENTS; i += 1) {
          const x = i * segW;
          const nx = i / WAVE_SEGMENTS;
          const primary = Math.sin(nx * Math.PI * wave.freq + timeSec * wave.speed + wave.phase) * wave.amp;
          const secondary =
            Math.cos(nx * Math.PI * (wave.freq * 1.7) - timeSec * (wave.speed * 0.8) + w) *
            (wave.amp * 0.35);

          // Gentle gravitational swell toward pointer proximity
          let gravity = 0;
          if (animatePhysics && pointer.presence > 0.01 && pointer.smoothX > -5000) {
            const dx = x - pointer.smoothX;
            const dy = baseY - pointer.smoothY;
            const distSq = dx * dx + dy * dy;
            if (distSq < 280 * 280) {
              const factor = 1 - Math.sqrt(distSq) / 280;
              gravity = (dy >= 0 ? 1 : -1) * factor * factor * 14 * pointer.presence;
            }
          }

          pts[i] = { x, y: baseY + primary + secondary + wave.disp[i] + gravity };
        }

        // Fill translucent liquid ribbon down to bottom edge
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 0; i < WAVE_SEGMENTS; i += 1) {
          const xc = (pts[i].x + pts[i + 1].x) * 0.5;
          const yc = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        ctx.lineTo(width, pts[WAVE_SEGMENTS].y);
        ctx.lineTo(width, height + 20);
        ctx.lineTo(0, height + 20);
        ctx.closePath();
        ctx.fillStyle = wave.fill;
        ctx.fill();

        // Crisp translucent crest line along the top edge of the wave
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 0; i < WAVE_SEGMENTS; i += 1) {
          const xc = (pts[i].x + pts[i + 1].x) * 0.5;
          const yc = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        ctx.lineTo(width, pts[WAVE_SEGMENTS].y);
        ctx.strokeStyle = wave.crest;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }
    };

    const drawDotsAndShockwaves = (animatePhysics) => {
      if (animatePhysics && pointer.presence > 0.01 && pointer.smoothX > -5000) {
        const halo = ctx.createRadialGradient(
          pointer.smoothX,
          pointer.smoothY,
          0,
          pointer.smoothX,
          pointer.smoothY,
          DOT_RADIUS * 1.15
        );
        halo.addColorStop(0, `rgba(37, 99, 235, ${(0.055 * pointer.presence).toFixed(4)})`);
        halo.addColorStop(0.5, `rgba(2, 132, 199, ${(0.02 * pointer.presence).toFixed(4)})`);
        halo.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, DOT_RADIUS * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      const activeNear = [];
      const radiusSq = DOT_RADIUS * DOT_RADIUS;

      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        let targetX = d.bx;
        let targetY = d.by;
        let closeness = 0;

        if (animatePhysics && pointer.presence > 0.01 && pointer.smoothX > -5000) {
          const dx = pointer.smoothX - d.bx;
          const dy = pointer.smoothY - d.by;
          const distSq = dx * dx + dy * dy;

          if (distSq < radiusSq && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            closeness = (1 - dist / DOT_RADIUS) * pointer.presence;
            const pull = closeness * closeness * 10;
            targetX = d.bx + (dx / dist) * pull;
            targetY = d.by + (dy / dist) * pull;

            if (closeness > 0.24) {
              activeNear.push({ d, closeness });
            }
          }
        }

        if (animatePhysics) {
          d.vx = (d.vx + (targetX - d.x) * 0.11) * 0.78;
          d.vy = (d.vy + (targetY - d.y) * 0.11) * 0.78;
          d.x += d.vx;
          d.y += d.vy;
        }

        // Soften outer and top-right edge dots so focal attention locks on the center form
        const nx = width > 0 ? d.bx / width : 0.5;
        const ny = height > 0 ? d.by / height : 0.5;
        const topRightFade = 1 - Math.max(0, (nx - 0.52) / 0.48) * Math.max(0, (0.55 - ny) / 0.55) * 0.72;
        const centerDist = Math.hypot(nx - 0.5, ny - 0.5);
        const edgeVignette = Math.max(0.32, 1 - Math.max(0, centerDist - 0.35) * 0.95);
        const dotWeight = topRightFade * edgeVignette;

        const radius = 0.95 + closeness * 1.15;
        if (closeness > 0.02) {
          const r = Math.round(100 - closeness * 71);
          const g = Math.round(116 - closeness * 38);
          const b = Math.round(139 + closeness * 77);
          const alpha = (0.15 + closeness * 0.45) * dotWeight;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(100, 116, 139, ${(0.15 * dotWeight).toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animatePhysics) {
        const linkSq = LINK_DISTANCE * LINK_DISTANCE;
        for (let i = 0; i < activeNear.length; i += 1) {
          const a = activeNear[i];
          for (let j = i + 1; j < activeNear.length; j += 1) {
            const b = activeNear[j];
            const dx = a.d.x - b.d.x;
            const dy = a.d.y - b.d.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < linkSq) {
              const distFactor = 1 - Math.sqrt(distSq) / LINK_DISTANCE;
              const lineAlpha = Math.min(a.closeness, b.closeness) * distFactor * 0.22;
              if (lineAlpha > 0.008) {
                ctx.strokeStyle = `rgba(37, 99, 235, ${lineAlpha.toFixed(3)})`;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(a.d.x, a.d.y);
                ctx.lineTo(b.d.x, b.d.y);
                ctx.stroke();
              }
            }
          }
        }

        // Expanding click shockwave liquid rings
        for (let s = shockwaves.length - 1; s >= 0; s -= 1) {
          const sw = shockwaves[s];
          sw.radius += sw.speed;
          sw.speed *= 0.985;
          sw.alpha *= 0.955;

          if (sw.alpha < 0.01) {
            shockwaves.splice(s, 1);
            continue;
          }

          ctx.strokeStyle = `rgba(37, 99, 235, ${sw.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();

          if (sw.radius > 28) {
            ctx.strokeStyle = `rgba(2, 132, 199, ${(sw.alpha * 0.55).toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius * 0.68, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    };

    const startTime = performance.now();

    const renderFrame = (now) => {
      const timeSec = (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      pointer.presence += ((pointer.active ? 1 : 0) - pointer.presence) * 0.12;
      if (pointer.active) {
        if (pointer.smoothX < -5000) {
          pointer.smoothX = pointer.x;
          pointer.smoothY = pointer.y;
        } else {
          pointer.smoothX += (pointer.x - pointer.smoothX) * 0.25;
          pointer.smoothY += (pointer.y - pointer.smoothY) * 0.25;
        }
      }

      drawWaves(timeSec, true);
      drawDotsAndShockwaves(true);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const injectFluidRipple = (cx, cy, impulseStrength) => {
      const segW = width / WAVE_SEGMENTS;
      for (let w = 0; w < waveConfigs.length; w += 1) {
        const wave = waveConfigs[w];
        const baseY = height * wave.yRatio;
        const dy = Math.abs(cy - baseY);
        const yFactor = Math.exp(-(dy * dy) / (2 * 220 * 220));
        if (yFactor < 0.04) continue;

        for (let i = 0; i <= WAVE_SEGMENTS; i += 1) {
          const dx = i * segW - cx;
          const xFactor = Math.exp(-(dx * dx) / (2 * 95 * 95));
          if (xFactor > 0.04) {
            wave.vel[i] += impulseStrength * xFactor * yFactor * (0.7 + w * 0.15);
          }
        }
      }
    };

    const handlePointerMove = (e) => {
      if (pointer.prevX > -5000) {
        pointer.vx = e.clientX - pointer.prevX;
        pointer.vy = e.clientY - pointer.prevY;
      }
      pointer.prevX = e.clientX;
      pointer.prevY = e.clientY;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      const clampedVy = Math.max(-14, Math.min(14, pointer.vy * 0.32));
      const speedImpulse = Math.min(3.5, Math.hypot(pointer.vx, pointer.vy) * 0.06);
      if (Math.abs(clampedVy) > 0.15 || speedImpulse > 0.4) {
        injectFluidRipple(e.clientX, e.clientY, clampedVy + speedImpulse * 0.4);
      }
    };

    const handlePointerDown = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      // Only emit shockwaves for clicks on open background outside interactive controls
      const target = e.target;
      const isInteractive =
        target &&
        typeof target.closest === 'function' &&
        target.closest('button, a, input, label, form, [role="tablist"]');

      if (!isInteractive) {
        shockwaves.push({
          x: e.clientX,
          y: e.clientY,
          radius: 8,
          speed: 5.5,
          alpha: 0.34,
        });
        injectFluidRipple(e.clientX, e.clientY, 5.2);
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    buildScene();
    window.addEventListener('resize', buildScene);

    if (reducedMotion) {
      ctx.clearRect(0, 0, width, height);
      drawWaves(0, false);
      drawDotsAndShockwaves(false);
      return () => window.removeEventListener('resize', buildScene);
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener('resize', buildScene);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('mouseleave', handlePointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
