/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: LUXURY_EASE، ScrollProgressHairline، ArchitecturalReveal، StaggerGrid، StaggerItem، AnimatedMetricValue، Hero3DEmblemStage
 */
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useMotionPreference } from '../../hooks/useMotionPreference';
import { ItsuMark } from './ItsuBrand';

/** Luxury architectural settling curve — calm, weighted, zero bounce */
export const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Ultra-thin 2px scroll depth hairline pinned along the bottom edge of the top header.
 */
export function ScrollProgressHairline() {
  const { isLiteMode } = useMotionPreference();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (isLiteMode) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '100% 50%' }}
      className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-l from-[#0284C7] via-[#0EA5E9] to-[#10B981]"
    />
  );
}

/**
 * Calm scroll-triggered entrance using compositor-only opacity + tiny Y settle.
 * Immediately renders statically when light motion mode is active.
 */
export function ArchitecturalReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const { isLiteMode } = useMotionPreference();

  if (isLiteMode) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.45, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const STAGGER_CONTAINER_VARIANTS = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.02,
    },
  },
};

const STAGGER_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: LUXURY_EASE },
  },
};

/**
 * Scroll-triggered stagger container for card grids and lists.
 * Collapses cleanly to a static div when light motion mode is active.
 */
export function StaggerGrid({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const { isLiteMode } = useMotionPreference();

  if (isLiteMode) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={STAGGER_CONTAINER_VARIANTS}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.06 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Individual staggered child inside a StaggerGrid.
 */
export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const { isLiteMode } = useMotionPreference();

  if (isLiteMode) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={STAGGER_ITEM_VARIANTS} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Smooth ease-out tabular counter that animates once when entering view.
 */
export function AnimatedMetricValue({
  value,
  suffix = '',
  className = '',
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const { isLiteMode } = useMotionPreference();
  const [display, setDisplay] = useState(value);
  const startedRef = useRef(false);
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (isLiteMode || !Number.isFinite(value)) {
      setDisplay(value);
      return;
    }
    const el = spanRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setDisplay(value);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || startedRef.current) return;
        startedRef.current = true;
        const duration = 680;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setDisplay(Math.round(value * eased));
          if (t < 1) {
            window.requestAnimationFrame(tick);
          } else {
            setDisplay(value);
          }
        };
        window.requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, isLiteMode]);

  return (
    <span ref={spanRef} className={`font-mono-tabular ${className}`}>
      {display}
      {suffix}
    </span>
  );
}

/**
 * Architectural GPU-composited 3D layered hexagonal crest centerpiece for Hero.
 * Zero WebGL overhead, crisp at Retina DPI, degrades gracefully on slow devices.
 */
export function Hero3DEmblemStage({ brandCode = 'ITSU' }: { brandCode?: string }) {
  const { isLiteMode } = useMotionPreference();
  const containerRef = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-14, 14]), {
    stiffness: 150,
    damping: 22,
  });
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [12, -12]), {
    stiffness: 150,
    damping: 22,
  });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (isLiteMode || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-hidden="true"
      className="hidden lg:flex items-center justify-center relative select-none"
      style={{ perspective: '1000px' }}
    >
      <motion.div
        style={
          isLiteMode
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        animate={
          isLiteMode
            ? undefined
            : {
                y: [0, -7, 0],
              }
        }
        transition={
          isLiteMode
            ? undefined
            : {
                duration: 6.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="relative w-52 h-52 flex items-center justify-center"
      >
        {/* Outer architectural wireframe ring */}
        <svg
          viewBox="0 0 220 220"
          className="absolute inset-0 w-full h-full opacity-35"
          style={{ transform: 'translateZ(-24px)' }}
        >
          <polygon
            points="110,8 198,59 198,161 110,212 22,161 22,59"
            fill="none"
            stroke="url(#itsu-hero-hex-outer)"
            strokeWidth="1.2"
            strokeDasharray="6 4"
          />
          <defs>
            <linearGradient id="itsu-hero-hex-outer" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>
        </svg>

        {/* Mid glass depth prism plate */}
        <div
          className="absolute w-36 h-36 rounded-3xl border border-white/20 bg-gradient-to-br from-[#0EA5E9]/18 via-[#0F2744]/55 to-[#10B981]/18 backdrop-blur-md shadow-[0_18px_48px_rgba(2,132,199,0.28)]"
          style={{ transform: 'rotate(45deg) translateZ(4px)' }}
        />

        {/* Front floating sovereign emblem plate */}
        <div
          className="relative w-32 h-32 rounded-2xl border border-white/30 bg-gradient-to-br from-[#0D213A]/90 via-[#0B192E]/95 to-[#0B2D2B]/90 shadow-[0_20px_40px_rgba(0,0,0,0.42)] flex flex-col items-center justify-center gap-2"
          style={{ transform: 'translateZ(34px)' }}
        >
          <ItsuMark appearance="mono-light" size={48} useExplicitHex />
          <span className="font-mono-tabular text-[11px] font-bold tracking-[0.24em] text-[#BAE6FD]">
            {brandCode}
          </span>
        </div>

        {/* Specular highlight corner pip */}
        <div
          className="absolute top-7 right-7 w-14 h-14 rounded-full bg-[#38BDF8]/20 blur-xl pointer-events-none"
          style={{ transform: 'translateZ(18px)' }}
        />
        <div
          className="absolute bottom-7 left-7 w-14 h-14 rounded-full bg-[#10B981]/20 blur-xl pointer-events-none"
          style={{ transform: 'translateZ(18px)' }}
        />
      </motion.div>
    </div>
  );
}
