import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  IdCard,
  LogIn,
  MessageSquareWarning,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import heroCampusImg from '../../assets/images/hero_itsu_tech_lab.webp';
import type { HomeCtaTarget } from '../../types/itsu';
import {
  resolveHeroSlidesForDisplay,
  type ResolvedHomeCustomization,
} from '../../utils/homeConfig';
import { ItsuMark } from '../ItsuBrand';

interface OverviewHeroSectionProps {
  resolvedHome: ResolvedHomeCustomization;
  brandCode: string;
  institutionLabel: string;
  activeCommitteesCount: number;
  heroImageSrc?: string;
  heroImgFailed?: boolean;
  onHeroImgError?: () => void;
  isSignedIn: boolean;
  radiusClass: string;
  heroRadiusClass: string;
  onCtaAction: (target: HomeCtaTarget | 'auth') => void;
  onNavigateSupport: () => void;
}

export function OverviewHeroSection({
  resolvedHome,
  brandCode,
  institutionLabel,
  activeCommitteesCount,
  heroImageSrc,
  isSignedIn,
  radiusClass,
  heroRadiusClass,
  onCtaAction,
  onNavigateSupport,
}: OverviewHeroSectionProps) {
  const slides = useMemo(() => {
    const fallbackImg = heroImageSrc || heroCampusImg;
    return resolveHeroSlidesForDisplay(resolvedHome, fallbackImg);
  }, [resolvedHome, heroImageSrc]);

  const hasSlideshow = slides.length > 1;
  const intervalMs = resolvedHome.heroSlideIntervalSec * 1000;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [failedSlideIds, setFailedSlideIds] = useState<Record<string, boolean>>({});
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
    setFailedSlideIds({});
  }, [slides]);

  useEffect(() => {
    if (!hasSlideshow || intervalMs <= 0 || isPaused || isInteracting || prefersReducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hasSlideshow, intervalMs, isPaused, isInteracting, prefersReducedMotion, slides.length]);

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const activeSlide = slides[safeIndex] ?? slides[0];

  const goPrevSlide = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNextSlide = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const markSlideFailed = (id: string) => {
    setFailedSlideIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const isPrimaryBandHero =
    resolvedHome.heroSurfaceStyle === 'primary_band' ||
    resolvedHome.heroLayout === 'banner';

  const heroWrapperSurfaceClass =
    resolvedHome.heroSurfaceStyle === 'primary_band'
      ? 'itsu-gradient-bg border border-white/15'
      : resolvedHome.heroSurfaceStyle === 'tinted'
        ? 'itsu-gradient-soft border'
        : 'itsu-surface-card border';

  const heroTitleColorClass = isPrimaryBandHero
    ? 'text-inherit'
    : 'itsu-primary-text';
  const heroSubtitleColorClass = isPrimaryBandHero
    ? 'itsu-primary-muted'
    : 'itsu-neutral-text';
  const heroBadgeColorClass = isPrimaryBandHero
    ? 'itsu-primary-muted font-bold'
    : 'itsu-accent-text font-semibold';

  const renderHeroButtons = (centered = false) => (
    <div
      className={`flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 ${
        centered ? 'justify-center' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onCtaAction(resolvedHome.heroPrimaryCtaTarget)}
        className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg itsu-btn-theme text-sm font-semibold transition-colors whitespace-nowrap"
      >
        <IdCard className="w-4 h-4" aria-hidden="true" />
        <span>{resolvedHome.heroPrimaryCtaLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => onCtaAction(resolvedHome.heroSecondaryCtaTarget)}
        className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border text-sm font-semibold transition-all whitespace-nowrap ${
          isPrimaryBandHero
            ? 'border-white/30 bg-white/15 text-white hover:bg-white/25 backdrop-blur-xs'
            : 'itsu-btn-soft-theme'
        }`}
      >
        {resolvedHome.heroSecondaryCtaTarget === 'auth' && !isSignedIn ? (
          <LogIn
            className={`w-4 h-4 ${isPrimaryBandHero ? 'text-white' : 'itsu-accent-text'}`}
            aria-hidden="true"
          />
        ) : (
          <BookOpen
            className={`w-4 h-4 ${isPrimaryBandHero ? 'text-white' : 'itsu-accent-text'}`}
            aria-hidden="true"
          />
        )}
        <span>{resolvedHome.heroSecondaryCtaLabel}</span>
      </button>
    </div>
  );

  const useHexBackdrop = resolvedHome.displaySystem !== 'clean_editorial';
  const showReformPillars = resolvedHome.displaySystem === 'sovereign_hex';

  const renderHeroMetaBar = () => {
    if (!resolvedHome.showHeroStatsBar && !showReformPillars) return null;
    return (
      <div className="space-y-3">
        {resolvedHome.showHeroStatsBar && (
          <div
            className={`pt-4 border-t flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs sm:text-[13px] ${
              isPrimaryBandHero
                ? 'border-white/15 itsu-primary-muted'
                : 'itsu-border-theme itsu-neutral-text'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1.5">
              <span>
                الهوية المعتمدة:{' '}
                <strong
                  className={`font-mono-tabular ${
                    isPrimaryBandHero ? 'text-inherit' : 'itsu-primary-text'
                  }`}
                >
                  {brandCode}
                </strong>
              </span>
              <span
                aria-hidden="true"
                className={`hidden sm:inline ${isPrimaryBandHero ? 'opacity-40' : 'opacity-50'}`}
              >
                |
              </span>
              <span>
                اللجان الفعّالة:{' '}
                <strong
                  className={`font-mono-tabular ${
                    isPrimaryBandHero ? 'text-inherit' : 'itsu-primary-text'
                  }`}
                >
                  {activeCommitteesCount}
                </strong>{' '}
                لجان
              </span>
            </div>

            <button
              type="button"
              onClick={onNavigateSupport}
              className={`min-h-[44px] inline-flex items-center gap-1.5 text-[13px] font-semibold hover:underline whitespace-nowrap ${
                isPrimaryBandHero ? 'text-white' : 'itsu-accent-text'
              }`}
            >
              <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تقديم شكوى أو مقترح سري</span>
            </button>
          </div>
        )}

        {showReformPillars && (
          <div
            className={`pt-3 border-t grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 text-[11px] sm:text-xs ${
              isPrimaryBandHero
                ? 'border-white/15 text-white/90'
                : 'itsu-border-theme itsu-primary-text'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isPrimaryBandHero ? 'bg-[#6EE7B7]' : 'bg-[#10B981]'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold">الهوية المؤسسية الثابتة</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isPrimaryBandHero ? 'bg-[#7DD3FC]' : 'bg-[#0284C7]'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold">المشاركة المباشرة برقم القيد</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isPrimaryBandHero ? 'bg-[#6EE7B7]' : 'bg-[#10B981]'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold">توثيق الأثر والشفافية</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {resolvedHome.spotlightBanner.enabled && resolvedHome.spotlightBanner.text && (
        <div
          className={`itsu-gradient-bg ${radiusClass} px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border border-white/15 shadow-xs`}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium min-w-0">
            <span className="w-6 h-6 rounded-md bg-[#10B981]/25 border border-[#10B981]/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#6EE7B7]" aria-hidden="true" />
            </span>
            <span className="truncate sm:whitespace-normal">{resolvedHome.spotlightBanner.text}</span>
          </div>
          {resolvedHome.spotlightBanner.linkLabel && (
            <button
              type="button"
              onClick={() => onCtaAction(resolvedHome.spotlightBanner.target ?? 'initiatives')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg itsu-btn-growth-gradient text-xs font-bold shrink-0 whitespace-nowrap"
            >
              <span>{resolvedHome.spotlightBanner.linkLabel}</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {resolvedHome.heroLayout === 'banner' ? (
        <section
          aria-roledescription={hasSlideshow ? 'carousel' : undefined}
          onMouseEnter={() => hasSlideshow && setIsInteracting(true)}
          onMouseLeave={() => hasSlideshow && setIsInteracting(false)}
          onFocusCapture={() => hasSlideshow && setIsInteracting(true)}
          onBlurCapture={() => hasSlideshow && setIsInteracting(false)}
          className={`relative overflow-hidden itsu-gradient-bg border border-white/15 ${heroRadiusClass} shadow-[0_8px_28px_rgba(15,23,42,0.14)]`}
        >
          {useHexBackdrop && (
            <div
              className="pointer-events-none absolute inset-0 itsu-hex-grid opacity-30"
              aria-hidden="true"
            />
          )}
          <div className="relative p-6 sm:p-10 lg:p-12">
            {slides.map((slide, idx) => {
              if (failedSlideIds[slide.id]) return null;
              const isCurrent = idx === safeIndex;
              return (
                <img
                  key={slide.id}
                  src={slide.imageUrl}
                  alt={slide.caption || 'صورة واجهة اتحاد طلبة كلية تقنية المعلومات'}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  referrerPolicy="no-referrer"
                  onError={() => markSlideFailed(slide.id)}
                  className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-700 motion-reduce:transition-none ${
                    isCurrent ? 'opacity-25' : 'opacity-0'
                  }`}
                />
              );
            })}
            <div className="absolute inset-0 itsu-hero-scrim pointer-events-none" aria-hidden="true" />

            <div className="relative max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-bold opacity-95">
                <ItsuMark theme="light" size={22} />
                <span>{resolvedHome.heroBadge}</span>
              </div>
              <h1 className="font-display text-[1.75rem] sm:text-5xl font-extrabold leading-[1.2] text-balance">
                {resolvedHome.heroTitle}
              </h1>
              <p className="text-sm sm:text-base opacity-90 leading-relaxed max-w-2xl">
                {resolvedHome.heroSubtitle}
              </p>
              {renderHeroButtons()}
              {hasSlideshow && (
                <div className="pt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-white/90">
                  <span className="truncate font-semibold">{activeSlide?.caption}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={goPrevSlide}
                      aria-label="الشريحة السابقة"
                      className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <div className="flex items-center gap-1.5" role="group" aria-label="اختيار الشريحة">
                      {slides.map((slide, idx) => (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={`الانتقال للشريحة ${idx + 1}`}
                          aria-current={idx === safeIndex ? 'true' : undefined}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === safeIndex
                              ? 'w-5 bg-white'
                              : 'w-2 bg-white/45 hover:bg-white/75'
                          }`}
                        />
                      ))}
                    </div>
                    {intervalMs > 0 && (
                      <button
                        type="button"
                        onClick={() => setIsPaused((prev) => !prev)}
                        aria-label={isPaused ? 'تشغيل العرض التلقائي' : 'إيقاف العرض التلقائي'}
                        aria-pressed={isPaused}
                        className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center transition-colors"
                      >
                        {isPaused ? (
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={goNextSlide}
                      aria-label="الشريحة التالية"
                      className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono-tabular text-[11px] opacity-85">
                      {safeIndex + 1} / {slides.length}
                    </span>
                  </div>
                </div>
              )}
              {renderHeroMetaBar()}
            </div>
          </div>
        </section>
      ) : resolvedHome.heroLayout === 'compact' ? (
        <section
          className={`relative overflow-hidden ${heroWrapperSurfaceClass} ${heroRadiusClass} shadow-[0_6px_26px_rgba(15,23,42,0.08)]`}
        >
          {useHexBackdrop && (
            <div
              className={`pointer-events-none absolute top-0 left-0 w-64 h-64 ${
                isPrimaryBandHero ? 'itsu-hex-grid opacity-30' : 'itsu-hex-grid-sky opacity-40'
              }`}
              aria-hidden="true"
            />
          )}
          <div className="relative p-6 sm:p-8 lg:p-10 space-y-5">
            <div className="max-w-3xl space-y-3.5">
              <div className={`inline-flex items-center gap-2 text-xs sm:text-[13px] ${heroBadgeColorClass}`}>
                <ItsuMark theme={isPrimaryBandHero ? 'light' : 'dark'} size={22} />
                <span>{resolvedHome.heroBadge}</span>
              </div>
              <h1 className={`font-display text-2xl sm:text-4xl font-extrabold leading-[1.22] text-balance ${heroTitleColorClass}`}>
                {resolvedHome.heroTitle}
              </h1>
              <p className={`text-sm sm:text-base leading-relaxed max-w-2xl ${heroSubtitleColorClass}`}>
                {resolvedHome.heroSubtitle}
              </p>
            </div>
            {renderHeroButtons()}
            {renderHeroMetaBar()}
          </div>
        </section>
      ) : (
        <section
          className={`relative overflow-hidden ${heroWrapperSurfaceClass} ${heroRadiusClass} shadow-[0_8px_28px_rgba(15,23,42,0.1)]`}
        >
          {useHexBackdrop && (
            <div
              className={`pointer-events-none absolute top-0 left-0 w-72 h-72 ${
                isPrimaryBandHero ? 'itsu-hex-grid opacity-30' : 'itsu-hex-grid-sky opacity-35'
              }`}
              aria-hidden="true"
            />
          )}
          <div className="relative p-4 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-stretch">
            <div className="relative lg:col-span-7 flex flex-col justify-between gap-5 sm:gap-7">
              <div className="space-y-3 sm:space-y-4">
                <div className={`inline-flex items-center gap-2 text-xs sm:text-[13px] ${heroBadgeColorClass}`}>
                  <ItsuMark theme={isPrimaryBandHero ? 'light' : 'dark'} size={22} />
                  <span>{resolvedHome.heroBadge}</span>
                </div>

                <h1 className={`font-display text-[1.55rem] sm:text-5xl font-extrabold leading-[1.2] text-balance ${heroTitleColorClass}`}>
                  {resolvedHome.heroTitle}
                </h1>

                <p className={`text-sm sm:text-base leading-relaxed max-w-xl ${heroSubtitleColorClass}`}>
                  {resolvedHome.heroSubtitle}
                </p>

                {renderHeroButtons()}
              </div>

              {renderHeroMetaBar()}
            </div>

            <div className="order-first lg:order-none lg:col-span-5">
              <div
                aria-roledescription={hasSlideshow ? 'carousel' : undefined}
                aria-label={hasSlideshow ? 'معرض صور الواجهة الرئيسية' : undefined}
                onMouseEnter={() => hasSlideshow && setIsInteracting(true)}
                onMouseLeave={() => hasSlideshow && setIsInteracting(false)}
                onFocusCapture={() => hasSlideshow && setIsInteracting(true)}
                onBlurCapture={() => hasSlideshow && setIsInteracting(false)}
                className={`relative h-[200px] sm:h-[260px] lg:h-full lg:min-h-[300px] ${radiusClass} overflow-hidden border ${
                  isPrimaryBandHero ? 'border-white/15' : 'itsu-border-theme'
                } itsu-primary-bg`}
              >
                {slides.map((slide, idx) => {
                  const isCurrent = idx === safeIndex;
                  const failed = Boolean(failedSlideIds[slide.id]);
                  return (
                    <div
                      key={slide.id}
                      aria-hidden={!isCurrent}
                      className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${
                        isCurrent ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      {!failed ? (
                        <img
                          src={slide.imageUrl}
                          alt={slide.caption || 'طلبة كلية تقنية المعلومات خلال جلسة عمل ومشاريع تقنية داخل مختبرات الكلية'}
                          fetchPriority={idx === 0 ? 'high' : 'auto'}
                          referrerPolicy="no-referrer"
                          onError={() => markSlideFailed(slide.id)}
                          className="w-full h-full object-cover object-center"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-8 text-center text-sm itsu-primary-muted">
                          {institutionLabel} — مركز الأنشطة والمشاريع الطلابية
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="absolute inset-0 itsu-hero-scrim pointer-events-none z-10" aria-hidden="true" />

                {hasSlideshow && (
                  <>
                    <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-lg bg-[#0F172A]/80 border border-white/20 text-white text-[11px] font-bold font-mono-tabular backdrop-blur-xs">
                      {safeIndex + 1} / {slides.length}
                    </div>

                    <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
                      {intervalMs > 0 && (
                        <button
                          type="button"
                          onClick={() => setIsPaused((prev) => !prev)}
                          aria-label={isPaused ? 'تشغيل العرض التلقائي' : 'إيقاف العرض التلقائي'}
                          aria-pressed={isPaused}
                          className="w-9 h-9 rounded-lg bg-[#0F172A]/80 hover:bg-[#0F172A] border border-white/25 text-white flex items-center justify-center transition-colors backdrop-blur-xs"
                        >
                          {isPaused ? (
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={goPrevSlide}
                        aria-label="الشريحة السابقة"
                        className="w-9 h-9 rounded-lg bg-[#0F172A]/80 hover:bg-[#0F172A] border border-white/25 text-white flex items-center justify-center transition-colors backdrop-blur-xs"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={goNextSlide}
                        aria-label="الشريحة التالية"
                        className="w-9 h-9 rounded-lg bg-[#0F172A]/80 hover:bg-[#0F172A] border border-white/25 text-white flex items-center justify-center transition-colors backdrop-blur-xs"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}

                {(activeSlide?.caption || hasSlideshow) && (
                  <div className="absolute bottom-0 right-0 left-0 z-20 px-4 py-3 sm:p-5 text-white space-y-2">
                    {activeSlide?.caption && (
                      <div className="font-display text-xs sm:text-base font-bold leading-snug">
                        {activeSlide.caption}
                      </div>
                    )}
                    {hasSlideshow && (
                      <div className="flex items-center gap-1.5" role="group" aria-label="اختيار الشريحة">
                        {slides.map((slide, idx) => (
                          <button
                            key={slide.id}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            aria-label={`الانتقال للشريحة ${idx + 1}`}
                            aria-current={idx === safeIndex ? 'true' : undefined}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === safeIndex
                                ? 'w-6 bg-white'
                                : 'w-2 bg-white/45 hover:bg-white/80'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
