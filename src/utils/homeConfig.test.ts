import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFICIAL_PORTAL_DISPLAY } from './cardVerification';
import {
  DEFAULT_HOME_SECTION_ORDER,
  HOME_THEME_PRESETS,
  computeReadableContrastColor,
  ensureAccessibleTextHex,
  formatCommitteePublicCoordinator,
  getContrastRatio,
  isAllowedHeroImageUrl,
  moveHomeSectionOrder,
  normalizeHomeThemePresetId,
  normalizeSectionOrder,
  resolveAccessibleThemeTokens,
  resolveHomeCustomization,
  resolveHomeServiceCards,
  sanitizeBrandIdentityConfig,
  sanitizeHomeCustomizationConfig,
} from './homeConfig';
import type { UnionSettings } from '../types/itsu';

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
  assert.equal(resolved.chromeStyle, 'dual_primary');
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

test('ITSU theme presets & 60/30/10 tokens solver guarantee WCAG AA contrast', () => {
  assert.equal(computeReadableContrastColor('#0284C7'), '#FFFFFF');
  assert.equal(computeReadableContrastColor('#FDE047'), '#0F172A');

  // Official ITSU default preset matches 60% #F8FAFC / 30% #0F172A / 10% #0284C7
  const officialPreset = HOME_THEME_PRESETS[0];
  assert.equal(officialPreset.id, 'academic_sky');
  assert.equal(officialPreset.neutralColorHex, '#F8FAFC');
  assert.equal(officialPreset.primaryColorHex, '#0F172A');
  assert.equal(officialPreset.secondaryColorHex, '#0284C7');

  for (const preset of HOME_THEME_PRESETS) {
    const tokens = resolveAccessibleThemeTokens({
      neutralColorHex: preset.neutralColorHex,
      primaryColorHex: preset.primaryColorHex,
      secondaryColorHex: preset.secondaryColorHex,
    });
    assert.ok(
      getContrastRatio(tokens.primaryHex, tokens.surfaceHex) >= 7,
      `Primary text contrast failed for preset ${preset.id}`
    );
    assert.ok(
      getContrastRatio(tokens.interactiveOnBgTextHex, tokens.surfaceHex) >= 4.5,
      `Interactive text contrast failed for preset ${preset.id}`
    );
  }

  // Light accent gets darkened automatically to maintain WCAG AA 4.5:1 on white
  const accessibleEmerald = ensureAccessibleTextHex('#10B981', '#FFFFFF', 4.5);
  assert.ok(getContrastRatio(accessibleEmerald, '#FFFFFF') >= 4.5);
});

test('normalizeHomeThemePresetId falls back safely on legacy or unknown presets', () => {
  assert.equal(normalizeHomeThemePresetId('campus_emerald'), 'campus_emerald');
  assert.equal(normalizeHomeThemePresetId('royal_burgundy'), 'academic_sky');
  assert.equal(normalizeHomeThemePresetId(undefined), 'academic_sky');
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
    cardRadius: 'sharp',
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
  assert.equal(clean.chromeStyle, 'dual_primary');
  assert.equal(clean.cardRadius, 'sharp');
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
  assert.equal(sanitized.officialEmail, 'itsu@it.edu.ly');
  assert.equal(sanitized.officialDomain, OFFICIAL_PORTAL_DISPLAY);
  assert.equal(sanitized.neutralColorHex, '#F8FAFC');
  assert.equal(sanitized.primaryColorHex, '#0F172A');
  assert.equal(sanitized.secondaryColorHex, '#0284C7');
});
