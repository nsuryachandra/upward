import { useEffect, useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from 'framer-motion';

export const ARCHITECTURAL_EASE = [0.22, 1, 0.36, 1];
export const TACTILE_SPRING = { type: 'spring', stiffness: 420, damping: 28, mass: 0.78 };
export const GENTLE_SPRING = { type: 'spring', stiffness: 280, damping: 26, mass: 0.9 };

/**
 * Smoothly interpolates KPI readouts over ~500ms using cubic ease-out,
 * respecting prefers-reduced-motion.
 */
export function AnimatedNumber({ value = 0, suffix = '', prefix = '', decimals = 0 }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplay(target);
      prevRef.current = target;
      return undefined;
    }

    const startVal = prevRef.current === target ? 0 : prevRef.current;
    const duration = 500;
    let startTime = null;
    let frameId = null;

    const tick = (now) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = startVal + (target - startVal) * eased;
      setDisplay(current);

      if (p < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [target]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display);
  return (
    <span className="font-mono-num">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Top reading/scroll progress hairline indicator.
 */
export function TopScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  return (
    <motion.div
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#C24924] via-[#E26D47] to-[#F59E0B] z-50 pointer-events-none"
    />
  );
}

/**
 * Editorial masked-overflow headline reveal.
 */
export function MaskedReveal({ children, delay = 0, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={reduced ? { opacity: 0 } : { y: '108%', opacity: 0.25 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: reduced ? 0.15 : 0.52, delay, ease: ARCHITECTURAL_EASE }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Staggered container & item with crisp GPU-composited entrance.
 */
export function StaggerGroup({ children, className = '', delayChildren = 0.02, stagger = 0.042 }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: reduced ? 0 : delayChildren,
            staggerChildren: reduced ? 0 : stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: reduced ? 0.15 : 0.38, ease: ARCHITECTURAL_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-triggered subtle reveal for lower page sections (pure GPU transform).
 */
export function ScrollReveal({ children, className = '', delay = 0 }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.992 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08, margin: '-20px' }}
      transition={{ duration: reduced ? 0.15 : 0.44, delay, ease: ARCHITECTURAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Tactile spring card interaction for clickable tiles & cards.
 */
export function TactileWrapper({ children, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -4, scale: 1.01 }}
      whileTap={reduced ? undefined : { scale: 0.985, y: 0 }}
      transition={TACTILE_SPRING}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Cursor-responsive subtle 3D perspective showcase for centerpiece hero cards.
 */
export function PerspectiveTiltShowcase({ children, className = '' }) {
  const reduced = useReducedMotion();
  const cardRef = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4.5, -4.5]), {
    stiffness: 220,
    damping: 24,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-5.5, 5.5]), {
    stiffness: 220,
    damping: 24,
  });

  const handleMouseMove = (e) => {
    if (reduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mx.set(px);
    my.set(py);
  };

  const handleMouseLeave = () => {
    mx.set(0);
    my.set(0);
  };

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div style={{ perspective: 1400 }} className={className}>
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Smooth animated height/opacity drawer for inline create/edit forms.
 */
export function SmoothCollapse({ open, children }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0, y: -6 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -6 }}
          transition={{ duration: 0.28, ease: ARCHITECTURAL_EASE }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
