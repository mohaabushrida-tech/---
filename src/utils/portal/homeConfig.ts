/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: DEFAULT_HOME_SECTION_ORDER، HOME_SECTION_META، HOME_CTA_TARGETS، DEFAULT_HOME_SERVICE_CARDS، HomeThemePreset
 */
import type {
  BrandIdentityConfig,
  HomeCardRadiusStyle,
  HomeChromeStyle,
  HomeCtaTarget,
  HomeCustomizationConfig,
  HomeDisplaySystem,
  HomeGradientBlendMode,
  HomeHeroLayout,
  HomeHeroMediaMode,
  HomeHeroSlide,
  HomeHeroSurfaceStyle,
  HomeMediaLayout,
  HomeSectionHeadingOverride,
  HomeSectionKey,
  HomeServiceCardConfig,
  HomeSpotlightBannerConfig,
  HomeThemePresetId,
  UnionSettings,
} from '../../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../media/cardVerification';

export const DEFAULT_HOME_SECTION_ORDER: HomeSectionKey[] = [
  'services',
  'news_events',
  'committees',
  'metrics',
  'media',
];

export const HOME_SECTION_META: Record<
  HomeSectionKey,
  { label: string; defaultKicker: string; defaultTitle: string; description: string }
> = {
  services: {
    label: 'شريط الخدمات السريعة',
    defaultKicker: 'بوابة الخدمات المباشرة',
    defaultTitle: 'الخدمات الرئيسية السريعة',
    description: 'اختصارات مباشرة للأخبار والمبادرات والعضوية والشكاوى السرية.',
  },
  news_events: {
    label: 'الأخبار والفعاليات القادمة',
    defaultKicker: 'النشاط الطلابي المستمر',
    defaultTitle: 'الأخبار والفعاليات القادمة',
    description: 'عرض متجاور لآخر البيانات والفعاليات النشطة للطلبة.',
  },
  committees: {
    label: 'لجان الاتحاد ومجالاتها',
    defaultKicker: 'هيكل العمل التطوعي',
    defaultTitle: 'لجان الاتحاد ومجالاتها',
    description: 'بطاقات اللجان النشطة ودورها التطوعي للطلبة.',
  },
  metrics: {
    label: 'مؤشرات الأداء والأرقام العامة',
    defaultKicker: 'مؤشرات الإنجاز المعتمدة',
    defaultTitle: 'حصيلة وإنجازات الفصل',
    description: 'تظهر عند تفعيلها من إعدادات المؤشرات في التقارير.',
  },
  media: {
    label: 'معرض صور الاتحاد',
    defaultKicker: 'توثيق الأنشطة والفعاليات',
    defaultTitle: 'معرض صور الاتحاد',
    description: 'التغطيات المصورة والأنشطة الطلابية المختارة.',
  },
};

export const HOME_CTA_TARGETS: { id: HomeCtaTarget; label: string }[] = [
  { id: 'membership', label: 'صفحة العضوية والبطاقات' },
  { id: 'initiatives', label: 'المبادرات والدورات برقم القيد' },
  { id: 'events', label: 'بوابة الفعاليات والأنشطة' },
  { id: 'news', label: 'مركز الأخبار والبيانات' },
  { id: 'guide', label: 'دليل الاتحاد والتحقق' },
  { id: 'support', label: 'صندوق الشكاوى والدعم السري' },
];

export const DEFAULT_HOME_SERVICE_CARDS: HomeServiceCardConfig[] = [
  {
    id: 'news_events',
    title: 'الأخبار والبيانات',
    description: 'أحدث إعلانات الكلية وبيانات الاتحاد الرسمية والمنشورات.',
    target: 'news',
    visible: true,
  },
  {
    id: 'initiatives',
    title: 'المبادرات برقم القيد',
    description: 'سجّل في الدورات والورش وتابع بطاقتك برقم القيد الجامعي.',
    target: 'initiatives',
    visible: true,
  },
  {
    id: 'membership',
    title: 'العضوية الرقمية',
    description: 'قدّم طلب انتساب جديد أو تابع حالة بطاقتك الإلكترونية.',
    target: 'membership',
    visible: true,
  },
  {
    id: 'support',
    title: 'الشكاوى والمقترحات السرية',
    description: 'أرسل رسالتك بسرية تامة وتابع الرد المباشر برقم الإيصال.',
    target: 'support',
    visible: true,
  },
];

export interface HomeThemePreset {
  id: Exclude<HomeThemePresetId, 'custom'>;
  label: string;
  description: string;
  neutralColorHex: string;
  primaryColorHex: string;
  secondaryColorHex: string;
}

export const HOME_THEME_PRESETS: HomeThemePreset[] = [
  {
    id: 'academic_sky',
    label: 'الهوية الرسمية المعتمدة (ITSU)',
    description: '60% خلفية فاتحة (#F8FAFC) · 30% كحلي داكن (#0F172A) · 10% أزرق تقني (#0284C7)',
    neutralColorHex: '#F8FAFC',
    primaryColorHex: '#0F172A',
    secondaryColorHex: '#0284C7',
  },
  {
    id: 'executive_navy',
    label: 'النسق القيادي العميق (ITSU)',
    description: '60% خلفية نقية (#F8FAFC) · 30% كحلي ليلي (#1E293B) · 10% أزرق تقني (#0284C7)',
    neutralColorHex: '#F8FAFC',
    primaryColorHex: '#1E293B',
    secondaryColorHex: '#0284C7',
  },
  {
    id: 'campus_emerald',
    label: 'نسق التطوير والابتكار (سهم الشعار)',
    description: '60% خلفية نقية (#F8FAFC) · 30% كحلي داكن (#0F172A) · 10% زمردي التطوير (#059669)',
    neutralColorHex: '#F8FAFC',
    primaryColorHex: '#0F172A',
    secondaryColorHex: '#059669',
  },
  {
    id: 'sandstone_classic',
    label: 'النسق الأكاديمي الهادئ (ITSU)',
    description: '60% خلفية نقية (#F8FAFC) · 30% كحلي داكن (#0F172A) · 10% أزرق داكن هادئ (#0369A1)',
    neutralColorHex: '#F8FAFC',
    primaryColorHex: '#0F172A',
    secondaryColorHex: '#0369A1',
  },
];

export const UNIFIED_ITSU_COLORS = {
  neutralColorHex: '#F8FAFC',
  primaryColorHex: '#0F172A',
  secondaryColorHex: '#0284C7',
  themePresetId: 'academic_sky' as HomeThemePresetId,
  gradientBlendMode: 'tri_brand' as HomeGradientBlendMode,
  chromeStyle: 'primary_footer' as HomeChromeStyle,
};

export function normalizeHomeThemePresetId(_presetId?: string | null): HomeThemePresetId {
  return UNIFIED_ITSU_COLORS.themePresetId;
}

export interface HomeGradientBlendPreset {
  id: HomeGradientBlendMode;
  label: string;
  description: string;
  badgeText: string;
  swatchCss: string;
}

export const HOME_GRADIENT_PRESETS: HomeGradientBlendPreset[] = [
  {
    id: 'tri_brand',
    label: 'التدرج الثلاثي الرسمي (ITSU Blend)',
    description: 'دمج متدرج للألوان الرسمية الثلاثة: كحلي العمق مع الأزرق التقني ولمسة التطوير الزمردي.',
    badgeText: '#0F172A · #0284C7 · #10B981',
    swatchCss: 'linear-gradient(135deg, #0F172A 0%, #0B2545 36%, #0369A1 76%, #059669 100%)',
  },
];

export function normalizeHomeGradientBlendMode(
  _mode?: string | null
): HomeGradientBlendMode {
  return UNIFIED_ITSU_COLORS.gradientBlendMode;
}

export interface HomeDisplaySystemPreset {
  id: HomeDisplaySystem;
  label: string;
  badge: string;
  description: string;
  highlights: string[];
}

export const HOME_DISPLAY_SYSTEMS: HomeDisplaySystemPreset[] = [
  {
    id: 'sovereign_hex',
    label: 'النظام المؤسسي السداسي (المعتمد للاتحاد)',
    badge: 'النظام القياسي الجديد',
    description:
      'يعكس الشبكة السداسية المستوحاة من شعار الاتحاد مع إبراز ركائز الإصلاح المؤسسي وتأطير التغطيات الإعلامية تلقائياً.',
    highlights: ['نقش سداسي دقيق في الواجهة', 'شريط ركائز التطوير الثلاث', 'تأطير إعلامي موحد للصور'],
  },
  {
    id: 'clean_editorial',
    label: 'النظام التحريري الهادئ',
    badge: 'تركيز القراءة والأخبار',
    description:
      'مساحات صافية خالية من النقوش الخلفية للتركيز التام على البيانات الرسمية والأخبار الأكاديمية والمحتوى النصي.',
    highlights: ['خلفيات نقية عالية الهدوء', 'أولوية قصوى للنصوص والبيانات', 'بطاقات صور بدون إطارات إضافية'],
  },
  {
    id: 'impact_showcase',
    label: 'نظام التوثيق والأثر الإعلامي',
    badge: 'إبراز المنجزات والمعرض',
    description:
      'يسلط الضوء على التغطيات الميدانية ومؤشرات الإنجاز بأشرطة هوية علوية على الصور والبطاقات الهندسية السداسية.',
    highlights: ['أشرطة هوية علوية بارزة للصور', 'شبكة سداسية في البطاقات القيادية', 'إبراز تفاعلي للمشاريع الموثقة'],
  },
];

const VALID_DISPLAY_SYSTEMS = new Set<HomeDisplaySystem>([
  'sovereign_hex',
  'clean_editorial',
  'impact_showcase',
]);

export function normalizeHomeDisplaySystem(mode?: string | null): HomeDisplaySystem {
  if (mode && VALID_DISPLAY_SYSTEMS.has(mode as HomeDisplaySystem)) {
    return mode as HomeDisplaySystem;
  }
  return 'sovereign_hex';
}

export const DEFAULT_HERO_COPY = {
  badgePrefix: 'بوابة الطلبة',
  subtitle:
    'أخبار الكلية وفعالياتها، المبادرات والدورات برقم القيد، العضوية الرقمية، والشكاوى السرية في بوابة واحدة.',
  primaryCtaLabelGuest: 'طلب عضوية الاتحاد',
  primaryCtaLabelMember: 'بطاقتي الرقمية',
  secondaryCtaLabelGuest: 'دخول الأعضاء أو برقم القيد',
  secondaryCtaLabelMember: 'المبادرات والدورات',
  heroImageCaption: 'مختبرات الكلية · مشاريع وأنشطة الطلبة',
};

export const DEFAULT_HERO_SLIDE_INTERVAL_SEC = 5;
export const MAX_HERO_SLIDES = 6;
export const MAX_HERO_SLIDES_PAYLOAD_BYTES = 550000;

export const HERO_SLIDE_INTERVAL_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 3, label: 'سريع (3 ثوانٍ)' },
  { value: 5, label: 'متوازن (5 ثوانٍ)' },
  { value: 7, label: 'هادئ (7 ثوانٍ)' },
  { value: 10, label: 'بطيء (10 ثوانٍ)' },
];

export interface ResolvedHomeCustomization {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaTarget: HomeCtaTarget;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaTarget: HomeCtaTarget | 'auth';
  heroMediaMode: HomeHeroMediaMode;
  heroImageUrl: string;
  heroImageCaption: string;
  heroSlides: HomeHeroSlide[];
  heroSlideIntervalSec: number;
  heroLayout: HomeHeroLayout;
  heroSurfaceStyle: HomeHeroSurfaceStyle;
  showHeroStatsBar: boolean;
  spotlightBanner: HomeSpotlightBannerConfig;
  footerSummary: string;
  themePresetId: HomeThemePresetId;
  gradientBlendMode: HomeGradientBlendMode;
  displaySystem: HomeDisplaySystem;
  chromeStyle: HomeChromeStyle;
  cardRadius: HomeCardRadiusStyle;
  mediaLayout: HomeMediaLayout;
  newsLimit: number;
  eventsLimit: number;
  committeesLimit: number;
  mediaLimit: number;
  showCommitteeSupervisor: boolean;
  servicesGridColumns: 2 | 4;
  serviceCards: HomeServiceCardConfig[];
  sectionHeadings: Record<HomeSectionKey, { kicker: string; title: string }>;
  hideEmptyPublicSections: boolean;
  visibleSections: Record<HomeSectionKey, boolean>;
  sectionOrder: HomeSectionKey[];
}

export function normalizeSectionOrder(
  order?: HomeSectionKey[]
): HomeSectionKey[] {
  const validSet = new Set<HomeSectionKey>(DEFAULT_HOME_SECTION_ORDER);
  const seen = new Set<HomeSectionKey>();
  const normalized: HomeSectionKey[] = [];

  if (Array.isArray(order)) {
    for (const item of order) {
      if (validSet.has(item) && !seen.has(item)) {
        seen.add(item);
        normalized.push(item);
      }
    }
  }

  for (const fallbackItem of DEFAULT_HOME_SECTION_ORDER) {
    if (!seen.has(fallbackItem)) {
      seen.add(fallbackItem);
      normalized.push(fallbackItem);
    }
  }

  return normalized;
}

export function moveHomeSectionOrder(
  order: HomeSectionKey[],
  key: HomeSectionKey,
  direction: 'up' | 'down'
): HomeSectionKey[] {
  const normalized = normalizeSectionOrder(order);
  const idx = normalized.indexOf(key);
  if (idx === -1) return normalized;

  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= normalized.length) {
    return normalized;
  }

  const next = [...normalized];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

function clampDisplayLimit(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

const VALID_CTA_TARGETS = new Set<HomeCtaTarget>([
  'membership',
  'initiatives',
  'events',
  'news',
  'guide',
  'support',
]);

export function resolveHomeServiceCards(
  custom?: HomeServiceCardConfig[]
): HomeServiceCardConfig[] {
  const incomingMap = new Map<string, HomeServiceCardConfig>();
  if (Array.isArray(custom)) {
    for (const card of custom) {
      if (card && card.id) {
        incomingMap.set(card.id, card);
      }
    }
  }

  return DEFAULT_HOME_SERVICE_CARDS.map((def) => {
    const match = incomingMap.get(def.id);
    if (!match) return { ...def };
    return {
      id: def.id,
      title: match.title?.trim() ? match.title.trim().slice(0, 60) : def.title,
      description: match.description?.trim()
        ? match.description.trim().slice(0, 140)
        : def.description,
      target: VALID_CTA_TARGETS.has(match.target) ? match.target : def.target,
      visible: typeof match.visible === 'boolean' ? match.visible : def.visible,
    };
  });
}

export function resolveHomeCustomization(
  unionSettings?: UnionSettings | null,
  options?: { isApprovedMember?: boolean; isSignedIn?: boolean }
): ResolvedHomeCustomization {
  const cfg = unionSettings?.homeConfig;
  const brand = unionSettings?.brandIdentity;
  const term = unionSettings?.activeTermLabel?.trim() || '2026 / 2027';
  const institutionLabel =
    brand?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const unionName =
    brand?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = brand?.unionCode?.trim() || 'ITSU';
  const universityLabel = brand?.universityLabel?.trim() || 'جامعة سبها';

  const defaultBadge = `${institutionLabel} · ${term}`;
  const defaultCta = options?.isApprovedMember
    ? DEFAULT_HERO_COPY.primaryCtaLabelMember
    : DEFAULT_HERO_COPY.primaryCtaLabelGuest;
  const defaultSecondaryCta = options?.isSignedIn
    ? DEFAULT_HERO_COPY.secondaryCtaLabelMember
    : DEFAULT_HERO_COPY.secondaryCtaLabelGuest;
  const defaultFooter = unionName.includes(institutionLabel)
    ? `${unionName} (${unionCode}) · ${universityLabel} · مبنى الأنشطة الطلابية`
    : `${unionName} — ${institutionLabel} (${unionCode}) · ${universityLabel} · مبنى الأنشطة الطلابية`;

  const resolvedVisibility: Record<HomeSectionKey, boolean> = {
    services: cfg?.visibleSections?.services ?? true,
    news_events: cfg?.visibleSections?.news_events ?? true,
    committees: cfg?.visibleSections?.committees ?? true,
    metrics: cfg?.visibleSections?.metrics ?? true,
    media: cfg?.visibleSections?.media ?? true,
  };

  const resolvedHeadings = {} as Record<HomeSectionKey, { kicker: string; title: string }>;
  for (const key of DEFAULT_HOME_SECTION_ORDER) {
    const ov = cfg?.sectionHeadings?.[key];
    const meta = HOME_SECTION_META[key];
    resolvedHeadings[key] = {
      kicker: ov?.kicker?.trim() || meta.defaultKicker,
      title: ov?.title?.trim() || meta.defaultTitle,
    };
  }

  const spotlightEnabled = Boolean(cfg?.spotlightBanner?.enabled && cfg?.spotlightBanner?.text?.trim());
  const spotlightTarget =
    cfg?.spotlightBanner?.target && VALID_CTA_TARGETS.has(cfg.spotlightBanner.target)
      ? cfg.spotlightBanner.target
      : 'initiatives';

  const primaryTarget =
    cfg?.heroPrimaryCtaTarget && VALID_CTA_TARGETS.has(cfg.heroPrimaryCtaTarget)
      ? cfg.heroPrimaryCtaTarget
      : 'membership';

  const secondaryTarget: HomeCtaTarget | 'auth' =
    options?.isSignedIn
      ? cfg?.heroSecondaryCtaTarget &&
        cfg.heroSecondaryCtaTarget !== 'auth' &&
        VALID_CTA_TARGETS.has(cfg.heroSecondaryCtaTarget)
        ? cfg.heroSecondaryCtaTarget
        : 'initiatives'
      : cfg?.heroSecondaryCtaTarget === 'auth' ||
          (cfg?.heroSecondaryCtaTarget && VALID_CTA_TARGETS.has(cfg.heroSecondaryCtaTarget))
        ? cfg.heroSecondaryCtaTarget
        : 'auth';

  const resolvedSlides = sanitizeHeroSlidesForRead(cfg?.heroSlides);

  return {
    heroBadge: cfg?.heroBadge?.trim() || defaultBadge,
    heroTitle: cfg?.heroTitle?.trim() || unionName,
    heroSubtitle: cfg?.heroSubtitle?.trim() || DEFAULT_HERO_COPY.subtitle,
    heroPrimaryCtaLabel: options?.isApprovedMember
      ? DEFAULT_HERO_COPY.primaryCtaLabelMember
      : cfg?.heroPrimaryCtaLabel?.trim() || defaultCta,
    heroPrimaryCtaTarget: primaryTarget,
    heroSecondaryCtaLabel: options?.isSignedIn
      ? DEFAULT_HERO_COPY.secondaryCtaLabelMember
      : cfg?.heroSecondaryCtaLabel?.trim() || defaultSecondaryCta,
    heroSecondaryCtaTarget: secondaryTarget,
    heroMediaMode: normalizeHeroMediaMode(cfg?.heroMediaMode),
    heroImageUrl: cfg?.heroImageUrl?.trim() || '',
    heroImageCaption:
      cfg?.heroImageCaption?.trim() || DEFAULT_HERO_COPY.heroImageCaption,
    heroSlides: resolvedSlides,
    heroSlideIntervalSec: clampHeroSlideIntervalSec(cfg?.heroSlideIntervalSec),
    heroLayout: cfg?.heroLayout ?? 'split',
    heroSurfaceStyle: cfg?.heroSurfaceStyle ?? 'primary_band',
    showHeroStatsBar: cfg?.showHeroStatsBar ?? true,
    spotlightBanner: {
      enabled: spotlightEnabled,
      text: cfg?.spotlightBanner?.text?.trim() || '',
      linkLabel: cfg?.spotlightBanner?.linkLabel?.trim() || 'التفاصيل والتسجيل',
      target: spotlightTarget,
    },
    footerSummary: cfg?.footerSummary?.trim() || defaultFooter,
    themePresetId: UNIFIED_ITSU_COLORS.themePresetId,
    gradientBlendMode: UNIFIED_ITSU_COLORS.gradientBlendMode,
    displaySystem: normalizeHomeDisplaySystem(cfg?.displaySystem),
    chromeStyle: UNIFIED_ITSU_COLORS.chromeStyle,
    cardRadius: cfg?.cardRadius ?? 'balanced',
    mediaLayout: cfg?.mediaLayout ?? 'editorial',
    newsLimit: clampDisplayLimit(cfg?.newsLimit, 2, 1, 6),
    eventsLimit: clampDisplayLimit(cfg?.eventsLimit, 3, 1, 6),
    committeesLimit: clampDisplayLimit(cfg?.committeesLimit, 12, 2, 12),
    mediaLimit: clampDisplayLimit(cfg?.mediaLimit, 5, 1, 9),
    showCommitteeSupervisor: cfg?.showCommitteeSupervisor ?? true,
    servicesGridColumns: cfg?.servicesGridColumns === 2 ? 2 : 4,
    serviceCards: resolveHomeServiceCards(cfg?.serviceCards),
    sectionHeadings: resolvedHeadings,
    hideEmptyPublicSections: cfg?.hideEmptyPublicSections ?? true,
    visibleSections: resolvedVisibility,
    sectionOrder: normalizeSectionOrder(cfg?.sectionOrder),
  };
}

const COORDINATOR_PLACEHOLDER_PATTERNS = [
  'إدخال منسق',
  'أدخل اسم المنسق',
  'غير محدد',
  'قيد التكليف',
  'لا يوجد',
  '-',
  '--',
];

export function formatCommitteePublicCoordinator(
  headName?: string | null
): string {
  const cleaned = (headName ?? '').trim();
  if (!cleaned) {
    return 'بإشراف المكتب التنفيذي';
  }
  const normalized = cleaned.replace(/\s+/g, ' ');
  if (
    COORDINATOR_PLACEHOLDER_PATTERNS.some(
      (placeholder) =>
        normalized === placeholder || normalized.startsWith('إدخال ')
    )
  ) {
    return 'بإشراف المكتب التنفيذي';
  }
  return cleaned;
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return { r: 2, g: 132, b: 199 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = parseHexRgb(hex);
  const toLinear = (c: number) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const bright = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return (bright + 0.05) / (dark + 0.05);
}

export function computeReadableContrastColor(hex: string): '#FFFFFF' | '#0F172A' {
  return getRelativeLuminance(hex) > 0.34 ? '#0F172A' : '#FFFFFF';
}

export function computeDarkerShadeHex(hex: string, factor = 0.16): string {
  const { r, g, b } = parseHexRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const nr = clamp(r * (1 - factor));
  const ng = clamp(g * (1 - factor));
  const nb = clamp(b * (1 - factor));
  return `#${[nr, ng, nb].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function computeSoftTintHex(hex: string, blendWhite = 0.91): string {
  const { r, g, b } = parseHexRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const nr = clamp(r + (255 - r) * blendWhite);
  const ng = clamp(g + (255 - g) * blendWhite);
  const nb = clamp(b + (255 - b) * blendWhite);
  return `#${[nr, ng, nb].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/**
 * Mixes two hex colors linearly where ratioA is the weight of colorA (0..1).
 */
export function mixHexColors(hexA: string, hexB: string, ratioA = 0.5): string {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  const w = Math.max(0, Math.min(1, ratioA));
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const nr = clamp(a.r * w + b.r * (1 - w));
  const ng = clamp(a.g * w + b.g * (1 - w));
  const nb = clamp(a.b * w + b.b * (1 - w));
  return `#${[nr, ng, nb].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/**
 * Guarantees WCAG AA (4.5:1) contrast for text rendered over a given background
 * by iteratively darkening light accents while preserving hue character.
 */
export function ensureAccessibleTextHex(colorHex: string, bgHex = '#FFFFFF', minRatio = 4.5): string {
  let candidate = colorHex.trim().toUpperCase();
  if (!isValidHexColor(candidate)) return '#0F172A';
  if (getContrastRatio(candidate, bgHex) >= minRatio) return candidate;
  for (let step = 1; step <= 14; step += 1) {
    const shaded = computeDarkerShadeHex(colorHex, Math.min(0.92, step * 0.065));
    if (getContrastRatio(shaded, bgHex) >= minRatio) {
      return shaded;
    }
    candidate = shaded;
  }
  return candidate;
}

export function resolveGradientBlendStyles(params: {
  primaryHex: string;
  interactiveHex: string;
  primarySoftHex: string;
  interactiveSoftHex: string;
  mode?: HomeGradientBlendMode | null;
}): {
  mode: HomeGradientBlendMode;
  heroGradientCss: string;
  softGradientCss: string;
  accentBarGradientCss: string;
  identityRibbonGradientCss: string;
} {
  const mode = normalizeHomeGradientBlendMode(params.mode);
  const deepMidHex = mixHexColors(params.primaryHex, params.interactiveHex, 0.78);
  const emeraldHex = '#10B981';
  const emeraldDeepHex = '#047857';
  const emeraldSoftHex = '#ECFDF5';
  const skyDeepHex = '#0369A1';

  const identityRibbonGradientCss = `linear-gradient(90deg, ${emeraldHex} 0%, ${params.interactiveHex} 32%, ${params.primaryHex} 76%, ${params.primaryHex} 100%)`;

  if (mode === 'navy_sky') {
    return {
      mode,
      heroGradientCss: `linear-gradient(135deg, ${params.primaryHex} 0%, ${deepMidHex} 48%, ${params.interactiveHex} 100%)`,
      softGradientCss: `linear-gradient(135deg, ${params.primarySoftHex} 0%, ${params.interactiveSoftHex} 100%)`,
      accentBarGradientCss: `linear-gradient(90deg, ${skyDeepHex} 0%, ${params.interactiveHex} 100%)`,
      identityRibbonGradientCss,
    };
  }

  if (mode === 'sky_emerald') {
    return {
      mode,
      heroGradientCss: `linear-gradient(135deg, ${params.primaryHex} 0%, ${skyDeepHex} 52%, ${emeraldDeepHex} 100%)`,
      softGradientCss: `linear-gradient(135deg, ${params.interactiveSoftHex} 0%, ${emeraldSoftHex} 100%)`,
      accentBarGradientCss: `linear-gradient(90deg, ${params.interactiveHex} 0%, ${emeraldHex} 100%)`,
      identityRibbonGradientCss,
    };
  }

  if (mode === 'horizon_mesh') {
    return {
      mode,
      heroGradientCss: `radial-gradient(circle at 12% 18%, rgba(16, 185, 129, 0.28) 0%, transparent 48%), radial-gradient(circle at 88% 82%, rgba(2, 132, 199, 0.34) 0%, transparent 52%), linear-gradient(135deg, ${params.primaryHex} 0%, ${deepMidHex} 55%, ${params.primaryHex} 100%)`,
      softGradientCss: `radial-gradient(circle at 10% 20%, rgba(16, 185, 129, 0.10) 0%, transparent 48%), radial-gradient(circle at 90% 80%, rgba(2, 132, 199, 0.12) 0%, transparent 50%), linear-gradient(135deg, ${params.primarySoftHex} 0%, ${params.interactiveSoftHex} 100%)`,
      accentBarGradientCss: `linear-gradient(90deg, ${params.interactiveHex} 0%, ${emeraldHex} 100%)`,
      identityRibbonGradientCss,
    };
  }

  // Default: tri_brand (Official 3-color blend)
  return {
    mode: 'tri_brand',
    heroGradientCss: `linear-gradient(135deg, ${params.primaryHex} 0%, ${deepMidHex} 36%, ${skyDeepHex} 74%, ${emeraldDeepHex} 100%)`,
    softGradientCss: `linear-gradient(135deg, ${params.primarySoftHex} 0%, ${params.interactiveSoftHex} 56%, ${emeraldSoftHex} 100%)`,
    accentBarGradientCss: `linear-gradient(90deg, ${params.interactiveHex} 0%, ${emeraldHex} 100%)`,
    identityRibbonGradientCss,
  };
}

export function resolveAccessibleThemeTokens(
  _brand?: Partial<BrandIdentityConfig> | null,
  _gradientBlendMode?: HomeGradientBlendMode | null
): {
  bgHex: string;
  surfaceHex: string;
  borderHex: string;
  primaryHex: string;
  primaryHoverHex: string;
  primarySoftHex: string;
  primaryContrastTextHex: '#FFFFFF' | '#0F172A';
  primaryMutedOnContrastHex: string;
  mutedTextHex: string;
  interactiveHex: string;
  interactiveHoverHex: string;
  interactiveSoftHex: string;
  interactiveBorderHex: string;
  interactiveOnBgTextHex: string;
  interactiveContrastTextHex: '#FFFFFF' | '#0F172A';
  gradientBlendMode: HomeGradientBlendMode;
  heroGradientCss: string;
  softGradientCss: string;
  accentBarGradientCss: string;
  identityRibbonGradientCss: string;
} {
  // Unified locked ITSU palette: fixed permanently across the site
  const bgHex = UNIFIED_ITSU_COLORS.neutralColorHex;
  const primaryHex = UNIFIED_ITSU_COLORS.primaryColorHex;
  const interactiveHex = UNIFIED_ITSU_COLORS.secondaryColorHex;

  const surfaceHex = getRelativeLuminance(bgHex) > 0.96 ? '#FFFFFF' : mixHexColors('#FFFFFF', bgHex, 0.88);
  const borderHex = mixHexColors(primaryHex, '#FFFFFF', 0.14);
  const primaryContrastTextHex = computeReadableContrastColor(primaryHex);
  const primaryHoverHex =
    primaryContrastTextHex === '#FFFFFF'
      ? mixHexColors(primaryHex, '#FFFFFF', 0.86)
      : computeDarkerShadeHex(primaryHex, 0.1);
  const primarySoftHex = mixHexColors(primaryHex, '#FFFFFF', 0.07);
  const primaryMutedOnContrastHex =
    primaryContrastTextHex === '#FFFFFF'
      ? mixHexColors('#FFFFFF', primaryHex, 0.86)
      : mixHexColors('#0F172A', primaryHex, 0.82);
  const mutedTextHex = mixHexColors(primaryHex, '#64748B', 0.35);

  const interactiveOnBgTextHex = ensureAccessibleTextHex(interactiveHex, surfaceHex, 4.5);
  const interactiveSoftHex = computeSoftTintHex(interactiveHex, 0.9);
  const interactiveBorderHex = mixHexColors(interactiveHex, '#FFFFFF', 0.28);

  const gradients = resolveGradientBlendStyles({
    primaryHex,
    interactiveHex,
    primarySoftHex,
    interactiveSoftHex,
    mode: UNIFIED_ITSU_COLORS.gradientBlendMode,
  });

  return {
    bgHex,
    surfaceHex,
    borderHex,
    primaryHex,
    primaryHoverHex,
    primarySoftHex,
    primaryContrastTextHex,
    primaryMutedOnContrastHex,
    mutedTextHex,
    interactiveHex,
    interactiveHoverHex: computeDarkerShadeHex(interactiveHex, 0.16),
    interactiveSoftHex,
    interactiveBorderHex,
    interactiveOnBgTextHex,
    interactiveContrastTextHex: computeReadableContrastColor(interactiveHex),
    gradientBlendMode: gradients.mode,
    heroGradientCss: gradients.heroGradientCss,
    softGradientCss: gradients.softGradientCss,
    accentBarGradientCss: gradients.accentBarGradientCss,
    identityRibbonGradientCss: gradients.identityRibbonGradientCss,
  };
}

export function isAllowedHeroImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 400000) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  );
}

export function normalizeHeroMediaMode(mode?: string | null): HomeHeroMediaMode {
  return mode === 'slideshow' ? 'slideshow' : 'single';
}

export function clampHeroSlideIntervalSec(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return DEFAULT_HERO_SLIDE_INTERVAL_SEC;
  }
  const rounded = Math.round(value);
  return Math.max(2, Math.min(20, rounded));
}

export function computeHeroSlidesPayloadBytes(slides: HomeHeroSlide[]): number {
  return JSON.stringify(slides).length;
}

export function moveHeroSlide(
  slides: HomeHeroSlide[],
  slideId: string,
  direction: 'up' | 'down'
): HomeHeroSlide[] {
  const idx = slides.findIndex((slide) => slide.id === slideId);
  if (idx === -1) return slides;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= slides.length) return slides;
  const next = [...slides];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

function sanitizeHeroSlidesForRead(rawSlides: unknown): HomeHeroSlide[] {
  if (!Array.isArray(rawSlides)) return [];
  const cleaned: HomeHeroSlide[] = [];
  const seenIds = new Set<string>();
  for (let idx = 0; idx < rawSlides.length && cleaned.length < MAX_HERO_SLIDES; idx += 1) {
    const item = rawSlides[idx];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawUrl = typeof rec.imageUrl === 'string' ? rec.imageUrl.trim() : '';
    if (!rawUrl || !isAllowedHeroImageUrl(rawUrl)) continue;
    const rawId =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `slide-${idx + 1}`;
    const safeId = seenIds.has(rawId) ? `${rawId}-${idx + 1}`.slice(0, 64) : rawId;
    seenIds.add(safeId);
    const caption =
      typeof rec.caption === 'string' ? rec.caption.trim().slice(0, 120) : '';
    cleaned.push({
      id: safeId,
      imageUrl: rawUrl,
      ...(caption ? { caption } : {}),
    });
  }
  return cleaned;
}

export function sanitizeHeroSlides(rawSlides: unknown): HomeHeroSlide[] {
  if (rawSlides === undefined || rawSlides === null) return [];
  if (!Array.isArray(rawSlides)) {
    throw new Error('صيغة قائمة شرائح العرض غير صالحة.');
  }
  if (rawSlides.length > MAX_HERO_SLIDES) {
    throw new Error(`الحد الأقصى المسموح به لشرائح العرض هو ${MAX_HERO_SLIDES} صور.`);
  }
  const cleaned: HomeHeroSlide[] = [];
  const seenIds = new Set<string>();
  for (let idx = 0; idx < rawSlides.length; idx += 1) {
    const item = rawSlides[idx];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const imageUrl = typeof rec.imageUrl === 'string' ? rec.imageUrl.trim() : '';
    if (!imageUrl) continue;
    if (!isAllowedHeroImageUrl(imageUrl)) {
      throw new Error(
        `رابط أو حجم الصورة في الشريحة رقم ${idx + 1} غير صالح؛ استخدم رابط https أو صورة مضغوطة مناسبة.`
      );
    }
    const rawId =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `slide-${idx + 1}`;
    const safeId = seenIds.has(rawId) ? `${rawId}-${idx + 1}`.slice(0, 64) : rawId;
    seenIds.add(safeId);
    const caption =
      typeof rec.caption === 'string' ? rec.caption.trim().slice(0, 120) : '';
    cleaned.push({
      id: safeId,
      imageUrl,
      ...(caption ? { caption } : {}),
    });
  }
  if (computeHeroSlidesPayloadBytes(cleaned) > MAX_HERO_SLIDES_PAYLOAD_BYTES) {
    throw new Error(
      'الحجم الإجمالي لصور شرائح العرض كبير جداً؛ احذف بعض الشرائح أو استخدم صوراً مضغوطة أصغر.'
    );
  }
  return cleaned;
}

export interface RenderableHeroSlide {
  id: string;
  imageUrl: string;
  caption: string;
}

export function resolveHeroSlidesForDisplay(
  resolvedHome: Pick<
    ResolvedHomeCustomization,
    'heroMediaMode' | 'heroSlides' | 'heroImageUrl' | 'heroImageCaption'
  >,
  fallbackCampusImg: string
): RenderableHeroSlide[] {
  const defaultCaption = resolvedHome.heroImageCaption || DEFAULT_HERO_COPY.heroImageCaption;
  if (resolvedHome.heroMediaMode === 'slideshow' && resolvedHome.heroSlides.length > 0) {
    return resolvedHome.heroSlides.map((slide, idx) => ({
      id: slide.id || `slide-${idx + 1}`,
      imageUrl: slide.imageUrl,
      caption: slide.caption?.trim() || defaultCaption,
    }));
  }
  return [
    {
      id: 'hero-single',
      imageUrl: resolvedHome.heroImageUrl || fallbackCampusImg,
      caption: defaultCaption,
    },
  ];
}

function clampTextWithFallback(
  raw: string | undefined,
  fallback: string,
  minLen: number,
  maxLen: number
): string {
  const cleaned = (raw ?? '').trim().slice(0, maxLen);
  if (cleaned.length >= minLen) {
    return cleaned;
  }
  return fallback.trim().slice(0, maxLen);
}

export function sanitizeBrandIdentityConfig(
  brand: Partial<BrandIdentityConfig>
): BrandIdentityConfig {
  const academicYear = brand.academicYear?.trim().slice(0, 60);
  const unionCodeRaw = (brand.unionCode ?? '').trim().toUpperCase();

  return {
    unionName: clampTextWithFallback(
      brand.unionName,
      'اتحاد طلبة كلية تقنية المعلومات',
      2,
      140
    ),
    unionCode: clampTextWithFallback(unionCodeRaw, 'ITSU', 2, 24),
    institutionLabel: clampTextWithFallback(
      brand.institutionLabel,
      'كلية تقنية المعلومات',
      2,
      140
    ),
    universityLabel: clampTextWithFallback(brand.universityLabel, 'جامعة سبها', 2, 140),
    ...(academicYear ? { academicYear } : {}),
    officialEmail: clampTextWithFallback(brand.officialEmail, 'itsu@fit.sebhau.edu.ly', 3, 160),
    officialDomain: clampTextWithFallback(
      brand.officialDomain,
      OFFICIAL_PORTAL_DISPLAY,
      3,
      120
    ),
    neutralColorHex: UNIFIED_ITSU_COLORS.neutralColorHex,
    primaryColorHex: UNIFIED_ITSU_COLORS.primaryColorHex,
    secondaryColorHex: UNIFIED_ITSU_COLORS.secondaryColorHex,
  };
}

const VALID_HERO_LAYOUTS = new Set<HomeHeroLayout>([
  'split',
  'banner',
  'banner_backdrop',
  'compact',
]);
const VALID_HERO_SURFACES = new Set<HomeHeroSurfaceStyle>(['surface', 'primary_band', 'tinted']);
const VALID_CARD_RADIUS = new Set<HomeCardRadiusStyle>(['sharp', 'balanced', 'soft']);
const VALID_MEDIA_LAYOUTS = new Set<HomeMediaLayout>(['editorial', 'grid', 'compact']);

export function sanitizeHomeCustomizationConfig(
  cfg: HomeCustomizationConfig
): HomeCustomizationConfig {
  const visibleSections: Record<HomeSectionKey, boolean> = {
    services: cfg.visibleSections?.services ?? true,
    news_events: cfg.visibleSections?.news_events ?? true,
    committees: cfg.visibleSections?.committees ?? true,
    metrics: cfg.visibleSections?.metrics ?? true,
    media: cfg.visibleSections?.media ?? true,
  };

  const heroImageUrl = (cfg.heroImageUrl ?? '').trim();
  if (!isAllowedHeroImageUrl(heroImageUrl)) {
    throw new Error(
      'رابط أو حجم صورة الواجهة غير صالح؛ استخدم رابط https أو صورة مرفوعة بحجم مناسب.'
    );
  }

  const heroMediaMode = normalizeHeroMediaMode(cfg.heroMediaMode);
  const heroSlides = sanitizeHeroSlides(cfg.heroSlides);
  const heroSlideIntervalSec = clampHeroSlideIntervalSec(cfg.heroSlideIntervalSec);

  const sectionHeadings: Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>> = {};
  if (cfg.sectionHeadings) {
    for (const key of DEFAULT_HOME_SECTION_ORDER) {
      const ov = cfg.sectionHeadings[key];
      const kicker = ov?.kicker?.trim().slice(0, 80);
      const title = ov?.title?.trim().slice(0, 120);
      if (kicker || title) {
        sectionHeadings[key] = {
          ...(kicker ? { kicker } : {}),
          ...(title ? { title } : {}),
        };
      }
    }
  }

  const spotlightText = cfg.spotlightBanner?.text?.trim().slice(0, 180) || '';
  const spotlightLink = cfg.spotlightBanner?.linkLabel?.trim().slice(0, 48) || '';
  const spotlightTarget =
    cfg.spotlightBanner?.target && VALID_CTA_TARGETS.has(cfg.spotlightBanner.target)
      ? cfg.spotlightBanner.target
      : 'initiatives';

  const spotlightBanner: HomeSpotlightBannerConfig | undefined = spotlightText
    ? {
        enabled: Boolean(cfg.spotlightBanner?.enabled),
        text: spotlightText,
        ...(spotlightLink ? { linkLabel: spotlightLink } : {}),
        target: spotlightTarget,
      }
    : undefined;

  const serviceCards = Array.isArray(cfg.serviceCards)
    ? resolveHomeServiceCards(cfg.serviceCards)
    : undefined;

  return {
    ...(cfg.heroBadge?.trim()
      ? { heroBadge: cfg.heroBadge.trim().slice(0, 100) }
      : {}),
    ...(cfg.heroTitle?.trim()
      ? { heroTitle: cfg.heroTitle.trim().slice(0, 140) }
      : {}),
    ...(cfg.heroSubtitle?.trim()
      ? { heroSubtitle: cfg.heroSubtitle.trim().slice(0, 280) }
      : {}),
    ...(cfg.heroPrimaryCtaLabel?.trim()
      ? { heroPrimaryCtaLabel: cfg.heroPrimaryCtaLabel.trim().slice(0, 48) }
      : {}),
    ...(cfg.heroPrimaryCtaTarget && VALID_CTA_TARGETS.has(cfg.heroPrimaryCtaTarget)
      ? { heroPrimaryCtaTarget: cfg.heroPrimaryCtaTarget }
      : {}),
    ...(cfg.heroSecondaryCtaLabel?.trim()
      ? { heroSecondaryCtaLabel: cfg.heroSecondaryCtaLabel.trim().slice(0, 48) }
      : {}),
    ...(cfg.heroSecondaryCtaTarget === 'auth' ||
    (cfg.heroSecondaryCtaTarget && VALID_CTA_TARGETS.has(cfg.heroSecondaryCtaTarget))
      ? { heroSecondaryCtaTarget: cfg.heroSecondaryCtaTarget }
      : {}),
    heroMediaMode,
    ...(heroImageUrl ? { heroImageUrl } : {}),
    ...(cfg.heroImageCaption?.trim()
      ? { heroImageCaption: cfg.heroImageCaption.trim().slice(0, 120) }
      : {}),
    ...(heroSlides.length > 0 ? { heroSlides } : {}),
    heroSlideIntervalSec,
    ...(cfg.heroLayout && VALID_HERO_LAYOUTS.has(cfg.heroLayout)
      ? { heroLayout: cfg.heroLayout }
      : { heroLayout: 'split' }),
    ...(cfg.heroSurfaceStyle && VALID_HERO_SURFACES.has(cfg.heroSurfaceStyle)
      ? { heroSurfaceStyle: cfg.heroSurfaceStyle }
      : { heroSurfaceStyle: 'primary_band' }),
    showHeroStatsBar: cfg.showHeroStatsBar ?? true,
    ...(spotlightBanner ? { spotlightBanner } : {}),
    ...(cfg.footerSummary?.trim()
      ? { footerSummary: cfg.footerSummary.trim().slice(0, 220) }
      : {}),
    themePresetId: UNIFIED_ITSU_COLORS.themePresetId,
    gradientBlendMode: UNIFIED_ITSU_COLORS.gradientBlendMode,
    displaySystem: normalizeHomeDisplaySystem(cfg.displaySystem),
    chromeStyle: UNIFIED_ITSU_COLORS.chromeStyle,
    cardRadius:
      cfg.cardRadius && VALID_CARD_RADIUS.has(cfg.cardRadius)
        ? cfg.cardRadius
        : 'balanced',
    mediaLayout:
      cfg.mediaLayout && VALID_MEDIA_LAYOUTS.has(cfg.mediaLayout)
        ? cfg.mediaLayout
        : 'editorial',
    newsLimit: clampDisplayLimit(cfg.newsLimit, 2, 1, 6),
    eventsLimit: clampDisplayLimit(cfg.eventsLimit, 3, 1, 6),
    committeesLimit: clampDisplayLimit(cfg.committeesLimit, 12, 2, 12),
    mediaLimit: clampDisplayLimit(cfg.mediaLimit, 5, 1, 9),
    showCommitteeSupervisor: cfg.showCommitteeSupervisor ?? true,
    servicesGridColumns: cfg.servicesGridColumns === 2 ? 2 : 4,
    ...(serviceCards ? { serviceCards } : {}),
    ...(Object.keys(sectionHeadings).length > 0 ? { sectionHeadings } : {}),
    hideEmptyPublicSections: cfg.hideEmptyPublicSections ?? true,
    visibleSections,
    sectionOrder: normalizeSectionOrder(cfg.sectionOrder),
  };
}
