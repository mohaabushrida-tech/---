/**
 * تعريفات البيانات وأنواع TypeScript
 * أبرز الصادرات: NavSection، PublicMetricsMode، PublicMetricsConfig، BrandIdentityConfig، HomeSectionKey
 */
export type NavSection =
  | 'overview'
  | 'news'
  | 'membership'
  | 'initiatives'
  | 'events'
  | 'guide'
  | 'support'
  | 'committee_hub'
  | 'studio_tech'
  | 'studio_academic'
  | 'studio_activities'
  | 'studio_pr'
  | 'studio_presidency'
  | 'tasks'
  | 'committees_admin'
  | 'media_admin'
  | 'media_studio'
  | 'official_templates'
  | 'resources'
  | 'calendar'
  | 'showcase'
  | 'faculty'
  | 'dashboard';

export type PublicMetricsMode = 'prep_hidden' | 'manual_override' | 'live_auto';

export interface PublicMetricsConfig {
  mode: PublicMetricsMode;
  completionRate?: number;
  beneficiariesCount?: number;
  satisfactionScore?: number;
  headline?: string;
  note?: string;
  showCommitteeTargetsPublicly?: boolean;
}

export interface BrandIdentityConfig {
  unionName: string;
  unionCode: string;
  institutionLabel: string;
  universityLabel: string;
  academicYear?: string;
  officialEmail: string;
  officialDomain: string;
  neutralColorHex: string;
  primaryColorHex: string;
  secondaryColorHex: string;
}

export type HomeSectionKey =
  | 'services'
  | 'news_events'
  | 'committees'
  | 'metrics'
  | 'media';

export type HomeThemePresetId =
  | 'academic_sky'
  | 'campus_emerald'
  | 'executive_navy'
  | 'sandstone_classic'
  | 'custom';

export type HomeGradientBlendMode =
  | 'tri_brand'
  | 'navy_sky'
  | 'sky_emerald'
  | 'horizon_mesh';

export type HomeHeroLayout = 'split' | 'banner' | 'banner_backdrop' | 'compact';
export type HomeHeroMediaMode = 'single' | 'slideshow';
export type HomeHeroSurfaceStyle = 'surface' | 'primary_band' | 'tinted';
export type HomeChromeStyle = 'primary_footer' | 'dual_primary' | 'light_clean';
export type HomeCardRadiusStyle = 'sharp' | 'balanced' | 'soft';
export type HomeMediaLayout = 'editorial' | 'grid' | 'compact';
export type HomeDisplaySystem = 'sovereign_hex' | 'clean_editorial' | 'impact_showcase';
export type HomeCtaTarget =
  | 'membership'
  | 'initiatives'
  | 'events'
  | 'news'
  | 'guide'
  | 'support';

export interface HomeHeroSlide {
  id: string;
  imageUrl: string;
  caption?: string;
}

export interface HomeSpotlightBannerConfig {
  enabled: boolean;
  text: string;
  linkLabel?: string;
  target?: HomeCtaTarget;
}

export interface HomeServiceCardConfig {
  id: 'news_events' | 'initiatives' | 'membership' | 'support';
  title: string;
  description: string;
  target: HomeCtaTarget;
  visible: boolean;
}

export interface HomeSectionHeadingOverride {
  kicker?: string;
  title?: string;
}

export interface HomeCustomizationConfig {
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroPrimaryCtaLabel?: string;
  heroPrimaryCtaTarget?: HomeCtaTarget;
  heroSecondaryCtaLabel?: string;
  heroSecondaryCtaTarget?: HomeCtaTarget | 'auth';
  heroMediaMode?: HomeHeroMediaMode;
  heroImageUrl?: string;
  heroImageCaption?: string;
  heroSlides?: HomeHeroSlide[];
  heroSlideIntervalSec?: number;
  heroLayout?: HomeHeroLayout;
  heroSurfaceStyle?: HomeHeroSurfaceStyle;
  showHeroStatsBar?: boolean;
  spotlightBanner?: HomeSpotlightBannerConfig;
  footerSummary?: string;
  themePresetId?: HomeThemePresetId;
  gradientBlendMode?: HomeGradientBlendMode;
  displaySystem?: HomeDisplaySystem;
  chromeStyle?: HomeChromeStyle;
  cardRadius?: HomeCardRadiusStyle;
  mediaLayout?: HomeMediaLayout;
  newsLimit?: number;
  eventsLimit?: number;
  committeesLimit?: number;
  mediaLimit?: number;
  showCommitteeSupervisor?: boolean;
  servicesGridColumns?: 2 | 4;
  serviceCards?: HomeServiceCardConfig[];
  sectionHeadings?: Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>>;
  hideEmptyPublicSections?: boolean;
  visibleSections?: Partial<Record<HomeSectionKey, boolean>>;
  sectionOrder?: HomeSectionKey[];
}

export interface UnionSettings {
  id: string;
  membershipRegistrationOpen: boolean;
  membershipClosedReason?: string;
  departments?: string[];
  demoDataPurged?: boolean;
  primaryPresidentUid?: string;
  topDelegateUid?: string;
  activeTermLabel?: string;
  availableTerms?: string[];
  brandIdentity?: BrandIdentityConfig;
  homeConfig?: HomeCustomizationConfig;
  publicMetricsConfig?: PublicMetricsConfig;
  updatedByUid: string;
  updatedAt: string;
}
