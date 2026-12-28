/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: TimelineStepState، JourneyTimelineStep، ProfileChangeSnapshot، ProfileChangeDiffItem، LOST_CARD_REASON_PRESETS
 */
import type {
  LostCardRequest,
  MembershipStatus,
  ProfileChangeRequest,
} from '../../types/itsu';

export type TimelineStepState = 'done' | 'current' | 'attention' | 'upcoming';

export interface JourneyTimelineStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  state: TimelineStepState;
}

export interface ProfileChangeSnapshot {
  fullName: string;
  studentId: string;
  department: string;
  semester: string;
  phone?: string;
}

export interface ProfileChangeDiffItem {
  field: keyof ProfileChangeSnapshot;
  label: string;
  before: string;
  after: string;
}

export const LOST_CARD_REASON_PRESETS: readonly string[] = [
  'فقدان البطاقة داخل الحرم الجامعي',
  'تلف البطاقة البلاستيكية أو بهتان بياناتها',
  'تجديد البطاقة لتحديث الصورة الشخصية',
] as const;

export const PROFILE_CHANGE_REASON_PRESETS: readonly string[] = [
  'الانتقال إلى فصل دراسي جديد',
  'تصحيح بيانات الاسم أو رقم القيد',
  'تغيير القسم العلمي',
  'تحديث رقم الهاتف للتواصل',
] as const;

export function buildMembershipTimeline(
  status: MembershipStatus,
  options?: {
    rejectionReason?: string;
    hasPhoto?: boolean;
    cardDelivered?: boolean;
  }
): JourneyTimelineStep[] {
  const cleanReason = options?.rejectionReason?.trim();
  const hasPhoto = Boolean(options?.hasPhoto);
  const cardDelivered = Boolean(options?.cardDelivered);

  if (status === 'pending') {
    return [
      {
        id: 'submitted',
        stepNumber: 1,
        title: 'إرسال الطلب',
        description: 'تم استلام استمارتك وحفظ بياناتك بنجاح.',
        state: 'done',
      },
      {
        id: 'review',
        stepNumber: 2,
        title: 'مراجعة لجنة العضوية',
        description: 'تُدقّق الآن بيانات القيد الجامعي والقسم العلمي.',
        state: 'current',
      },
      {
        id: 'decision',
        stepNumber: 3,
        title: 'اعتماد أو ملاحظات',
        description: 'ستظهر نتيجة الاعتماد أو أي ملاحظات للتعديل هنا.',
        state: 'upcoming',
      },
      {
        id: 'card_handover',
        stepNumber: 4,
        title: 'الصورة وتسليم البطاقة',
        description: 'رفع الصورة الشخصية وإصدار البطاقة الرقمية والبلاستيكية.',
        state: 'upcoming',
      },
    ];
  }

  if (status === 'rejected') {
    return [
      {
        id: 'submitted',
        stepNumber: 1,
        title: 'إرسال الطلب',
        description: 'تم تسجيل بيانات استمارتك السابقة.',
        state: 'done',
      },
      {
        id: 'review',
        stepNumber: 2,
        title: 'مراجعة لجنة العضوية',
        description: 'اكتملت مراجعة بيانات القيد والمعلومات المدخلة.',
        state: 'done',
      },
      {
        id: 'decision',
        stepNumber: 3,
        title: 'ملاحظات تحتاج تعديلاً',
        description: cleanReason || 'يرجى مراجعة بياناتك وتصحيحها ثم إعادة التقديم.',
        state: 'attention',
      },
      {
        id: 'card_handover',
        stepNumber: 4,
        title: 'الصورة وتسليم البطاقة',
        description: 'يُفتح هذا المسار تلقائياً فور اعتماد الطلب بعد التعديل.',
        state: 'upcoming',
      },
    ];
  }

  if (status === 'suspended') {
    return [
      {
        id: 'submitted',
        stepNumber: 1,
        title: 'إرسال الطلب',
        description: 'الطلب مسجل في أرشيف العضوية.',
        state: 'done',
      },
      {
        id: 'review',
        stepNumber: 2,
        title: 'مراجعة لجنة العضوية',
        description: 'العضوية سبق اعتمادها وهي قيد المتابعة الإدارية.',
        state: 'done',
      },
      {
        id: 'decision',
        stepNumber: 3,
        title: 'إيقاف مؤقت للعضوية',
        description: cleanReason || 'أوقفت البطاقة مؤقتاً؛ تواصل عبر بوابة الدعم والشكاوى.',
        state: 'attention',
      },
      {
        id: 'card_handover',
        stepNumber: 4,
        title: 'إعادة التفعيل والتسليم',
        description: 'يتوقف التحقق الفوري إلى حين إعادة التفعيل من الإدارة.',
        state: 'upcoming',
      },
    ];
  }

  return [
    {
      id: 'submitted',
      stepNumber: 1,
      title: 'إرسال الطلب',
      description: 'تم تسجيل الاستمارة والتحقق من البريد.',
      state: 'done',
    },
    {
      id: 'review',
      stepNumber: 2,
      title: 'مراجعة لجنة العضوية',
      description: 'تم التحقق من بيانات القيد والقسم العلمي.',
      state: 'done',
    },
    {
      id: 'decision',
      stepNumber: 3,
      title: 'اعتماد العضوية',
      description: 'عضويتك فعالة وصدر رقم البطاقة الرسمي.',
      state: 'done',
    },
    {
      id: 'card_handover',
      stepNumber: 4,
      title: 'الصورة وتسليم البطاقة',
      description: cardDelivered
        ? 'تم اعتماد الصورة وتسليم البطاقة البلاستيكية يداً بيد.'
        : hasPhoto
          ? 'الصورة معتمدة؛ البطاقة جاهزة للطباعة والتسليم يداً بيد.'
          : 'ارفع صورتك الشخصية الطولية لإصدار البطاقة البلاستيكية.',
      state: cardDelivered ? 'done' : 'current',
    },
  ];
}

export function buildLostCardTimeline(
  status: LostCardRequest['status']
): JourneyTimelineStep[] {
  if (status === 'rejected') {
    return [
      { id: 'sent', stepNumber: 1, title: 'إرسال الطلب', description: 'استُلم الطلب', state: 'done' },
      { id: 'review', stepNumber: 2, title: 'مراجعة الإدارة', description: 'مرفوض بملاحظة', state: 'attention' },
      { id: 'issued', stepNumber: 3, title: 'إصدار رقم جديد', description: 'لم يُنفذ', state: 'upcoming' },
      { id: 'delivered', stepNumber: 4, title: 'التسليم يداً بيد', description: 'غير متاح', state: 'upcoming' },
    ];
  }
  return [
    {
      id: 'sent',
      stepNumber: 1,
      title: 'إرسال الطلب',
      description: 'مسجل بنجاح',
      state: 'done',
    },
    {
      id: 'review',
      stepNumber: 2,
      title: 'مراجعة الإدارة',
      description: status === 'pending' ? 'قيد التدقيق' : 'تمت الموافقة',
      state: status === 'pending' ? 'current' : 'done',
    },
    {
      id: 'issued',
      stepNumber: 3,
      title: 'إصدار رقم جديد',
      description:
        status === 'pending'
          ? 'بانتظار الاعتماد'
          : 'أُلغي السابق وصدر الجديد',
      state:
        status === 'pending'
          ? 'upcoming'
          : status === 'issued'
            ? 'current'
            : 'done',
    },
    {
      id: 'delivered',
      stepNumber: 4,
      title: 'التسليم يداً بيد',
      description: status === 'delivered' ? 'تم التسليم' : 'بانتظار الاستلام',
      state: status === 'delivered' ? 'done' : status === 'issued' ? 'upcoming' : 'upcoming',
    },
  ];
}

export function buildProfileChangeTimeline(
  status: ProfileChangeRequest['status']
): JourneyTimelineStep[] {
  if (status === 'rejected') {
    return [
      { id: 'sent', stepNumber: 1, title: 'إرسال الطلب', description: 'مسجل', state: 'done' },
      { id: 'review', stepNumber: 2, title: 'مراجعة المخوّل', description: 'مرفوض', state: 'attention' },
      { id: 'applied', stepNumber: 3, title: 'تحديث السجل', description: 'لم يُعدّل', state: 'upcoming' },
    ];
  }
  return [
    {
      id: 'sent',
      stepNumber: 1,
      title: 'إرسال الطلب',
      description: 'مسجل',
      state: 'done',
    },
    {
      id: 'review',
      stepNumber: 2,
      title: 'مراجعة المخوّل',
      description: status === 'pending' ? 'قيد المراجعة' : 'تمت الموافقة',
      state: status === 'pending' ? 'current' : 'done',
    },
    {
      id: 'applied',
      stepNumber: 3,
      title: 'تحديث السجل',
      description: status === 'approved' ? 'تم التحديث' : 'بانتظار الاعتماد',
      state: status === 'approved' ? 'done' : 'upcoming',
    },
  ];
}

export function summarizeProfileChanges(
  current: ProfileChangeSnapshot,
  proposed: ProfileChangeSnapshot
): ProfileChangeDiffItem[] {
  const fields: { key: keyof ProfileChangeSnapshot; label: string }[] = [
    { key: 'fullName', label: 'الاسم الكامل' },
    { key: 'studentId', label: 'رقم القيد' },
    { key: 'department', label: 'القسم العلمي' },
    { key: 'semester', label: 'الفصل الدراسي' },
    { key: 'phone', label: 'رقم الهاتف' },
  ];

  const diffs: ProfileChangeDiffItem[] = [];
  for (const field of fields) {
    const before = (current[field.key] ?? '').trim();
    const after = (proposed[field.key] ?? '').trim();
    if (before !== after) {
      diffs.push({
        field: field.key,
        label: field.label,
        before: before || 'غير مسجل',
        after: after || 'غير مسجل',
      });
    }
  }
  return diffs;
}
