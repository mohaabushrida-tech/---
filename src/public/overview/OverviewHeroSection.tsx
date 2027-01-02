/**
 * بوابة الطلبة العامة · الصفحة الرئيسية والترحيب
 * أبرز الصادرات: OverviewHeroSection
 */
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  IdCard,
  LogIn,
  MessageSquareWarning,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import heroCampusImg from '../../assets/images/hero_itsu_tech_lab.webp';
import { useMotionPreference } from '../../hooks/useMotionPreference';
import type { HomeCtaTarget } from '../../types/itsu';
import {
  resolveHeroSlidesForDisplay,
  type ResolvedHomeCustomization,
} from '../../utils/portal/homeConfig';
import { ItsuMark } from '../../core/ui/ItsuBrand';
import {
  AnimatedMetricValue,
  Hero3DEmblemStage,
  LUXURY_EASE,
} from '../../core/ui/MotionPrimitives';

interface OverviewHeroSectionProps {
  resolvedHome: ResolvedHomeCustomization;
  brandCode: string;
  institutionLabel: string;
  activeCommitteesCount: number;
  heroImageSrc?: string;
  heroImgFailed?: boolean;
  onHeroImgError?: () => void;
  isSettingsLoading?: boolean;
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
  isSettingsLoading = false,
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
  const [isInteracting, setIsInteracting] = useState(false);
  const [failedSlideIds, setFailedSlideIds] = useState<Record<string, boolean>>({});
  const { isLiteMode } = useMotionPreference();
  const touchStartXRef = useRef<number | null>(null);

  const slidesKey = useMemo(
    () => slides.map((s) => `${s.id}:${s.imageUrl}`).join('|'),
    [slides]
  );

  useEffect(() => {
    setActiveIndex(0);
    setFailedSlideIds({});
  }, [slidesKey]);

  useEffect(() => {
    if (!hasSlideshow || intervalMs <= 0 || isInteracting || isLiteMode) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hasSlideshow, intervalMs, isInteracting, isLiteMode, slides.length]);

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const activeSlide = slides[safeIndex] ?? slides[0];

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!hasSlideshow) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setIsInteracting(true);
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!hasSlideshow) return;
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX;
    touchStartXRef.current = null;
    if (startX !== null && typeof endX === 'number') {
      const dx = endX - startX;
      if (Math.abs(dx) >= 40) {
        setActiveIndex((prev) =>
          dx < 0 ? (prev + 1) % slides.length : (prev - 1 + slides.length) % slides.length,
        );
      }
    }
    setIsInteracting(false);
  };

  const markSlideFailed = (id: string) => {
    setFailedSlideIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const isPrimaryBandHero =
    resolvedHome.heroSurfaceStyle === 'primary_band' ||
    resolvedHome.heroLayout === 'banner_backdrop';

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
      className={`flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1 ${
        centered ? 'justify-center' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onCtaAction(resolvedHome.heroPrimaryCtaTarget)}
        className="min-h-[44px] sm:min-h-[46px] inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg itsu-btn-theme text-sm font-semibold transition-colors whitespace-nowrap"
      >
        <IdCard className="w-4 h-4" aria-hidden="true" />
        <span>{resolvedHome.heroPrimaryCtaLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => onCtaAction(resolvedHome.heroSecondaryCtaTarget)}
        className={`min-h-[44px] sm:min-h-[46px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg border text-sm font-semibold transition-all whitespace-nowrap ${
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

  const renderSlideDots = () => (
    <div
      className="flex items-center gap-0.5 shrink-0"
      role="group"
      aria-label="اختيار الشريحة"
    >
      <button
        type="button"
        onClick={() => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)}
        aria-label="الشريحة السابقة"
        className="min-w-[32px] min-h-[34px] flex items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:ring-2 focus-visible:ring-white/80"
      >
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
      {slides.map((slide, idx) => (
        <button
          key={slide.id}
          type="button"
          onClick={() => setActiveIndex(idx)}
          aria-label={`الانتقال للشريحة ${idx + 1}`}
          aria-current={idx === safeIndex ? 'true' : undefined}
          className="min-w-[22px] sm:min-w-[30px] min-h-[34px] flex items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <span
            className={`block h-1.5 rounded-full transition-all ${
              idx === safeIndex
                ? 'w-5 sm:w-6 bg-white shadow-xs'
                : 'w-1.5 sm:w-2 bg-white/55 hover:bg-white/85'
            }`}
          />
        </button>
      ))}
      <button
        type="button"
        onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
        aria-label="الشريحة التالية"
        className="min-w-[32px] min-h-[34px] flex items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:ring-2 focus-visible:ring-white/80"
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );

  const useHexBackdrop = resolvedHome.displaySystem !== 'clean_editorial';
  const showReformPillars = resolvedHome.displaySystem === 'sovereign_hex';

  const renderHeroMetaBar = () => {
    if (!resolvedHome.showHeroStatsBar && !showReformPillars) return null;
    return (
      <div className="space-y-2 sm:space-y-3">
        {resolvedHome.showHeroStatsBar && (
          <div
            className={`pt-2.5 sm:pt-4 border-t flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs sm:text-[13px] ${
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
                  <AnimatedMetricValue value={activeCommitteesCount} />
                </strong>{' '}
                لجان
              </span>
            </div>

            <button
              type="button"
              onClick={onNavigateSupport}
              className={`itsu-hero-support-btn min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                isPrimaryBandHero
                  ? 'border-white/20 bg-white/10 text-white hover:bg-white/18'
                  : 'border-[#CBD5E1] dark:border-[#244062] bg-white/75 dark:bg-[#102238] itsu-accent-text hover:border-[#0284C7]'
              }`}
            >
              <MessageSquareWarning className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>تقديم شكوى أو مقترح سري</span>
            </button>
          </div>
        )}

        {showReformPillars && (
          <div
            className={`hidden sm:flex pt-2.5 border-t flex-wrap items-center gap-x-4 gap-y-1.5 text-xs ${
              isPrimaryBandHero
                ? 'border-white/15 text-white/90'
                : 'itsu-border-theme itsu-primary-text'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isPrimaryBandHero ? 'bg-[#6EE7B7]' : 'bg-[#10B981]'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold">الهوية المؤسسية الثابتة</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isPrimaryBandHero ? 'bg-[#7DD3FC]' : 'bg-[#0284C7]'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold">المشاركة برقم القيد</span>
            </div>
            <div className="flex items-center gap-1.5">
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
    <div aria-busy={isSettingsLoading || undefined} className="space-y-4 sm:space-y-5">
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
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg itsu-btn-growth-gradient text-xs font-bold shrink-0 whitespace-nowrap"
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
          aria-label={hasSlideshow ? 'معرض صور الواجهة الرئيسية' : undefined}
          onMouseEnter={() => hasSlideshow && setIsInteracting(true)}
          onMouseLeave={() => hasSlideshow && setIsInteracting(false)}
          onFocusCapture={() => hasSlideshow && setIsInteracting(true)}
          onBlurCapture={() => hasSlideshow && setIsInteracting(false)}
          className={`relative overflow-hidden ${heroWrapperSurfaceClass} ${heroRadiusClass} shadow-[0_8px_28px_rgba(15,23,42,0.14)]`}
        >
          {/* Top Full-Width Zero-Crop Showcase Stage */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`relative w-full overflow-hidden bg-[#091526] border-b ${
              isPrimaryBandHero ? 'border-white/10' : 'itsu-border-theme'
            } ${
              hasSlideshow ? 'h-[175px] sm:h-[320px] lg:h-[400px]' : ''
            }`}
          >
            {hasSlideshow ? (
              slides.map((slide, idx) => {
                const isCurrent = idx === safeIndex;
                const failed = Boolean(failedSlideIds[slide.id]);
                return (
                  <div
                    key={slide.id}
                    aria-hidden={!isCurrent}
                    className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${
                      isCurrent ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                    }`}
                  >
                    {!failed ? (
                      <>
                        <img
                          src={slide.imageUrl}
                          alt=""
                          aria-hidden="true"
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none select-none"
                        />
                        <img
                          src={slide.imageUrl}
                          alt={slide.caption || 'صورة واجهة اتحاد طلبة كلية تقنية المعلومات'}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          fetchPriority={idx === 0 ? 'high' : 'auto'}
                          referrerPolicy="no-referrer"
                          onError={() => markSlideFailed(slide.id)}
                          className="relative z-10 w-full h-full object-contain object-center"
                        />
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-8 text-center text-sm itsu-primary-muted">
                        {institutionLabel} — مركز الأنشطة والمشاريع الطلابية
                      </div>
                    )}
                  </div>
                );
              })
            ) : !failedSlideIds[activeSlide.id] ? (
              <div className="relative w-full overflow-hidden">
                <img
                  src={activeSlide.imageUrl}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none select-none"
                />
                <img
                  src={activeSlide.imageUrl}
                  alt={activeSlide.caption || 'صورة واجهة اتحاد طلبة كلية تقنية المعلومات'}
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  onError={() => markSlideFailed(activeSlide.id)}
                  className="relative z-10 w-full h-auto max-h-[280px] sm:max-h-[400px] lg:max-h-[460px] object-contain mx-auto block"
                />
              </div>
            ) : (
              <div className="h-[180px] sm:h-[240px] flex items-center justify-center p-8 text-center text-sm itsu-primary-muted">
                {institutionLabel} — مركز الأنشطة والمشاريع الطلابية
              </div>
            )}

            {(activeSlide?.caption || hasSlideshow) && (
              <div
                className={`absolute inset-x-0 bottom-0 z-20 px-4 py-2.5 sm:px-6 sm:py-3 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-center gap-3 ${
                  activeSlide?.caption ? 'justify-between' : 'justify-center'
                }`}
              >
                {activeSlide?.caption && (
                  <span className="truncate font-display text-xs sm:text-sm font-semibold text-white drop-shadow-xs">
                    {activeSlide.caption}
                  </span>
                )}
                {hasSlideshow && renderSlideDots()}
              </div>
            )}
          </div>

          {/* Bottom Content Band — Unobstructed Text, Actions & Stats */}
          <div className="relative p-4 sm:p-8 lg:p-10">
            {useHexBackdrop && (
              <div
                className={`pointer-events-none absolute inset-0 ${
                  isPrimaryBandHero ? 'itsu-hex-grid opacity-55' : 'itsu-hex-grid-sky opacity-65'
                }`}
                aria-hidden="true"
              />
            )}
            <div className="relative lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
              <motion.div
                initial={isLiteMode ? false : { opacity: 0, y: 12 }}
                animate={isLiteMode ? undefined : { opacity: 1, y: 0 }}
                transition={isLiteMode ? undefined : { duration: 0.45, ease: LUXURY_EASE }}
                className="relative lg:col-span-8 max-w-3xl space-y-2.5 sm:space-y-5"
              >
                <div className={`inline-flex items-center gap-2 text-xs sm:text-[13px] ${heroBadgeColorClass}`}>
                  <ItsuMark theme={isPrimaryBandHero ? 'light' : 'dark'} size={22} />
                  <span>{resolvedHome.heroBadge}</span>
                </div>
                <h1 className={`font-display text-[1.45rem] sm:text-5xl font-extrabold leading-[1.2] text-balance ${heroTitleColorClass}`}>
                  {resolvedHome.heroTitle}
                </h1>
                <p className={`text-[13px] sm:text-base leading-relaxed max-w-2xl line-clamp-2 sm:line-clamp-none ${heroSubtitleColorClass}`}>
                  {resolvedHome.heroSubtitle}
                </p>
                {renderHeroButtons()}
                {renderHeroMetaBar()}
              </motion.div>
              {isPrimaryBandHero && (
                <div className="lg:col-span-4 flex justify-center">
                  <Hero3DEmblemStage brandCode={brandCode} />
                </div>
              )}
            </div>
          </div>
        </section>
      ) : resolvedHome.heroLayout === 'banner_backdrop' ? (
        <section
          aria-roledescription={hasSlideshow ? 'carousel' : undefined}
          aria-label={hasSlideshow ? 'معرض صور الواجهة الرئيسية' : undefined}
          onMouseEnter={() => hasSlideshow && setIsInteracting(true)}
          onMouseLeave={() => hasSlideshow && setIsInteracting(false)}
          onFocusCapture={() => hasSlideshow && setIsInteracting(true)}
          onBlurCapture={() => hasSlideshow && setIsInteracting(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`relative overflow-hidden itsu-gradient-bg border border-white/15 ${heroRadiusClass} shadow-[0_8px_28px_rgba(15,23,42,0.14)]`}
        >
          {useHexBackdrop && (
            <div
              className="itsu-hero-hex-overlay pointer-events-none absolute inset-0 itsu-hex-grid opacity-60"
              aria-hidden="true"
            />
          )}
          <div className="relative p-4 sm:p-10 lg:p-12">
            {slides.map((slide, idx) => {
              if (failedSlideIds[slide.id]) return null;
              const isCurrent = idx === safeIndex;
              return (
                <img
                  key={slide.id}
                  src={slide.imageUrl}
                  alt={slide.caption || 'صورة واجهة اتحاد طلبة كلية تقنية المعلومات'}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  referrerPolicy="no-referrer"
                  onError={() => markSlideFailed(slide.id)}
                  className={`itsu-hero-backdrop-img absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-700 motion-reduce:transition-none ${
                    isCurrent ? 'opacity-25' : 'opacity-0'
                  }`}
                />
              );
            })}
            <div className="absolute inset-0 itsu-hero-scrim pointer-events-none" aria-hidden="true" />

            <div className="relative lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
              <motion.div
                initial={isLiteMode ? false : { opacity: 0, y: 12 }}
                animate={isLiteMode ? undefined : { opacity: 1, y: 0 }}
                transition={isLiteMode ? undefined : { duration: 0.48, ease: LUXURY_EASE }}
                className="relative lg:col-span-8 max-w-3xl space-y-3.5 sm:space-y-5"
              >
                <div className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-bold opacity-95">
                  <ItsuMark theme="light" size={22} />
                  <span>{resolvedHome.heroBadge}</span>
                </div>
                <h1 className="font-display text-[1.6rem] sm:text-5xl font-extrabold leading-[1.2] text-balance">
                  {resolvedHome.heroTitle}
                </h1>
                <p className="text-[13px] sm:text-base opacity-90 leading-relaxed max-w-2xl">
                  {resolvedHome.heroSubtitle}
                </p>
                {renderHeroButtons()}
                {hasSlideshow && (
                  <div className="px-3 py-1 rounded-lg bg-black/25 border border-white/10 backdrop-blur-[2px] flex flex-nowrap items-center justify-between gap-2 text-[11px] sm:text-xs text-white/95">
                    {activeSlide?.caption &&
                    !(hasSlideshow && activeSlide.caption === 'مختبرات الكلية · مشاريع وأنشطة الطلبة') ? (
                      <span className="min-w-0 truncate font-semibold">{activeSlide.caption}</span>
                    ) : (
                      <span className="min-w-0 truncate font-semibold opacity-90">
                        شريحة {safeIndex + 1} من {slides.length}
                      </span>
                    )}
                    {renderSlideDots()}
                  </div>
                )}
                {renderHeroMetaBar()}
              </motion.div>
              <div className="lg:col-span-4 flex justify-center">
                <Hero3DEmblemStage brandCode={brandCode} />
              </div>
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
                isPrimaryBandHero ? 'itsu-hex-grid opacity-60' : 'itsu-hex-grid-sky opacity-65'
              }`}
              aria-hidden="true"
            />
          )}
          <div className="relative p-6 sm:p-8 lg:p-10 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
            <motion.div
              initial={isLiteMode ? false : { opacity: 0, y: 10 }}
              animate={isLiteMode ? undefined : { opacity: 1, y: 0 }}
              transition={isLiteMode ? undefined : { duration: 0.42, ease: LUXURY_EASE }}
              className={`${isPrimaryBandHero ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-5`}
            >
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
            </motion.div>
            {isPrimaryBandHero && (
              <div className="lg:col-span-4 flex justify-center">
                <Hero3DEmblemStage brandCode={brandCode} />
              </div>
            )}
          </div>
        </section>
      ) : (
        <section
          className={`relative overflow-hidden ${heroWrapperSurfaceClass} ${heroRadiusClass} shadow-[0_8px_28px_rgba(15,23,42,0.1)]`}
        >
          {useHexBackdrop && (
            <div
              className={`pointer-events-none absolute top-0 left-0 w-72 h-72 ${
                isPrimaryBandHero ? 'itsu-hex-grid opacity-60' : 'itsu-hex-grid-sky opacity-65'
              }`}
              aria-hidden="true"
            />
          )}
          <div className="relative p-3.5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-8 lg:gap-10 items-stretch">
            <motion.div
              initial={isLiteMode ? false : { opacity: 0, y: 12 }}
              animate={isLiteMode ? undefined : { opacity: 1, y: 0 }}
              transition={isLiteMode ? undefined : { duration: 0.45, ease: LUXURY_EASE }}
              className="relative lg:col-span-7 flex flex-col justify-between gap-3 sm:gap-7"
            >
              <div className="space-y-2.5 sm:space-y-4">
                <div className={`inline-flex items-center gap-2 text-xs sm:text-[13px] ${heroBadgeColorClass}`}>
                  <ItsuMark theme={isPrimaryBandHero ? 'light' : 'dark'} size={22} />
                  <span>{resolvedHome.heroBadge}</span>
                </div>

                <h1 className={`font-display text-[1.45rem] sm:text-5xl font-extrabold leading-[1.2] text-balance ${heroTitleColorClass}`}>
                  {resolvedHome.heroTitle}
                </h1>

                <p className={`text-[13px] sm:text-base leading-relaxed max-w-xl line-clamp-2 sm:line-clamp-none ${heroSubtitleColorClass}`}>
                  {resolvedHome.heroSubtitle}
                </p>

                {renderHeroButtons()}
              </div>

              {renderHeroMetaBar()}
            </motion.div>

            <div className="order-first lg:order-none lg:col-span-5">
              <div
                aria-roledescription={hasSlideshow ? 'carousel' : undefined}
                aria-label={hasSlideshow ? 'معرض صور الواجهة الرئيسية' : undefined}
                onMouseEnter={() => hasSlideshow && setIsInteracting(true)}
                onMouseLeave={() => hasSlideshow && setIsInteracting(false)}
                onFocusCapture={() => hasSlideshow && setIsInteracting(true)}
                onBlurCapture={() => hasSlideshow && setIsInteracting(false)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className={`relative h-[168px] sm:h-[280px] lg:h-full lg:min-h-[300px] ${radiusClass} overflow-hidden border ${
                  isPrimaryBandHero ? 'border-white/15' : 'itsu-border-theme'
                } bg-[#091526]`}
              >
                {slides.map((slide, idx) => {
                  const isCurrent = idx === safeIndex;
                  const failed = Boolean(failedSlideIds[slide.id]);
                  return (
                    <div
                      key={slide.id}
                      aria-hidden={!isCurrent}
                      className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${
                        isCurrent ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                      }`}
                    >
                      {!failed ? (
                        <>
                          <img
                            src={slide.imageUrl}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none select-none"
                          />
                          <img
                            src={slide.imageUrl}
                            alt={slide.caption || 'طلبة كلية تقنية المعلومات خلال جلسة عمل ومشاريع تقنية داخل مختبرات الكلية'}
                            fetchPriority={idx === 0 ? 'high' : 'auto'}
                            referrerPolicy="no-referrer"
                            onError={() => markSlideFailed(slide.id)}
                            className="relative z-10 w-full h-full object-contain object-center"
                          />
                        </>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-8 text-center text-sm itsu-primary-muted">
                          {institutionLabel} — مركز الأنشطة والمشاريع الطلابية
                        </div>
                      )}
                    </div>
                  );
                })}

                {(activeSlide?.caption || hasSlideshow) && (
                  <div className="absolute inset-x-0 bottom-0 z-20 px-4 py-3 sm:p-5 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white space-y-2">
                    {activeSlide?.caption && (
                      <div className="font-display text-xs sm:text-base font-bold leading-snug drop-shadow-xs">
                        {activeSlide.caption}
                      </div>
                    )}
                    {hasSlideshow && renderSlideDots()}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
