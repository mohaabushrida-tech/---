/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: الأنواع، المقاسات، لوحات الألوان، الخطوط، والتخطيطات القياسية للحملات.
 * أبرز الصادرات: CampaignFormatId، PreviewPlatformId، CampaignStyleId، CampaignLayoutId، CampaignPatternId
 */
import type { AcademicEvent, Initiative, NewsPost } from '../../types/itsu';

export type CampaignFormatId =
  | 'feed_4_5'
  | 'feed_1_1'
  | 'story_9_16'
  | 'fb_link_1_91'
  | 'x_post_16_9'
  | 'slides_16_9'
  | 'fb_cover'
  | 'cover_3_1'
  | 'video_cover'
  | 'video_overlay';

export type PreviewPlatformId =
  | 'instagram'
  | 'facebook'
  | 'x_twitter'
  | 'linkedin'
  | 'youtube'
  | 'whatsapp';

export type CampaignStyleId =
  | 'itsu_signature'
  | 'navy_executive'
  | 'academic_crisp'
  | 'teal_circuit'
  | 'emerald_impact'
  | 'sky_summit'
  | 'decree_formal';

export type CampaignLayoutId =
  | 'editorial_hero'
  | 'split_brand'
  | 'poster_frame'
  | 'ticket_event'
  | 'bento_metrics'
  | 'timeline_flow'
  | 'spotlight_speaker'
  | 'official_decree'
  | 'quote_impact'
  | 'minimal_swiss';

export type CampaignPatternId =
  | 'hex_circuit'
  | 'diagonal_beams'
  | 'dot_matrix'
  | 'glow_mesh'
  | 'clean_none';

export type CampaignLockupId =
  | 'horizontal_full'
  | 'stacked_center'
  | 'pill_badge'
  | 'letterhead_bar';

export type CampaignFrameId =
  | 'none'
  | 'hairline'
  | 'double_official'
  | 'corner_ticks';

export type CampaignFontId = 'cairo_plex' | 'cairo_bold' | 'plex_editorial';

export type StudioModeId = 'posts' | 'presentations' | 'video';

export type SlideTransitionId =
  | 'itsu_morph'
  | 'hex_mosaic'
  | 'cube_3d'
  | 'parallax_curtain'
  | 'iris_prism'
  | 'ribbon_sweep'
  | 'wipe_diagonal'
  | 'slide_rtl'
  | 'zoom_brand'
  | 'circle_reveal'
  | 'blur_lift'
  | 'fade';

export type SlideTransitionGroup = 'pro' | 'classic';

export interface SlideTransitionMeta {
  id: SlideTransitionId;
  group: SlideTransitionGroup;
  label: string;
  shortLabel: string;
  hint: string;
}

export const SLIDE_TRANSITIONS: SlideTransitionMeta[] = [
  // PRO Broadcast / Keynote Choreography Transitions
  { id: 'itsu_morph', group: 'pro', label: 'تحوّل الشعار السداسي', shortLabel: 'مورف الشعار', hint: 'شعار ITSU الأصلي ينتقل للمركز ويدور ويفتح الشريحة الجديدة ثم يعود لمكانه' },
  { id: 'hex_mosaic', group: 'pro', label: 'فسيفساء الخلايا السداسية', shortLabel: 'سداسي موجي', hint: 'شبكة خلايا سداسية مستوحاة من الشعار تتفتح بموجة قطرية مضيئة' },
  { id: 'cube_3d', group: 'pro', label: 'دوران المكعب ثلاثي الأبعاد', shortLabel: 'مكعب 3D', hint: 'دوران منظور 3D واقعي مع تدرّج إضاءة وظلال جانبية' },
  { id: 'parallax_curtain', group: 'pro', label: 'ستارة الطبقات المتعاكسة', shortLabel: 'بارالاكس', hint: 'تقسيم الشريحة إلى 3 طبقات معمارية تتحرك بسرعات متعاكسة' },
  { id: 'iris_prism', group: 'pro', label: 'فتح المنشور السداسي', shortLabel: 'منشور', hint: 'حلقات سداسية متداخلة بألوان الاتحاد تدور عكسياً وتكشف الشريحة' },
  { id: 'ribbon_sweep', group: 'pro', label: 'موجة الأشرطة السينمائية', shortLabel: 'أشرطة', hint: '5 أشرطة هوية سريعة تعبر الشاشة مع شعار ITSU طائر بالوسط' },
  // Classic Smooth Transitions
  { id: 'wipe_diagonal', group: 'classic', label: 'مسح قطري بالهوية', shortLabel: 'قطري', hint: 'شريط ألوان ITSU يمسح الشريحة بزاوية سينمائية' },
  { id: 'slide_rtl', group: 'classic', label: 'انزلاق جانبي', shortLabel: 'انزلاق', hint: 'حركة عرض تقديمي سلسة من اليمين إلى اليسار' },
  { id: 'zoom_brand', group: 'classic', label: 'تكبير سينمائي', shortLabel: 'تكبير', hint: 'دخول ناعم مع تكبير عميق وملاصق للعين' },
  { id: 'circle_reveal', group: 'classic', label: 'كشف دائري', shortLabel: 'دائري', hint: 'فتح الشريحة الجديدة من المركز بهالة دائرية' },
  { id: 'blur_lift', group: 'classic', label: 'رفع وتركيز', shortLabel: 'رفع', hint: 'صعود هادئ للشريحة مع تلاشي ضبابي أنيق' },
  { id: 'fade', group: 'classic', label: 'تلاشي ناعم', shortLabel: 'تلاشي', hint: 'انتقال رسمي هادئ يناسب البيانات والأخبار' },
];

export type SlideMotionPresetId =
  | 'kinetic_entrance'
  | 'pulse_showcase'
  | 'ken_burns'
  | 'editorial_calm';

export interface SlideMotionPresetMeta {
  id: SlideMotionPresetId;
  label: string;
  hint: string;
}

export const SLIDE_MOTION_PRESETS: SlideMotionPresetMeta[] = [
  { id: 'kinetic_entrance', label: 'دخول وخروج حركي كامل', hint: 'رسم الإطارات والزوايا + لمعان ضوئي + نبض الشعار + خروج ناعم' },
  { id: 'pulse_showcase', label: 'إيقاع ريلز ديناميكي', hint: 'تكبير حيوي + مسح ضوئي لامع + حركة شريط علوي سريعة' },
  { id: 'ken_burns', label: 'حركة كاميرا ناعمة', hint: 'تقريب سينمائي هادئ للشريحة بدون مؤثرات إضافية' },
  { id: 'editorial_calm', label: 'ثبات رسمي أنيق', hint: 'مثالي للبيانات والقرارات الرسمية مع بريق خفيف جداً' },
];

export type CampaignSlideKind =
  | 'cover'
  | 'photo_story'
  | 'speaker'
  | 'metrics'
  | 'bullets'
  | 'statement'
  | 'closing';

export type CampaignSourceKind = 'manual' | 'news' | 'event' | 'initiative' | 'metrics';

export interface OfficialBrandMeta {
  unionName: string;
  unionCode: string;
  institutionLabel: string;
  universityLabel: string;
  officialDomain: string;
  officialEmail: string;
}

export const DEFAULT_OFFICIAL_BRAND: OfficialBrandMeta = {
  unionName: 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode: 'ITSU',
  institutionLabel: 'كلية تقنية المعلومات',
  universityLabel: 'جامعة سبها',
  officialDomain: 'itsu.fit.sebhau.edu.ly',
  officialEmail: 'itsu@fit.sebhau.edu.ly',
};

export interface CampaignStatItem {
  value: string;
  label: string;
  progress?: number; // 0..100 optional visual bar
}

export interface CampaignSlideVisibility {
  kicker: boolean;
  date: boolean;
  location: boolean;
  qr: boolean;
  sponsorLogo: boolean;
  slideNumber: boolean;
  footer: boolean;
  cta: boolean;
}

export interface CampaignSlide {
  id: string;
  kind: CampaignSlideKind;
  layoutId?: CampaignLayoutId;
  kicker: string;
  title: string;
  subtitle: string;
  body: string;
  bullets: string[];
  stats: CampaignStatItem[];
  speakerName: string;
  speakerRole: string;
  dateLabel: string;
  dateBig?: string; // e.g., "29" for ticket_event layout
  dateMonth?: string; // e.g., "ديسمبر" for ticket_event layout
  refCode?: string; // e.g., "ITSU-2026-014" for official_decree
  locationLabel: string;
  ctaLabel: string;
  qrData: string;
  imageUrl: string;
  imageOffsetX: number; // -50..50
  imageOffsetY: number; // -50..50
  imageZoom: number; // 1..2
  overlayOpacity: number; // 0..92
  titleScale: number; // 0.75..1.25
  textAlign: 'right' | 'center';
  transitionId?: SlideTransitionId;
  motionPreset?: SlideMotionPresetId;
  durationSec?: number; // 1.5..12
  speakerNotes?: string;
  show: CampaignSlideVisibility;
}

export interface SocialCampaign {
  id: string;
  name: string;
  sourceKind: CampaignSourceKind;
  sourceRefId?: string;
  styleId: CampaignStyleId;
  patternId?: CampaignPatternId;
  lockupId?: CampaignLockupId;
  frameId?: CampaignFrameId;
  fontId?: CampaignFontId;
  accentOverride?: string;
  defaultTransition?: SlideTransitionId;
  defaultMotionPreset?: SlideMotionPresetId;
  motionSystemId?: import('../motion/motionChoreography').MotionShowSystemId;
  defaultDurationSec?: number;
  formatId: CampaignFormatId;
  sponsorLogoUrl: string;
  caption: string;
  slides: CampaignSlide[];
  updatedAt: string;
}

export interface PortalMetricsSnapshot {
  periodLabel: string;
  activeMembers: number;
  eventsCount: number;
  initiativesCount: number;
  completedTasks: number;
  completionRatePercent: number;
  committeesCount: number;
}

export interface CampaignFormatMeta {
  id: CampaignFormatId;
  label: string;
  shortLabel: string;
  platforms: string;
  primaryPlatform: PreviewPlatformId;
  width: number;
  height: number;
  isTransparent?: boolean;
  hasSafeZone?: boolean;
  safeZoneLabel?: string;
}

export interface CampaignStylePalette {
  id: CampaignStyleId;
  label: string;
  hint: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  surface: string;
  surfaceAlt: string;
  surfaceBorder: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  secondary: string;
  glowA: string;
  glowB: string;
  isLight: boolean;
}

export interface CampaignLayoutMeta {
  id: CampaignLayoutId;
  label: string;
  shortLabel: string;
  bestFor: string;
  defaultKind: CampaignSlideKind;
}

export interface CampaignPatternMeta {
  id: CampaignPatternId;
  label: string;
}

export interface CampaignLockupMeta {
  id: CampaignLockupId;
  label: string;
}

export interface CampaignFrameMeta {
  id: CampaignFrameId;
  label: string;
}

export interface CampaignFontMeta {
  id: CampaignFontId;
  label: string;
  displayFamily: string;
  bodyFamily: string;
}

export interface PreviewPlatformMeta {
  id: PreviewPlatformId;
  label: string;
  shortLabel: string;
  handle: string;
  accentHex: string;
  recommendedFormats: CampaignFormatId[];
}

export const PREVIEW_PLATFORMS: PreviewPlatformMeta[] = [
  {
    id: 'instagram',
    label: 'إنستغرام',
    shortLabel: 'Instagram',
    handle: '@itsu.sebhau',
    accentHex: '#E1306C',
    recommendedFormats: ['feed_4_5', 'feed_1_1', 'story_9_16', 'video_cover'],
  },
  {
    id: 'facebook',
    label: 'فيسبوك',
    shortLabel: 'Facebook',
    handle: 'ITSU Sebha University',
    accentHex: '#1877F2',
    recommendedFormats: ['fb_link_1_91', 'feed_4_5', 'feed_1_1', 'fb_cover'],
  },
  {
    id: 'x_twitter',
    label: 'إكس (تويتر)',
    shortLabel: 'X',
    handle: '@ITSU_Sebha',
    accentHex: '#0F172A',
    recommendedFormats: ['x_post_16_9', 'cover_3_1', 'feed_1_1'],
  },
  {
    id: 'linkedin',
    label: 'لينكدإن',
    shortLabel: 'LinkedIn',
    handle: 'IT Student Union — Sebha',
    accentHex: '#0A66C2',
    recommendedFormats: ['fb_link_1_91', 'feed_4_5', 'slides_16_9'],
  },
  {
    id: 'youtube',
    label: 'يوتيوب / فيديو',
    shortLabel: 'YouTube',
    handle: 'ITSU Media',
    accentHex: '#DC2626',
    recommendedFormats: ['slides_16_9', 'video_cover', 'video_overlay'],
  },
  {
    id: 'whatsapp',
    label: 'واتساب / تيليغرام',
    shortLabel: 'WhatsApp',
    handle: 'قناة اتحاد تقنية المعلومات',
    accentHex: '#16A34A',
    recommendedFormats: ['feed_1_1', 'story_9_16', 'feed_4_5'],
  },
];

export const CAMPAIGN_FORMATS: CampaignFormatMeta[] = [
  {
    id: 'feed_4_5',
    label: 'منشور عمودي (4:5)',
    shortLabel: '4:5 بورتريه',
    platforms: 'إنستغرام · فيسبوك · لينكدإن',
    primaryPlatform: 'instagram',
    width: 1080,
    height: 1350,
  },
  {
    id: 'feed_1_1',
    label: 'منشور مربع (1:1)',
    shortLabel: '1:1 مربع',
    platforms: 'إنستغرام · فيسبوك · واتساب · تيليغرام',
    primaryPlatform: 'whatsapp',
    width: 1080,
    height: 1080,
  },
  {
    id: 'story_9_16',
    label: 'ستوري / ريلز / حالة (9:16)',
    shortLabel: '9:16 ستوري',
    platforms: 'إنستغرام · تيك توك · حالة واتساب · شورتس',
    primaryPlatform: 'instagram',
    width: 1080,
    height: 1920,
    hasSafeZone: true,
    safeZoneLabel: 'اترك الهوامش العلوية والسفلية خالية من النص الأساسي لواجهة التطبيق.',
  },
  {
    id: 'fb_link_1_91',
    label: 'بطاقة فيسبوك ولينكدإن (1.91:1)',
    shortLabel: '1200×630',
    platforms: 'فيسبوك · لينكدإن · معاينة الروابط',
    primaryPlatform: 'facebook',
    width: 1200,
    height: 630,
  },
  {
    id: 'x_post_16_9',
    label: 'منشور إكس / تويتر (16:9)',
    shortLabel: 'X 16:9',
    platforms: 'منصة إكس · منشور عرضي واضح',
    primaryPlatform: 'x_twitter',
    width: 1600,
    height: 900,
  },
  {
    id: 'slides_16_9',
    label: 'شريحة عرض / مصغّرة يوتيوب (16:9)',
    shortLabel: '16:9 عرض/يوتيوب',
    platforms: 'شاشات العرض · يوتيوب · العروض التقديمية',
    primaryPlatform: 'youtube',
    width: 1920,
    height: 1080,
  },
  {
    id: 'fb_cover',
    label: 'غلاف صفحة فيسبوك (1640×624)',
    shortLabel: 'غلاف فيسبوك',
    platforms: 'فيسبوك · واجهة الصفحة الرسمية',
    primaryPlatform: 'facebook',
    width: 1640,
    height: 624,
  },
  {
    id: 'cover_3_1',
    label: 'غلاف منصة إكس / ترويسة (3:1)',
    shortLabel: '3:1 غلاف X',
    platforms: 'إكس (تويتر) · ترويسة الحسابات',
    primaryPlatform: 'x_twitter',
    width: 1500,
    height: 500,
  },
  {
    id: 'video_cover',
    label: 'غلاف ريلز وشورتس (9:16)',
    shortLabel: 'غلاف فيديو',
    platforms: 'ريلز · شورتس · تيك توك (قص 1:1 في الشبكة)',
    primaryPlatform: 'youtube',
    width: 1080,
    height: 1920,
    hasSafeZone: true,
    safeZoneLabel: 'الإطار المتقطع يبيّن الجزء المربع الذي يظهر في شبكة الحساب.',
  },
  {
    id: 'video_overlay',
    label: 'إطار فيديو شفاف (PNG Overlay)',
    shortLabel: 'إطار شفاف',
    platforms: 'CapCut · Premiere · DaVinci',
    primaryPlatform: 'youtube',
    width: 1080,
    height: 1920,
    isTransparent: true,
    hasSafeZone: true,
    safeZoneLabel: 'خلفية شفافة بالكامل لتركيبها مباشرة فوق مقاطع الفيديو.',
  },
];

export const CAMPAIGN_KIT_FORMATS: CampaignFormatId[] = [
  'feed_4_5',
  'fb_link_1_91',
  'x_post_16_9',
  'feed_1_1',
  'story_9_16',
  'fb_cover',
];

export const CAMPAIGN_LAYOUTS: CampaignLayoutMeta[] = [
  {
    id: 'editorial_hero',
    label: 'غلاف مجلة إبداعي',
    shortLabel: 'غلاف مجلة',
    bestFor: 'أغلفة الأخبار والحملات الرئيسية',
    defaultKind: 'cover',
  },
  {
    id: 'split_brand',
    label: 'تقسيم لوني مزدوج',
    shortLabel: 'تقسيم مزدوج',
    bestFor: 'إعلانات الفعاليات مع صورة حقيقية',
    defaultKind: 'photo_story',
  },
  {
    id: 'ticket_event',
    label: 'تذكرة / دعوة فعالية',
    shortLabel: 'تذكرة فعالية',
    bestFor: 'الورش والندوات مع تاريخ بارز وQR',
    defaultKind: 'cover',
  },
  {
    id: 'bento_metrics',
    label: 'شبكة مؤشرات Bento',
    shortLabel: 'مؤشرات Bento',
    bestFor: 'حصاد الأداء والأرقام الرسمية',
    defaultKind: 'metrics',
  },
  {
    id: 'timeline_flow',
    label: 'مسار زمني / محاور',
    shortLabel: 'مسار ومحاور',
    bestFor: 'الخطوات والشروط ومحاور الورشة',
    defaultKind: 'bullets',
  },
  {
    id: 'spotlight_speaker',
    label: 'بورتريه ضيف / متحدث',
    shortLabel: 'ضيف الجلسة',
    bestFor: 'المدربين والمتحدثين والقيادات',
    defaultKind: 'speaker',
  },
  {
    id: 'official_decree',
    label: 'بيان رسمي معتمد',
    shortLabel: 'بيان رسمي',
    bestFor: 'البيانات والتعميمات الصادرة عن الاتحاد',
    defaultKind: 'statement',
  },
  {
    id: 'quote_impact',
    label: 'اقتباس editorial',
    shortLabel: 'اقتباس بارز',
    bestFor: 'رسائل الاتحاد وتصريحات الضيوف',
    defaultKind: 'statement',
  },
  {
    id: 'poster_frame',
    label: 'ملصق مؤسسي مؤطّر',
    shortLabel: 'ملصق رسمي',
    bestFor: 'الدعوات الكبرى والاحتفالات والختام',
    defaultKind: 'closing',
  },
  {
    id: 'minimal_swiss',
    label: 'سويسري جريء',
    shortLabel: 'سويسري',
    bestFor: 'التصاميم التقنية الحديثة السريعة',
    defaultKind: 'cover',
  },
];

export const CAMPAIGN_STYLES: CampaignStylePalette[] = [
  {
    id: 'itsu_signature',
    label: 'هوية ITSU الرسمية',
    hint: 'كحلي · سماوي · زمردي',
    bgStart: '#081221',
    bgMid: '#0D2744',
    bgEnd: '#063B3A',
    surface: 'rgba(15, 29, 51, 0.78)',
    surfaceAlt: 'rgba(2, 132, 199, 0.16)',
    surfaceBorder: 'rgba(56, 189, 248, 0.28)',
    ink: '#F8FAFC',
    muted: '#CBD5E1',
    accent: '#10B981',
    accentInk: '#06281E',
    secondary: '#38BDF8',
    glowA: 'rgba(2, 132, 199, 0.38)',
    glowB: 'rgba(16, 185, 129, 0.30)',
    isLight: false,
  },
  {
    id: 'navy_executive',
    label: 'كحلي تنفيذي',
    hint: 'رسمي فاخر للإدارة',
    bgStart: '#060D1A',
    bgMid: '#0F172A',
    bgEnd: '#172554',
    surface: 'rgba(30, 41, 59, 0.76)',
    surfaceAlt: 'rgba(255, 255, 255, 0.06)',
    surfaceBorder: 'rgba(148, 163, 184, 0.28)',
    ink: '#FFFFFF',
    muted: '#CBD5E1',
    accent: '#38BDF8',
    accentInk: '#082F49',
    secondary: '#10B981',
    glowA: 'rgba(56, 189, 248, 0.28)',
    glowB: 'rgba(99, 102, 241, 0.22)',
    isLight: false,
  },
  {
    id: 'academic_crisp',
    label: 'أكاديمي فاتح',
    hint: 'نظيف ومطبوعات',
    bgStart: '#FFFFFF',
    bgMid: '#F4F9FD',
    bgEnd: '#ECF8F4',
    surface: '#FFFFFF',
    surfaceAlt: '#E8F3FC',
    surfaceBorder: '#CBD5E1',
    ink: '#0F172A',
    muted: '#475569',
    accent: '#0284C7',
    accentInk: '#FFFFFF',
    secondary: '#059669',
    glowA: 'rgba(2, 132, 199, 0.14)',
    glowB: 'rgba(16, 185, 129, 0.14)',
    isLight: true,
  },
  {
    id: 'teal_circuit',
    label: 'تيل تقني',
    hint: 'للهاكاثون والبرمجة',
    bgStart: '#05222E',
    bgMid: '#074056',
    bgEnd: '#065F46',
    surface: 'rgba(4, 47, 56, 0.76)',
    surfaceAlt: 'rgba(45, 212, 191, 0.14)',
    surfaceBorder: 'rgba(45, 212, 191, 0.34)',
    ink: '#F0FDFA',
    muted: '#CCFBF1',
    accent: '#2DD4BF',
    accentInk: '#042F2E',
    secondary: '#38BDF8',
    glowA: 'rgba(45, 212, 191, 0.30)',
    glowB: 'rgba(56, 189, 248, 0.28)',
    isLight: false,
  },
  {
    id: 'emerald_impact',
    label: 'زمردي المبادرات',
    hint: 'أثر وتطوع ونجاحات',
    bgStart: '#04261E',
    bgMid: '#064E3B',
    bgEnd: '#0B2F3B',
    surface: 'rgba(6, 78, 59, 0.62)',
    surfaceAlt: 'rgba(52, 211, 153, 0.16)',
    surfaceBorder: 'rgba(110, 231, 183, 0.34)',
    ink: '#ECFDF5',
    muted: '#D1FAE5',
    accent: '#34D399',
    accentInk: '#022C22',
    secondary: '#FBBF24',
    glowA: 'rgba(52, 211, 153, 0.32)',
    glowB: 'rgba(2, 132, 199, 0.22)',
    isLight: false,
  },
  {
    id: 'sky_summit',
    label: 'سماوي المؤتمرات',
    hint: 'مشرق وحيوي للورش',
    bgStart: '#0C4A6E',
    bgMid: '#0369A1',
    bgEnd: '#0F172A',
    surface: 'rgba(12, 42, 74, 0.72)',
    surfaceAlt: 'rgba(186, 230, 253, 0.14)',
    surfaceBorder: 'rgba(125, 211, 252, 0.38)',
    ink: '#FFFFFF',
    muted: '#E0F2FE',
    accent: '#FDE047',
    accentInk: '#0F172A',
    secondary: '#34D399',
    glowA: 'rgba(125, 211, 252, 0.34)',
    glowB: 'rgba(16, 185, 129, 0.26)',
    isLight: false,
  },
  {
    id: 'decree_formal',
    label: 'بيان رسمي كلاسيكي',
    hint: 'تعميمات ومراسلات',
    bgStart: '#FCFDFE',
    bgMid: '#F8FAFC',
    bgEnd: '#EEF4FA',
    surface: '#FFFFFF',
    surfaceAlt: '#F1F5F9',
    surfaceBorder: '#94A3B8',
    ink: '#0F172A',
    muted: '#334155',
    accent: '#0F172A',
    accentInk: '#FFFFFF',
    secondary: '#059669',
    glowA: 'rgba(15, 23, 42, 0.06)',
    glowB: 'rgba(2, 132, 199, 0.08)',
    isLight: true,
  },
];

export const CAMPAIGN_PATTERNS: CampaignPatternMeta[] = [
  { id: 'hex_circuit', label: 'شبكة سداسية' },
  { id: 'diagonal_beams', label: 'حزم مائلة' },
  { id: 'dot_matrix', label: 'نقاط تقنية' },
  { id: 'glow_mesh', label: 'إضاءة ناعمة' },
  { id: 'clean_none', label: 'صافية' },
];

export const CAMPAIGN_LOCKUPS: CampaignLockupMeta[] = [
  { id: 'horizontal_full', label: 'أفقي كامل' },
  { id: 'stacked_center', label: 'عمودي موسط' },
  { id: 'pill_badge', label: 'شارة مدمجة' },
  { id: 'letterhead_bar', label: 'ترويسة رسمية' },
];

export const CAMPAIGN_FRAMES: CampaignFrameMeta[] = [
  { id: 'none', label: 'بدون إطار' },
  { id: 'hairline', label: 'إطار رفيع' },
  { id: 'double_official', label: 'إطار مزدوج' },
  { id: 'corner_ticks', label: 'زوايا تقنية' },
];

export const CAMPAIGN_FONTS: CampaignFontMeta[] = [
  {
    id: 'cairo_plex',
    label: 'Cairo + IBM Plex (الرسمي)',
    displayFamily: '"Cairo", "IBM Plex Sans Arabic", sans-serif',
    bodyFamily: '"IBM Plex Sans Arabic", "Cairo", sans-serif',
  },
  {
    id: 'cairo_bold',
    label: 'Cairo (إعلاني جريء)',
    displayFamily: '"Cairo", sans-serif',
    bodyFamily: '"Cairo", sans-serif',
  },
  {
    id: 'plex_editorial',
    label: 'IBM Plex (مؤسسي هادئ)',
    displayFamily: '"IBM Plex Sans Arabic", "Cairo", sans-serif',
    bodyFamily: '"IBM Plex Sans Arabic", sans-serif',
  },
];

export const SLIDE_KIND_META: Record<
  CampaignSlideKind,
  { label: string; hint: string; defaultLayout: CampaignLayoutId }
> = {
  cover: {
    label: 'غلاف / إعلان',
    hint: 'عنوان بارز وتفاصيل رئيسية',
    defaultLayout: 'editorial_hero',
  },
  photo_story: {
    label: 'صورة وخبر',
    hint: 'صورة خلفية أو تقسيم لوني مع نص واضح',
    defaultLayout: 'split_brand',
  },
  speaker: {
    label: 'متحدث / ضيف',
    hint: 'بورتريه ضيف مع الصفة وموعد الجلسة',
    defaultLayout: 'spotlight_speaker',
  },
  metrics: {
    label: 'مؤشرات وأرقام',
    hint: 'بطاقات Bento لأرقام الاتحاد الفعلية',
    defaultLayout: 'bento_metrics',
  },
  bullets: {
    label: 'نقاط / محاور',
    hint: 'مسار مرقم للشروط أو محاور الفعالية',
    defaultLayout: 'timeline_flow',
  },
  statement: {
    label: 'بيان رسمي',
    hint: 'نص رسمي موثق برقم إشاري وختم',
    defaultLayout: 'official_decree',
  },
  closing: {
    label: 'خاتمة ودعوة',
    hint: 'ملصق ختامي مع QR ورابط البوابة',
    defaultLayout: 'poster_frame',
  },
};

export const CAMPAIGN_DRAFTS_STORAGE_KEY = 'itsu_social_campaign_drafts_v2';

// Map legacy style ids gracefully if present in localStorage
export const LEGACY_STYLE_MAP: Record<string, CampaignStyleId> = {
  navy_official: 'itsu_signature',
  academic_white: 'academic_crisp',
  tech_sky: 'sky_summit',
  emerald_initiative: 'emerald_impact',
  urgent_statement: 'decree_formal',
};
