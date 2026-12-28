/**
 * المنطق المساعد · الإشعارات والتواصل والدعم
 * أبرز الصادرات: FACULTY_INQUIRY_LIMITS، FACULTY_CATEGORY_META، FACULTY_TRACK_CATEGORIES، FACULTY_STATUS_META، FacultyInquiryReviewerScope
 */
import type {
  FacultyInquiry,
  FacultyInquiryCategory,
  FacultyInquiryStatus,
  FacultyInquiryTrack,
  UserRole,
} from '../../types/itsu';
import type { JourneyTimelineStep } from '../management/membershipJourney';
import { hasMinRole } from '../rbac/rbacDefinitions';

export const FACULTY_INQUIRY_LIMITS = {
  subjectMin: 3,
  subjectMax: 140,
  detailsMin: 10,
  detailsMax: 2000,
  requesterNameMin: 2,
  requesterNameMax: 100,
  departmentMax: 100,
  emailMax: 120,
  phoneMax: 40,
  preferredDateMax: 40,
  locationNoteMax: 160,
  responseNoteMax: 800,
} as const;

export const FACULTY_CATEGORY_META: Record<
  FacultyInquiryCategory,
  {
    track: FacultyInquiryTrack;
    label: string;
    shortLabel: string;
    description: string;
    routedUnit: string;
  }
> = {
  academic_announcement: {
    track: 'faculty',
    label: 'نشر إعلان أكاديمي للطلبة',
    shortLabel: 'إعلان أكاديمي',
    description: 'تعميم موعد محاضرة تعويضية، تغيير قاعة، امتحان، أو إرشادات مقرر عبر قنوات الاتحاد.',
    routedUnit: 'اللجنة العلمية والرئاسة',
  },
  event_coordination: {
    track: 'faculty',
    label: 'تنسيق ندوة أو ورشة أو قاعة',
    shortLabel: 'تنسيق فعالية/قاعة',
    description: 'طلب دعم تنظيمي أو تسجيل حضور أو تجهيز إعلامي لندوة علمية أو نشاط مشترك.',
    routedUnit: 'لجنة الأنشطة والرئاسة',
  },
  resource_review: {
    track: 'faculty',
    label: 'مراجعة أو اعتماد مصدر أكاديمي',
    shortLabel: 'مراجعة مصدر',
    description: 'تزويد بنك المقررات بمرجع رسمي أو طلب تصحيح أو مراجعة محتوى منشور.',
    routedUnit: 'اللجنة العلمية والرئاسة',
  },
  general_inquiry: {
    track: 'general',
    label: 'استفسار عام أو تواصل رسمي',
    shortLabel: 'استفسار عام',
    description: 'الاستفسارات العامة حول خدمات الاتحاد، الشراكات الأولية، أو آليات المشاركة.',
    routedUnit: 'المكتب التنفيذي والرئاسة',
  },
};

export const FACULTY_TRACK_CATEGORIES: Record<FacultyInquiryTrack, FacultyInquiryCategory[]> = {
  faculty: ['academic_announcement', 'event_coordination', 'resource_review'],
  general: ['general_inquiry'],
};

export const FACULTY_STATUS_META: Record<
  FacultyInquiryStatus,
  { label: string; colorClass: string }
> = {
  new: {
    label: 'جديد',
    colorClass: 'text-[#B45309] dark:text-[#FBBF24]',
  },
  in_review: {
    label: 'قيد المراجعة',
    colorClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  answered: {
    label: 'تم الرد والاعتماد',
    colorClass: 'text-[#047857] dark:text-[#34D399]',
  },
  archived: {
    label: 'مؤرشف',
    colorClass: 'text-[#475569] dark:text-[#94A3B8]',
  },
};

export type FacultyInquiryReviewerScope = 'all' | 'academic' | 'activities' | 'none';

export function resolveFacultyInquiryScope(
  role: UserRole,
  committeeId?: string | null
): FacultyInquiryReviewerScope {
  if (role === 'super_admin' || hasMinRole(role, 'executive')) {
    return 'all';
  }
  if (!hasMinRole(role, 'committee_deputy')) {
    return 'none';
  }
  const normalized = (committeeId ?? '').trim().toLowerCase();
  if (!normalized) return 'none';
  if (normalized === 'academic') return 'academic';
  if (normalized === 'activities') return 'activities';
  return 'none';
}

export function canReviewFacultyInquiryCategory(params: {
  role: UserRole;
  committeeId?: string | null;
  category: FacultyInquiryCategory;
}): boolean {
  const scope = resolveFacultyInquiryScope(params.role, params.committeeId);
  if (scope === 'all') return true;
  if (scope === 'academic') {
    return params.category === 'academic_announcement' || params.category === 'resource_review';
  }
  if (scope === 'activities') {
    return params.category === 'event_coordination';
  }
  return false;
}

export function getFacultyInquiryCategoriesForScope(
  scope: FacultyInquiryReviewerScope
): FacultyInquiryCategory[] {
  if (scope === 'all') {
    return ['academic_announcement', 'event_coordination', 'resource_review', 'general_inquiry'];
  }
  if (scope === 'academic') {
    return ['academic_announcement', 'resource_review'];
  }
  if (scope === 'activities') {
    return ['event_coordination'];
  }
  return [];
}

export function validateFacultyInquiryDraft(input: {
  track: FacultyInquiryTrack;
  category: FacultyInquiryCategory;
  subject: string;
  details: string;
  requesterName: string;
  department?: string;
  requesterEmail?: string;
  requesterPhone?: string;
  preferredDate?: string;
  locationNote?: string;
}): string | null {
  if (!FACULTY_TRACK_CATEGORIES[input.track].includes(input.category)) {
    return 'نوع الطلب لا يطابق المسار المختار.';
  }
  const nameLen = input.requesterName.trim().length;
  if (nameLen < FACULTY_INQUIRY_LIMITS.requesterNameMin || nameLen > FACULTY_INQUIRY_LIMITS.requesterNameMax) {
    return 'يرجى كتابة الاسم الكامل (بين حرفين و100 حرف).';
  }
  const subjectLen = input.subject.trim().length;
  if (subjectLen < FACULTY_INQUIRY_LIMITS.subjectMin || subjectLen > FACULTY_INQUIRY_LIMITS.subjectMax) {
    return 'عنوان الطلب أو الاستفسار يجب أن يكون بين 3 و140 حرفاً.';
  }
  const detailsLen = input.details.trim().length;
  if (detailsLen < FACULTY_INQUIRY_LIMITS.detailsMin || detailsLen > FACULTY_INQUIRY_LIMITS.detailsMax) {
    return 'يرجى توضيح التفاصيل بوضوح (بين 10 و2000 حرف).';
  }
  if ((input.department ?? '').trim().length > FACULTY_INQUIRY_LIMITS.departmentMax) {
    return 'اسم القسم العلمي يجب ألا يتجاوز 100 حرف.';
  }
  const email = (input.requesterEmail ?? '').trim();
  if (email.length > FACULTY_INQUIRY_LIMITS.emailMax) {
    return 'البريد الإلكتروني يجب ألا يتجاوز 120 حرفاً.';
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'يرجى إدخال بريد إلكتروني صحيح أو ترك الحقل فارغاً.';
  }
  if ((input.requesterPhone ?? '').trim().length > FACULTY_INQUIRY_LIMITS.phoneMax) {
    return 'رقم الهاتف يجب ألا يتجاوز 40 حرفاً.';
  }
  if ((input.preferredDate ?? '').trim().length > FACULTY_INQUIRY_LIMITS.preferredDateMax) {
    return 'التاريخ المقترح يجب ألا يتجاوز 40 حرفاً.';
  }
  if ((input.locationNote ?? '').trim().length > FACULTY_INQUIRY_LIMITS.locationNoteMax) {
    return 'بيانات القاعة أو المكان يجب ألا تتجاوز 160 حرفاً.';
  }
  return null;
}

export function buildFacultyInquiryTimeline(
  status: FacultyInquiryStatus,
  hasResponseNote = false
): JourneyTimelineStep[] {
  if (status === 'new') {
    return [
      {
        id: 'submitted',
        stepNumber: 1,
        title: 'استلام الطلب',
        description: 'سُجّل طلبك برقم مرجعي مستقل وأُحيل للوحدة المختصة.',
        state: 'done',
      },
      {
        id: 'review',
        stepNumber: 2,
        title: 'قيد المراجعة والتنسيق',
        description: 'بانتظار مراجعة المشرف المختص وتحديد الرد أو الإجراء.',
        state: 'current',
      },
      {
        id: 'answered',
        stepNumber: 3,
        title: 'الرد الرسمي',
        description: 'سيظهر الرد الرسمي للاتحاد هنا فور اعتماده.',
        state: 'upcoming',
      },
    ];
  }

  if (status === 'in_review') {
    return [
      {
        id: 'submitted',
        stepNumber: 1,
        title: 'استلام الطلب',
        description: 'تم استلام الطلب وحفظه في سجل التنسيق الرسمي.',
        state: 'done',
      },
      {
        id: 'review',
        stepNumber: 2,
        title: 'قيد المراجعة والتنسيق',
        description: 'تجري متابعة الطلب حالياً مع اللجنة المختصة.',
        state: 'current',
      },
      {
        id: 'answered',
        stepNumber: 3,
        title: 'الرد الرسمي',
        description: 'سيُرفق الرد النهائي هنا عند إتمام التنسيق.',
        state: 'upcoming',
      },
    ];
  }

  return [
    {
      id: 'submitted',
      stepNumber: 1,
      title: 'استلام الطلب',
      description: 'تم تسجيل الطلب رسمياً.',
      state: 'done',
    },
    {
      id: 'review',
      stepNumber: 2,
      title: 'المراجعة والتنسيق',
      description: 'اكتملت دراسة الطلب من الجهة المختصة.',
      state: 'done',
    },
    {
      id: 'answered',
      stepNumber: 3,
      title: status === 'archived' ? 'مؤرشف بعد المعالجة' : 'تم الرد والاعتماد',
      description: hasResponseNote
        ? 'تم اعتماد الرد الرسمي وإرفاقه أدناه.'
        : 'أُغلقت المعالجة الرسمية لهذا الطلب.',
      state: 'done',
    },
  ];
}

export function summarizeFacultyInquiryQueue(items: readonly FacultyInquiry[]) {
  let newCount = 0;
  let inReviewCount = 0;
  let answeredCount = 0;
  let facultyCount = 0;
  let generalCount = 0;

  for (const item of items) {
    if (item.status === 'new') newCount += 1;
    else if (item.status === 'in_review') inReviewCount += 1;
    else if (item.status === 'answered') answeredCount += 1;
    if (item.status !== 'archived') {
      if (item.track === 'faculty') facultyCount += 1;
      else generalCount += 1;
    }
  }

  return {
    newCount,
    inReviewCount,
    answeredCount,
    facultyCount,
    generalCount,
    pendingActionCount: newCount + inReviewCount,
  };
}

export function formatFacultyInquiryReceiptText(receipt: {
  id: string;
  receiptCode: string;
  track: FacultyInquiryTrack;
  category: FacultyInquiryCategory;
  subject: string;
  createdAt?: string;
}): string {
  const catMeta = FACULTY_CATEGORY_META[receipt.category];
  const lines = [
    'إيصال استلام طلب / استفسار — بوابة هيئة التدريس والاستفسارات العامة (ITSU)',
    '----------------------------------------------------------------',
    `رقم المرجع: ${receipt.id}`,
    `رمز المتابعة (8 خانات): ${receipt.receiptCode}`,
    `المسار: ${receipt.track === 'faculty' ? 'هيئة التدريس' : 'استفسار عام'}`,
    `نوع الطلب: ${catMeta.label}`,
    `الجهة المختصة: ${catMeta.routedUnit}`,
    `الموضوع: ${receipt.subject}`,
  ];
  if (receipt.createdAt) {
    lines.push(`تاريخ التسجيل: ${receipt.createdAt}`);
  }
  lines.push('----------------------------------------------------------------');
  lines.push('احتفظ برقم المرجع ورمز المتابعة معاً للاطلاع على الرد الرسمي لاحقاً.');
  return lines.join('\n');
}
