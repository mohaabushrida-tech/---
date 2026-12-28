import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFICIAL_PORTAL_DISPLAY, OFFICIAL_PORTAL_URL } from '../media/cardVerification';
import {
  DEFAULT_HERO_COPY,
  DEFAULT_HERO_SLIDE_INTERVAL_SEC,
  DEFAULT_HOME_SECTION_ORDER,
  DEFAULT_HOME_SERVICE_CARDS,
  HOME_DISPLAY_SYSTEMS,
  HOME_GRADIENT_PRESETS,
  HOME_THEME_PRESETS,
  MAX_HERO_SLIDES,
  clampHeroSlideIntervalSec,
  computeReadableContrastColor,
  ensureAccessibleTextHex,
  formatCommitteePublicCoordinator,
  getContrastRatio,
  isAllowedHeroImageUrl,
  moveHeroSlide,
  moveHomeSectionOrder,
  normalizeHeroMediaMode,
  normalizeHomeDisplaySystem,
  normalizeHomeGradientBlendMode,
  normalizeHomeThemePresetId,
  normalizeSectionOrder,
  resolveAccessibleThemeTokens,
  resolveHeroSlidesForDisplay,
  resolveHomeCustomization,
  resolveHomeServiceCards,
  sanitizeBrandIdentityConfig,
  sanitizeHeroSlides,
  sanitizeHomeCustomizationConfig,
} from './homeConfig';
import {
  buildSanitizedUnionSettingsPayload,
  hasLegacyOrInvalidUnionSettingsFields,
} from './unionSettings';
import { validateMembershipInput } from '../rbac/rbac';
import type { UnionSettings } from '../../types/itsu';

test('resolveHomeCustomization provides clean defaults and merges custom values', () => {
  const baseSettings: UnionSettings = {
    id: 'general',
    membershipRegistrationOpen: true,
    activeTermLabel: 'خريف 2026',
    brandIdentity: {
      unionName: 'اتحاد طلبة كلية تقنية المعلومات',
      unionCode: 'ITSU',
      institutionLabel: 'كلية تقنية المعلومات',
      universityLabel: 'جامعة سبها',
      officialEmail: 'itsu@it.edu.ly',
      officialDomain: OFFICIAL_PORTAL_DISPLAY,
      neutralColorHex: '#F8FAFC',
      primaryColorHex: '#0F172A',
      secondaryColorHex: '#0284C7',
    },
    homeConfig: {
      heroBadge: 'مرحبًا بالدفعة الجديدة',
      heroTitle: 'بوابة طلبة تقنية المعلومات',
      heroPrimaryCtaLabel: 'سجّل عضويتك الآن',
      heroPrimaryCtaTarget: 'initiatives',
      heroSecondaryCtaLabel: 'دليل الأنشطة',
      heroSecondaryCtaTarget: 'events',
      heroLayout: 'banner',
      heroSurfaceStyle: 'primary_band',
      showHeroStatsBar: false,
      spotlightBanner: {
        enabled: true,
        text: 'التسجيل مفتوح في معسكر الأمن السيبراني',
        linkLabel: 'سجّل الآن',
        target: 'initiatives',
      },
      themePresetId: 'campus_emerald',
      chromeStyle: 'dual_primary',
      cardRadius: 'soft',
      mediaLayout: 'grid',
      newsLimit: 4,
      eventsLimit: 5,
      committeesLimit: 6,
      mediaLimit: 9,
      showCommitteeSupervisor: false,
      servicesGridColumns: 2,
      sectionHeadings: {
        committees: { kicker: 'فرق العمل التطوعي', title: 'لجان الكلية' },
      },
      hideEmptyPublicSections: false,
      visibleSections: {
        media: false,
      },
      sectionOrder: ['committees', 'services'],
    },
    updatedByUid: 'admin-1',
    updatedAt: '2026-09-01T00:00:00Z',
  };

  const resolved = resolveHomeCustomization(baseSettings, { isApprovedMember: false });
  assert.equal(resolved.heroBadge, 'مرحبًا بالدفعة الجديدة');
  assert.equal(resolved.heroTitle, 'بوابة طلبة تقنية المعلومات');
  assert.equal(resolved.heroPrimaryCtaLabel, 'سجّل عضويتك الآن');
  assert.equal(resolved.heroPrimaryCtaTarget, 'initiatives');
  assert.equal(resolved.heroSecondaryCtaLabel, 'دليل الأنشطة');
  assert.equal(resolved.heroSecondaryCtaTarget, 'events');
  assert.equal(resolved.heroLayout, 'banner');
  assert.equal(resolved.heroSurfaceStyle, 'primary_band');
  assert.equal(resolved.showHeroStatsBar, false);
  assert.equal(resolved.spotlightBanner.enabled, true);
  assert.equal(resolved.chromeStyle, 'primary_footer');
  assert.equal(resolved.cardRadius, 'soft');
  assert.equal(resolved.mediaLayout, 'grid');
  assert.equal(resolved.newsLimit, 4);
  assert.equal(resolved.eventsLimit, 5);
  assert.equal(resolved.committeesLimit, 6);
  assert.equal(resolved.mediaLimit, 9);
  assert.equal(resolved.showCommitteeSupervisor, false);
  assert.equal(resolved.servicesGridColumns, 2);
  assert.equal(resolved.sectionHeadings.committees.title, 'لجان الكلية');
  assert.equal(resolved.hideEmptyPublicSections, false);
  assert.equal(resolved.visibleSections.media, false);
  assert.equal(resolved.visibleSections.services, true);
  assert.deepEqual(resolved.sectionOrder, [
    'committees',
    'services',
    'news_events',
    'metrics',
    'media',
  ]);

  const memberView = resolveHomeCustomization(baseSettings, {
    isApprovedMember: true,
    isSignedIn: true,
  });
  assert.equal(memberView.heroPrimaryCtaLabel, 'بطاقتي الرقمية');
  assert.equal(memberView.heroSecondaryCtaTarget, 'events');
});

test('moveHomeSectionOrder reorders safely within bounds', () => {
  const initial = [...DEFAULT_HOME_SECTION_ORDER];
  assert.deepEqual(moveHomeSectionOrder(initial, 'services', 'up'), initial);

  const movedDown = moveHomeSectionOrder(initial, 'services', 'down');
  assert.equal(movedDown[0], 'news_events');
  assert.equal(movedDown[1], 'services');

  const movedUp = moveHomeSectionOrder(movedDown, 'media', 'up');
  assert.equal(movedUp[3], 'media');
  assert.equal(movedUp[4], 'metrics');
});

test('normalizeSectionOrder deduplicates and preserves all keys', () => {
  const res = normalizeSectionOrder(['media', 'media', 'services']);
  assert.equal(res.length, 5);
  assert.equal(res[0], 'media');
  assert.equal(res[1], 'services');
});

test('formatCommitteePublicCoordinator replaces empty or placeholder inputs cleanly', () => {
  assert.equal(formatCommitteePublicCoordinator(''), 'بإشراف المكتب التنفيذي');
  assert.equal(formatCommitteePublicCoordinator('إدخال منسق'), 'بإشراف المكتب التنفيذي');
  assert.equal(formatCommitteePublicCoordinator('إدخال منسق اللجنة'), 'بإشراف المكتب التنفيذي');
  assert.equal(formatCommitteePublicCoordinator('غير محدد'), 'بإشراف المكتب التنفيذي');
  assert.equal(formatCommitteePublicCoordinator('أحمد المنصوري'), 'أحمد المنصوري');
});

test('ITSU unified palette locks colors permanently and guarantees WCAG AA contrast', () => {
  assert.equal(computeReadableContrastColor('#0284C7'), '#FFFFFF');
  assert.equal(computeReadableContrastColor('#FDE047'), '#0F172A');

  const officialPreset = HOME_THEME_PRESETS[0];
  assert.equal(officialPreset.id, 'academic_sky');
  assert.equal(officialPreset.neutralColorHex, '#F8FAFC');
  assert.equal(officialPreset.primaryColorHex, '#0F172A');
  assert.equal(officialPreset.secondaryColorHex, '#0284C7');

  // Even if arbitrary legacy hex values are passed, tokens stay locked to unified ITSU palette
  const tokens = resolveAccessibleThemeTokens({
    neutralColorHex: '#111111',
    primaryColorHex: '#990000',
    secondaryColorHex: '#FF00FF',
  });
  assert.equal(tokens.bgHex, '#F8FAFC');
  assert.equal(tokens.primaryHex, '#0F172A');
  assert.equal(tokens.interactiveHex, '#0284C7');
  assert.ok(getContrastRatio(tokens.primaryHex, tokens.surfaceHex) >= 7);
  assert.ok(getContrastRatio(tokens.interactiveOnBgTextHex, tokens.surfaceHex) >= 4.5);

  const accessibleEmerald = ensureAccessibleTextHex('#10B981', '#FFFFFF', 4.5);
  assert.ok(getContrastRatio(accessibleEmerald, '#FFFFFF') >= 4.5);
});

test('normalizeHomeThemePresetId always resolves to locked official preset', () => {
  assert.equal(normalizeHomeThemePresetId('campus_emerald'), 'academic_sky');
  assert.equal(normalizeHomeThemePresetId('royal_burgundy'), 'academic_sky');
  assert.equal(normalizeHomeThemePresetId(undefined), 'academic_sky');
});

test('HOME_GRADIENT_PRESETS and resolveAccessibleThemeTokens lock to unified tri_brand blend', () => {
  assert.equal(HOME_GRADIENT_PRESETS.length, 1);
  assert.equal(normalizeHomeGradientBlendMode(undefined), 'tri_brand');
  assert.equal(normalizeHomeGradientBlendMode('unknown_mode'), 'tri_brand');
  assert.equal(normalizeHomeGradientBlendMode('horizon_mesh'), 'tri_brand');

  const tokens = resolveAccessibleThemeTokens(null, 'horizon_mesh');
  assert.equal(tokens.gradientBlendMode, 'tri_brand');
  assert.ok(tokens.heroGradientCss.includes('gradient('));
  assert.ok(tokens.softGradientCss.includes('gradient('));
  assert.ok(tokens.accentBarGradientCss.includes('gradient('));
});

test('resolveHomeServiceCards normalizes overrides and keeps all 4 slots valid', () => {
  const cards = resolveHomeServiceCards([
    {
      id: 'initiatives',
      title: ' الدورات التخصصية ',
      description: 'تسجيل فوري في الدورات المعتمدة',
      target: 'events',
      visible: false,
    },
  ]);
  assert.equal(cards.length, 4);
  const ini = cards.find((c) => c.id === 'initiatives');
  assert.equal(ini?.title, 'الدورات التخصصية');
  assert.equal(ini?.target, 'events');
  assert.equal(ini?.visible, false);
});

test('sanitizeHomeCustomizationConfig validates heroImageUrl, clamps limits, and cleans nested fields', () => {
  assert.equal(isAllowedHeroImageUrl('https://example.com/campus.jpg'), true);
  assert.equal(isAllowedHeroImageUrl('javascript:alert(1)'), false);

  assert.throws(() =>
    sanitizeHomeCustomizationConfig({
      heroImageUrl: 'javascript:alert(1)',
    })
  );

  const clean = sanitizeHomeCustomizationConfig({
    heroTitle: '  اتحاد طلبة الكلية  ',
    heroBadge: ' الدفعة 2026 ',
    themePresetId: 'executive_navy',
    heroLayout: 'compact',
    heroSurfaceStyle: 'tinted',
    chromeStyle: 'dual_primary',
    cardRadius: 'soft',
    mediaLayout: 'compact',
    newsLimit: 99,
    eventsLimit: 0,
    committeesLimit: 1,
    mediaLimit: 20,
    servicesGridColumns: 2,
    spotlightBanner: {
      enabled: true,
      text: '  إعلان مهم للطلبة  ',
      linkLabel: '  التفاصيل ',
      target: 'news',
    },
    sectionHeadings: {
      media: { kicker: '  عدسة الاتحاد  ', title: '  الأرشيف المصور ' },
    },
    hideEmptyPublicSections: true,
    visibleSections: { services: true, media: false },
  });
  assert.equal(clean.heroTitle, 'اتحاد طلبة الكلية');
  assert.equal(clean.heroLayout, 'compact');
  assert.equal(clean.heroSurfaceStyle, 'tinted');
  assert.equal(clean.themePresetId, 'academic_sky');
  assert.equal(clean.chromeStyle, 'primary_footer');
  assert.equal(clean.cardRadius, 'soft');
  assert.equal(clean.mediaLayout, 'compact');
  assert.equal(clean.newsLimit, 6);
  assert.equal(clean.eventsLimit, 1);
  assert.equal(clean.committeesLimit, 2);
  assert.equal(clean.mediaLimit, 9);
  assert.equal(clean.servicesGridColumns, 2);
  assert.equal(clean.spotlightBanner?.enabled, true);
  assert.equal(clean.spotlightBanner?.text, 'إعلان مهم للطلبة');
  assert.equal(clean.sectionHeadings?.media?.title, 'الأرشيف المصور');
  assert.equal(clean.visibleSections?.media, false);
  assert.equal(clean.visibleSections?.news_events, true);

  const backdropClean = sanitizeHomeCustomizationConfig({
    heroLayout: 'banner_backdrop',
  });
  assert.equal(backdropClean.heroLayout, 'banner_backdrop');
});

test('sanitizeBrandIdentityConfig guarantees valid ITSU fallbacks, domain, and hex colors', () => {
  const sanitized = sanitizeBrandIdentityConfig({
    unionName: '',
    unionCode: 'itsu',
    officialEmail: 'x',
    officialDomain: '',
    neutralColorHex: 'bad',
    primaryColorHex: '#0f172a',
    secondaryColorHex: '#0284c7',
  });
  assert.equal(sanitized.unionName, 'اتحاد طلبة كلية تقنية المعلومات');
  assert.equal(sanitized.unionCode, 'ITSU');
  assert.equal(sanitized.officialEmail, 'itsu@fit.sebhau.edu.ly');
  assert.equal(sanitized.officialDomain, OFFICIAL_PORTAL_DISPLAY);
  assert.equal(sanitized.neutralColorHex, '#F8FAFC');
  assert.equal(sanitized.primaryColorHex, '#0F172A');
  assert.equal(sanitized.secondaryColorHex, '#0284C7');
});

test('default home customization resolves primary_band navy anchor hero safely', () => {
  const resolvedDefault = resolveHomeCustomization(null, { isApprovedMember: false });
  assert.equal(resolvedDefault.heroSurfaceStyle, 'primary_band');
  assert.equal(resolvedDefault.heroLayout, 'split');
  assert.deepEqual(resolvedDefault.sectionOrder, DEFAULT_HOME_SECTION_ORDER);

  const sanitizedEmpty = sanitizeHomeCustomizationConfig({});
  assert.equal(sanitizedEmpty.heroSurfaceStyle, 'primary_band');
});

test('sanitized homeConfig and brandIdentity strictly satisfy firestore.rules schemas', () => {
  const allowedBrandKeys = new Set([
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
  const requiredBrandKeys = [
    'unionName',
    'unionCode',
    'institutionLabel',
    'universityLabel',
    'officialEmail',
    'officialDomain',
    'neutralColorHex',
    'primaryColorHex',
    'secondaryColorHex',
  ];

  const brand = sanitizeBrandIdentityConfig({
    unionName: '  ',
    unionCode: 'itsu',
    institutionLabel: 'كلية تقنية المعلومات',
    universityLabel: 'جامعة سبها',
    academicYear: '2026 / 2027 '.repeat(10),
    officialEmail: 'a',
    officialDomain: '',
    neutralColorHex: '#f8fafc',
    primaryColorHex: 'invalid',
    secondaryColorHex: '#0284c7',
  });
  for (const req of requiredBrandKeys) {
    assert.ok(req in brand, `Missing required brand key: ${req}`);
  }
  for (const key of Object.keys(brand)) {
    assert.ok(allowedBrandKeys.has(key), `Unexpected brand key: ${key}`);
  }
  assert.match(brand.neutralColorHex, /^#[0-9A-Fa-f]{6}$/);
  assert.match(brand.primaryColorHex, /^#[0-9A-Fa-f]{6}$/);
  assert.match(brand.secondaryColorHex, /^#[0-9A-Fa-f]{6}$/);
  assert.ok((brand.academicYear?.length ?? 0) <= 60);

  const allowedHomeKeys = new Set([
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

  const home = sanitizeHomeCustomizationConfig({
    heroBadge: 'x'.repeat(200),
    heroTitle: 'ت'.repeat(200),
    heroSubtitle: 'و'.repeat(400),
    heroPrimaryCtaLabel: 'ز'.repeat(100),
    heroPrimaryCtaTarget: 'membership',
    heroSecondaryCtaLabel: 'د'.repeat(100),
    heroSecondaryCtaTarget: 'auth',
    heroImageUrl: '',
    heroImageCaption: 'ص'.repeat(200),
    spotlightBanner: {
      enabled: true,
      text: 'إعلان'.repeat(60),
      linkLabel: 'اضغط'.repeat(20),
      target: 'initiatives',
    },
    serviceCards: [
      { id: 'news_events', title: '', description: '', target: 'news', visible: true },
    ],
    sectionHeadings: {
      services: { kicker: '', title: '' },
      committees: { kicker: 'ك'.repeat(120), title: 'ع'.repeat(160) },
    },
    newsLimit: 99,
    eventsLimit: -5,
    committeesLimit: 100,
    mediaLimit: 0,
    servicesGridColumns: 4,
  });

  for (const key of Object.keys(home)) {
    assert.ok(allowedHomeKeys.has(key), `Unexpected homeConfig key: ${key}`);
  }
  assert.ok((home.heroBadge?.length ?? 0) <= 120);
  assert.ok((home.heroTitle?.length ?? 0) <= 160);
  assert.ok((home.heroSubtitle?.length ?? 0) <= 320);
  assert.ok((home.spotlightBanner?.text.length ?? 0) <= 200);
  assert.ok((home.spotlightBanner?.linkLabel?.length ?? 0) <= 64);
  assert.ok(home.serviceCards && home.serviceCards.length >= 1 && home.serviceCards.length <= 4);
  assert.ok(home.serviceCards[0].title.length >= 1 && home.serviceCards[0].title.length <= 80);
  assert.ok(home.serviceCards[0].description.length >= 1 && home.serviceCards[0].description.length <= 160);
  assert.ok(!('services' in (home.sectionHeadings ?? {})));
  assert.ok((home.sectionHeadings?.committees?.kicker?.length ?? 0) <= 100);
  assert.ok((home.sectionHeadings?.committees?.title?.length ?? 0) <= 140);
  assert.ok(home.newsLimit! >= 1 && home.newsLimit! <= 6);
  assert.ok(home.eventsLimit! >= 1 && home.eventsLimit! <= 6);
  assert.ok(home.committeesLimit! >= 2 && home.committeesLimit! <= 12);
  assert.ok(home.mediaLimit! >= 1 && home.mediaLimit! <= 9);
  assert.ok(home.sectionOrder && home.sectionOrder.length >= 1 && home.sectionOrder.length <= 10);
});

test('institutional portal defaults use official domain/email and enforce required semester input', () => {
  assert.equal(OFFICIAL_PORTAL_DISPLAY, 'itsu.fit.sebhau.edu.ly');
  assert.equal(OFFICIAL_PORTAL_URL, 'https://itsu.fit.sebhau.edu.ly/');
  assert.ok(!DEFAULT_HERO_COPY.heroImageCaption.includes('ITSU ·'));
  assert.equal(DEFAULT_HOME_SERVICE_CARDS.length, 4);

  const brand = sanitizeBrandIdentityConfig({});
  assert.equal(brand.officialEmail, 'itsu@fit.sebhau.edu.ly');
  assert.equal(brand.officialDomain, 'itsu.fit.sebhau.edu.ly');

  const emptySemErr = validateMembershipInput({
    fullName: 'محمد عبدالله',
    studentId: '20241088',
    department: 'الشبكات',
    semester: '',
  });
  assert.ok(emptySemErr && emptySemErr.includes('الفصل'));
});

test('HOME_DISPLAY_SYSTEMS and normalizeHomeDisplaySystem default cleanly to sovereign_hex and sanitize valid modes', () => {
  assert.equal(HOME_DISPLAY_SYSTEMS.length, 3);
  assert.equal(normalizeHomeDisplaySystem(undefined), 'sovereign_hex');
  assert.equal(normalizeHomeDisplaySystem('invalid_system'), 'sovereign_hex');
  assert.equal(normalizeHomeDisplaySystem('clean_editorial'), 'clean_editorial');
  assert.equal(normalizeHomeDisplaySystem('impact_showcase'), 'impact_showcase');

  const clean = sanitizeHomeCustomizationConfig({
    displaySystem: 'impact_showcase',
  });
  assert.equal(clean.displaySystem, 'impact_showcase');

  const resolved = resolveHomeCustomization(null, { isApprovedMember: false });
  assert.equal(resolved.displaySystem, 'sovereign_hex');
});

test('hero slideshow mode resolves, reorders, clamps interval, and validates URLs & payload limits', () => {
  assert.equal(normalizeHeroMediaMode(undefined), 'single');
  assert.equal(normalizeHeroMediaMode('slideshow'), 'slideshow');
  assert.equal(clampHeroSlideIntervalSec(undefined), DEFAULT_HERO_SLIDE_INTERVAL_SEC);
  assert.equal(clampHeroSlideIntervalSec(0), DEFAULT_HERO_SLIDE_INTERVAL_SEC);
  assert.equal(clampHeroSlideIntervalSec(1), 2);
  assert.equal(clampHeroSlideIntervalSec(99), 20);

  const slides = sanitizeHeroSlides([
    { id: 's1', imageUrl: 'https://itsu.fit.sebhau.edu.ly/a.jpg', caption: ' مختبر الشبكات ' },
    { id: 's2', imageUrl: 'https://itsu.fit.sebhau.edu.ly/b.jpg' },
    { id: 's3', imageUrl: '   ', caption: 'ignored empty url' },
  ]);
  assert.equal(slides.length, 2);
  assert.equal(slides[0].caption, 'مختبر الشبكات');

  const moved = moveHeroSlide(slides, 's2', 'up');
  assert.deepEqual(
    moved.map((s) => s.id),
    ['s2', 's1']
  );
  assert.deepEqual(
    moveHeroSlide(moved, 's2', 'up').map((s) => s.id),
    ['s2', 's1']
  );

  assert.throws(() =>
    sanitizeHeroSlides([{ id: 'bad', imageUrl: 'javascript:alert(1)' }])
  );

  assert.throws(() =>
    sanitizeHeroSlides(
      Array.from({ length: MAX_HERO_SLIDES + 1 }, (_, idx) => ({
        id: `s-${idx}`,
        imageUrl: `https://example.com/${idx}.jpg`,
      }))
    )
  );

  const hugeUrl = `data:image/jpeg;base64,${'A'.repeat(200000)}`;
  assert.throws(() =>
    sanitizeHeroSlides([
      { id: 'h1', imageUrl: hugeUrl },
      { id: 'h2', imageUrl: hugeUrl },
      { id: 'h3', imageUrl: hugeUrl },
    ])
  );

  const cleanConfig = sanitizeHomeCustomizationConfig({
    heroMediaMode: 'slideshow',
    heroSlides: slides,
    heroSlideIntervalSec: 7,
    heroImageCaption: 'النص الاحتياطي',
  });
  assert.equal(cleanConfig.heroMediaMode, 'slideshow');
  assert.equal(cleanConfig.heroSlideIntervalSec, 7);
  assert.equal(cleanConfig.heroSlides?.length, 2);

  const payload = buildSanitizedUnionSettingsPayload({
    actorUid: 'admin-1',
    patch: { homeConfig: cleanConfig },
  });
  assert.equal(
    hasLegacyOrInvalidUnionSettingsFields(payload as unknown as Record<string, unknown>),
    false
  );

  const resolved = resolveHomeCustomization({
    id: 'general',
    membershipRegistrationOpen: true,
    homeConfig: cleanConfig,
    updatedByUid: 'admin-1',
    updatedAt: '2026-10-01T00:00:00Z',
  });
  const renderedSlides = resolveHeroSlidesForDisplay(resolved, '/default-campus.webp');
  assert.equal(renderedSlides.length, 2);
  assert.equal(renderedSlides[0].caption, 'مختبر الشبكات');
  assert.equal(renderedSlides[1].caption, 'النص الاحتياطي');

  const singleFallback = resolveHeroSlidesForDisplay(
    {
      heroMediaMode: 'slideshow',
      heroSlides: [],
      heroImageUrl: '',
      heroImageCaption: 'مختبرات الكلية',
    },
    '/default-campus.webp'
  );
  assert.deepEqual(singleFallback, [
    {
      id: 'hero-single',
      imageUrl: '/default-campus.webp',
      caption: 'مختبرات الكلية',
    },
  ]);
});




