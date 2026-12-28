/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: QuickJumpGroup، QuickJumpItem، getQuickJumpGroupLabel، buildQuickJumpCatalog، readRecentQuickJumpIds
 */
import type { AcademicEvent, Initiative, MediaStudioTab, NavSection, NewsPost, StudioId } from '../../types/itsu';
import type { DashboardSubTab } from '../rbac/rbac';
import { STUDIO_REGISTRY } from '../committees/studioCore';

export type QuickJumpGroup = 'public' | 'studio' | 'media' | 'admin' | 'workspace' | 'content';

export interface QuickJumpItem {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  group: QuickJumpGroup;
  section: NavSection;
  studioId?: StudioId;
  mediaTab?: MediaStudioTab;
  dashboardTab?: DashboardSubTab;
}

export function getQuickJumpGroupLabel(group: QuickJumpGroup): string {
  switch (group) {
    case 'studio':
      return 'استوديوهات اللجان';
    case 'media':
      return 'أدوات استوديو الإعلام';
    case 'workspace':
      return 'مساحة العمل والمجلس';
    case 'admin':
      return 'لوحة القيادة والإدارة';
    case 'content':
      return 'الأخبار والفعاليات والمبادرات';
    default:
      return 'الأقسام الرئيسية';
  }
}

const PUBLIC_ITEMS: QuickJumpItem[] = [
  {
    id: 'nav_overview',
    label: 'الرئيسية',
    description: 'الواجهة الرئيسية وآخر الأخبار والأنشطة',
    keywords: ['رئيسية', 'بداية', 'home', 'overview'],
    group: 'public',
    section: 'overview',
  },
  {
    id: 'nav_news',
    label: 'الأخبار والبيانات الرسمية',
    description: 'الإعلانات والتقارير والبيانات المنشورة',
    keywords: ['اخبار', 'أخبار', 'بيان', 'تقرير', 'news'],
    group: 'public',
    section: 'news',
  },
  {
    id: 'nav_events',
    label: 'الفعاليات والأنشطة',
    description: 'تصفح الفعاليات والتسجيل وماسح الحضور QR',
    keywords: ['فعاليات', 'فعالية', 'نشاط', 'ندوة', 'ورشة', 'حضور', 'حجز', 'مقعد', 'تذكرة', 'qr', 'events'],
    group: 'public',
    section: 'events',
  },
  {
    id: 'nav_initiatives',
    label: 'المبادرات والدورات التدريبية',
    description: 'التسجيل برقم القيد وبطاقات المشاركة',
    keywords: ['مبادرات', 'مبادرة', 'دورات', 'دورة', 'تدريب', 'ورشة', 'تسجيل', 'رقم القيد', 'بطاقة مشاركة', 'initiatives'],
    group: 'public',
    section: 'initiatives',
  },
  {
    id: 'nav_resources',
    label: 'بنك المقررات والمصادر',
    description: 'الملخصات والمواد الدراسية المعتمدة للطلبة',
    keywords: ['مقررات', 'ملخصات', 'مصادر', 'دراسة', 'مواد', 'ملفات', 'امتحانات', 'محاضرات', 'مكتبة', 'سلايدات', 'resources'],
    group: 'public',
    section: 'resources',
  },
  {
    id: 'nav_calendar',
    label: 'التقويم الموحّد',
    description: 'مواعيد الفعاليات والمبادرات والمهام في مكان واحد',
    keywords: ['تقويم', 'التقويم الموحد', 'مواعيد', 'موعد', 'جدول', 'احداث', 'أحداث', 'فعاليات الشهر', 'خطة زمنية', 'شهر', 'calendar'],
    group: 'public',
    section: 'calendar',
  },
  {
    id: 'nav_guide',
    label: 'دليل الاتحاد والتحقق من البطاقات',
    description: 'الهيكل التنظيمي والتحقق من الشهادات والبطاقات',
    keywords: ['دليل', 'تحقق', 'فحص بطاقة', 'فحص شهادة', 'بطاقة', 'هيكل', 'شهادة', 'لائحة', 'لجنة', 'قانون', 'guide', 'verify'],
    group: 'public',
    section: 'guide',
  },
  {
    id: 'nav_membership',
    label: 'العضوية والبطاقة الرقمية',
    description: 'طلب الانتساب أو عرض بطاقتك الرقمية المعتمدة',
    keywords: ['عضوية', 'بطاقة', 'بطاقتي', 'انتساب', 'بدل فاقد', 'تجديد', 'membership', 'card'],
    group: 'public',
    section: 'membership',
  },
  {
    id: 'nav_showcase',
    label: 'حصاد الفصل الدراسي',
    description: 'أبرز المنجزات والأرقام والتغطيات الطلابية للفصل',
    keywords: ['حصاد', 'حصاد الفصل', 'فصل', 'ملخص الفصل', 'انجازات', 'إنجازات', 'تقرير', 'تقرير العمادة', 'ارقام', 'أرقام', 'مخرجات', 'showcase'],
    group: 'public',
    section: 'showcase',
  },
  {
    id: 'nav_support',
    label: 'الشكاوى والمقترحات السرية',
    description: 'إرسال رسالة سرية أو متابعة رد برقم الإيصال',
    keywords: ['شكوى', 'شكاوى', 'مقترح', 'دعم', 'سرية', 'بلاغ', 'ايصال', 'إيصال', 'متابعة شكوى', 'مراسلة', 'support'],
    group: 'public',
    section: 'support',
  },
  {
    id: 'nav_faculty',
    label: 'بوابة هيئة التدريس والاستفسارات العامة',
    description: 'إعلانات أكاديمية، تنسيق قاعات وندوات، مراجعة مصادر، واستفسارات عامة',
    keywords: ['هيئة التدريس', 'اساتذة', 'أساتذة', 'دكتور', 'دكتورة', 'استاذ', 'أستاذ', 'استفسار', 'استفسارات', 'قاعة', 'معمل', 'تعميم', 'faculty', 'inquiry'],
    group: 'public',
    section: 'faculty',
  },
];

const WORKSPACE_ITEMS: QuickJumpItem[] = [
  {
    id: 'ws_committee_hub',
    label: 'فريق لجنتي (الأعضاء والمهام)',
    description: 'أعضاء اللجنة، التعاميم، التكليفات، والتنسيق الداخلي',
    keywords: ['فريق', 'غرفة', 'لجنتي', 'اعضاء', 'أعضاء', 'committee'],
    group: 'workspace',
    section: 'committee_hub',
  },
  {
    id: 'ws_tasks',
    label: 'نظام مهام المجلس',
    description: 'متابعة المهام المسندة والمراجعات ونسب الإنجاز',
    keywords: ['مهام', 'مهمة', 'تسليم', 'مراجعة', 'tasks'],
    group: 'workspace',
    section: 'tasks',
  },
  {
    id: 'ws_official_templates',
    label: 'القوالب الإدارية والأرشيف',
    description: 'المخاطبات الرسمية والمحاضر وقوالب الطباعة A4',
    keywords: ['قوالب', 'مخاطبة', 'خطاب', 'طباعة', 'ارشيف', 'templates'],
    group: 'workspace',
    section: 'official_templates',
  },
  {
    id: 'ws_committees_admin',
    label: 'إدارة اللجان والأقسام',
    description: 'تنظيم اللجان وتعيين القيادات وفرق العمل',
    keywords: ['إدارة اللجان', 'رؤساء', 'تعيين', 'committees'],
    group: 'workspace',
    section: 'committees_admin',
  },
];

const MEDIA_SHORTCUTS: { tab: MediaStudioTab; label: string; description: string; keywords: string[] }[] = [
  { tab: 'gallery', label: 'معرض الصور والتغطيات', description: 'رفع وفهرسة صور الفعاليات', keywords: ['صور', 'معرض', 'تغطية', 'gallery'] },
  { tab: 'certificates', label: 'إصدار الشهادات الرسمية', description: 'شهادات فردية وجماعية برمز QR', keywords: ['شهادة', 'شهادات', 'certificate'] },
  { tab: 'social_slides', label: 'منشورات السوشيال والعروض', description: 'تصميم المنشورات والشرائح التقديمية', keywords: ['بوست', 'منشور', 'سوشيال', 'انستغرام', 'شرائح'] },
  { tab: 'signage', label: 'لافتات وبنرات الفعاليات', description: 'الرول أب ولافتات المسرح والطباعة', keywords: ['بنر', 'لافتة', 'رول', 'banner'] },
  { tab: 'apparel', label: 'الزي الرسمي والسترات', description: 'تصميم ومقاسات زي المنظمين', keywords: ['زي', 'سترة', 'تيشيرت', 'apparel'] },
  { tab: 'identity_kit', label: 'ملف الهوية البصرية والأختام', description: 'الشعار، البطاقة CR80، والألوان المعتمدة', keywords: ['هوية', 'شعار', 'ختم', 'الوان', 'ألوان', 'logo'] },
  { tab: 'appearance', label: 'تخصيص الواجهة الرئيسية', description: 'إدارة البانر والشرائح والأقسام', keywords: ['واجهة', 'تخصيص', 'بانر', 'appearance'] },
];

const ADMIN_SHORTCUTS: { tab: DashboardSubTab; label: string; description: string; keywords: string[] }[] = [
  { tab: 'inbox', label: 'صندوق الوارد والاعتمادات', description: 'ملخص الطلبات العاجلة بانتظار الإجراء', keywords: ['وارد', 'اعتماد', 'inbox'] },
  { tab: 'memberships', label: 'طلبات العضوية والاعتماد', description: 'مراجعة وقبول أو رفض طلبات الانتساب', keywords: ['عضويات', 'قبول', 'طلبات', 'memberships'] },
  { tab: 'cards_print', label: 'طباعة البطاقات الرسمية', description: 'إصدار وطباعة بطاقات الأعضاء CR80', keywords: ['طباعة بطاقات', 'cr80', 'cards'] },
  { tab: 'broadcast', label: 'إرسال تعميم وإشعار جماعي', description: 'بث تنبيهات للطلبة أو لجان محددة', keywords: ['تعميم', 'اشعار', 'إشعار', 'broadcast'] },
  { tab: 'analytics', label: 'التحليلات والتقارير الشهرية', description: 'إحصاءات الأداء والنشاط والتفاعل', keywords: ['تحليلات', 'احصاءات', 'تقارير', 'analytics'] },
  { tab: 'budget', label: 'الميزانية والعهد المالية', description: 'متابعة المصروفات والموازنات', keywords: ['ميزانية', 'مالية', 'مصروفات', 'budget'] },
  { tab: 'audit', label: 'سجل الرقابة والتدقيق', description: 'متابعة جميع العمليات والتعديلات الحساسة', keywords: ['رقابة', 'تدقيق', 'سجل', 'audit'] },
  { tab: 'rbac', label: 'إدارة الرتب والصلاحيات', description: 'توزيع الصلاحيات بين أعضاء المجلس', keywords: ['صلاحيات', 'رتب', 'rbac', 'permissions'] },
  { tab: 'union_plan', label: 'خطة الاتحاد الفصلية', description: 'الأهداف والهيكلة والأرقام المعتمدة', keywords: ['خطة', 'أهداف', 'plan'] },
];

const STUDIO_EXTRA_KEYWORDS: Record<StudioId, string[]> = {
  technical: ['تقني', 'مشاريع', 'هاكاثون', 'qr', 'معامل', 'اتمتة', 'أتمتة', 'اصدارات', 'tech'],
  academic: ['علمي', 'اكاديمي', 'أكاديمي', 'ملخصات', 'امتحانات', 'مقررات', 'تخرج', 'مراجعة', 'academic'],
  activities: ['انشطة', 'أنشطة', 'قاعات', 'حجز', 'تعارض', 'ميزانية', 'مناوبات', 'بطاقة منظم', 'فعاليات', 'activities'],
  pr: ['علاقات', 'رعاة', 'شركاء', 'اتفاقية', 'دعوة', 'خطاب شكر', 'متحدثين', 'صادر', 'وارد', 'pr'],
  media: ['إعلام', 'اعلام', 'تصميم', 'هوية', 'شهادات', 'بوستر', 'صور', 'media'],
  presidency: ['رئاسة', 'محاضر', 'قرارات', 'لوائح', 'اداء اللجان', 'تسليم', 'presidency'],
};

export function buildQuickJumpCatalog(params: {
  visibleSections: NavSection[];
  visibleMediaStudioTabs: MediaStudioTab[];
  visibleDashboardTabs: DashboardSubTab[];
  newsPosts?: NewsPost[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
}): QuickJumpItem[] {
  const {
    visibleSections,
    visibleMediaStudioTabs,
    visibleDashboardTabs,
    newsPosts = [],
    events = [],
    initiatives = [],
  } = params;
  const sectionSet = new Set(visibleSections);
  const items: QuickJumpItem[] = [];

  for (const studio of STUDIO_REGISTRY) {
    if (!sectionSet.has(studio.section)) continue;
    items.push({
      id: `studio_${studio.id}`,
      label: studio.label,
      description: studio.description,
      keywords: [studio.shortLabel, studio.label, studio.kicker, ...STUDIO_EXTRA_KEYWORDS[studio.id]],
      group: 'studio',
      section: studio.section,
      studioId: studio.id,
    });
  }

  for (const ws of WORKSPACE_ITEMS) {
    if (sectionSet.has(ws.section)) items.push(ws);
  }

  if (sectionSet.has('media_studio')) {
    for (const ms of MEDIA_SHORTCUTS) {
      if (!visibleMediaStudioTabs.includes(ms.tab)) continue;
      items.push({
        id: `media_${ms.tab}`,
        label: ms.label,
        description: ms.description,
        keywords: ms.keywords,
        group: 'media',
        section: 'media_studio',
        studioId: 'media',
        mediaTab: ms.tab,
      });
    }
  }

  if (sectionSet.has('dashboard')) {
    for (const adm of ADMIN_SHORTCUTS) {
      if (!visibleDashboardTabs.includes(adm.tab)) continue;
      items.push({
        id: `admin_${adm.tab}`,
        label: adm.label,
        description: adm.description,
        keywords: adm.keywords,
        group: 'admin',
        section: 'dashboard',
        dashboardTab: adm.tab,
      });
    }
  }

  for (const pub of PUBLIC_ITEMS) {
    if (sectionSet.has(pub.section)) items.push(pub);
  }

  if (sectionSet.has('news')) {
    for (const post of newsPosts.slice(0, 12)) {
      items.push({
        id: `news_${post.id}`,
        label: post.title,
        description: `${post.category} · ${post.summary || 'خبر منشور'}`,
        keywords: [post.title, post.category, post.summary || '', 'خبر'],
        group: 'content',
        section: 'news',
      });
    }
  }

  if (sectionSet.has('events')) {
    for (const ev of events.slice(0, 12)) {
      items.push({
        id: `event_${ev.id}`,
        label: ev.title,
        description: `فعالية · ${ev.committeeName || 'لجنة الأنشطة'}`,
        keywords: [ev.title, ev.committeeName || '', ev.location || '', 'فعالية'],
        group: 'content',
        section: 'events',
      });
    }
  }

  if (sectionSet.has('initiatives')) {
    for (const ini of initiatives.slice(0, 12)) {
      items.push({
        id: `ini_${ini.id}`,
        label: ini.title,
        description: `مبادرة · ${ini.committeeName || 'اتحاد الطلبة'}`,
        keywords: [ini.title, ini.committeeName || '', 'مبادرة', 'دورة'],
        group: 'content',
        section: 'initiatives',
      });
    }
  }

  return items;
}

const RECENT_QUICK_JUMP_KEY = 'itsu_recent_quick_jump_v1';
const MAX_RECENT_QUICK_JUMP = 4;

export function readRecentQuickJumpIds(storage?: Pick<Storage, 'getItem'> | null): string[] {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!target) return [];
  try {
    const raw = target.getItem(RECENT_QUICK_JUMP_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(0, MAX_RECENT_QUICK_JUMP);
  } catch {
    return [];
  }
}

export function saveRecentQuickJumpId(
  itemId: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): string[] {
  if (!itemId.trim()) return readRecentQuickJumpIds(storage);
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  const next = [itemId, ...readRecentQuickJumpIds(target).filter((id) => id !== itemId)].slice(
    0,
    MAX_RECENT_QUICK_JUMP
  );
  if (target) {
    try {
      target.setItem(RECENT_QUICK_JUMP_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function resolveRecentQuickJumpItems(
  catalog: QuickJumpItem[],
  recentIds: string[]
): QuickJumpItem[] {
  if (recentIds.length === 0 || catalog.length === 0) return [];
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const result: QuickJumpItem[] = [];
  for (const id of recentIds) {
    const item = byId.get(id);
    if (item) result.push(item);
  }
  return result;
}

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/\s+/g, ' ');
}

export function filterQuickJumpItems(items: QuickJumpItem[], query: string): QuickJumpItem[] {
  const norm = normalizeArabic(query);
  if (!norm) return items;
  const tokens = norm.split(' ').filter(Boolean);

  const scored: { item: QuickJumpItem; score: number }[] = [];
  for (const item of items) {
    const labelNorm = normalizeArabic(item.label);
    const descNorm = normalizeArabic(item.description);
    const kwNorm = item.keywords.map(normalizeArabic);
    const haystack = `${labelNorm} ${kwNorm.join(' ')} ${descNorm}`;

    let score = 0;
    if (labelNorm === norm) score = 100;
    else if (labelNorm.startsWith(norm)) score = 80;
    else if (labelNorm.includes(norm)) score = 60;
    else if (kwNorm.some((k) => k === norm)) score = 70;
    else if (kwNorm.some((k) => k.includes(norm))) score = 45;
    else if (descNorm.includes(norm)) score = 25;
    else if (tokens.length > 1 && tokens.every((tok) => haystack.includes(tok))) {
      // Multi-word Arabic match (e.g. "حصاد فصل" or "فحص شهادة")
      const labelHits = tokens.filter((tok) => labelNorm.includes(tok)).length;
      const kwHits = tokens.filter((tok) => kwNorm.some((k) => k.includes(tok))).length;
      score = 20 + labelHits * 15 + kwHits * 8;
    }

    if (score > 0) scored.push({ item, score });
  }

  return scored.sort((a, b) => b.score - a.score).map((entry) => entry.item);
}
