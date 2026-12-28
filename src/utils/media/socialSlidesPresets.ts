/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * أبرز الصادرات: StudioVisualThemeId، BackdropTextureId، FrameVariantId، TypographyScaleId، SocialPostLayoutId
 */
import { OFFICIAL_PORTAL_DISPLAY, OFFICIAL_PORTAL_URL } from './cardVerification';

export type StudioVisualThemeId =
  | 'editorial_light'
  | 'midnight_navy'
  | 'slate_architect'
  | 'emerald_summit'
  | 'arctic_cobalt'
  | 'obsidian_gold'
  | 'teal_circuit'
  | 'ivory_editorial';

export type BackdropTextureId = 'grid' | 'dots' | 'hex_mesh' | 'diagonal' | 'rings' | 'solid';

export type FrameVariantId = 'top_bar' | 'side_rail' | 'double_border' | 'minimal';

export type TypographyScaleId = 'standard' | 'bold_display' | 'compact';

export type SocialPostLayoutId =
  | 'editorial_poster'
  | 'speaker_spotlight'
  | 'kpi_spotlight'
  | 'split_agenda'
  | 'certificate_promo'
  | 'urgent_statement'
  | 'countdown_launch';

export type SocialStoryLayoutId =
  | 'story_event'
  | 'story_steps'
  | 'story_statement'
  | 'story_speaker'
  | 'story_countdown';

export type SocialFeedRatio = '4:5' | '1:1' | '16:9';

export type SlideLayoutId =
  | 'slide_cover'
  | 'slide_agenda'
  | 'slide_metrics'
  | 'slide_comparison'
  | 'slide_timeline'
  | 'slide_team'
  | 'slide_quote'
  | 'slide_closing';

export interface StudioThemePalette {
  id: StudioVisualThemeId;
  label: string;
  isDark: boolean;
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceBorder: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  secondaryAccent: string;
  gridColor: string;
  logoAppearance: 'color' | 'mono-light';
}

export const STUDIO_VISUAL_THEMES: StudioThemePalette[] = [
  {
    id: 'editorial_light',
    label: 'ورق معماري فاتح',
    isDark: false,
    bg: '#F8FAFC',
    bgSecondary: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceBorder: '#CBD5E1',
    ink: '#0F172A',
    muted: '#475569',
    accent: '#0284C7',
    accentInk: '#FFFFFF',
    secondaryAccent: '#047857',
    gridColor: '#E2E8F0',
    logoAppearance: 'color',
  },
  {
    id: 'midnight_navy',
    label: 'كحلي تنفيذي',
    isDark: true,
    bg: '#09111F',
    bgSecondary: '#0F172A',
    surface: '#132038',
    surfaceBorder: '#243B61',
    ink: '#F8FAFC',
    muted: '#CBD5E1',
    accent: '#38BDF8',
    accentInk: '#09111F',
    secondaryAccent: '#10B981',
    gridColor: '#1E293B',
    logoAppearance: 'mono-light',
  },
  {
    id: 'slate_architect',
    label: 'فحمي هندسي',
    isDark: true,
    bg: '#0F172A',
    bgSecondary: '#1E293B',
    surface: '#182234',
    surfaceBorder: '#334155',
    ink: '#FFFFFF',
    muted: '#94A3B8',
    accent: '#0EA5E9',
    accentInk: '#FFFFFF',
    secondaryAccent: '#34D399',
    gridColor: '#1E293B',
    logoAppearance: 'mono-light',
  },
  {
    id: 'emerald_summit',
    label: 'قمّة زمردية',
    isDark: true,
    bg: '#06201A',
    bgSecondary: '#0A2E25',
    surface: '#0F3B30',
    surfaceBorder: '#1E5A4B',
    ink: '#F8FAFC',
    muted: '#A7F3D0',
    accent: '#10B981',
    accentInk: '#052019',
    secondaryAccent: '#38BDF8',
    gridColor: '#134E4A',
    logoAppearance: 'mono-light',
  },
  {
    id: 'arctic_cobalt',
    label: 'كوبالت أكاديمي',
    isDark: true,
    bg: '#0B1E3D',
    bgSecondary: '#102A54',
    surface: '#163566',
    surfaceBorder: '#2A4F8C',
    ink: '#FFFFFF',
    muted: '#BFDBFE',
    accent: '#60A5FA',
    accentInk: '#0B1E3D',
    secondaryAccent: '#34D399',
    gridColor: '#1E3A8A',
    logoAppearance: 'mono-light',
  },
  {
    id: 'obsidian_gold',
    label: 'سبج وذهبي برونزي',
    isDark: true,
    bg: '#141418',
    bgSecondary: '#1C1C22',
    surface: '#22222A',
    surfaceBorder: '#3B3629',
    ink: '#FAF8F5',
    muted: '#D6CEBE',
    accent: '#F59E0B',
    accentInk: '#141418',
    secondaryAccent: '#38BDF8',
    gridColor: '#2A2824',
    logoAppearance: 'mono-light',
  },
  {
    id: 'teal_circuit',
    label: 'تركواز تقني',
    isDark: true,
    bg: '#071E26',
    bgSecondary: '#0B2B36',
    surface: '#113845',
    surfaceBorder: '#1D5263',
    ink: '#F0FDFA',
    muted: '#99F6E4',
    accent: '#2DD4BF',
    accentInk: '#042F2E',
    secondaryAccent: '#38BDF8',
    gridColor: '#164E63',
    logoAppearance: 'mono-light',
  },
  {
    id: 'ivory_editorial',
    label: 'عاجي تحريري دافئ',
    isDark: false,
    bg: '#FBF9F5',
    bgSecondary: '#F4F0E8',
    surface: '#FFFFFF',
    surfaceBorder: '#D6CEBE',
    ink: '#1C1917',
    muted: '#57534E',
    accent: '#0369A1',
    accentInk: '#FFFFFF',
    secondaryAccent: '#047857',
    gridColor: '#E7E2D8',
    logoAppearance: 'color',
  },
];

export const BACKDROP_TEXTURES: { id: BackdropTextureId; label: string }[] = [
  { id: 'grid', label: 'شبكة هندسية' },
  { id: 'dots', label: 'نقاط إحداثية' },
  { id: 'hex_mesh', label: 'خلايا سداسية' },
  { id: 'diagonal', label: 'خطوط مائلة' },
  { id: 'rings', label: 'دوائر محورية' },
  { id: 'solid', label: 'خلفية صافية' },
];

export const FRAME_VARIANTS: { id: FrameVariantId; label: string }[] = [
  { id: 'top_bar', label: 'شريط علوي' },
  { id: 'side_rail', label: 'عمود جانبي' },
  { id: 'double_border', label: 'إطار مزدوج' },
  { id: 'minimal', label: 'بسيط حر' },
];

export const TYPOGRAPHY_SCALES: { id: TypographyScaleId; label: string; delta: number }[] = [
  { id: 'compact', label: 'مكثّف', delta: -2 },
  { id: 'standard', label: 'قياسي', delta: 0 },
  { id: 'bold_display', label: 'عريض كبير', delta: 2 },
];

export function getStudioThemePalette(id: StudioVisualThemeId): StudioThemePalette {
  return STUDIO_VISUAL_THEMES.find((t) => t.id === id) ?? STUDIO_VISUAL_THEMES[0];
}

export interface SocialCampaignPreset {
  id: string;
  label: string;
  kicker: string;
  dateLabel: string;
  title: string;
  desc: string;
  locationTime: string;
  speakerName: string;
  speakerRole: string;
  statNumber: string;
  statLabel: string;
  agendaItems: [string, string, string];
  storyTitle: string;
  storyMeta: string;
  storyCta: string;
  slideTitle: string;
  slideSubtitle: string;
  suggestedQrData: string;
}

export const SOCIAL_CAMPAIGN_PRESETS: SocialCampaignPreset[] = [
  {
    id: 'workshop',
    label: 'ورشة تقنية',
    kicker: 'النشاط التدريبي · ITSU',
    dateLabel: 'الأربعاء · 24 نوفمبر 2026',
    title: 'أمن الشبكات والتحول الرقمي التطبيقي',
    desc: 'جلسة تطبيقية متخصصة في حماية البنية التحتية والخدمات السحابية لطلبة تقنية المعلومات.',
    locationTime: '11:00 صباحاً · معمل الشبكات 3',
    speakerName: 'م. طارق الغرياني',
    speakerRole: 'رئيس اللجنة التقنية والتطوير الرقمي',
    statNumber: '+180',
    statLabel: 'مقعد تدريبي معتمد بشهادة حضور رقمية',
    agendaItems: [
      '11:00 · مدخل عملي إلى أمن المنافذ والأنظمة',
      '11:45 · محاكاة اختراق ودفاع شبكي حيّ',
      '12:30 · مناقشة مشاريع التخرج وتوزيع الشهادات',
    ],
    storyTitle: 'ورشة أمن الشبكات التطبيقي',
    storyMeta: 'اليوم · 11:00 ص · معمل 3',
    storyCta: 'سجّل برقم القيد الآن',
    slideTitle: 'أمن الشبكات والتحول الرقمي',
    slideSubtitle: 'عرض تقديمي معتمد · اللجنة التقنية والتطوير الرقمي',
    suggestedQrData: `${OFFICIAL_PORTAL_URL}?section=initiatives&topic=network-security-2026`,
  },
  {
    id: 'hackathon',
    label: 'هاكاثون الكلية',
    kicker: 'مسابقة الابتكار البرمجي · 48 ساعة',
    dateLabel: '12 – 14 ديسمبر 2026',
    title: 'هاكاثون حلول الحرم الجامعي الذكي',
    desc: 'منافسة فرق برمجية لبناء أنظمة وتطبيقات تخدم العملية التعليمية في جامعة سبها.',
    locationTime: 'المدرج الرئيسي · التسجيل متاح للفرق',
    speakerName: 'د. سارة المسلاتي',
    speakerRole: 'لجنة التحكيم والأبحاث العلمية',
    statNumber: '24',
    statLabel: 'فريقاً تقنياً يتنافس على المراكز الأولى',
    agendaItems: [
      'اليوم الأول · إطلاق التحديات وتشكيل الفرق',
      'اليوم الثاني · جلسات الإرشاد وبناء النماذج',
      'اليوم الثالث · العروض النهائية وإعلان الفائزين',
    ],
    storyTitle: 'هاكاثون الحرم الذكي 2026',
    storyMeta: '12 ديسمبر · المدرج الرئيسي',
    storyCta: 'قدّم فريقك عبر البوابة',
    slideTitle: 'هاكاثون الحلول الذكية',
    slideSubtitle: 'اللائحة التنفيذية، المعايير، ومسارات التحكيم',
    suggestedQrData: `${OFFICIAL_PORTAL_URL}?section=events&topic=smart-campus-hackathon`,
  },
  {
    id: 'report',
    label: 'ملخص إنجاز شهري',
    kicker: 'تقرير الشفافية والأداء · ITSU',
    dateLabel: 'الفصل الدراسي 2026 / 2027',
    title: 'مؤشرات نشاط لجان الاتحاد الطلابي',
    desc: 'توثيق رقمي لحجم المشاركة الطلابية والمبادرات النوعية المنفذة داخل كلية تقنية المعلومات.',
    locationTime: `منصة الشفافية · ${OFFICIAL_PORTAL_DISPLAY}`,
    speakerName: 'رئاسة اتحاد الطلبة',
    speakerRole: 'المكتب التنفيذي · كلية تقنية المعلومات',
    statNumber: '94%',
    statLabel: 'نسبة رضا الطلبة المشاركين في الأنشطة',
    agendaItems: [
      '14 فعالية وورشة عمل أكاديمية منجزة',
      '6 لجان تطوعية تعمل بمؤشرات قياس شهرية',
      '420+ مستفيد من الدورات والمبادرات المفتوحة',
    ],
    storyTitle: 'تقرير الأداء الفصلي للاتحاد',
    storyMeta: '6 لجان فعّالة · 94% رضا طلابي',
    storyCta: 'استعرض المؤشرات الكاملة',
    slideTitle: 'التقرير الاستراتيجي لإنجاز اللجان',
    slideSubtitle: 'عرض المكتب التنفيذي لعمادة الكلية والطلبة',
    suggestedQrData: `${OFFICIAL_PORTAL_URL}?section=overview&term=2026`,
  },
  {
    id: 'official_notice',
    label: 'بيان وإعلان هام',
    kicker: 'بيان صادر عن المكتب التنفيذي',
    dateLabel: 'يُعمل به فور صدوره · 2026',
    title: 'فتح باب التطوع في اللجان والمبادرات',
    desc: 'ندعو طلبة الكلية من مختلف التخصصات للتسجيل في فرق الإعلام والتنظيم والتقنية عبر البوابة.',
    locationTime: 'التقديم الإلكتروني · برقم القيد الجامعي',
    speakerName: 'الأمانة العامة للاتحاد',
    speakerRole: 'شؤون العضوية والتنسيق الإداري',
    statNumber: '6',
    statLabel: 'لجان متخصصة مفتوحة لاستقبال المتطوعين',
    agendaItems: [
      '01 · اختيار اللجنة المناسبة لمهاراتك التقنية',
      '02 · تعبئة استمارة العضوية برقم القيد والاسم',
      '03 · استلام بطاقة العضوية الرقمية بعد المراجعة',
    ],
    storyTitle: 'انضم للجان اتحاد الطلبة',
    storyMeta: 'باب التطوع مفتوح · جميع الأقسام',
    storyCta: 'قدّم طلب العضوية الآن',
    slideTitle: 'هيكل اللجان وضوابط التطوع',
    slideSubtitle: 'الدليل التعريفي للطلبة الجدد والمنتسبين',
    suggestedQrData: `${OFFICIAL_PORTAL_URL}?section=membership`,
  },
  {
    id: 'symposium',
    label: 'ندوة ومناظرة علمية',
    kicker: 'الملتقى العلمي السنوي · جامعة سبها',
    dateLabel: 'الاثنين · 30 نوفمبر 2026',
    title: 'مستقبل الذكاء الاصطناعي وأخلاقيات البيانات',
    desc: 'ندوة حوارية مفتوحة بمشاركة أعضاء هيئة التدريس وباحثي أقسام الشبكات والذكاء الاصطناعي ونظم المعلومات.',
    locationTime: '10:30 صباحاً · قاعة المؤتمرات الكبرى',
    speakerName: 'أ.د. خالد المنصوري',
    speakerRole: 'عميد الدراسات والبحوث التقنية',
    statNumber: '3',
    statLabel: 'جلسات نقاش علمية وأوراق بحثية',
    agendaItems: [
      '10:30 · الكلمة الافتتاحية وتقديم المحور الأول',
      '11:15 · مناظرة حول النماذج اللغوية والتعليم',
      '12:00 · مداخلات الطلبة والتوصيات الختامية',
    ],
    storyTitle: 'ندوة الذكاء الاصطناعي',
    storyMeta: '10:30 ص · قاعة المؤتمرات',
    storyCta: 'احجز مقعدك مجاناً',
    slideTitle: 'الملتقى العلمي السنوي 2026',
    slideSubtitle: 'نحو بحث علمي طلابي وتطبيقات مسؤولة',
    suggestedQrData: `${OFFICIAL_PORTAL_URL}?section=events&topic=ai-symposium`,
  },
  {
    id: 'honors',
    label: 'تكريم المتفوقين',
    kicker: 'احتفالية التميز الأكاديمي · ITSU',
    dateLabel: 'الخميس · 18 ديسمبر 2026',
    title: 'حفل تكريم أوائل الأقسام وفرق المبادرات',
    desc: 'تقديراً للجهود المتميزة في التحصيل العلمي والعمل التطوعي خلال الفصل الجامعي.',
    locationTime: '02:00 ظهراً · مسرح كلية تقنية المعلومات',
    speakerName: 'رئيس اتحاد الطلبة',
    speakerRole: 'بحضور عميد الكلية ورؤساء الأقسام',
    statNumber: '45',
    statLabel: 'طالباً وطالبة ضمن قائمة الشرف السنوية',
    agendaItems: [
      '02:00 · استقبال الضيوف وأولياء الأمور',
      '02:30 · عرض منجزات المشاريع الطلابية',
      '03:15 · تسليم دروع التميز وشهادات التقدير',
    ],
    storyTitle: 'حفل تكريم المتفوقين',
    storyMeta: 'الخميس · 02:00 ظهراً · المسرح',
    storyCta: 'تحقق من قائمة الدعوات',
    slideTitle: 'احتفالية التميز الأكاديمي',
    slideSubtitle: 'تكريم نخبة طلبة تقنية المعلومات والفرق النشطة',
    suggestedQrData: `${OFFICIAL_PORTAL_URL}?verify=ITSU-2026-0001`,
  },
];

export const SOCIAL_POST_LAYOUTS: { id: SocialPostLayoutId; label: string; summary: string }[] = [
  { id: 'editorial_poster', label: 'ملصق معماري', summary: 'شبكة هندسية وتفاصيل الحدث' },
  { id: 'speaker_spotlight', label: 'بطاقة متحدث', summary: 'إبراز المحاضر والمحاور' },
  { id: 'kpi_spotlight', label: 'إحصائية وإنجاز', summary: 'رقم محوري + شريط تقدم' },
  { id: 'split_agenda', label: 'جدول زمني', summary: '3 فقرات زمنية واضحة' },
  { id: 'certificate_promo', label: 'تدريب وشهادة', summary: 'إعلان دورة ومقاعد محدودة' },
  { id: 'urgent_statement', label: 'بيان رسمي', summary: 'إعلان إداري موثق وختم' },
  { id: 'countdown_launch', label: 'إطلاق وعدّ تنازلي', summary: 'مربع عداد رقمي للفعالية' },
];

export const SOCIAL_STORY_LAYOUTS: { id: SocialStoryLayoutId; label: string }[] = [
  { id: 'story_event', label: 'دعوة فعالية' },
  { id: 'story_steps', label: '3 خطوات' },
  { id: 'story_statement', label: 'بيان واقتباس' },
  { id: 'story_speaker', label: 'تقديم ضيف' },
  { id: 'story_countdown', label: 'عدّ تنازلي' },
];

export const SLIDE_LAYOUT_TEMPLATES: {
  id: SlideLayoutId;
  indexLabel: string;
  label: string;
  summary: string;
}[] = [
  {
    id: 'slide_cover',
    indexLabel: '01',
    label: 'غلاف افتتاحي',
    summary: 'العنوان الرئيسي واللجنة والتاريخ بتخطيط غير متماثل',
  },
  {
    id: 'slide_agenda',
    indexLabel: '02',
    label: 'جدول الأعمال',
    summary: '4 محاور زمنية مرتبة بأرقام تسلسلية واضحة',
  },
  {
    id: 'slide_metrics',
    indexLabel: '03',
    label: 'المؤشرات والأرقام',
    summary: '3 إحصائيات محورية مع شريط إنجاز بصري',
  },
  {
    id: 'slide_comparison',
    indexLabel: '04',
    label: 'مقارنة ومسارين',
    summary: 'مقارنة منظمة أو عرض هدفين متقابلين بوضوح',
  },
  {
    id: 'slide_timeline',
    indexLabel: '05',
    label: 'الخط الزمني',
    summary: '4 مراحل متتابعة من الإطلاق حتى التقييم الختامي',
  },
  {
    id: 'slide_team',
    indexLabel: '06',
    label: 'الفريق واللجان',
    summary: 'عرض قيادات المبادرة واللجان التنفيذية الثلاث',
  },
  {
    id: 'slide_quote',
    indexLabel: '07',
    label: 'رؤية واقتباس',
    summary: 'شريحة تركيز برسالة استراتيجية أو تصريح رئيسي',
  },
  {
    id: 'slide_closing',
    indexLabel: '08',
    label: 'الختام والـ QR',
    summary: 'شريحة الشكر ورمز QR التفاعلي وبيانات التواصل',
  },
];

export function resolveSocialFeedDimensions(ratio: SocialFeedRatio): {
  viewBoxWidth: number;
  viewBoxHeight: number;
  exportWidth: number;
  exportHeight: number;
  label: string;
} {
  if (ratio === '1:1') {
    return {
      viewBoxWidth: 400,
      viewBoxHeight: 400,
      exportWidth: 1080,
      exportHeight: 1080,
      label: '1080 × 1080',
    };
  }
  if (ratio === '16:9') {
    return {
      viewBoxWidth: 480,
      viewBoxHeight: 270,
      exportWidth: 1920,
      exportHeight: 1080,
      label: '1920 × 1080',
    };
  }
  return {
    viewBoxWidth: 360,
    viewBoxHeight: 450,
    exportWidth: 1080,
    exportHeight: 1350,
    label: '1080 × 1350',
  };
}
