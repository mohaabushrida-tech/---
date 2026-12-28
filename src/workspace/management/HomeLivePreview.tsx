/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: HomeLivePreview
 */
import { Monitor, Smartphone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import heroCampusImg from '../../assets/images/hero_itsu_tech_lab.webp';
import type {
  HomeCardRadiusStyle,
  HomeChromeStyle,
  HomeDisplaySystem,
  HomeHeroLayout,
  HomeHeroMediaMode,
  HomeHeroSlide,
  HomeHeroSurfaceStyle,
  HomeSectionHeadingOverride,
  HomeSectionKey,
  HomeServiceCardConfig,
} from '../../types/itsu';
import { HOME_SECTION_META, resolveHeroSlidesForDisplay } from '../../utils/portal/homeConfig';
import { SAFE_DEFAULT_BRAND, type ResolvedPreviewTokens } from './customizerTypes';

interface HomeLivePreviewProps {
  previewDevice: 'desktop' | 'mobile';
  onChangeDevice: (device: 'desktop' | 'mobile') => void;
  previewTokens: ResolvedPreviewTokens;
  displaySystem: HomeDisplaySystem;
  chromeStyle: HomeChromeStyle;
  cardRadius: HomeCardRadiusStyle;
  heroLayout: HomeHeroLayout;
  heroSurfaceStyle: HomeHeroSurfaceStyle;
  spotlightEnabled: boolean;
  spotlightText: string;
  spotlightLinkLabel: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  heroMediaMode: HomeHeroMediaMode;
  heroImageUrl: string;
  heroImageCaption: string;
  heroSlides: HomeHeroSlide[];
  heroSlideIntervalSec: number;
  defaultHeroBadge: string;
  defaultHeroTitle: string;
  defaultHeroSubtitle: string;
  defaultHeroImageCaption: string;
  defaultFooterSummary: string;
  footerSummary: string;
  servicesGridColumns: 2 | 4;
  serviceCards: HomeServiceCardConfig[];
  visibleSections: Record<HomeSectionKey, boolean>;
  sectionOrder: HomeSectionKey[];
  sectionHeadings: Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>>;
}

export function HomeLivePreview({
  previewDevice,
  onChangeDevice,
  previewTokens,
  displaySystem,
  chromeStyle,
  cardRadius,
  heroLayout,
  heroSurfaceStyle,
  spotlightEnabled,
  spotlightText,
  spotlightLinkLabel,
  heroBadge,
  heroTitle,
  heroSubtitle,
  heroPrimaryCtaLabel,
  heroSecondaryCtaLabel,
  heroMediaMode,
  heroImageUrl,
  heroImageCaption,
  heroSlides,
  heroSlideIntervalSec,
  defaultHeroBadge,
  defaultHeroTitle,
  defaultHeroSubtitle,
  defaultHeroImageCaption,
  defaultFooterSummary,
  footerSummary,
  servicesGridColumns,
  serviceCards,
  visibleSections,
  sectionOrder,
  sectionHeadings,
}: HomeLivePreviewProps) {
  const previewRadius =
    cardRadius === 'sharp' ? 'rounded-md' : cardRadius === 'soft' ? 'rounded-2xl' : 'rounded-xl';
  const previewIsPrimaryHeader = chromeStyle === 'dual_primary';
  const previewUsePrimaryFooter = chromeStyle !== 'light_clean';
  const previewIsDarkHero =
    heroSurfaceStyle === 'primary_band' ||
    heroLayout === 'banner_backdrop';

  const slides = useMemo(
    () =>
      resolveHeroSlidesForDisplay(
        {
          heroMediaMode,
          heroSlides,
          heroImageUrl,
          heroImageCaption: heroImageCaption || defaultHeroImageCaption,
        },
        heroCampusImg
      ),
    [heroMediaMode, heroSlides, heroImageUrl, heroImageCaption, defaultHeroImageCaption]
  );

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const safeSlideIndex = activeSlideIndex < slides.length ? activeSlideIndex : 0;
  const activeSlide = slides[safeSlideIndex] ?? slides[0];
  const hasMultipleSlides = slides.length > 1;

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [heroMediaMode, slides.length]);

  useEffect(() => {
    if (!hasMultipleSlides || heroSlideIntervalSec <= 0) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    }, heroSlideIntervalSec * 1000);
    return () => window.clearInterval(timer);
  }, [hasMultipleSlides, heroSlideIntervalSec, slides.length]);

  return (
    <div className="xl:col-span-5 xl:sticky xl:top-[132px] space-y-3">
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">معاينة حية قبل النشر</span>
            <span className="block text-[11px] text-[#475569] dark:text-[#94A3B8]">معاينة التخطيط ضمن الهوية الموحدة الثابتة</span>
          </div>
          <div className="inline-flex items-center gap-1 bg-[#F8FAFC] dark:bg-[#13263E] border border-[#E2E8F0] dark:border-[#203959] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => onChangeDevice('desktop')}
              aria-label="معاينة سطح المكتب"
              className={`px-2 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                previewDevice === 'desktop' ? 'itsu-btn-primary' : 'text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              <Monitor className="w-3 h-3" aria-hidden="true" />
              <span>شاشة</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeDevice('mobile')}
              aria-label="معاينة الهاتف"
              className={`px-2 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                previewDevice === 'mobile' ? 'itsu-btn-primary' : 'text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              <Smartphone className="w-3 h-3" aria-hidden="true" />
              <span>هاتف</span>
            </button>
          </div>
        </div>

        <div
          className={`mx-auto transition-all duration-200 ${previewRadius} border overflow-hidden ${
            previewDevice === 'mobile' ? 'max-w-[260px]' : 'w-full'
          }`}
          style={{
            backgroundColor: previewTokens.bgHex,
            borderColor: previewTokens.borderHex,
            color: previewTokens.primaryHex,
          }}
        >
          {/* Top 60/30/10 Ribbon + Header */}
          <div
            className="h-[3px] w-full"
            style={{ backgroundImage: previewTokens.identityRibbonGradientCss }}
          />
          <div
            className="px-3 py-2 flex items-center justify-between text-[11px] border-b"
            style={{
              backgroundColor: previewIsPrimaryHeader
                ? previewTokens.primaryHex
                : previewTokens.surfaceHex,
              backgroundImage: previewIsPrimaryHeader ? previewTokens.heroGradientCss : undefined,
              color: previewIsPrimaryHeader
                ? previewTokens.primaryContrastTextHex
                : previewTokens.primaryHex,
              borderColor: previewTokens.borderHex,
            }}
          >
            <span className="font-display font-extrabold truncate">{SAFE_DEFAULT_BRAND.unionName}</span>
            <span
              className="px-2 py-0.5 rounded font-bold shrink-0 text-[10px]"
              style={{
                backgroundColor: previewTokens.interactiveHex,
                color: previewTokens.interactiveContrastTextHex,
              }}
            >
              دخول
            </span>
          </div>

          <div className="p-3 space-y-2.5">
            {spotlightEnabled && spotlightText.trim() && (
              <div
                className={`px-2.5 py-1.5 ${previewRadius} flex items-center justify-between gap-2 text-[9px]`}
                style={{
                  backgroundColor: previewTokens.primaryHex,
                  backgroundImage: previewTokens.heroGradientCss,
                  color: previewTokens.primaryContrastTextHex,
                }}
              >
                <span className="truncate">{spotlightText}</span>
                <span
                  className="px-1.5 py-0.5 rounded font-bold shrink-0"
                  style={{ backgroundColor: '#047857', color: '#FFFFFF' }}
                >
                  {spotlightLinkLabel || 'عرض'}
                </span>
                {displaySystem === 'sovereign_hex' && (
                <div
                  className={`relative pt-2 border-t flex flex-wrap items-center gap-x-2 gap-y-1 text-[8px] font-semibold ${
                    previewIsDarkHero ? 'border-white/15 text-white/85' : 'border-[#E2E8F0] text-[#334155]'
                  }`}
                >
                  <span>• الهوية الثابتة</span>
                  <span>• رقم القيد</span>
                  <span>• الشفافية والأثر</span>
                </div>
              )}
              {displaySystem === 'impact_showcase' && (
                <div
                  className="relative h-1 rounded-full w-full"
                  style={{ backgroundImage: previewTokens.accentBarGradientCss }}
                />
              )}
            </div>
            )}

            {/* Preview Hero */}
            <div
              className={`relative ${previewRadius} border overflow-hidden`}
              style={{
                backgroundColor: previewIsDarkHero
                  ? previewTokens.primaryHex
                  : heroSurfaceStyle === 'tinted'
                    ? previewTokens.primarySoftHex
                    : previewTokens.surfaceHex,
                backgroundImage: previewIsDarkHero
                  ? previewTokens.heroGradientCss
                  : heroSurfaceStyle === 'tinted'
                    ? previewTokens.softGradientCss
                    : undefined,
                color: previewIsDarkHero
                  ? previewTokens.primaryContrastTextHex
                  : previewTokens.primaryHex,
                borderColor: previewTokens.borderHex,
              }}
            >
              {heroLayout === 'banner' && activeSlide && (
                <div className={`relative w-full h-24 sm:h-28 bg-[#091526] overflow-hidden border-b ${previewIsDarkHero ? 'border-white/10' : 'border-[#E2E8F0]'}`}>
                  <img
                    src={activeSlide.imageUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-lg opacity-40 scale-110"
                  />
                  <img
                    src={activeSlide.imageUrl}
                    alt={activeSlide.caption || 'معاينة صورة الواجهة'}
                    referrerPolicy="no-referrer"
                    className="relative z-10 w-full h-full object-contain"
                  />
                  {(activeSlide.caption || hasMultipleSlides) && (
                    <div className="absolute inset-x-0 bottom-0 z-20 px-2 py-1 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between gap-2 text-[8px] text-white">
                      <span className="truncate">{activeSlide.caption}</span>
                      {hasMultipleSlides && (
                        <div className="flex items-center gap-1 shrink-0">
                          {slides.map((s, idx) => (
                            <button
                              key={s.id}
                              type="button"
                              aria-label={`معاينة شريحة الغلاف ${idx + 1}`}
                              onClick={() => setActiveSlideIndex(idx)}
                              className={`h-1 rounded-full transition-all ${
                                idx === safeSlideIndex ? 'w-3 bg-white' : 'w-1 bg-white/45'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {heroLayout === 'banner_backdrop' && activeSlide && (
                <img
                  src={activeSlide.imageUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-25"
                />
              )}

              <div className="relative p-3 space-y-2">
                {displaySystem !== 'clean_editorial' && (
                  <div
                    className={`pointer-events-none absolute inset-0 ${
                      previewIsDarkHero ? 'itsu-hex-grid opacity-30' : 'itsu-hex-grid-sky opacity-25'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <div
                  className={`relative grid gap-2.5 items-center ${
                    heroLayout === 'split' && previewDevice === 'desktop'
                      ? 'grid-cols-12'
                      : 'grid-cols-1'
                  }`}
                >
                  <div
                    className={
                      heroLayout === 'split' && previewDevice === 'desktop'
                        ? 'col-span-7 space-y-1.5'
                        : 'space-y-1.5'
                    }
                  >
                    <div
                      className="text-[9.5px] font-bold truncate"
                      style={{
                        color: previewIsDarkHero
                          ? previewTokens.primaryMutedOnContrastHex
                          : previewTokens.interactiveOnBgTextHex,
                      }}
                    >
                      {heroBadge || defaultHeroBadge}
                    </div>
                    <div className="font-display text-xs font-extrabold leading-snug line-clamp-2">
                      {heroTitle || defaultHeroTitle}
                    </div>
                    <p
                      className="text-[9.5px] leading-relaxed line-clamp-2"
                      style={{
                        color: previewIsDarkHero
                          ? previewTokens.primaryMutedOnContrastHex
                          : previewTokens.mutedTextHex,
                      }}
                    >
                      {heroSubtitle || defaultHeroSubtitle}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded text-[9.5px] font-bold"
                        style={{
                          backgroundColor: previewTokens.interactiveHex,
                          color: previewTokens.interactiveContrastTextHex,
                        }}
                      >
                        {heroPrimaryCtaLabel || 'طلب عضوية الاتحاد'}
                      </span>
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded text-[9.5px] font-semibold border"
                        style={{
                          borderColor: previewIsDarkHero
                            ? 'rgba(255,255,255,0.35)'
                            : previewTokens.borderHex,
                        }}
                      >
                        {heroSecondaryCtaLabel || 'دخول الأعضاء'}
                      </span>
                    </div>
                    {heroLayout === 'banner_backdrop' && hasMultipleSlides && (
                      <div className="flex items-center justify-between gap-2 pt-1 text-[8px] text-white/90">
                        <span className="truncate">{activeSlide?.caption}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {slides.map((s, idx) => (
                            <button
                              key={s.id}
                              type="button"
                              aria-label={`معاينة شريحة الخلفية ${idx + 1}`}
                              onClick={() => setActiveSlideIndex(idx)}
                              className={`h-1 rounded-full transition-all ${
                                idx === safeSlideIndex ? 'w-3 bg-white' : 'w-1 bg-white/45'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {heroLayout === 'split' && activeSlide && (
                    <div className={previewDevice === 'desktop' ? 'col-span-5' : ''}>
                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#0F172A] relative">
                        <img
                          src={activeSlide.imageUrl}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-lg opacity-40 scale-110"
                        />
                        <img
                          src={activeSlide.imageUrl}
                          alt={activeSlide.caption || 'معاينة صورة الواجهة'}
                          referrerPolicy="no-referrer"
                          className="relative z-10 w-full h-full object-contain"
                        />
                        <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />
                        <div className="absolute inset-x-0 bottom-0 z-20 p-1.5 text-[8.5px] text-white space-y-1">
                          <div className="truncate">{activeSlide.caption}</div>
                          {hasMultipleSlides && (
                            <div className="flex items-center gap-1">
                              {slides.map((s, idx) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  aria-label={`معاينة الشريحة ${idx + 1}`}
                                  onClick={() => setActiveSlideIndex(idx)}
                                  className={`h-1 rounded-full transition-all ${
                                    idx === safeSlideIndex
                                      ? 'w-3 bg-white'
                                      : 'w-1 bg-white/45 hover:bg-white/75'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                {displaySystem === 'sovereign_hex' && (
                  <div
                    className={`relative pt-2 border-t flex flex-wrap items-center gap-x-2 gap-y-1 text-[8px] font-semibold ${
                      previewIsDarkHero ? 'border-white/15 text-white/85' : 'border-[#E2E8F0] text-[#334155]'
                    }`}
                  >
                    <span>• الهوية الثابتة</span>
                    <span>• رقم القيد</span>
                    <span>• الشفافية والأثر</span>
                  </div>
                )}
                {displaySystem === 'impact_showcase' && (
                  <div
                    className="relative h-1 rounded-full w-full"
                    style={{ backgroundImage: previewTokens.accentBarGradientCss }}
                  />
                )}
              </div>
            </div>

            {visibleSections.services && (
              <div
                className={`grid gap-1.5 ${
                  previewDevice === 'mobile'
                    ? 'grid-cols-2'
                    : servicesGridColumns === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-4'
                }`}
              >
                {serviceCards
                  .filter((c) => c.visible)
                  .map((c) => (
                    <div
                      key={c.id}
                      className={`${previewRadius} border p-1.5 text-[8.5px] font-bold truncate`}
                      style={{
                        backgroundColor: previewTokens.surfaceHex,
                        borderColor: previewTokens.borderHex,
                        color: previewTokens.primaryHex,
                      }}
                    >
                      {c.title}
                    </div>
                  ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1 pt-0.5">
              {sectionOrder
                .filter((key) => visibleSections[key])
                .map((key, idx) => (
                  <span
                    key={key}
                    className="px-1.5 py-0.5 rounded border text-[9px] font-semibold"
                    style={{
                      backgroundColor: previewTokens.surfaceHex,
                      borderColor: previewTokens.borderHex,
                      color: previewTokens.primaryHex,
                    }}
                  >
                    {idx + 1}. {sectionHeadings[key]?.title?.trim() || HOME_SECTION_META[key].defaultTitle}
                  </span>
                ))}
            </div>
          </div>

          <div
            className="px-3 py-2 text-[9px] border-t truncate"
            style={{
              backgroundColor: previewUsePrimaryFooter
                ? previewTokens.primaryHex
                : previewTokens.surfaceHex,
              backgroundImage: previewUsePrimaryFooter ? previewTokens.heroGradientCss : undefined,
              color: previewUsePrimaryFooter
                ? previewTokens.primaryMutedOnContrastHex
                : previewTokens.mutedTextHex,
              borderColor: previewTokens.borderHex,
            }}
          >
            {footerSummary || defaultFooterSummary}
          </div>
        </div>
      </div>
    </div>
  );
}
