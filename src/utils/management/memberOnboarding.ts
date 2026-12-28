/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: StorageLike، MemberOnboardingStep، MEMBER_ONBOARDING_STEPS، getOnboardingStorageKey، hasCompletedMemberOnboarding
 */
import type { CouncilTask, NavSection, StudioId } from '../../types/itsu';
import type { CommitteeHandoverSummary } from '../committees/committeeTools';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface MemberOnboardingStep {
  id: 'tasks' | 'committee' | 'card_resources';
  stepNumber: number;
  title: string;
  summary: string;
  tip: string;
  targetSection: NavSection;
  actionLabel: string;
  secondarySection?: NavSection;
  secondaryLabel?: string;
}

export const MEMBER_ONBOARDING_STEPS: MemberOnboardingStep[] = [
  {
    id: 'tasks',
    stepNumber: 1,
    title: 'مهامك اليومية',
    summary: 'تابع التكليفات الموجهة إليك، واقبل المهام الجديدة، وأرسل إنجازك للاعتماد بسهولة من مكان واحد.',
    tip: 'تظهر المهام التي تنتظر إجراءك مباشرة في شريط ملخص اليوم عند دخولك للبوابة.',
    targetSection: 'tasks',
    actionLabel: 'فتح لوحة المهام',
  },
  {
    id: 'committee',
    stepNumber: 2,
    title: 'لجنتك وفريقك',
    summary: 'ادخل غرفة لجنتك لمتابعة توجيهات القيادة، وقائمة الأعضاء، وفتح استوديو الأدوات المتخصصة المفعّلة لك.',
    tip: 'يمكنك أيضاً استخراج سجل التطوع والخبرة أو ورقة تسليم اللجنة للطباعة بصيغة A4 في أي وقت.',
    targetSection: 'committee_hub',
    actionLabel: 'فتح فريق لجنتي',
  },
  {
    id: 'card_resources',
    stepNumber: 3,
    title: 'بطاقتك الرقمية ومصادرك',
    summary: 'احتفظ ببطاقة عضويتك الرسمية وتحقق منها عند الحاجة، وارجع إلى مكتبة المقررات والملخصات الأكاديمية.',
    tip: 'تستطيع تخطي هذه الجولة الآن أو إعادة فتحها لاحقاً من زر «جولة تعريفية».',
    targetSection: 'membership',
    actionLabel: 'عرض بطاقتي الرقمية',
    secondarySection: 'resources',
    secondaryLabel: 'تصفح المصادر الأكاديمية',
  },
];

export function getOnboardingStorageKey(uid: string): string {
  return `itsu_member_onboarding_done_${uid.trim()}`;
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function hasCompletedMemberOnboarding(
  uid: string | null | undefined,
  storage?: StorageLike | null
): boolean {
  const cleanUid = (uid ?? '').trim();
  if (!cleanUid) return true;
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    return target.getItem(getOnboardingStorageKey(cleanUid)) === '1';
  } catch {
    return false;
  }
}

export function markMemberOnboardingDone(
  uid: string | null | undefined,
  storage?: StorageLike | null
): void {
  const cleanUid = (uid ?? '').trim();
  if (!cleanUid) return;
  const target = resolveStorage(storage);
  if (!target) return;
  try {
    target.setItem(getOnboardingStorageKey(cleanUid), '1');
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function resetMemberOnboarding(
  uid: string | null | undefined,
  storage?: StorageLike | null
): void {
  const cleanUid = (uid ?? '').trim();
  if (!cleanUid) return;
  const target = resolveStorage(storage);
  if (!target) return;
  try {
    target.removeItem(getOnboardingStorageKey(cleanUid));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function shouldShowMemberOnboarding(params: {
  isSignedIn: boolean;
  isApprovedMember: boolean;
  uid?: string | null;
  dismissed?: boolean;
  storage?: StorageLike | null;
}): boolean {
  if (!params.isSignedIn || !params.isApprovedMember || params.dismissed) {
    return false;
  }
  const cleanUid = (params.uid ?? '').trim();
  if (!cleanUid) return false;
  return !hasCompletedMemberOnboarding(cleanUid, params.storage);
}

export const STUDIO_SUBTOOL_DESCRIPTIONS: Record<
  Exclude<StudioId, 'media'>,
  Record<string, string>
> = {
  technical: {
    projects: 'توثيق مشاريع الاتحاد البرمجية وحالتها وروابطها الرسمية.',
    labs: 'متابعة جاهزية المعامل والأجهزة وحجوزات الاستخدام.',
    qr_studio: 'إنشاء رموز QR سريعة للفعاليات والاستمارات والروابط.',
    inbox: 'استقبال ومراجعة طلبات الدعم التقني من اللجان والأقسام.',
  },
  academic: {
    courses: 'إدارة بنك المقررات والملخصات الدراسية المعتمدة للطلبة.',
    past_exams: 'تنظيم وأرشفة نماذج الامتحانات السابقة حسب التخصص والفصل.',
    sessions: 'جدولة جلسات المراجعة واللقاءات العلمية قبل الاختبارات.',
    review_queue: 'مراجعة واعتماد المصادر المقترحة قبل نشرها في البوابة.',
  },
  activities: {
    halls: 'تنسيق مواعيد حجز القاعات والمسارح لتفادي التعارض.',
    budget: 'تسجيل بنود الميزانية والمصروفات المتوقعة لكل فعالية.',
    shifts: 'توزيع مناوبات التنظيم الميداني على المتطوعين والأعضاء.',
    badges: 'تجهيز بطاقات المنظمين والمشاركين للطباعة السريعة.',
  },
  pr: {
    partners: 'متابعة قائمة الشركاء والجهات الداعمة وحالة التواصل معها.',
    speakers: 'تنظيم بيانات المتحدثين والضيوف ومواعيد مشاركتهم.',
    agreements: 'حفظ ومراجعة مسودات الاتفاقيات ومذكرات التفاهم الرسمية.',
    inbox: 'استقبال طلبات التنسيق والتواصل الواردة من باقي اللجان.',
  },
  presidency: {},
};

export function getStudioSubToolDescription(
  studioId: Exclude<StudioId, 'media'>,
  toolId: string
): string {
  return (
    STUDIO_SUBTOOL_DESCRIPTIONS[studioId]?.[toolId] ??
    'أداة متخصصة داخل مساحة عمل اللجنة.'
  );
}

export const COMMITTEE_HUB_TOOL_GUIDES = [
  {
    id: 'studio',
    title: 'استوديو اللجنة',
    description: 'الأدوات التخصصية اليومية والطباعة والملفات الخاصة بلجنتك.',
  },
  {
    id: 'volunteer_record',
    title: 'سجل التطوع والخبرة',
    description: 'إفادة رسمية جاهزة للطباعة تلخّص مهامك المعتمدة وساعاتك التقديرية.',
  },
  {
    id: 'handover',
    title: 'ورقة التسليم والاستلام',
    description: 'تقرير A4 يوثّق المهام المفتوحة والأنشطة والروابط عند تسلّم اللجنة.',
  },
] as const;

export interface HandoverChecklistItem {
  id: 'open_tasks' | 'activities' | 'resources';
  label: string;
  count: number;
  note: string;
  ready: boolean;
}

export function buildHandoverChecklist(
  summary: Pick<
    CommitteeHandoverSummary,
    'openTasks' | 'upcomingEvents' | 'activeInitiatives' | 'resources'
  >
): HandoverChecklistItem[] {
  const openTasksCount = summary.openTasks.length;
  const activitiesCount = summary.upcomingEvents.length + summary.activeInitiatives.length;
  const resourcesCount = summary.resources.length;

  return [
    {
      id: 'open_tasks',
      label: 'المهام المفتوحة',
      count: openTasksCount,
      note:
        openTasksCount === 0
          ? 'لا توجد مهام عالقة قبل التسليم.'
          : 'مراجعة المسؤول عن كل مهمة وموعد التسليم المتبقي.',
      ready: openTasksCount === 0,
    },
    {
      id: 'activities',
      label: 'الفعاليات والمبادرات الجارية',
      count: activitiesCount,
      note:
        activitiesCount === 0
          ? 'لا توجد أنشطة جارية قيد التنظيم.'
          : 'تسليم تفاصيل المواعيد وخطط التنظيم للقيادة القادمة.',
      ready: activitiesCount === 0,
    },
    {
      id: 'resources',
      label: 'المصادر والروابط',
      count: resourcesCount,
      note:
        resourcesCount === 0
          ? 'لا توجد روابط مسجلة حالياً ضمن مساحة اللجنة.'
          : 'التأكد من صلاحية الروابط والوصول إليها قبل التوقيع.',
      ready: resourcesCount > 0,
    },
  ];
}

export function getVolunteerTaskDateLabel(
  task: Partial<Pick<CouncilTask, 'completedAt' | 'updatedAt' | 'dueDate'>>
): string {
  const raw = task.completedAt || task.updatedAt || task.dueDate || '';
  if (!raw) return 'غير محدد';
  const normalized = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(normalized)) {
    return normalized.slice(0, 10);
  }
  return normalized;
}
