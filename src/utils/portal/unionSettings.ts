/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: ALLOWED_UNION_SETTINGS_KEYS، sanitizeDepartmentsList، sanitizeAvailableTermsList، sanitizePublicMetricsConfig، hasLegacyOrInvalidUnionSettingsFields
 */
import type {
  BrandIdentityConfig,
  HomeCustomizationConfig,
  PublicMetricsConfig,
  UnionSettings,
} from '../../types/itsu';
import {
  MAX_HERO_SLIDES,
  MAX_HERO_SLIDES_PAYLOAD_BYTES,
  isAllowedHeroImageUrl,
  isValidHexColor,
  sanitizeBrandIdentityConfig,
  sanitizeHomeCustomizationConfig,
} from './homeConfig';
import { DEFAULT_DEPARTMENTS } from '../rbac/rbac';

export const ALLOWED_UNION_SETTINGS_KEYS: readonly string[] = [
  'id',
  'membershipRegistrationOpen',
  'membershipClosedReason',
  'departments',
  'demoDataPurged',
  'primaryPresidentUid',
  'topDelegateUid',
  'activeTermLabel',
  'availableTerms',
  'brandIdentity',
  'homeConfig',
  'publicMetricsConfig',
  'updatedByUid',
  'updatedAt',
];

const ALLOWED_UNION_SETTINGS_KEY_SET = new Set<string>(ALLOWED_UNION_SETTINGS_KEYS);

const ALLOWED_PUBLIC_METRICS_KEYS = new Set<string>([
  'mode',
  'completionRate',
  'beneficiariesCount',
  'satisfactionScore',
  'headline',
  'note',
  'showCommitteeTargetsPublicly',
]);

const VALID_PUBLIC_METRICS_MODES = new Set<PublicMetricsConfig['mode']>([
  'prep_hidden',
  'manual_override',
  'live_auto',
]);

const ALLOWED_BRAND_KEYS = new Set<string>([
  'unionName',
  'unionCode',
  'institutionLabel',
  'universityLabel',
  'academicYear',
  'officialEmail',
  'officialDomain',
  'neutralColorHex',
  'primaryColorHex',
  'secondaryColorHex',
]);

const REQUIRED_BRAND_KEYS = [
  'unionName',
  'unionCode',
  'institutionLabel',
  'universityLabel',
  'officialEmail',
  'officialDomain',
  'neutralColorHex',
  'primaryColorHex',
  'secondaryColorHex',
] as const;

const ALLOWED_HOME_CONFIG_KEYS = new Set<string>([
  'heroBadge',
  'heroTitle',
  'heroSubtitle',
  'heroPrimaryCtaLabel',
  'heroPrimaryCtaTarget',
  'heroSecondaryCtaLabel',
  'heroSecondaryCtaTarget',
  'heroMediaMode',
  'heroImageUrl',
  'heroImageCaption',
  'heroSlides',
  'heroSlideIntervalSec',
  'heroLayout',
  'heroSurfaceStyle',
  'showHeroStatsBar',
  'spotlightBanner',
  'footerSummary',
  'themePresetId',
  'gradientBlendMode',
  'displaySystem',
  'chromeStyle',
  'cardRadius',
  'mediaLayout',
  'newsLimit',
  'eventsLimit',
  'committeesLimit',
  'mediaLimit',
  'showCommitteeSupervisor',
  'servicesGridColumns',
  'serviceCards',
  'sectionHeadings',
  'hideEmptyPublicSections',
  'visibleSections',
  'sectionOrder',
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidFirestoreId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= 128 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

export function sanitizeDepartmentsList(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [...DEFAULT_DEPARTMENTS];
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (cleaned.length < 2 || cleaned.length > 80) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(cleaned);
    }
    if (unique.length >= 30) break;
  }
  return unique.length > 0 ? unique : [...DEFAULT_DEPARTMENTS];
}

export function sanitizeAvailableTermsList(
  raw: unknown,
  activeTermLabel?: string
): string[] | undefined {
  const candidates: unknown[] = [];
  if (activeTermLabel?.trim()) {
    candidates.push(activeTermLabel.trim());
  }
  if (Array.isArray(raw)) {
    candidates.push(...raw);
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of candidates) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().slice(0, 40);
    if (cleaned.length < 2) continue;
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      unique.push(cleaned);
    }
    if (unique.length >= 20) break;
  }
  return unique.length > 0 ? unique : undefined;
}

export function sanitizePublicMetricsConfig(
  raw: Partial<PublicMetricsConfig> | Record<string, unknown>
): PublicMetricsConfig {
  const modeRaw = typeof raw.mode === 'string' ? raw.mode : '';
  const safeMode: PublicMetricsConfig['mode'] = VALID_PUBLIC_METRICS_MODES.has(
    modeRaw as PublicMetricsConfig['mode']
  )
    ? (modeRaw as PublicMetricsConfig['mode'])
    : 'prep_hidden';

  const result: PublicMetricsConfig = {
    mode: safeMode,
  };
  if (typeof raw.showCommitteeTargetsPublicly === 'boolean') {
    result.showCommitteeTargetsPublicly = raw.showCommitteeTargetsPublicly;
  }
  if (typeof raw.completionRate === 'number' && Number.isFinite(raw.completionRate)) {
    result.completionRate = Math.min(100, Math.max(0, Math.round(raw.completionRate)));
  }
  if (typeof raw.beneficiariesCount === 'number' && Number.isFinite(raw.beneficiariesCount)) {
    result.beneficiariesCount = Math.min(100000, Math.max(0, Math.round(raw.beneficiariesCount)));
  }
  if (typeof raw.satisfactionScore === 'number' && Number.isFinite(raw.satisfactionScore)) {
    result.satisfactionScore = Math.min(
      5,
      Math.max(0, Number(raw.satisfactionScore.toFixed(1)))
    );
  }
  if (typeof raw.headline === 'string' && raw.headline.trim()) {
    result.headline = raw.headline.trim().slice(0, 120);
  }
  if (typeof raw.note === 'string' && raw.note.trim()) {
    result.note = raw.note.trim().slice(0, 300);
  }
  return result;
}

export function hasLegacyOrInvalidUnionSettingsFields(
  raw: Record<string, unknown> | null | undefined
): boolean {
  if (!isPlainRecord(raw)) return true;

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_UNION_SETTINGS_KEY_SET.has(key)) {
      return true;
    }
  }

  if (raw.id !== 'general') return true;
  if (typeof raw.membershipRegistrationOpen !== 'boolean') return true;
  if (!isValidFirestoreId(raw.updatedByUid)) return true;

  if (
    'membershipClosedReason' in raw &&
    (typeof raw.membershipClosedReason !== 'string' || raw.membershipClosedReason.length > 300)
  ) {
    return true;
  }

  if ('departments' in raw) {
    if (!Array.isArray(raw.departments) || raw.departments.length === 0 || raw.departments.length > 30) {
      return true;
    }
    const first = raw.departments[0];
    if (typeof first !== 'string' || first.length < 2 || first.length > 80) {
      return true;
    }
  }

  if ('demoDataPurged' in raw && typeof raw.demoDataPurged !== 'boolean') {
    return true;
  }
  if (
    'primaryPresidentUid' in raw &&
    (typeof raw.primaryPresidentUid !== 'string' || raw.primaryPresidentUid.length > 128)
  ) {
    return true;
  }
  if (
    'topDelegateUid' in raw &&
    (typeof raw.topDelegateUid !== 'string' || raw.topDelegateUid.length > 128)
  ) {
    return true;
  }
  if (
    'activeTermLabel' in raw &&
    (typeof raw.activeTermLabel !== 'string' || raw.activeTermLabel.length > 40)
  ) {
    return true;
  }
  if ('availableTerms' in raw) {
    if (
      !Array.isArray(raw.availableTerms) ||
      raw.availableTerms.length === 0 ||
      raw.availableTerms.length > 20 ||
      typeof raw.availableTerms[0] !== 'string'
    ) {
      return true;
    }
  }

  if ('brandIdentity' in raw) {
    if (!isPlainRecord(raw.brandIdentity)) return true;
    for (const k of Object.keys(raw.brandIdentity)) {
      if (!ALLOWED_BRAND_KEYS.has(k)) return true;
    }
    for (const req of REQUIRED_BRAND_KEYS) {
      if (typeof raw.brandIdentity[req] !== 'string') {
        return true;
      }
    }
    const b = raw.brandIdentity;
    if (
      String(b.unionName).length < 2 ||
      String(b.unionName).length > 140 ||
      String(b.unionCode).length < 2 ||
      String(b.unionCode).length > 24 ||
      String(b.institutionLabel).length < 2 ||
      String(b.institutionLabel).length > 140 ||
      String(b.universityLabel).length < 2 ||
      String(b.universityLabel).length > 140 ||
      String(b.officialEmail).length < 3 ||
      String(b.officialEmail).length > 160 ||
      String(b.officialDomain).length < 3 ||
      String(b.officialDomain).length > 120
    ) {
      return true;
    }
    if (
      'academicYear' in b &&
      (typeof b.academicYear !== 'string' || b.academicYear.length > 60)
    ) {
      return true;
    }
    if (
      !isValidHexColor(String(b.neutralColorHex)) ||
      !isValidHexColor(String(b.primaryColorHex)) ||
      !isValidHexColor(String(b.secondaryColorHex))
    ) {
      return true;
    }
  }

  if ('publicMetricsConfig' in raw) {
    if (!isPlainRecord(raw.publicMetricsConfig)) return true;
    const m = raw.publicMetricsConfig;
    for (const k of Object.keys(m)) {
      if (!ALLOWED_PUBLIC_METRICS_KEYS.has(k)) return true;
    }
    if (!VALID_PUBLIC_METRICS_MODES.has(m.mode as PublicMetricsConfig['mode'])) {
      return true;
    }
    if (
      'completionRate' in m &&
      (typeof m.completionRate !== 'number' ||
        !Number.isFinite(m.completionRate) ||
        m.completionRate < 0 ||
        m.completionRate > 100)
    ) {
      return true;
    }
    if (
      'beneficiariesCount' in m &&
      (typeof m.beneficiariesCount !== 'number' ||
        !Number.isFinite(m.beneficiariesCount) ||
        m.beneficiariesCount < 0 ||
        m.beneficiariesCount > 100000)
    ) {
      return true;
    }
    if (
      'satisfactionScore' in m &&
      (typeof m.satisfactionScore !== 'number' ||
        !Number.isFinite(m.satisfactionScore) ||
        m.satisfactionScore < 0 ||
        m.satisfactionScore > 5)
    ) {
      return true;
    }
    if ('headline' in m && (typeof m.headline !== 'string' || m.headline.length > 120)) {
      return true;
    }
    if ('note' in m && (typeof m.note !== 'string' || m.note.length > 300)) {
      return true;
    }
    if (
      'showCommitteeTargetsPublicly' in m &&
      typeof m.showCommitteeTargetsPublicly !== 'boolean'
    ) {
      return true;
    }
  }

  if ('homeConfig' in raw) {
    if (!isPlainRecord(raw.homeConfig)) return true;
    const hc = raw.homeConfig;
    for (const k of Object.keys(hc)) {
      if (!ALLOWED_HOME_CONFIG_KEYS.has(k)) return true;
    }
    const validTargets = new Set([
      'membership',
      'initiatives',
      'events',
      'news',
      'guide',
      'support',
    ]);
    if ('heroBadge' in hc && (typeof hc.heroBadge !== 'string' || hc.heroBadge.length > 120)) {
      return true;
    }
    if ('heroTitle' in hc && (typeof hc.heroTitle !== 'string' || hc.heroTitle.length > 160)) {
      return true;
    }
    if (
      'heroSubtitle' in hc &&
      (typeof hc.heroSubtitle !== 'string' || hc.heroSubtitle.length > 320)
    ) {
      return true;
    }
    if (
      'heroPrimaryCtaLabel' in hc &&
      (typeof hc.heroPrimaryCtaLabel !== 'string' || hc.heroPrimaryCtaLabel.length > 64)
    ) {
      return true;
    }
    if (
      'heroPrimaryCtaTarget' in hc &&
      (typeof hc.heroPrimaryCtaTarget !== 'string' || !validTargets.has(hc.heroPrimaryCtaTarget))
    ) {
      return true;
    }
    if (
      'heroSecondaryCtaLabel' in hc &&
      (typeof hc.heroSecondaryCtaLabel !== 'string' || hc.heroSecondaryCtaLabel.length > 64)
    ) {
      return true;
    }
    if (
      'heroSecondaryCtaTarget' in hc &&
      (typeof hc.heroSecondaryCtaTarget !== 'string' ||
        (hc.heroSecondaryCtaTarget !== 'auth' && !validTargets.has(hc.heroSecondaryCtaTarget)))
    ) {
      return true;
    }
    if (
      'heroMediaMode' in hc &&
      (typeof hc.heroMediaMode !== 'string' ||
        (hc.heroMediaMode !== 'single' && hc.heroMediaMode !== 'slideshow'))
    ) {
      return true;
    }
    if (
      'heroImageUrl' in hc &&
      (typeof hc.heroImageUrl !== 'string' || hc.heroImageUrl.length > 400000)
    ) {
      return true;
    }
    if (
      'heroImageCaption' in hc &&
      (typeof hc.heroImageCaption !== 'string' || hc.heroImageCaption.length > 160)
    ) {
      return true;
    }
    if ('heroSlides' in hc) {
      if (!Array.isArray(hc.heroSlides) || hc.heroSlides.length > MAX_HERO_SLIDES) {
        return true;
      }
      if (JSON.stringify(hc.heroSlides).length > MAX_HERO_SLIDES_PAYLOAD_BYTES) {
        return true;
      }
      for (const slide of hc.heroSlides) {
        if (!isPlainRecord(slide)) return true;
        for (const sk of Object.keys(slide)) {
          if (sk !== 'id' && sk !== 'imageUrl' && sk !== 'caption') return true;
        }
        if (
          typeof slide.id !== 'string' ||
          slide.id.length < 1 ||
          slide.id.length > 64 ||
          typeof slide.imageUrl !== 'string' ||
          slide.imageUrl.length < 1 ||
          !isAllowedHeroImageUrl(slide.imageUrl)
        ) {
          return true;
        }
        if ('caption' in slide && (typeof slide.caption !== 'string' || slide.caption.length > 160)) {
          return true;
        }
      }
    }
    if (
      'heroSlideIntervalSec' in hc &&
      (typeof hc.heroSlideIntervalSec !== 'number' ||
        !Number.isFinite(hc.heroSlideIntervalSec) ||
        (hc.heroSlideIntervalSec !== 0 &&
          (hc.heroSlideIntervalSec < 2 || hc.heroSlideIntervalSec > 20)))
    ) {
      return true;
    }
    if (
      'heroLayout' in hc &&
      (typeof hc.heroLayout !== 'string' ||
        !['split', 'banner', 'banner_backdrop', 'compact'].includes(hc.heroLayout))
    ) {
      return true;
    }
    if (
      'heroSurfaceStyle' in hc &&
      (typeof hc.heroSurfaceStyle !== 'string' ||
        !['surface', 'primary_band', 'tinted'].includes(hc.heroSurfaceStyle))
    ) {
      return true;
    }
    if ('showHeroStatsBar' in hc && typeof hc.showHeroStatsBar !== 'boolean') {
      return true;
    }
    if ('spotlightBanner' in hc) {
      if (!isPlainRecord(hc.spotlightBanner)) return true;
      const sb = hc.spotlightBanner;
      if (typeof sb.enabled !== 'boolean' || typeof sb.text !== 'string') return true;
      for (const k of Object.keys(sb)) {
        if (!['enabled', 'text', 'linkLabel', 'target'].includes(k)) return true;
      }
      if (sb.text.length > 200 || (sb.enabled && sb.text.length < 1)) return true;
      if ('linkLabel' in sb && (typeof sb.linkLabel !== 'string' || sb.linkLabel.length > 64)) {
        return true;
      }
      if ('target' in sb && (typeof sb.target !== 'string' || !validTargets.has(sb.target))) {
        return true;
      }
    }
    if (
      'footerSummary' in hc &&
      (typeof hc.footerSummary !== 'string' || hc.footerSummary.length > 260)
    ) {
      return true;
    }
    if (
      'themePresetId' in hc &&
      (typeof hc.themePresetId !== 'string' ||
        ![
          'academic_sky',
          'campus_emerald',
          'executive_navy',
          'sandstone_classic',
          'royal_burgundy',
          'indigo_modern',
          'custom',
        ].includes(hc.themePresetId))
    ) {
      return true;
    }
    if (
      'gradientBlendMode' in hc &&
      (typeof hc.gradientBlendMode !== 'string' ||
        !['tri_brand', 'navy_sky', 'sky_emerald', 'horizon_mesh'].includes(hc.gradientBlendMode))
    ) {
      return true;
    }
    if (
      'displaySystem' in hc &&
      (typeof hc.displaySystem !== 'string' ||
        !['sovereign_hex', 'clean_editorial', 'impact_showcase'].includes(hc.displaySystem))
    ) {
      return true;
    }
    if (
      'chromeStyle' in hc &&
      (typeof hc.chromeStyle !== 'string' ||
        !['primary_footer', 'dual_primary', 'light_clean'].includes(hc.chromeStyle))
    ) {
      return true;
    }
    if (
      'cardRadius' in hc &&
      (typeof hc.cardRadius !== 'string' || !['sharp', 'balanced', 'soft'].includes(hc.cardRadius))
    ) {
      return true;
    }
    if (
      'mediaLayout' in hc &&
      (typeof hc.mediaLayout !== 'string' ||
        !['editorial', 'grid', 'compact'].includes(hc.mediaLayout))
    ) {
      return true;
    }
    if (
      'newsLimit' in hc &&
      (typeof hc.newsLimit !== 'number' || hc.newsLimit < 1 || hc.newsLimit > 6)
    ) {
      return true;
    }
    if (
      'eventsLimit' in hc &&
      (typeof hc.eventsLimit !== 'number' || hc.eventsLimit < 1 || hc.eventsLimit > 6)
    ) {
      return true;
    }
    if (
      'committeesLimit' in hc &&
      (typeof hc.committeesLimit !== 'number' || hc.committeesLimit < 2 || hc.committeesLimit > 12)
    ) {
      return true;
    }
    if (
      'mediaLimit' in hc &&
      (typeof hc.mediaLimit !== 'number' || hc.mediaLimit < 1 || hc.mediaLimit > 9)
    ) {
      return true;
    }
    if ('showCommitteeSupervisor' in hc && typeof hc.showCommitteeSupervisor !== 'boolean') {
      return true;
    }
    if (
      'servicesGridColumns' in hc &&
      (typeof hc.servicesGridColumns !== 'number' ||
        (hc.servicesGridColumns !== 2 && hc.servicesGridColumns !== 4))
    ) {
      return true;
    }
    if ('serviceCards' in hc) {
      if (
        !Array.isArray(hc.serviceCards) ||
        hc.serviceCards.length === 0 ||
        hc.serviceCards.length > 4
      ) {
        return true;
      }
      const first = hc.serviceCards[0];
      if (!isPlainRecord(first)) return true;
      for (const req of ['id', 'title', 'description', 'target', 'visible']) {
        if (!(req in first)) return true;
      }
      for (const k of Object.keys(first)) {
        if (!['id', 'title', 'description', 'target', 'visible'].includes(k)) return true;
      }
      if (
        !['news_events', 'initiatives', 'membership', 'support'].includes(String(first.id)) ||
        typeof first.title !== 'string' ||
        first.title.length < 1 ||
        first.title.length > 80 ||
        typeof first.description !== 'string' ||
        first.description.length < 1 ||
        first.description.length > 160 ||
        typeof first.target !== 'string' ||
        !validTargets.has(first.target) ||
        typeof first.visible !== 'boolean'
      ) {
        return true;
      }
    }
    if ('sectionHeadings' in hc) {
      if (!isPlainRecord(hc.sectionHeadings)) return true;
      for (const k of Object.keys(hc.sectionHeadings)) {
        if (!['services', 'news_events', 'committees', 'metrics', 'media'].includes(k)) {
          return true;
        }
        const entry = hc.sectionHeadings[k];
        if (!isPlainRecord(entry)) return true;
        for (const ek of Object.keys(entry)) {
          if (ek !== 'kicker' && ek !== 'title') return true;
        }
        if ('kicker' in entry && (typeof entry.kicker !== 'string' || entry.kicker.length > 100)) {
          return true;
        }
        if ('title' in entry && (typeof entry.title !== 'string' || entry.title.length > 140)) {
          return true;
        }
      }
    }
    if ('hideEmptyPublicSections' in hc && typeof hc.hideEmptyPublicSections !== 'boolean') {
      return true;
    }
    if ('visibleSections' in hc) {
      if (!isPlainRecord(hc.visibleSections)) return true;
      for (const k of Object.keys(hc.visibleSections)) {
        if (!['services', 'news_events', 'committees', 'metrics', 'media'].includes(k)) {
          return true;
        }
        if (typeof hc.visibleSections[k] !== 'boolean') {
          return true;
        }
      }
    }
    if (
      'sectionOrder' in hc &&
      (!Array.isArray(hc.sectionOrder) ||
        hc.sectionOrder.length === 0 ||
        hc.sectionOrder.length > 10 ||
        typeof hc.sectionOrder[0] !== 'string')
    ) {
      return true;
    }
  }

  return false;
}

export interface SanitizedUnionSettingsWritePayload {
  id: 'general';
  membershipRegistrationOpen: boolean;
  membershipClosedReason: string;
  departments: string[];
  demoDataPurged: boolean;
  primaryPresidentUid?: string;
  topDelegateUid?: string;
  activeTermLabel?: string;
  availableTerms?: string[];
  brandIdentity?: BrandIdentityConfig;
  homeConfig?: HomeCustomizationConfig;
  publicMetricsConfig?: PublicMetricsConfig;
  updatedByUid: string;
}

export function buildSanitizedUnionSettingsPayload(params: {
  existing?: Record<string, unknown> | Partial<UnionSettings> | null;
  patch?: {
    membershipRegistrationOpen?: boolean;
    membershipClosedReason?: string;
    departments?: string[];
    demoDataPurged?: boolean;
    primaryPresidentUid?: string;
    topDelegateUid?: string;
    activeTermLabel?: string;
    availableTerms?: string[];
    brandIdentity?: Partial<BrandIdentityConfig>;
    homeConfig?: HomeCustomizationConfig;
    publicMetricsConfig?: Partial<PublicMetricsConfig>;
  };
  actorUid: string;
}): SanitizedUnionSettingsWritePayload {
  const existing = isPlainRecord(params.existing) ? params.existing : {};
  const patch = params.patch ?? {};

  const membershipRegistrationOpen =
    typeof patch.membershipRegistrationOpen === 'boolean'
      ? patch.membershipRegistrationOpen
      : typeof existing.membershipRegistrationOpen === 'boolean'
        ? existing.membershipRegistrationOpen
        : true;

  const membershipClosedReason = (
    typeof patch.membershipClosedReason === 'string'
      ? patch.membershipClosedReason
      : typeof existing.membershipClosedReason === 'string'
        ? existing.membershipClosedReason
        : ''
  )
    .trim()
    .slice(0, 300);

  const departments = sanitizeDepartmentsList(
    patch.departments !== undefined ? patch.departments : existing.departments
  );

  const demoDataPurged =
    typeof patch.demoDataPurged === 'boolean'
      ? patch.demoDataPurged
      : typeof existing.demoDataPurged === 'boolean'
        ? existing.demoDataPurged
        : true;

  const primaryPresidentUid =
    typeof patch.primaryPresidentUid === 'string' && patch.primaryPresidentUid.trim()
      ? patch.primaryPresidentUid.trim().slice(0, 128)
      : typeof existing.primaryPresidentUid === 'string' && existing.primaryPresidentUid.trim()
        ? existing.primaryPresidentUid.trim().slice(0, 128)
        : undefined;

  const topDelegateUid =
    typeof patch.topDelegateUid === 'string' && patch.topDelegateUid.trim()
      ? patch.topDelegateUid.trim().slice(0, 128)
      : typeof existing.topDelegateUid === 'string' && existing.topDelegateUid.trim()
        ? existing.topDelegateUid.trim().slice(0, 128)
        : undefined;

  const activeTermLabel =
    typeof patch.activeTermLabel === 'string' && patch.activeTermLabel.trim().length >= 2
      ? patch.activeTermLabel.trim().slice(0, 40)
      : typeof existing.activeTermLabel === 'string' && existing.activeTermLabel.trim().length >= 2
        ? existing.activeTermLabel.trim().slice(0, 40)
        : undefined;

  const availableTerms = sanitizeAvailableTermsList(
    patch.availableTerms !== undefined ? patch.availableTerms : existing.availableTerms,
    activeTermLabel
  );

  const rawBrand =
    patch.brandIdentity ??
    (isPlainRecord(existing.brandIdentity)
      ? (existing.brandIdentity as Partial<BrandIdentityConfig>)
      : undefined);
  const brandIdentity = rawBrand ? sanitizeBrandIdentityConfig(rawBrand) : undefined;

  const rawHome =
    patch.homeConfig ??
    (isPlainRecord(existing.homeConfig)
      ? (existing.homeConfig as HomeCustomizationConfig)
      : undefined);
  let homeConfig: HomeCustomizationConfig | undefined;
  if (rawHome) {
    try {
      homeConfig = sanitizeHomeCustomizationConfig(rawHome);
    } catch {
      homeConfig = sanitizeHomeCustomizationConfig({
        ...rawHome,
        heroMediaMode: 'single',
        heroImageUrl: '',
        heroSlides: [],
      });
    }
  }

  const rawPublicMetrics =
    patch.publicMetricsConfig ??
    (isPlainRecord(existing.publicMetricsConfig)
      ? (existing.publicMetricsConfig as Record<string, unknown>)
      : undefined);
  const publicMetricsConfig = rawPublicMetrics
    ? sanitizePublicMetricsConfig(rawPublicMetrics)
    : undefined;

  return {
    id: 'general',
    membershipRegistrationOpen,
    membershipClosedReason,
    departments,
    demoDataPurged,
    ...(primaryPresidentUid ? { primaryPresidentUid } : {}),
    ...(topDelegateUid ? { topDelegateUid } : {}),
    ...(activeTermLabel ? { activeTermLabel } : {}),
    ...(availableTerms ? { availableTerms } : {}),
    ...(brandIdentity ? { brandIdentity } : {}),
    ...(homeConfig ? { homeConfig } : {}),
    ...(publicMetricsConfig ? { publicMetricsConfig } : {}),
    updatedByUid: params.actorUid,
  };
}
