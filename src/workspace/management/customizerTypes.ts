/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: CustomizerEditorTab، SAFE_DEFAULT_BRAND، ResolvedPreviewTokens، buildHomeCustomizerSnapshot، getDefaultCustomizerHeroCopy
 */
import { SEED_UNION_SETTINGS } from '../../data/seedData';
import type {
  BrandIdentityConfig,
  HomeHeroMediaMode,
  HomeHeroSlide,
  UnionSettings,
} from '../../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../../utils/media/cardVerification';
import {
  DEFAULT_HERO_COPY,
  DEFAULT_HOME_SECTION_ORDER,
  resolveAccessibleThemeTokens,
} from '../../utils/portal/homeConfig';

export type CustomizerEditorTab = 'hero' | 'sections' | 'services';

export const SAFE_DEFAULT_BRAND: BrandIdentityConfig = SEED_UNION_SETTINGS.brandIdentity ?? {
  unionName: 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode: 'ITSU',
  institutionLabel: 'كلية تقنية المعلومات',
  universityLabel: 'جامعة سبها',
  academicYear: '2026 / 2027',
  officialEmail: 'itsu@fit.sebhau.edu.ly',
  officialDomain: OFFICIAL_PORTAL_DISPLAY,
  neutralColorHex: '#F8FAFC',
  primaryColorHex: '#0F172A',
  secondaryColorHex: '#0284C7',
};

export type ResolvedPreviewTokens = ReturnType<typeof resolveAccessibleThemeTokens>;

export function buildHomeCustomizerSnapshot(params: {
  neutralColorHex: string;
  primaryColorHex: string;
  secondaryColorHex: string;
  themePresetId: string;
  gradientBlendMode: string;
  displaySystem: string;
  chromeStyle: string;
  cardRadius: string;
  heroLayout: string;
  heroSurfaceStyle: string;
  showHeroStatsBar: boolean;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaTarget: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaTarget: string;
  heroMediaMode: HomeHeroMediaMode;
  heroImageUrl: string;
  heroImageCaption: string;
  heroSlides: HomeHeroSlide[];
  heroSlideIntervalSec: number;
  spotlightEnabled: boolean;
  spotlightText: string;
  spotlightLinkLabel: string;
  spotlightTarget: string;
  hideEmptyPublicSections: boolean;
  visibleSections: Record<string, boolean>;
  sectionOrder: string[];
  sectionHeadings: Record<string, { kicker?: string; title?: string } | undefined>;
  mediaLayout: string;
  newsLimit: number;
  eventsLimit: number;
  committeesLimit: number;
  mediaLimit: number;
  showCommitteeSupervisor: boolean;
  servicesGridColumns: number;
  serviceCards: unknown;
  footerSummary: string;
}): string {
  return JSON.stringify({
    neutralColorHex: params.neutralColorHex.trim().toUpperCase(),
    primaryColorHex: params.primaryColorHex.trim().toUpperCase(),
    secondaryColorHex: params.secondaryColorHex.trim().toUpperCase(),
    themePresetId: params.themePresetId,
    gradientBlendMode: params.gradientBlendMode,
    displaySystem: params.displaySystem,
    chromeStyle: params.chromeStyle,
    cardRadius: params.cardRadius,
    heroLayout: params.heroLayout,
    heroSurfaceStyle: params.heroSurfaceStyle,
    showHeroStatsBar: params.showHeroStatsBar,
    heroBadge: params.heroBadge.trim(),
    heroTitle: params.heroTitle.trim(),
    heroSubtitle: params.heroSubtitle.trim(),
    heroPrimaryCtaLabel: params.heroPrimaryCtaLabel.trim(),
    heroPrimaryCtaTarget: params.heroPrimaryCtaTarget,
    heroSecondaryCtaLabel: params.heroSecondaryCtaLabel.trim(),
    heroSecondaryCtaTarget: params.heroSecondaryCtaTarget,
    heroMediaMode: params.heroMediaMode,
    heroImageUrl: params.heroImageUrl.trim(),
    heroImageCaption: params.heroImageCaption.trim(),
    heroSlides: params.heroSlides.map((s) => ({
      id: s.id.trim(),
      imageUrl: s.imageUrl.trim(),
      caption: (s.caption ?? '').trim(),
    })),
    heroSlideIntervalSec: params.heroSlideIntervalSec,
    spotlightEnabled: params.spotlightEnabled,
    spotlightText: params.spotlightText.trim(),
    spotlightLinkLabel: (params.spotlightLinkLabel || 'التفاصيل والتسجيل').trim(),
    spotlightTarget: params.spotlightTarget,
    hideEmptyPublicSections: params.hideEmptyPublicSections,
    visibleSections: params.visibleSections,
    sectionOrder: params.sectionOrder,
    sectionHeadings: DEFAULT_HOME_SECTION_ORDER.map((k) => ({
      k,
      kicker: params.sectionHeadings?.[k]?.kicker?.trim() || '',
      title: params.sectionHeadings?.[k]?.title?.trim() || '',
    })),
    mediaLayout: params.mediaLayout,
    newsLimit: params.newsLimit,
    eventsLimit: params.eventsLimit,
    committeesLimit: params.committeesLimit,
    mediaLimit: params.mediaLimit,
    showCommitteeSupervisor: params.showCommitteeSupervisor,
    servicesGridColumns: params.servicesGridColumns,
    serviceCards: params.serviceCards,
    footerSummary: params.footerSummary.trim(),
  });
}

export function getDefaultCustomizerHeroCopy(unionSettings: UnionSettings) {
  return {
    badge: `${SAFE_DEFAULT_BRAND.institutionLabel} · ${unionSettings.activeTermLabel || '2026 / 2027'}`,
    title: SAFE_DEFAULT_BRAND.unionName,
    subtitle: DEFAULT_HERO_COPY.subtitle,
    primaryCtaLabel: DEFAULT_HERO_COPY.primaryCtaLabelGuest,
    secondaryCtaLabel: DEFAULT_HERO_COPY.secondaryCtaLabelGuest,
    heroImageCaption: DEFAULT_HERO_COPY.heroImageCaption,
    footerSummary: `${SAFE_DEFAULT_BRAND.unionName} (${SAFE_DEFAULT_BRAND.unionCode}) · ${SAFE_DEFAULT_BRAND.universityLabel} · مبنى الأنشطة الطلابية`,
  };
}
