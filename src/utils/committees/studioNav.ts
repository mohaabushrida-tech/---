/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: PublicCommitteeOverview، StudioSubToolItem، PUBLIC_COMMITTEES_OVERVIEW، STUDIO_SUBTOOLS، getVisibleStudioSubTools
 */
import type { StudioId, UserRole } from '../../types/itsu';
import { canAccessStudio, STUDIO_REGISTRY, type StudioMeta } from './studioCore';

export interface PublicCommitteeOverview {
  id: StudioId;
  title: string;
  roleLabel: string;
  summary: string;
  studentValue: string;
}

export interface StudioSubToolItem {
  id: string;
  label: string;
  advancedOnly?: boolean;
}

/**
 * Student-facing directory descriptions for the public home showcase.
 * Zero internal studio jargon, zero locked-door prompts.
 */
export const PUBLIC_COMMITTEES_OVERVIEW: PublicCommitteeOverview[] = [
  {
    id: 'technical',
    title: 'اللجنة التقنية',
    roleLabel: 'التطوير والابتكار',
    summary: 'بناء الحلول والأنظمة الرقمية للكلية، وتنظيم الهاكاثونات والورش البرمجية، ودعم المعامل التقنية.',
    studentValue: 'مشاريع، ورش عملية، ودعم تقني للطلبة',
  },
  {
    id: 'academic',
    title: 'اللجنة العلمية والأكاديمية',
    roleLabel: 'الدعم الدراسي',
    summary: 'توفير الملخصات والمقررات والامتحانات السابقة، وتنسيق جلسات المراجعة والإرشاد الأكاديمي للتخصصات.',
    studentValue: 'مقررات، امتحانات سابقة، وجلسات مراجعة',
  },
  {
    id: 'activities',
    title: 'لجنة الأنشطة والفعاليات',
    roleLabel: 'التنظيم والأنشطة',
    summary: 'تخطيط وإدارة الفعاليات الطلابية والملتقيات والمسابقات، وتنسيق القاعات وفرق التنظيم الميدانية.',
    studentValue: 'فعاليات، بطولات، وفرص تطوع وتنظيم',
  },
  {
    id: 'pr',
    title: 'لجنة العلاقات العامة',
    roleLabel: 'الشراكات والتواصل',
    summary: 'بناء جسور التواصل مع الشركات والجهات الداعمة والمؤسسات الأكاديمية، وتنسيق الضيوف والمتحدثين.',
    studentValue: 'شراكات، رعايات، واستضافة خبراء ومتحدثين',
  },
  {
    id: 'media',
    title: 'لجنة الإعلام والهوية',
    roleLabel: 'التوثيق والتصميم',
    summary: 'توثيق أخبار وأنشطة الاتحاد، وتصميم الهوية البصرية والإعلانات والشهادات، وإدارة المعرض الإعلامي.',
    studentValue: 'تغطيات مصوّرة، أخبار، وتصاميم رسمية',
  },
  {
    id: 'presidency',
    title: 'رئاسة الاتحاد والمكتب التنفيذي',
    roleLabel: 'القيادة والتنسيق',
    summary: 'الإشراف العام على عمل اللجان ومتابعة تنفيذ الخطة الفصلية وتمثيل طلبة الكلية أمام الجهات الرسمية.',
    studentValue: 'متابعة القرارات، الشفافية، وصوت الطلبة',
  },
];

/**
 * Real, high-value sub-tools for each committee shown under the expandable arrow.
 * Official documents and minutes live exclusively in "القوالب الإدارية".
 */
export const STUDIO_SUBTOOLS: Record<Exclude<StudioId, 'media'>, StudioSubToolItem[]> = {
  technical: [
    { id: 'projects', label: 'مشاريع الاتحاد' },
    { id: 'labs', label: 'المعامل والأجهزة' },
    { id: 'qr_studio', label: 'مولّد QR' },
    { id: 'inbox', label: 'طلبات الدعم' },
  ],
  academic: [
    { id: 'courses', label: 'بنك المقررات' },
    { id: 'past_exams', label: 'الامتحانات السابقة' },
    { id: 'sessions', label: 'جلسات المراجعة' },
    { id: 'review_queue', label: 'اعتماد المحتوى', advancedOnly: true },
  ],
  activities: [
    { id: 'halls', label: 'حجز القاعات' },
    { id: 'budget', label: 'الميزانية' },
    { id: 'shifts', label: 'المناوبات' },
    { id: 'badges', label: 'بطاقات المنظمين' },
  ],
  pr: [
    { id: 'partners', label: 'الشركاء والرعاة' },
    { id: 'speakers', label: 'المتحدثون والضيوف' },
    { id: 'agreements', label: 'الاتفاقيات', advancedOnly: true },
    { id: 'inbox', label: 'طلبات اللجان' },
  ],
  presidency: [],
};

export function getVisibleStudioSubTools(params: {
  studioId: Exclude<StudioId, 'media'>;
  isAdvanced: boolean;
  memberUid?: string | null;
  memberToolAccess?: Record<string, string[]>;
}): StudioSubToolItem[] {
  const list = STUDIO_SUBTOOLS[params.studioId] ?? [];
  const roleFiltered = list.filter((item) => !item.advancedOnly || params.isAdvanced);

  // Leaders always see all permitted tools of their committee.
  // Regular members default to CLOSED until the committee head explicitly enables tools for them.
  if (params.isAdvanced) {
    return roleFiltered;
  }
  if (!params.memberUid || !params.memberToolAccess) {
    return roleFiltered;
  }
  const allowedIds = params.memberToolAccess[params.memberUid];
  if (!Array.isArray(allowedIds)) {
    return [];
  }
  return roleFiltered.filter((item) => allowedIds.includes(item.id));
}

/**
 * Returns ONLY the committee workspaces the signed-in approved member can actually open.
 * Non-executives never see locked rooms for other committees.
 */
export function filterVisibleOverviewStudios(params: {
  isSignedIn: boolean;
  isApprovedMember: boolean;
  role: UserRole;
  userCommitteeId?: string;
  hasMediaPermission?: boolean;
}): StudioMeta[] {
  if (!params.isSignedIn || !params.isApprovedMember) {
    return [];
  }
  return STUDIO_REGISTRY.filter((studio) => {
    if (studio.id === 'presidency') return false;
    return canAccessStudio({
      studioId: studio.id,
      role: params.role,
      userCommitteeId: params.userCommitteeId,
      hasMediaPermission: params.hasMediaPermission,
    });
  });
}

export function getCommitteeFriendlyLabel(studioId: StudioId): string {
  switch (studioId) {
    case 'technical':
      return 'أدوات اللجنة التقنية';
    case 'academic':
      return 'أدوات اللجنة العلمية';
    case 'activities':
      return 'أدوات الأنشطة والفعاليات';
    case 'pr':
      return 'أدوات العلاقات العامة';
    case 'media':
      return 'أدوات الإعلام والهوية';
    case 'presidency':
      return 'متابعة الرئاسة';
  }
}
