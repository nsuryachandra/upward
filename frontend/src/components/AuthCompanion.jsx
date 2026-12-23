import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import { TACTILE_SPRING, ARCHITECTURAL_EASE } from './MotionPrimitives';

/**
 * Expressive Porcelain & Obsidian Companion Character for Login / Register.
 * - Live cursor eye-tracking when idle, thoughtful tilt when typing email
 * - Natural periodic blinking
 * - Covers visor eyes with articulated hands on password entry
 * - Drops one hand and peeks mischievously when Show Password is toggled on
 * - Shakes gently on validation/auth error, cheers on success
 */
export default function AuthCompanion({
  mood = 'idle', // 'idle' | 'email' | 'password' | 'peek' | 'error' | 'success'
  typingProgress = 0,
}) {
  const reduced = Boolean(useReducedMotion());
  const [blinking, setBlinking] = useState(false);

  const ptrX = useMotionValue(0);
  const ptrY = useMotionValue(0);
  const eyeX = useSpring(ptrX, { stiffness: 230, damping: 24 });
  const eyeY = useSpring(ptrY, { stiffness: 230, damping: 24 });

  // Natural periodic blink every ~3.8s when eyes are uncovered
  useEffect(() => {
    if (reduced || mood === 'password' || mood === 'success') return undefined;
    const interval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 140);
    }, 3800);
    return () => clearInterval(interval);
  }, [mood, reduced]);

  useEffect(() => {
    if (reduced) return undefined;

    if (mood === 'email') {
      const lookX = Math.min(6, Math.max(-4, -1.5 + typingProgress * 0.35));
      ptrX.set(lookX);
      ptrY.set(4.5);
      return undefined;
    }
    if (mood === 'peek') {
      ptrX.set(4.5);
      ptrY.set(2);
      return undefined;
    }
    if (mood === 'password') {
      ptrX.set(0);
      ptrY.set(0);
      return undefined;
    }

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 10;
      const ny = (e.clientY / window.innerHeight - 0.5) * 7;
      ptrX.set(nx);
      ptrY.set(ny);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [mood, typingProgress, ptrX, ptrY, reduced]);

  const isCovering = mood === 'password';
  const isPeeking = mood === 'peek';
  const isError = mood === 'error';
  const isSuccess = mood === 'success';

  const headTilt =
    mood === 'email'
      ? Math.min(5.5, -2.5 + typingProgress * 0.28)
      : isPeeking
        ? 4.5
        : isError
          ? -4.5
          : 0;

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Ground contact shadow */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                scaleX: isSuccess ? 0.82 : [1, 0.93, 1],
                opacity: isSuccess ? 0.12 : [0.2, 0.14, 0.2],
              }
        }
        transition={
          isSuccess
            ? TACTILE_SPRING
            : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
        }
        className="w-40 h-5 rounded-full bg-[#0B0F19]/15 blur-md -mb-2 order-2"
      />

      <motion.div
        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 22, scale: 0.92 }}
        animate={
          isError && !reduced
            ? { opacity: 1, y: 0, scale: 1, x: [-8, 8, -5, 5, 0] }
            : isSuccess && !reduced
              ? { opacity: 1, y: -12, scale: 1.05, x: 0 }
              : { opacity: 1, y: 0, scale: 1, x: 0 }
        }
        whileHover={reduced ? undefined : { scale: 1.03 }}
        transition={isError ? { duration: 0.36 } : { duration: 0.6, ease: ARCHITECTURAL_EASE }}
        className="order-1 w-full max-w-[290px] sm:max-w-[330px]"
      >
        <motion.div
          animate={
            reduced || isError
              ? undefined
              : {
                  y: [0, -8, 0],
                  rotate: headTilt,
                }
          }
          transition={{
            y: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
            rotate: TACTILE_SPRING,
          }}
        >
          <svg
            viewBox="0 0 320 300"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-auto overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="comp-shell" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E4EBF8" />
              </linearGradient>
              <linearGradient id="comp-visor" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0B0F19" />
                <stop offset="100%" stopColor="#16223B" />
              </linearGradient>
              <linearGradient id="comp-cobalt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
              <filter id="comp-shadow" x="-15%" y="-10%" width="130%" height="135%">
                <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#0B0F19" floodOpacity="0.14" />
              </filter>
            </defs>

            {/* Slowly rotating orbital calibration ring + cobalt node */}
            <motion.g
              animate={reduced ? undefined : { rotate: 360 }}
              transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '160px 154px' }}
            >
              <circle
                cx="160"
                cy="154"
                r="122"
                stroke="rgba(37, 99, 235, 0.16)"
                strokeWidth="1.2"
                strokeDasharray="6 8"
              />
              <circle cx="282" cy="154" r="4" fill="#3B82F6" />
              <circle cx="38" cy="154" r="3" fill="#0B0F19" fillOpacity="0.35" />
            </motion.g>

            {/* Top Ascending Upward Crest Fins */}
            <g>
              <rect x="142" y="28" width="10" height="24" rx="5" fill="#60A5FA" />
              <rect x="155" y="18" width="10" height="34" rx="5" fill="#2563EB" />
              <rect x="168" y="8" width="10" height="44" rx="5" fill="#0B0F19" />
            </g>

            {/* Body + Head Shell */}
            <g filter="url(#comp-shadow)">
              <rect
                x="92"
                y="206"
                width="136"
                height="68"
                rx="32"
                fill="url(#comp-shell)"
                stroke="rgba(15,23,42,0.08)"
                strokeWidth="1.5"
              />
              <rect x="134" y="232" width="52" height="12" rx="6" fill="url(#comp-cobalt)" />
              <circle
                cx="160"
                cy="238"
                r="2.8"
                fill={isError ? '#FCA5A5' : isSuccess ? '#6EE7B7' : '#FFFFFF'}
              />

              {/* Head Capsule */}
              <rect
                x="62"
                y="48"
                width="196"
                height="168"
                rx="58"
                fill="url(#comp-shell)"
                stroke="rgba(15,23,42,0.09)"
                strokeWidth="1.5"
              />
              {/* Audio Cushions */}
              <rect x="46" y="110" width="18" height="46" rx="9" fill="url(#comp-cobalt)" />
              <rect x="256" y="110" width="18" height="46" rx="9" fill="url(#comp-cobalt)" />

              {/* Obsidian Visor Screen */}
              <rect x="82" y="74" width="156" height="112" rx="38" fill="url(#comp-visor)" />
              <path
                d="M 110 83 H 210"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>

            {/* Expressive Eyes & Mouth */}
            <g>
              <circle cx="104" cy="150" r="6" fill="#3B82F6" fillOpacity="0.26" />
              <circle cx="216" cy="150" r="6" fill="#3B82F6" fillOpacity="0.26" />

              {isSuccess ? (
                <>
                  <path
                    d="M 112 130 Q 124 116 136 130"
                    stroke="#60A5FA"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M 184 130 Q 196 116 208 130"
                    stroke="#60A5FA"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M 145 154 Q 160 168 175 154"
                    stroke="#34D399"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              ) : (
                <>
                  {/* Left Eye (blinks naturally) */}
                  <motion.g
                    style={reduced ? undefined : { x: eyeX, y: eyeY, transformOrigin: '124px 126px' }}
                    animate={{ scaleY: blinking ? 0.08 : 1 }}
                    transition={{ duration: 0.09 }}
                  >
                    <ellipse
                      cx="124"
                      cy="126"
                      rx="14"
                      ry={isError ? 10 : 16}
                      fill="#FFFFFF"
                    />
                    <circle cx="125" cy="126" r="7.5" fill="#1D4ED8" />
                    <circle cx="128" cy="122" r="2.8" fill="#FFFFFF" />
                  </motion.g>

                  {/* Right Eye */}
                  <motion.g
                    style={reduced ? undefined : { x: eyeX, y: eyeY, transformOrigin: '196px 126px' }}
                    animate={{ scaleY: blinking ? 0.08 : 1 }}
                    transition={{ duration: 0.09 }}
                  >
                    <ellipse
                      cx="196"
                      cy="126"
                      rx="14"
                      ry={isError ? 10 : 16}
                      fill="#FFFFFF"
                    />
                    <circle cx="197" cy="126" r="7.5" fill="#1D4ED8" />
                    <circle cx="200" cy="122" r="2.8" fill="#FFFFFF" />
                  </motion.g>

                  <path
                    d={
                      isError
                        ? 'M 148 160 Q 160 151 172 160'
                        : isPeeking
                          ? 'M 150 156 Q 162 164 172 154'
                          : 'M 148 154 Q 160 163 172 154'
                    }
                    stroke={isError ? '#F87171' : '#60A5FA'}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              )}
            </g>

            {/* Left Hand */}
            <motion.g
              initial={false}
              animate={
                isCovering
                  ? { x: 24, y: -98, rotate: 14 }
                  : isPeeking
                    ? { x: 16, y: -54, rotate: 6 }
                    : { x: 0, y: 0, rotate: 0 }
              }
              transition={TACTILE_SPRING}
              style={{ transformOrigin: '96px 228px' }}
            >
              <rect
                x="68"
                y="206"
                width="48"
                height="36"
                rx="18"
                fill="url(#comp-shell)"
                stroke="#2563EB"
                strokeOpacity="0.38"
                strokeWidth="2"
              />
              <line x1="82" y1="216" x2="82" y2="230" stroke="rgba(15,23,42,0.16)" strokeWidth="2" strokeLinecap="round" />
              <line x1="94" y1="214" x2="94" y2="232" stroke="rgba(15,23,42,0.16)" strokeWidth="2" strokeLinecap="round" />
            </motion.g>

            {/* Right Hand */}
            <motion.g
              initial={false}
              animate={
                isCovering || isPeeking
                  ? { x: -24, y: -98, rotate: -14 }
                  : { x: 0, y: 0, rotate: 0 }
              }
              transition={TACTILE_SPRING}
              style={{ transformOrigin: '224px 228px' }}
            >
              <rect
                x="204"
                y="206"
                width="48"
                height="36"
                rx="18"
                fill="url(#comp-shell)"
                stroke="#2563EB"
                strokeOpacity="0.38"
                strokeWidth="2"
              />
              <line x1="226" y1="214" x2="226" y2="232" stroke="rgba(15,23,42,0.16)" strokeWidth="2" strokeLinecap="round" />
              <line x1="238" y1="216" x2="238" y2="230" stroke="rgba(15,23,42,0.16)" strokeWidth="2" strokeLinecap="round" />
            </motion.g>
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}
