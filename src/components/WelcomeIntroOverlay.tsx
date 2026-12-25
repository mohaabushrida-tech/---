import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ItsuMark } from './ItsuBrand';
import {
  WELCOME_INTRO_DOCK_MS,
  WELCOME_INTRO_MORPH_MS,
  WELCOME_INTRO_SETTLE_MS,
  WELCOME_INTRO_SHOWCASE_MS,
  WELCOME_INTRO_SKIP_EXIT_MS,
  computeBrandDockTransform,
  markWelcomeIntroSeen,
} from '../utils/welcomeIntro';

export type WelcomeIntroPhase = 'showcase' | 'morph' | 'dock' | 'settle' | 'skipping';

interface WelcomeIntroOverlayProps {
  brandName?: string;
  institutionSubtitle?: string;
  brandCode?: string;
  onFinish: () => void;
}

/**
 * 4-act light-mode cinematic welcome overlay:
 * 1. Showcase: pure white canvas with orbiting Union Blue & Emerald Green lights around the
 *    official ITSU hexagon mark, shimmering full title, and welcome greeting.
 * 2. Morph: full Arabic union title condenses smoothly inward into the compact "ITSU" acronym
 *    beside the logo mark with a soft optical pulse.
 * 3. Dock: white veil lifts away while the compact [Mark + ITSU] lockup glides smoothly directly
 *    onto the exact top-right TopBar logo coordinates.
 * 4. Settle: luminous ring pulse at arrival and seamless handoff to the live header logo.
 */
export function WelcomeIntroOverlay({
  brandName,
  institutionSubtitle,
  brandCode = 'ITSU',
  onFinish,
}: WelcomeIntroOverlayProps) {
  const [phase, setPhase] = useState<WelcomeIntroPhase>('showcase');
  const skippedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const flyCarrierRef = useRef<HTMLDivElement>(null);
  const flyMarkRef = useRef<HTMLDivElement>(null);
  const arrivalRingRef = useRef<HTMLSpanElement>(null);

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

  // Chain each act sequentially so showcase -> morph -> dock -> settle -> unmount
  // (and skip -> unmount) never race with React effect cleanup.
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

  // Measure the real top-right TopBar logo mark immediately before flying to it
  useLayoutEffect(() => {
    if (phase !== 'dock') return;
    const carrier = flyCarrierRef.current;
    const flyMark = flyMarkRef.current;
    if (!carrier || !flyMark || typeof document === 'undefined') return;

    const targetMarkEl = document.querySelector('[data-intro-target="brand-mark"]');
    const carrierRect = carrier.getBoundingClientRect();
    const markRect = flyMark.getBoundingClientRect();

    // Anchor transform origin strictly at the mark's own center so the "ITSU" text width
    // never skews the logo's landing position onto the TopBar mark.
    const originX = markRect.left + markRect.width / 2 - carrierRect.left;
    const originY = markRect.top + markRect.height / 2 - carrierRect.top;
    carrier.style.transformOrigin = `${originX}px ${originY}px`;

    const fallbackTarget = {
      left: window.innerWidth - 52,
      top: 20,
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

    if (arrivalRingRef.current) {
      arrivalRingRef.current.style.setProperty(
        '--itsu-target-x',
        `${targetRect.left + targetRect.width / 2}px`
      );
      arrivalRingRef.current.style.setProperty(
        '--itsu-target-y',
        `${targetRect.top + targetRect.height / 2}px`
      );
    }
  }, [phase]);

  const resolvedTitle =
    brandName && brandName.trim() && brandName.trim() !== 'اتحاد الطلبة'
      ? brandName.trim()
      : 'اتحاد طلبة كلية تقنية المعلومات';

  const rawInstitution =
    institutionSubtitle && institutionSubtitle.trim()
      ? institutionSubtitle.trim()
      : 'جامعة سبها';
  const resolvedInstitution =
    resolvedTitle.includes(rawInstitution) ? 'جامعة سبها' : rawInstitution;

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
      {/* Layer 1: Pure White Cinematic Backdrop Veil + Ambient Brand Lights */}
      <div
        data-testid="welcome-intro-veil"
        data-phase={phase}
        className="itsu-welcome-veil absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-6"
      >
        <div
          aria-hidden="true"
          className="itsu-welcome-hex-layer pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="itsu-welcome-orb-blue pointer-events-none absolute -top-28 -right-24 h-[28rem] w-[28rem] rounded-full sm:h-[36rem] sm:w-[36rem]"
        />
        <div
          aria-hidden="true"
          className="itsu-welcome-orb-emerald pointer-events-none absolute -bottom-28 -left-24 h-[28rem] w-[28rem] rounded-full sm:h-[36rem] sm:w-[36rem]"
        />
        <div
          aria-hidden="true"
          className="itsu-welcome-beam pointer-events-none absolute inset-y-0 left-1/2 -ml-[32rem] w-[64rem]"
        />

        {/* Skip button stays clearly accessible during showcase & morph */}
        <div className="pointer-events-auto absolute top-5 left-5 sm:top-7 sm:left-8 z-20">
          <button
            type="button"
            onClick={skipIntro}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-slate-200/90 bg-white/90 px-4 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition-colors hover:border-sky-300 hover:bg-white hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
          >
            تخطي
          </button>
        </div>

        {/* Slim luminous progress rail tracking showcase + morph acts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-slate-100"
        >
          <div className="itsu-welcome-progress-bar h-full w-full" />
        </div>
      </div>

      {/* Layer 2: Showcase Text Lockup (condenses inward toward center during morph) */}
      <div
        data-phase={phase}
        className="itsu-welcome-copy-block pointer-events-none fixed inset-x-0 top-1/2 z-[122] mt-[5.75rem] flex flex-col items-center px-6 text-center sm:mt-[6.75rem]"
      >
        <h2 className="itsu-welcome-title-rise itsu-welcome-title-morph font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          <span className="itsu-welcome-text-shimmer inline-block">
            {resolvedTitle}
          </span>
        </h2>

        <div
          aria-hidden="true"
          className="itsu-welcome-secondary-fade itsu-welcome-line-grow my-4 h-[2px] w-40 rounded-full sm:my-5 sm:w-56"
        />

        <p className="itsu-welcome-secondary-fade itsu-welcome-subtitle-rise flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-500 sm:text-base">
          <span>{resolvedInstitution}</span>
          <span aria-hidden="true" className="text-sky-500">·</span>
          <span className="font-mono-tabular tracking-[0.22em] text-[#0369A1]">
            {brandCode}
          </span>
        </p>

        <p className="itsu-welcome-secondary-fade itsu-welcome-greeting-rise mt-3 text-base font-bold sm:mt-4 sm:text-lg">
          <span className="itsu-welcome-greeting-shimmer inline-block">
            أهلاً بكم في البوابة الرسمية
          </span>
        </p>
      </div>

      {/* Layer 3: Center Focal Emblem that morphs into [Mark + ITSU] and flies to Top-Right */}
      <div className="pointer-events-none fixed inset-0 z-[125] flex items-center justify-center pb-28 sm:pb-32">
        <div
          ref={flyCarrierRef}
          data-testid="welcome-fly-carrier"
          data-phase={phase}
          className="itsu-welcome-fly-stage inline-flex items-center justify-center"
        >
          {/* Official ITSU Mark Stage with Orbiting Blue & Emerald Light Halo */}
          <div className="itsu-welcome-logo-stage relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
            {/* Orbiting light rings & optical pulse (retract cleanly right before flight) */}
            <div
              data-phase={phase}
              aria-hidden="true"
              className="itsu-welcome-orbit-shell pointer-events-none absolute inset-0"
            >
              <span className="itsu-welcome-halo-pulse pointer-events-none absolute inset-2 rounded-full" />
              <span className="itsu-welcome-halo-pulse-emerald pointer-events-none absolute inset-2 rounded-full" />
              <span className="itsu-welcome-orbit-glow pointer-events-none absolute inset-3 rounded-full" />

              <svg
                viewBox="0 0 220 220"
                className="itsu-welcome-orbit-dash pointer-events-none absolute inset-0 h-full w-full"
              >
                <circle
                  cx="110"
                  cy="110"
                  r="102"
                  fill="none"
                  stroke="#0284C7"
                  strokeOpacity="0.24"
                  strokeWidth="1.25"
                  strokeDasharray="6 9"
                  strokeLinecap="round"
                />
                <circle cx="110" cy="8" r="3.2" fill="#10B981" />
                <circle cx="110" cy="212" r="3.2" fill="#0284C7" />
              </svg>

              <span className="itsu-welcome-orbit-ring pointer-events-none absolute inset-4 rounded-full" />
            </div>

            {/* Energy pulse burst right when the Arabic title condenses into ITSU */}
            {(phase === 'morph' || phase === 'dock') && (
              <span
                aria-hidden="true"
                className="itsu-welcome-morph-burst pointer-events-none absolute -inset-4 rounded-full"
              />
            )}

            {/* White crest pedestal holding the exact official ITSU mark */}
            <div
              data-phase={phase}
              className="itsu-welcome-pedestal relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border border-white bg-white shadow-[0_18px_48px_-14px_rgba(2,132,199,0.24),0_10px_24px_-12px_rgba(16,185,129,0.22)] sm:h-36 sm:w-36"
            >
              <div
                ref={flyMarkRef}
                data-testid="welcome-fly-mark"
                className="relative z-10 inline-flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24"
              >
                <ItsuMark
                  appearance="color"
                  useExplicitHex
                  size={96}
                  className="h-full w-full"
                />
              </div>
              <span
                aria-hidden="true"
                className="itsu-welcome-logo-sheen pointer-events-none absolute inset-y-0 left-0 z-20 w-16"
              />
            </div>
          </div>

          {/* Morphing "ITSU" Acronym emerging beside the logo (RTL: left of mark) */}
          <div
            data-testid="welcome-fly-acronym"
            data-phase={phase}
            className="itsu-welcome-acronym-slot"
          >
            <span className="itsu-welcome-acronym-text font-display text-4xl font-black tracking-[0.2em] whitespace-nowrap sm:text-5xl">
              {brandCode}
            </span>
          </div>
        </div>
      </div>

      {/* Layer 4: Subtle arrival light ripple directly at the top-right TopBar logo */}
      <span
        ref={arrivalRingRef}
        aria-hidden="true"
        className={`pointer-events-none fixed z-[126] h-10 w-10 rounded-full ${
          phase === 'settle' ? 'itsu-welcome-dock-arrival-ring' : 'opacity-0'
        }`}
      />
    </div>
  );
}
