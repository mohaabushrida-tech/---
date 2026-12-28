/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: دوال إنشاء الحملات تلقائياً من الأخبار والفعاليات والمبادرات والمؤشرات.
 * أبرز الصادرات: resolveCampaignStyleId، getCampaignFormatMeta، getCampaignStylePalette، getCampaignFontMeta، resolveSlideLayout
 */
import type { AcademicEvent, Initiative, NewsPost } from "../../types/itsu";
import {
  CampaignFormatId,
  CampaignStyleId,
  CampaignLayoutId,
  CampaignFontId,
  SlideTransitionId,
  SLIDE_TRANSITIONS,
  SlideMotionPresetId,
  SLIDE_MOTION_PRESETS,
  OfficialBrandMeta,
  DEFAULT_OFFICIAL_BRAND,
  CampaignSlideVisibility,
  CampaignSlide,
  SocialCampaign,
  PortalMetricsSnapshot,
  CampaignFormatMeta,
  CampaignStylePalette,
  CampaignFontMeta,
  CAMPAIGN_FORMATS,
  CAMPAIGN_LAYOUTS,
  CAMPAIGN_STYLES,
  CAMPAIGN_FONTS,
  SLIDE_KIND_META,
  LEGACY_STYLE_MAP,
} from "./socialCampaignPresets";

export function resolveCampaignStyleId(id: string | undefined): CampaignStyleId {
  if (!id) return 'itsu_signature';
  if (CAMPAIGN_STYLES.some((s) => s.id === id)) return id as CampaignStyleId;
  return LEGACY_STYLE_MAP[id] ?? 'itsu_signature';
}

export function getCampaignFormatMeta(id: CampaignFormatId): CampaignFormatMeta {
  return CAMPAIGN_FORMATS.find((f) => f.id === id) ?? CAMPAIGN_FORMATS[0];
}

export function getCampaignStylePalette(
  id: CampaignStyleId | string,
  accentOverride?: string
): CampaignStylePalette {
  const resolvedId = resolveCampaignStyleId(id);
  const base = CAMPAIGN_STYLES.find((s) => s.id === resolvedId) ?? CAMPAIGN_STYLES[0];
  const cleanAccent = accentOverride?.trim();
  if (cleanAccent && /^#[0-9a-fA-F]{6}$/.test(cleanAccent)) {
    return {
      ...base,
      accent: cleanAccent,
    };
  }
  return base;
}

export function getCampaignFontMeta(id?: CampaignFontId): CampaignFontMeta {
  return CAMPAIGN_FONTS.find((f) => f.id === id) ?? CAMPAIGN_FONTS[0];
}

export function resolveSlideLayout(slide: CampaignSlide): CampaignLayoutId {
  if (slide.layoutId && CAMPAIGN_LAYOUTS.some((l) => l.id === slide.layoutId)) {
    return slide.layoutId;
  }
  return SLIDE_KIND_META[slide.kind]?.defaultLayout ?? 'editorial_hero';
}

export function resolveSlideTransition(
  slide: CampaignSlide,
  campaign: Pick<SocialCampaign, 'defaultTransition'>
): SlideTransitionId {
  const candidate = slide.transitionId ?? campaign.defaultTransition ?? 'itsu_morph';
  return SLIDE_TRANSITIONS.some((t) => t.id === candidate) ? candidate : 'itsu_morph';
}

export function resolveSlideMotionPreset(
  slide: CampaignSlide,
  campaign: Pick<SocialCampaign, 'defaultMotionPreset'>
): SlideMotionPresetId {
  const candidate = slide.motionPreset ?? campaign.defaultMotionPreset ?? 'kinetic_entrance';
  return SLIDE_MOTION_PRESETS.some((m) => m.id === candidate) ? candidate : 'kinetic_entrance';
}

const PRO_CHOREOGRAPHY_ORDER: SlideTransitionId[] = [
  'itsu_morph',
  'hex_mosaic',
  'cube_3d',
  'ribbon_sweep',
  'iris_prism',
  'parallax_curtain',
];

export function buildAutoProTransitionSequence(count: number): SlideTransitionId[] {
  const safeCount = Math.max(0, Math.floor(count));
  return Array.from({ length: safeCount }, (_, i) =>
    PRO_CHOREOGRAPHY_ORDER[i % PRO_CHOREOGRAPHY_ORDER.length]
  );
}

export function resolveSlideDurationSec(
  slide: CampaignSlide,
  campaign: Pick<SocialCampaign, 'defaultDurationSec'>
): number {
  const raw = slide.durationSec ?? campaign.defaultDurationSec ?? 3.4;
  return clampSlideValue(Math.round(raw * 10) / 10, 1.5, 12);
}

export function getTotalCampaignDurationSec(
  campaign: Pick<SocialCampaign, 'slides' | 'defaultDurationSec'>
): number {
  return Math.round(
    campaign.slides.reduce((sum, s) => sum + resolveSlideDurationSec(s, campaign), 0) * 10
  ) / 10;
}

export function formatDurationClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function clampSlideValue(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function makeSlideId(): string {
  return `slide_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultSlide(
  overrides: Omit<Partial<CampaignSlide>, 'show'> & {
    show?: Partial<CampaignSlideVisibility>;
  } = {}
): CampaignSlide {
  const kind = overrides.kind ?? 'cover';
  return {
    id: overrides.id ?? makeSlideId(),
    kind,
    layoutId: overrides.layoutId ?? SLIDE_KIND_META[kind].defaultLayout,
    kicker: overrides.kicker ?? 'اتحاد طلبة كلية تقنية المعلومات',
    title: overrides.title ?? 'عنوان المنشور أو الفعالية',
    subtitle: overrides.subtitle ?? 'كلية تقنية المعلومات — جامعة سبها',
    body: overrides.body ?? '',
    bullets: overrides.bullets ?? [
      'النقطة الأولى المهمة للمشاركين',
      'النقطة الثانية المختصرة والواضحة',
      'النقطة الثالثة وموعد التسجيل',
    ],
    stats: overrides.stats ?? [
      { value: '+240', label: 'طالب مشارك', progress: 84 },
      { value: '12', label: 'مبادرة وورشة', progress: 76 },
      { value: '94%', label: 'معدل الرضا', progress: 94 },
    ],
    speakerName: overrides.speakerName ?? 'د. اسم المتحدث',
    speakerRole: overrides.speakerRole ?? 'الصفة أو التخصص الأكاديمي',
    dateLabel: overrides.dateLabel ?? 'الأربعاء · 10:00 صباحاً',
    dateBig: overrides.dateBig ?? '29',
    dateMonth: overrides.dateMonth ?? 'ديسمبر',
    refCode: overrides.refCode ?? 'ITSU-2026-014',
    locationLabel: overrides.locationLabel ?? 'المدرج الرئيسي — كلية تقنية المعلومات',
    ctaLabel: overrides.ctaLabel ?? 'سجّل الآن عبر البوابة الرقمية',
    qrData: overrides.qrData ?? '',
    imageUrl: overrides.imageUrl ?? '',
    imageOffsetX: clampSlideValue(overrides.imageOffsetX ?? 0, -50, 50),
    imageOffsetY: clampSlideValue(overrides.imageOffsetY ?? 0, -50, 50),
    imageZoom: clampSlideValue(overrides.imageZoom ?? 1, 1, 2),
    overlayOpacity: clampSlideValue(overrides.overlayOpacity ?? 58, 0, 92),
    titleScale: clampSlideValue(overrides.titleScale ?? 1, 0.75, 1.25),
    textAlign: overrides.textAlign ?? 'right',
    show: {
      kicker: true,
      date: true,
      location: true,
      qr: Boolean(overrides.qrData),
      sponsorLogo: true,
      slideNumber: true,
      footer: true,
      cta: true,
      ...(overrides.show ?? {}),
    },
  };
}

function summarizeToBullets(text: string, fallback: string[]): string[] {
  const cleaned = text.replace(/\r?\n/g, ' ').trim();
  if (!cleaned) return fallback;
  const parts = cleaned
    .split(/[.!؟•\n]+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 12);
  if (parts.length === 0) return fallback;
  return parts.slice(0, 4).map((p) => (p.length > 96 ? `${p.slice(0, 93)}...` : p));
}

function extractDateToken(label: string): { day: string; month: string } {
  const numMatch = label.match(/\b(\d{1,2})\b/);
  const months = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ];
  const foundMonth = months.find((m) => label.includes(m));
  if (numMatch && foundMonth) {
    return { day: numMatch[1], month: foundMonth };
  }
  const isoMatch = label.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const mIdx = Math.max(0, Math.min(11, Number(isoMatch[2]) - 1));
    return { day: isoMatch[3], month: months[mIdx] };
  }
  return { day: numMatch ? numMatch[1] : 'IT', month: foundMonth || '2026' };
}

export function buildCampaignCaption(parts: {
  title: string;
  body?: string;
  dateLabel?: string;
  locationLabel?: string;
  url?: string;
  extraTags?: string[];
  brand?: Partial<OfficialBrandMeta>;
}): string {
  const unionName = parts.brand?.unionName?.trim() || DEFAULT_OFFICIAL_BRAND.unionName;
  const unionCode = parts.brand?.unionCode?.trim() || DEFAULT_OFFICIAL_BRAND.unionCode;
  const lines: string[] = [parts.title.trim()];
  if (parts.body?.trim()) {
    const cleanBody = parts.body.trim().slice(0, 280);
    lines.push('', cleanBody);
  }
  const metaLines: string[] = [];
  if (parts.dateLabel?.trim()) metaLines.push(`الموعد: ${parts.dateLabel.trim()}`);
  if (parts.locationLabel?.trim()) metaLines.push(`المكان: ${parts.locationLabel.trim()}`);
  if (parts.url?.trim()) metaLines.push(`التفاصيل والتسجيل: ${parts.url.trim()}`);
  if (metaLines.length > 0) {
    lines.push('', ...metaLines);
  }
  lines.push('', `— ${unionName}`);
  const baseTags = [`#${unionCode}`, '#جامعة_سبها', '#تقنية_المعلومات'];
  const allTags = Array.from(new Set([...baseTags, ...(parts.extraTags ?? [])]));
  lines.push(allTags.join(' '));
  return lines.join('\n');
}

export function buildCampaignFromNews(
  post: NewsPost,
  portalUrl: string,
  brand?: Partial<OfficialBrandMeta>
): SocialCampaign {
  const imageUrl = post.imageDataUrl || post.imageGalleryUrls?.[0] || '';
  const summary = post.summary || post.body.slice(0, 180);
  const dateLabel = post.createdAt
    ? post.createdAt.slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const isDecree = post.category === 'بيان رسمي';
  const bullets = summarizeToBullets(post.body || summary, [
    summary.slice(0, 95) || 'متابعة مستمرة لشؤون طلبة الكلية.',
    'التفاصيل الكاملة متاحة في البوابة الرقمية للاتحاد.',
    'للاستفسار والتواصل يمكنكم مراسلة الاتحاد عبر القنوات الرسمية.',
  ]);
  const link = `${portalUrl}?section=news`;

  return {
    id: `camp_news_${post.id}`,
    name: `خبر: ${post.title}`,
    sourceKind: 'news',
    sourceRefId: post.id,
    styleId: isDecree ? 'decree_formal' : 'itsu_signature',
    patternId: isDecree ? 'clean_none' : 'hex_circuit',
    lockupId: isDecree ? 'letterhead_bar' : 'horizontal_full',
    frameId: isDecree ? 'double_official' : 'corner_ticks',
    fontId: isDecree ? 'plex_editorial' : 'cairo_plex',
    formatId: 'feed_4_5',
    sponsorLogoUrl: '',
    caption: buildCampaignCaption({
      title: post.title,
      body: summary,
      dateLabel,
      url: link,
      extraTags: post.category ? [`#${post.category.replace(/\s+/g, '_')}`] : [],
      brand,
    }),
    updatedAt: new Date().toISOString(),
    slides: [
      createDefaultSlide({
        kind: isDecree ? 'statement' : imageUrl ? 'photo_story' : 'cover',
        layoutId: isDecree ? 'official_decree' : imageUrl ? 'split_brand' : 'editorial_hero',
        kicker: post.category || 'أخبار الاتحاد',
        title: post.title,
        subtitle: summary.slice(0, 140),
        body: post.body.slice(0, 290),
        dateLabel,
        refCode: `ITSU-${dateLabel.slice(0, 4)}-${post.id.slice(0, 4).toUpperCase()}`,
        locationLabel: brand?.institutionLabel || DEFAULT_OFFICIAL_BRAND.institutionLabel,
        imageUrl,
        overlayOpacity: imageUrl ? 48 : 0,
        qrData: link,
        show: { qr: false, location: false, cta: false },
      }),
      createDefaultSlide({
        kind: 'bullets',
        layoutId: 'timeline_flow',
        kicker: 'أبرز التفاصيل',
        title: post.title,
        subtitle: '',
        bullets,
        dateLabel,
        show: { qr: false, location: false, cta: false },
      }),
      createDefaultSlide({
        kind: 'closing',
        layoutId: 'poster_frame',
        kicker: 'البوابة الرسمية',
        title: 'اطّلع على الخبر كاملاً',
        subtitle: 'تابع أخبار وبيانات ومبادرات الاتحاد أولاً بأول عبر المنصة الموحدة.',
        ctaLabel: 'امسح الرمز لفتح البوابة',
        qrData: link,
        show: { date: false, location: false, qr: true, cta: true },
      }),
    ],
  };
}

export function buildCampaignFromEvent(
  event: AcademicEvent,
  portalUrl: string,
  brand?: Partial<OfficialBrandMeta>
): SocialCampaign {
  const dateLabel = event.dateLabel?.trim() || 'موعد الفعالية قريباً';
  const { day, month } = extractDateToken(dateLabel);
  const link = `${portalUrl}?section=events`;
  const bullets = summarizeToBullets(event.description || '', [
    `الموعد: ${dateLabel}`,
    `المكان: ${event.location || 'كلية تقنية المعلومات — جامعة سبها'}`,
    event.capacity ? `المقاعد المتاحة: ${event.capacity} مقعد` : 'الدعوة عامة لطلبة الكلية.',
  ]);

  return {
    id: `camp_event_${event.id}`,
    name: `فعالية: ${event.title}`,
    sourceKind: 'event',
    sourceRefId: event.id,
    styleId: 'itsu_signature',
    patternId: 'hex_circuit',
    lockupId: 'horizontal_full',
    frameId: 'corner_ticks',
    fontId: 'cairo_plex',
    formatId: 'feed_4_5',
    sponsorLogoUrl: '',
    caption: buildCampaignCaption({
      title: event.title,
      body: event.description,
      dateLabel,
      locationLabel: event.location,
      url: link,
      extraTags: event.category
        ? [`#${event.category.replace(/\s+/g, '_')}`, '#فعاليات_الكلية']
        : ['#فعاليات_الكلية'],
      brand,
    }),
    updatedAt: new Date().toISOString(),
    slides: [
      createDefaultSlide({
        kind: 'cover',
        layoutId: 'ticket_event',
        kicker: event.category || 'فعالية طلابية',
        title: event.title,
        subtitle: (event.description || '').slice(0, 120),
        dateLabel,
        dateBig: day,
        dateMonth: month,
        locationLabel: event.location || 'كلية تقنية المعلومات',
        qrData: link,
        ctaLabel: 'سجّل حضورك الآن',
        show: { qr: true, cta: true },
      }),
      createDefaultSlide({
        kind: 'bullets',
        layoutId: 'timeline_flow',
        kicker: 'تفاصيل المشاركة',
        title: 'ماذا ينتظرك في الفعالية؟',
        bullets,
        dateLabel,
        locationLabel: event.location,
        show: { qr: false, cta: false },
      }),
      createDefaultSlide({
        kind: 'closing',
        layoutId: 'poster_frame',
        kicker: 'تأكيد الحضور',
        title: 'احجز مقعدك الآن',
        subtitle: 'سجّل عبر البوابة الرسمية واحصل على بطاقة الحضور الرقمية فوراً.',
        dateLabel,
        locationLabel: event.location,
        ctaLabel: 'امسح رمز التسجيل',
        qrData: link,
        show: { qr: true, cta: true },
      }),
    ],
  };
}

export function buildCampaignFromInitiative(
  initiative: Initiative,
  portalUrl: string,
  brand?: Partial<OfficialBrandMeta>
): SocialCampaign {
  const dateLabel = initiative.dateLabel?.trim() || 'التسجيل مفتوح';
  const link = `${portalUrl}?section=initiatives`;
  const bullets = summarizeToBullets(initiative.description || '', [
    `الفئة: ${initiative.category || 'مبادرة طلابية'}`,
    initiative.location ? `المكان: ${initiative.location}` : 'التفاصيل داخل استمارة التسجيل.',
    initiative.capacity ? `العدد المستهدف: ${initiative.capacity} مشارك` : 'المشاركة برقم القيد الجامعي.',
  ]);

  return {
    id: `camp_init_${initiative.id}`,
    name: `مبادرة: ${initiative.title}`,
    sourceKind: 'initiative',
    sourceRefId: initiative.id,
    styleId: 'emerald_impact',
    patternId: 'diagonal_beams',
    lockupId: 'horizontal_full',
    frameId: 'hairline',
    fontId: 'cairo_plex',
    formatId: 'feed_4_5',
    sponsorLogoUrl: '',
    caption: buildCampaignCaption({
      title: initiative.title,
      body: initiative.description,
      dateLabel,
      locationLabel: initiative.location,
      url: link,
      extraTags: ['#مبادرات_ITSU', '#تسجيل_الطلبة'],
      brand,
    }),
    updatedAt: new Date().toISOString(),
    slides: [
      createDefaultSlide({
        kind: 'cover',
        layoutId: 'editorial_hero',
        kicker: 'مبادرة طلابية مفتوحة',
        title: initiative.title,
        subtitle: (initiative.description || '').slice(0, 130),
        dateLabel,
        locationLabel: initiative.location || 'كلية تقنية المعلومات',
        qrData: link,
        ctaLabel: 'قدّم برقم القيد',
        show: { qr: true, cta: true },
      }),
      createDefaultSlide({
        kind: 'bullets',
        layoutId: 'timeline_flow',
        kicker: 'ملخص المبادرة',
        title: 'تفاصيل التقديم والمشاركة',
        bullets,
        dateLabel,
        locationLabel: initiative.location,
        show: { qr: false, cta: false },
      }),
      createDefaultSlide({
        kind: 'closing',
        layoutId: 'poster_frame',
        kicker: 'انضم إلينا',
        title: 'سجّل الآن برقم قيدك الجامعي',
        subtitle: 'يحصل المشارك على بطاقة تحقق رقمية لمتابعة الحضور والشهادة.',
        ctaLabel: 'امسح للتقديم المباشر',
        qrData: link,
        show: { date: false, location: false, qr: true, cta: true },
      }),
    ],
  };
}

export function buildCampaignFromMetrics(
  snapshot: PortalMetricsSnapshot,
  portalUrl: string,
  brand?: Partial<OfficialBrandMeta>
): SocialCampaign {
  const link = portalUrl;
  return {
    id: `camp_metrics_${Date.now().toString(36)}`,
    name: `حصاد الأداء · ${snapshot.periodLabel}`,
    sourceKind: 'metrics',
    styleId: 'itsu_signature',
    patternId: 'dot_matrix',
    lockupId: 'horizontal_full',
    frameId: 'corner_ticks',
    fontId: 'cairo_plex',
    formatId: 'feed_4_5',
    sponsorLogoUrl: '',
    caption: buildCampaignCaption({
      title: `حصاد ${brand?.unionName || DEFAULT_OFFICIAL_BRAND.unionName} — ${snapshot.periodLabel}`,
      body: `أرقام وإنجازات فعلية خلال الفصل: ${snapshot.eventsCount} فعالية، ${snapshot.initiativesCount} مبادرة، و${snapshot.completedTasks} مهمة منجزة بنسبة إنجاز ${snapshot.completionRatePercent}%.`,
      url: link,
      extraTags: ['#حصاد_الاتحاد', '#شفافية_وأثر'],
      brand,
    }),
    updatedAt: new Date().toISOString(),
    slides: [
      createDefaultSlide({
        kind: 'cover',
        layoutId: 'minimal_swiss',
        kicker: 'تقرير الأداء والشفافية',
        title: `حصاد الاتحاد ${snapshot.periodLabel}`,
        subtitle: 'أرقام وإنجازات حقيقية توثّق عمل اللجان وخدمة طلبة كلية تقنية المعلومات.',
        dateLabel: snapshot.periodLabel,
        locationLabel: `${brand?.institutionLabel || DEFAULT_OFFICIAL_BRAND.institutionLabel} — ${brand?.universityLabel || DEFAULT_OFFICIAL_BRAND.universityLabel}`,
        show: { qr: false, cta: false },
      }),
      createDefaultSlide({
        kind: 'metrics',
        layoutId: 'bento_metrics',
        kicker: 'الأرقام الرئيسية',
        title: 'ملخص الأنشطة والمشاركة',
        subtitle: 'إحصائيات محدثة مباشرة من بوابة الاتحاد الرقمية',
        stats: [
          { value: `${snapshot.completionRatePercent}%`, label: 'نسبة إنجاز المهام', progress: snapshot.completionRatePercent },
          { value: String(snapshot.eventsCount), label: 'فعالية ونشاط', progress: Math.min(100, snapshot.eventsCount * 8) },
          { value: String(snapshot.initiativesCount), label: 'مبادرة طلابية', progress: Math.min(100, snapshot.initiativesCount * 12) },
        ],
        show: { date: false, location: false, qr: false, cta: false },
      }),
      createDefaultSlide({
        kind: 'metrics',
        layoutId: 'bento_metrics',
        kicker: 'العمل التنظيمي',
        title: 'فريق العمل وتنفيذ الخطط',
        subtitle: 'جهود تطوعية منظمة عبر لجان الاتحاد',
        stats: [
          { value: String(snapshot.activeMembers), label: 'عضو فعّال', progress: Math.min(100, Math.round((snapshot.activeMembers / 80) * 100)) },
          { value: String(snapshot.completedTasks), label: 'مهمة مكتملة', progress: Math.min(100, Math.round((snapshot.completedTasks / 60) * 100)) },
          { value: String(snapshot.committeesCount), label: 'لجان نشطة', progress: 100 },
        ],
        show: { date: false, location: false, qr: false, cta: false },
      }),
      createDefaultSlide({
        kind: 'closing',
        layoutId: 'poster_frame',
        kicker: 'شكراً لكل المشاركين',
        title: 'تابع الأداء والأنشطة القادمة',
        subtitle: 'كن جزءاً من مبادرات الفصل القادم أو شاركنا مقترحك عبر البوابة.',
        ctaLabel: 'امسح لزيارة البوابة',
        qrData: link,
        show: { date: false, location: false, qr: true, cta: true },
      }),
    ],
  };
}

export type StarterCampaignKind = 'event' | 'statement' | 'speaker' | 'metrics' | 'quote';

export function createStarterCampaign(
  kind: StarterCampaignKind,
  portalUrl: string,
  brand?: Partial<OfficialBrandMeta>
): SocialCampaign {
  const nowIso = new Date().toISOString();
  if (kind === 'statement') {
    return {
      id: `camp_start_stmt_${Date.now().toString(36)}`,
      name: 'بيان أو تنويه رسمي',
      sourceKind: 'manual',
      styleId: 'decree_formal',
      patternId: 'clean_none',
      lockupId: 'letterhead_bar',
      frameId: 'double_official',
      fontId: 'plex_editorial',
      formatId: 'feed_4_5',
      sponsorLogoUrl: '',
      caption: buildCampaignCaption({
        title: `بيان رسمي صادر عن ${brand?.unionName || DEFAULT_OFFICIAL_BRAND.unionName}`,
        body: 'نرجو من جميع الطلبة الاطلاع على التنويه التالي والتقيد بالمواعيد الموضحة.',
        url: portalUrl,
        extraTags: ['#بيان_رسمي', '#تنويه'],
        brand,
      }),
      updatedAt: nowIso,
      slides: [
        createDefaultSlide({
          kind: 'statement',
          layoutId: 'official_decree',
          kicker: 'بيان رسمي',
          title: 'تنويه مهم لطلبة الكلية',
          body: 'يعلن اتحاد طلبة كلية تقنية المعلومات عن تحديث مواعيد التسجيل وتنظيم الجلسات الإرشادية لهذا الأسبوع، وندعو جميع الطلبة لمتابعة البوابة الرقمية.',
          dateLabel: new Date().toISOString().slice(0, 10),
          refCode: 'ITSU-2026-014',
          locationLabel: 'المكتب التنفيذي للاتحاد',
          show: { qr: false, cta: false },
        }),
      ],
    };
  }

  if (kind === 'speaker') {
    return {
      id: `camp_start_spk_${Date.now().toString(36)}`,
      name: 'بطاقة ضيف / متحدث',
      sourceKind: 'manual',
      styleId: 'navy_executive',
      patternId: 'glow_mesh',
      lockupId: 'horizontal_full',
      frameId: 'corner_ticks',
      fontId: 'cairo_plex',
      formatId: 'feed_4_5',
      sponsorLogoUrl: '',
      caption: buildCampaignCaption({
        title: 'لقاء خاص مع ضيفنا في كلية تقنية المعلومات',
        dateLabel: 'الأربعاء · 10:30 صباحاً',
        locationLabel: 'المدرج الرئيسي',
        url: `${portalUrl}?section=events`,
        extraTags: ['#متحدثون', '#ندوات_الكلية'],
        brand,
      }),
      updatedAt: nowIso,
      slides: [
        createDefaultSlide({
          kind: 'speaker',
          layoutId: 'spotlight_speaker',
          kicker: 'ضيف الجلسة',
          title: 'مستقبل هندسة البرمجيات والذكاء الاصطناعي',
          speakerName: 'د. اسم المتحدث الضيف',
          speakerRole: 'عضو هيئة تدريس · كلية تقنية المعلومات',
          dateLabel: 'الأربعاء · 10:30 صباحاً',
          locationLabel: 'المدرج الرئيسي',
          qrData: `${portalUrl}?section=events`,
          ctaLabel: 'سجّل حضورك الآن',
          show: { qr: true, cta: true },
        }),
      ],
    };
  }

  if (kind === 'quote') {
    return {
      id: `camp_start_quote_${Date.now().toString(36)}`,
      name: 'اقتباس ملهم / رسالة الاتحاد',
      sourceKind: 'manual',
      styleId: 'teal_circuit',
      patternId: 'hex_circuit',
      lockupId: 'stacked_center',
      frameId: 'hairline',
      fontId: 'cairo_bold',
      formatId: 'feed_1_1',
      sponsorLogoUrl: '',
      caption: buildCampaignCaption({
        title: 'التقنية ليست أدوات فحسب، بل أثر نبنيه معاً لخدمة طلابنا ومجتمعنا.',
        url: portalUrl,
        extraTags: ['#رسالة_الاتحاد', '#طلاب_IT'],
        brand,
      }),
      updatedAt: nowIso,
      slides: [
        createDefaultSlide({
          kind: 'statement',
          layoutId: 'quote_impact',
          kicker: 'رسالة الاتحاد',
          title: 'التقنية ليست أدوات فحسب، بل أثر نبنيه معاً لخدمة طلابنا ومجتمعنا.',
          speakerName: brand?.unionName || DEFAULT_OFFICIAL_BRAND.unionName,
          speakerRole: 'الدورة الانتخابية 2026 / 2027',
          show: { date: false, location: false, qr: false, cta: false },
        }),
      ],
    };
  }

  if (kind === 'metrics') {
    return buildCampaignFromMetrics(
      {
        periodLabel: '2026 / 2027',
        activeMembers: 48,
        eventsCount: 9,
        initiativesCount: 6,
        completedTasks: 34,
        completionRatePercent: 89,
        committeesCount: 6,
      },
      portalUrl,
      brand
    );
  }

  return {
    id: `camp_start_ev_${Date.now().toString(36)}`,
    name: 'إعلان فعالية أو ورشة',
    sourceKind: 'manual',
    styleId: 'itsu_signature',
    patternId: 'hex_circuit',
    lockupId: 'horizontal_full',
    frameId: 'corner_ticks',
    fontId: 'cairo_plex',
    formatId: 'feed_4_5',
    sponsorLogoUrl: '',
    caption: buildCampaignCaption({
      title: 'ورشة عمل تطبيقية لطلبة كلية تقنية المعلومات',
      body: 'انضم إلينا في جلسة عملية شاملة لبناء المهارات التقنية مع شهادات حضور رقمية.',
      dateLabel: 'الخميس · 10:00 صباحاً',
      locationLabel: 'المعمل المركزي 02',
      url: `${portalUrl}?section=events`,
      extraTags: ['#ورش_عمل', '#تعلم_عملي'],
      brand,
    }),
    updatedAt: nowIso,
    slides: [
      createDefaultSlide({
        kind: 'cover',
        layoutId: 'ticket_event',
        kicker: 'ورشة عمل عملية',
        title: 'أطلق مشروعك التقني القادم',
        subtitle: 'تدريب عملي تفاعلي لطلبة كلية تقنية المعلومات مع شهادة مشاركة موثّقة.',
        dateLabel: 'الخميس · 10:00 صباحاً',
        dateBig: '29',
        dateMonth: 'ديسمبر',
        locationLabel: 'المعمل المركزي 02',
        qrData: `${portalUrl}?section=events`,
        ctaLabel: 'سجّل الآن',
        show: { qr: true, cta: true },
      }),
      createDefaultSlide({
        kind: 'bullets',
        layoutId: 'timeline_flow',
        kicker: 'محاور الورشة',
        title: 'ماذا ستتعلّم خلال الجلسة؟',
        bullets: [
          'مقدمة تطبيقية مبسطة حول المهارة الأساسية',
          'بناء نموذج عملي متكامل خطوة بخطوة',
          'توجيه مباشر وأسئلة مفتوحة مع المدرب',
        ],
        show: { qr: false, cta: false, date: false, location: false },
      }),
      createDefaultSlide({
        kind: 'closing',
        layoutId: 'poster_frame',
        kicker: 'احجز مكانك',
        title: 'التسجيل مفتوح الآن',
        subtitle: 'أدخل رقم قيدك الجامعي في البوابة لاستلام بطاقة الدخول الرقمية.',
        dateLabel: 'الخميس · 10:00 صباحاً',
        locationLabel: 'المعمل المركزي 02',
        qrData: `${portalUrl}?section=events`,
        ctaLabel: 'امسح للتسجيل السريع',
        show: { qr: true, cta: true },
      }),
    ],
  };
}
