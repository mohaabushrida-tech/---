import { useCallback, useEffect, useRef, useState } from 'react';
import { ItsuMark } from './ItsuBrand';
import {
  WELCOME_INTRO_EXIT_MS,
  WELCOME_INTRO_HOLD_MS,
  markWelcomeIntroSeen,
} from '../utils/welcomeIntro';

interface WelcomeIntroOverlayProps {
  brandName?: string;
  institutionSubtitle?: string;
  brandCode?: string;
  onFinish: () => void;
}

/**
 * Light-mode cinematic welcome overlay using the exact official ITSU hexagon mark,
 * animated Union Blue (#0284C7) and Emerald Green (#10B981) orbiting lights around
 * the logo, and a luminous shimmer across the union title and welcome message.
 */
export function WelcomeIntroOverlay({
  brandName,
  institutionSubtitle,
  brandCode = 'ITSU',
  onFinish,
}: WelcomeIntroOverlayProps) {
  const [phase, setPhase] = useState<'entering' | 'exiting'>('entering');
  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    markWelcomeIntroSeen();
    setPhase('exiting');

    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
    }
    finishTimerRef.current = window.setTimeout(() => {
      onFinish();
    }, WELCOME_INTRO_EXIT_MS);
  }, [onFinish]);

  useEffect(() => {
    markWelcomeIntroSeen();
    exitTimerRef.current = window.setTimeout(() => {
      dismiss();
    }, WELCOME_INTRO_HOLD_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, [dismiss]);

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الواجهة الترحيبية لاتحاد طلبة كلية تقنية المعلومات"
      data-testid="welcome-intro-overlay"
      data-phase={phase}
      dir="rtl"
      className="itsu-keep-light itsu-welcome-backdrop fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden px-6 select-none"
    >
      {/* Subtle architectural hexagonal grid radiating outward from center */}
      <div
        aria-hidden="true"
        className="itsu-welcome-hex-layer pointer-events-none absolute inset-0"
      />

      {/* Ambient Union Blue & Emerald Green aurora blooms */}
      <div
        aria-hidden="true"
        className="itsu-welcome-orb-blue pointer-events-none absolute -top-28 -right-24 h-[28rem] w-[28rem] rounded-full sm:h-[36rem] sm:w-[36rem]"
      />
      <div
        aria-hidden="true"
        className="itsu-welcome-orb-emerald pointer-events-none absolute -bottom-28 -left-24 h-[28rem] w-[28rem] rounded-full sm:h-[36rem] sm:w-[36rem]"
      />

      {/* Sweeping diagonal light ribbon across the crisp white canvas */}
      <div
        aria-hidden="true"
        className="itsu-welcome-beam pointer-events-none absolute inset-y-0 left-1/2 -ml-[32rem] w-[64rem]"
      />

      {/* Top skip control */}
      <div className="pointer-events-auto absolute top-5 left-5 sm:top-7 sm:left-8 z-20">
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-slate-200/90 bg-white/85 px-4 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition-colors hover:border-sky-300 hover:bg-white hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
        >
          تخطي
        </button>
      </div>

      {/* Central focal lockup: Official ITSU Logo framed by orbiting Blue & Emerald lights */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        <div className="itsu-welcome-logo-stage relative mb-8 flex h-44 w-44 items-center justify-center sm:mb-10 sm:h-52 sm:w-52">
          {/* Expanding soft light pulse rings */}
          <span
            aria-hidden="true"
            className="itsu-welcome-halo-pulse pointer-events-none absolute inset-2 rounded-full"
          />
          <span
            aria-hidden="true"
            className="itsu-welcome-halo-pulse-emerald pointer-events-none absolute inset-2 rounded-full"
          />

          {/* Soft blurred rotating Union Blue / Emerald glow */}
          <span
            aria-hidden="true"
            className="itsu-welcome-orbit-glow pointer-events-none absolute inset-3 rounded-full"
          />

          {/* Delicate counter-rotating dashed circuit orbit ring */}
          <svg
            aria-hidden="true"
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
            <circle
              cx="110"
              cy="8"
              r="3.2"
              fill="#10B981"
            />
            <circle
              cx="110"
              cy="212"
              r="3.2"
              fill="#0284C7"
            />
          </svg>

          {/* Crisp rotating conic-gradient light beam tracing around the logo frame */}
          <span
            aria-hidden="true"
            className="itsu-welcome-orbit-ring pointer-events-none absolute inset-4 rounded-full"
          />

          {/* Luminous white crest pedestal holding the exact official ITSU mark */}
          <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border border-white bg-white shadow-[0_18px_48px_-14px_rgba(2,132,199,0.22),0_10px_24px_-12px_rgba(16,185,129,0.22)] sm:h-36 sm:w-36">
            <ItsuMark
              appearance="color"
              useExplicitHex
              size={92}
              className="relative z-10 h-20 w-20 sm:h-24 sm:w-24"
            />
            {/* Diagonal specular sheen passing cleanly across the logo */}
            <span
              aria-hidden="true"
              className="itsu-welcome-logo-sheen pointer-events-none absolute inset-y-0 left-0 z-20 w-16"
            />
          </div>
        </div>

        {/* Main Official Title with Blue-to-Emerald Light Shimmer */}
        <h2 className="itsu-welcome-title-rise font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          <span className="itsu-welcome-text-shimmer inline-block">
            {resolvedTitle}
          </span>
        </h2>

        {/* Expanding luminous divider line */}
        <div
          aria-hidden="true"
          className="itsu-welcome-line-grow my-4 h-[2px] w-40 rounded-full sm:my-5 sm:w-56"
        />

        {/* Clean unboxed institutional subtitle */}
        <p className="itsu-welcome-subtitle-rise flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-500 sm:text-base">
          <span>{resolvedInstitution}</span>
          <span aria-hidden="true" className="text-sky-500">·</span>
          <span className="font-mono-tabular tracking-[0.22em] text-[#0369A1]">
            {brandCode}
          </span>
        </p>

        {/* Welcoming Phrase with sweeping brand light */}
        <p className="itsu-welcome-greeting-rise mt-3 text-base font-bold sm:mt-4 sm:text-lg">
          <span className="itsu-welcome-greeting-shimmer inline-block">
            أهلاً بكم في البوابة الرسمية
          </span>
        </p>
      </div>

      {/* Slim luminous bottom progress rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-slate-100"
      >
        <div className="itsu-welcome-progress-bar h-full w-full" />
      </div>
    </div>
  );
}
