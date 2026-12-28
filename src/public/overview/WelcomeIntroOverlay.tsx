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
 * Minimalist 4-act light-mode welcome overlay:
 * 1. Showcase: serene pure white canvas with a single blue-emerald orbiting arc around the
 *    official ITSU hexagon mark, shimmering title, and welcoming line.
 * 2. Morph: Arabic title condenses smoothly into the exact-ratio "ITSU" acronym beside the mark.
 * 3. Dock: veil lifts away while [Mark + ITSU] glides directly onto the TopBar logo at top-right,
 *    matching the exact 28px mark / 8px gap / 14px acronym proportions of the header.
 * 4. Settle: seamless handoff to the live TopBar brand.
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

  // Measure the real top-right TopBar logo mark immediately before flying to it
  useLayoutEffect(() => {
    if (phase !== 'dock') return;
    const carrier = flyCarrierRef.current;
    const flyMark = flyMarkRef.current;
    if (!carrier || !flyMark || typeof document === 'undefined') return;

    const targetMarkEl = document.querySelector('[data-intro-target="brand-mark"]');
    const carrierRect = carrier.getBoundingClientRect();
    const markRect = flyMark.getBoundingClientRect();

    // Anchor transform origin strictly at the mark's own center so the "ITSU" width
    // never skews the logo's pixel-perfect landing on the TopBar mark.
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
      {/* Layer 1: Serene white veil with luminous blue & emerald ambient lighting */}
      <div
        data-testid="welcome-intro-veil"
        data-phase={phase}
        className="itsu-welcome-veil absolute inset-0 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="itsu-welcome-ambient pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="itsu-welcome-light-sweep pointer-events-none absolute inset-0"
        />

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

      {/* Layer 2: Clean 3D-revealed title & welcoming phrase (folds into ITSU during morph) */}
      <div
        data-phase={phase}
        className="itsu-welcome-copy-block pointer-events-none fixed inset-x-0 top-1/2 z-[122] mt-[5rem] flex flex-col items-center px-6 text-center sm:mt-[5.9rem]"
      >
        <h2 className="itsu-welcome-title-rise itsu-welcome-title-morph font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
          <span className="itsu-welcome-text-shimmer inline-block">
            {resolvedTitle}
          </span>
        </h2>

        <div
          aria-hidden="true"
          className="itsu-welcome-hairline my-3.5 h-[2px] w-14 rounded-full"
        />

        <p className="itsu-welcome-greeting-rise text-sm font-medium text-slate-500 sm:text-base">
          أهلاً بكم في البوابة الرسمية
        </p>
      </div>

      {/* Layer 3: Centered 3D emblem stage that levels flat, morphs into exact-ratio [Mark + ITSU], and glides to Top-Right */}
      <div className="itsu-welcome-perspective pointer-events-none fixed inset-0 z-[125] flex items-center justify-center pb-24 sm:pb-28">
        <div
          ref={flyCarrierRef}
          data-testid="welcome-fly-carrier"
          data-phase={phase}
          className="itsu-welcome-fly-stage inline-flex items-center justify-center"
        >
          {/* Exact-width emblem stage matching TopBar mark ratio directly:
              Mobile: 70px mark + 20px gap + 35px ITSU (scale 0.4 -> 28px / 8px / 14px)
              Desktop: 84px mark + 24px gap + 42px ITSU (scale 0.333 -> 28px / 8px / 14px)
              All halos, 3D gyroscopic rings, pedestal, and floor shadow sit outward via
              absolute positioning so flex gap stays mathematically exact. */}
          <div
            data-phase={phase}
            className="itsu-welcome-logo-stage relative flex h-[70px] w-[70px] shrink-0 items-center justify-center sm:h-[84px] sm:w-[84px]"
          >
            {/* Soft blue-emerald breathing ambient halo behind the pedestal */}
            <span
              aria-hidden="true"
              data-phase={phase}
              className="itsu-welcome-ambient-halo pointer-events-none absolute -inset-[58px] rounded-full sm:-inset-[74px]"
            />

            {/* Soft elliptical ground shadow reflecting subtle floating depth */}
            <span
              aria-hidden="true"
              data-phase={phase}
              className="itsu-welcome-floor-shadow pointer-events-none absolute -bottom-[34px] left-1/2 h-[18px] w-[108px] rounded-full sm:-bottom-[42px] sm:h-[22px] sm:w-[132px]"
            />

            {/* Dual tilted 3D gyroscopic light rings (pure CSS transform-style: preserve-3d) */}
            <span
              aria-hidden="true"
              data-phase={phase}
              className="itsu-welcome-gyro itsu-welcome-gyro-primary pointer-events-none absolute -inset-[32px] sm:-inset-[40px]"
            >
              <span className="itsu-welcome-gyro-arc itsu-welcome-gyro-arc-primary block h-full w-full rounded-full" />
            </span>

            <span
              aria-hidden="true"
              data-phase={phase}
              className="itsu-welcome-gyro itsu-welcome-gyro-secondary pointer-events-none absolute -inset-[44px] sm:-inset-[54px]"
            >
              <span className="itsu-welcome-gyro-arc itsu-welcome-gyro-arc-secondary block h-full w-full rounded-full" />
            </span>

            {/* Crisp flat halo ring hugging the pedestal */}
            <span
              aria-hidden="true"
              data-phase={phase}
              className="itsu-welcome-orbit-ring pointer-events-none absolute -inset-[21px] rounded-full sm:-inset-[24px]"
            />

            {/* Luminous white pedestal */}
            <div
              aria-hidden="true"
              data-phase={phase}
              className="itsu-welcome-pedestal pointer-events-none absolute -inset-[13px] overflow-hidden rounded-full border border-slate-100/90 bg-white/95 shadow-[0_18px_46px_-18px_rgba(2,132,199,0.22),0_12px_28px_-16px_rgba(16,185,129,0.18)] sm:-inset-[16px]"
            >
              <span className="itsu-welcome-logo-sheen pointer-events-none absolute inset-y-0 left-0 w-14" />
            </div>

            {/* Logo mark with gentle 3D showcase tilt that flattens strictly before docking */}
            <div
              ref={flyMarkRef}
              data-testid="welcome-fly-mark"
              data-phase={phase}
              className="itsu-welcome-mark-3d relative z-10 inline-flex h-full w-full items-center justify-center"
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
