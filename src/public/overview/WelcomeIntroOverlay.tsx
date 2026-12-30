/**
 * بوابة الطلبة العامة · الصفحة الرئيسية والترحيب
 * أبرز الصادرات: WelcomeIntroPhase، WelcomeIntroOverlay
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ItsuMark } from '../../core/ui/ItsuBrand';
import {
  WELCOME_INTRO_DOCK_MS,
  WELCOME_INTRO_MORPH_MS,
  WELCOME_INTRO_SETTLE_MS,
  WELCOME_INTRO_SHOWCASE_MS,
  WELCOME_INTRO_SKIP_EXIT_MS,
  computeBrandDockTransform,
  markWelcomeIntroSeen,
} from '../../utils/portal/welcomeIntro';

export type WelcomeIntroPhase = 'showcase' | 'morph' | 'dock' | 'settle' | 'skipping';

interface WelcomeIntroOverlayProps {
  brandName?: string;
  brandCode?: string;
  isHeaderLightText?: boolean;
  onFinish: () => void;
}

/**
 * Minimalist Apple-"Hello"-inspired stroke-draw welcome overlay (~5.7s calm pace):
 * 1. Showcase: pure white canvas with a single soft breathing halo; the official ITSU
 *    hexagon and emerald chevron sketch in like a fountain pen before filling smoothly.
 *    Beneath it, the Arabic union title reveals cleanly from right to left, followed by
 *    a delicate hairline and welcoming phrase with comfortable reading time.
 * 2. Morph: Arabic copy fades gently upward while the crisp "ITSU" acronym slides out
 *    beside the mark at exact TopBar proportions.
 * 3. Dock: the white veil dissolves as [Mark + ITSU] glides flat to the TopBar logo.
 * 4. Settle: seamless pixel-matched handoff to the live TopBar brand.
 */
export function WelcomeIntroOverlay({
  brandName,
  brandCode = 'ITSU',
  isHeaderLightText = false,
  onFinish,
}: WelcomeIntroOverlayProps) {
  const [phase, setPhase] = useState<WelcomeIntroPhase>('showcase');
  const skippedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const flyCarrierRef = useRef<HTMLDivElement>(null);
  const flyMarkRef = useRef<HTMLDivElement>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const skipIntro = useCallback(() => {
    if (skippedRef.current) return;
    skippedRef.current = true;
    markWelcomeIntroSeen();
    clearTimer();
    setPhase('skipping');
  }, [clearTimer]);

  useEffect(() => {
    markWelcomeIntroSeen();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        skipIntro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimer();
    };
  }, [clearTimer, skipIntro]);

  useEffect(() => {
    clearTimer();

    if (phase === 'skipping') {
      timerRef.current = window.setTimeout(() => onFinish(), WELCOME_INTRO_SKIP_EXIT_MS);
    } else if (phase === 'showcase') {
      timerRef.current = window.setTimeout(() => setPhase('morph'), WELCOME_INTRO_SHOWCASE_MS);
    } else if (phase === 'morph') {
      timerRef.current = window.setTimeout(() => setPhase('dock'), WELCOME_INTRO_MORPH_MS);
    } else if (phase === 'dock') {
      timerRef.current = window.setTimeout(() => setPhase('settle'), WELCOME_INTRO_DOCK_MS);
    } else if (phase === 'settle') {
      timerRef.current = window.setTimeout(() => onFinish(), WELCOME_INTRO_SETTLE_MS);
    }

    return clearTimer;
  }, [phase, clearTimer, onFinish]);

  // Measure the real top-right TopBar logo mark immediately before gliding to it
  useLayoutEffect(() => {
    if (phase !== 'dock') return;
    const carrier = flyCarrierRef.current;
    const flyMark = flyMarkRef.current;
    if (!carrier || !flyMark || typeof document === 'undefined') return;

    const targetMarkEl = document.querySelector('[data-intro-target="brand-mark"]');
    const carrierRect = carrier.getBoundingClientRect();
    const markRect = flyMark.getBoundingClientRect();

    const originX = markRect.left + markRect.width / 2 - carrierRect.left;
    const originY = markRect.top + markRect.height / 2 - carrierRect.top;
    carrier.style.transformOrigin = `${originX}px ${originY}px`;

    const fallbackTarget = {
      left: window.innerWidth - 44,
      top: 17,
      width: 28,
      height: 28,
    };

    const rawTargetRect = targetMarkEl?.getBoundingClientRect();
    const targetRect =
      rawTargetRect && rawTargetRect.width > 0 && rawTargetRect.height > 0
        ? rawTargetRect
        : fallbackTarget;

    const { dx, dy, scale } = computeBrandDockTransform(markRect, targetRect);

    carrier.style.setProperty('--itsu-dock-x', `${dx}px`);
    carrier.style.setProperty('--itsu-dock-y', `${dy}px`);
    carrier.style.setProperty('--itsu-dock-scale', `${scale}`);
  }, [phase]);

  const resolvedTitle =
    brandName && brandName.trim() && brandName.trim() !== 'اتحاد الطلبة'
      ? brandName.trim()
      : 'اتحاد طلبة كلية تقنية المعلومات';

  const isBlocking = phase === 'showcase' || phase === 'morph';

  return (
    <div
      role={isBlocking ? 'dialog' : undefined}
      aria-modal={isBlocking ? 'true' : undefined}
      aria-label="الواجهة الترحيبية لاتحاد طلبة كلية تقنية المعلومات"
      data-testid="welcome-intro-overlay"
      data-phase={phase}
      dir="rtl"
      className={`itsu-keep-light fixed inset-0 z-[120] select-none overflow-hidden ${
        isBlocking ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Layer 1: Clean white veil with quiet edge tint */}
      <div
        data-testid="welcome-intro-veil"
        data-phase={phase}
        className="itsu-welcome-veil absolute inset-0 overflow-hidden"
      >
        <div className="pointer-events-auto absolute top-5 left-5 sm:top-7 sm:left-8 z-20">
          <button
            type="button"
            onClick={skipIntro}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-slate-200/80 bg-white/90 px-4 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
          >
            تخطي
          </button>
        </div>
      </div>

      {/* Layer 2: Right-to-left Arabic title reveal, hairline, and greeting */}
      <div
        data-phase={phase}
        className="itsu-welcome-copy-block pointer-events-none fixed inset-x-0 top-1/2 z-[122] mt-[4.5rem] flex flex-col items-center px-6 text-center sm:mt-[5.25rem]"
      >
        <h2 className="itsu-welcome-title-draw font-display text-2xl font-extrabold leading-tight tracking-tight text-[#0F172A] sm:text-3xl">
          {resolvedTitle}
        </h2>

        <div
          aria-hidden="true"
          className="itsu-welcome-hairline my-3.5 h-[2px] w-14 rounded-full"
        />

        <p className="itsu-welcome-greeting-rise text-sm font-medium text-slate-500 sm:text-base">
          أهلاً بكم في البوابة الرسمية
        </p>
      </div>

      {/* Layer 3: Centered stroke-draw mark that fills cleanly and glides flat to Top-Right */}
      <div className="pointer-events-none fixed inset-0 z-[125] flex items-center justify-center pb-24 sm:pb-28">
        <div
          ref={flyCarrierRef}
          data-testid="welcome-fly-carrier"
          data-phase={phase}
          className="itsu-welcome-fly-stage inline-flex items-center justify-center"
        >
          {/* Exact-width emblem stage matching TopBar mark ratio directly:
              Mobile: 70px mark + 20px gap + 35px ITSU (scale 0.4 -> 28px / 8px / 14px)
              Desktop: 84px mark + 24px gap + 42px ITSU (scale 0.333 -> 28px / 8px / 14px) */}
          <div
            data-phase={phase}
            className="relative flex h-[70px] w-[70px] shrink-0 items-center justify-center sm:h-[84px] sm:w-[84px]"
          >
            {/* Single gentle ambient halo behind the drawn mark */}
            <span
              aria-hidden="true"
              data-phase={phase}
              className="itsu-welcome-ambient-halo pointer-events-none absolute -inset-[54px] rounded-full sm:-inset-[68px]"
            />

            {/* Pen-drawn SVG outline matching exact ItsuMark 64×64 geometry */}
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              fill="none"
              data-phase={phase}
              className="itsu-welcome-sketch pointer-events-none absolute inset-0 z-20 h-full w-full"
            >
              <polygon
                points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
                pathLength={100}
                stroke="#0F172A"
                strokeWidth="4.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                className="itsu-draw-hex"
              />
              <g
                stroke="#0284C7"
                strokeWidth="1.6"
                strokeLinecap="round"
                className="itsu-draw-circuit"
              >
                <line x1="32" y1="15.5" x2="20" y2="24.5" pathLength={100} />
                <line x1="32" y1="15.5" x2="44" y2="24.5" pathLength={100} />
                <line x1="20" y1="24.5" x2="32" y2="46.8" pathLength={100} />
                <line x1="44" y1="24.5" x2="32" y2="46.8" pathLength={100} />
              </g>
              <path
                d="M11 43.6 L32 26.2 L53 43.6"
                pathLength={100}
                stroke="#10B981"
                strokeWidth="5.4"
                strokeLinejoin="round"
                strokeLinecap="round"
                className="itsu-draw-chevron"
              />
            </svg>

            {/* Official filled mark that settles gently once the outline finishes */}
            <div
              ref={flyMarkRef}
              data-testid="welcome-fly-mark"
              data-phase={phase}
              className="itsu-welcome-mark-fill relative z-10 inline-flex h-full w-full items-center justify-center"
            >
              <ItsuMark
                appearance={phase === 'dock' && isHeaderLightText ? 'mono-light' : 'color'}
                useExplicitHex
                size={84}
                className="h-full w-full"
              />
            </div>
          </div>

          {/* Exact-ratio ITSU acronym matching TopBar font-display font-extrabold tracking-wide */}
          <div
            data-testid="welcome-fly-acronym"
            data-phase={phase}
            className="itsu-welcome-acronym-slot"
          >
            <span
              data-target-light={phase === 'dock' && isHeaderLightText ? 'true' : undefined}
              className="itsu-welcome-acronym-text font-display font-extrabold whitespace-nowrap"
            >
              {brandCode}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
