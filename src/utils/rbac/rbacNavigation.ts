/**
 * المنطق المساعد · الصلاحيات والأمان والوصول
 * أبرز الصادرات: getVisibleSections، MobileBottomNavItem، getMobileBottomNavSections، DashboardSubTab، DashboardNavGroupId
 */
import type {
  MediaStudioTab,
  MembershipStatus,
  NavSection,
  PermissionKey,
  TaskCapability,
  UserRole,
} from '../../types/itsu';
import {
  canAccessCommitteeTemplates,
  canAccessCommitteesAdmin,
  canAccessTasks,
  canApproveMembership,
  canAssignMemberCommittee,
  canBroadcastNotification,
  canPrintOfficialCards,
  canPrintOfficialDocs,
  canToggleMembershipRegistration,
  hasPermission,
  isApprovedMemberAccess,
} from './rbacCapabilities';
import { hasMinRole } from './rbacDefinitions';

export function getVisibleSections(params: {
  isSignedIn: boolean;
  role: UserRole;
  membershipStatus?: MembershipStatus | null;
  emailVerified?: boolean;
  grantedPermissions?: PermissionKey[];
  canEmergencyAppointPresident?: boolean;
  hasCommittee?: boolean;
  committeeId?: string;
  hasAssignedTasks?: boolean;
  activeTaskCapabilities?: TaskCapability[];
}): NavSection[] {
  if (!isApprovedMemberAccess(params)) {
    return ['overview', 'news', 'events', 'initiatives', 'resources', 'calendar', 'guide', 'membership', 'support', 'faculty'];
  }

  const capSet = new Set<TaskCapability>(params.activeTaskCapabilities ?? []);
  const normCommittee = (params.committeeId ?? '').trim().toLowerCase();
  const isExec = params.role === 'super_admin' || hasMinRole(params.role, 'executive');

  const sections: NavSection[] = [
    'overview',
    'news',
    'membership',
    'initiatives',
    'events',
    'resources',
    'calendar',
    'guide',
    'support',
    'faculty',
  ];
  if (params.role === 'super_admin') {
    sections.push('showcase');
  }

  if (Boolean(params.hasCommittee) || hasMinRole(params.role, 'committee_deputy')) {
    sections.push('committee_hub');
  }
  if (isExec || (hasMinRole(params.role, 'council_member') && normCommittee === 'technical')) {
    sections.push('studio_tech');
  }
  if (isExec || (hasMinRole(params.role, 'council_member') && normCommittee === 'academic')) {
    sections.push('studio_academic');
  }
  if (isExec || (hasMinRole(params.role, 'council_member') && normCommittee === 'activities')) {
    sections.push('studio_activities');
  }
  if (isExec || (hasMinRole(params.role, 'council_member') && normCommittee === 'pr')) {
    sections.push('studio_pr');
  }
  if (canAccessTasks(params.role) || Boolean(params.hasAssignedTasks)) {
    sections.push('tasks');
  }
  if (canAccessCommitteesAdmin(params.role, params.grantedPermissions)) {
    sections.push('committees_admin');
  }
  const hasMediaGallery = hasPermission(params.role, params.grantedPermissions, 'media_gallery');
  const hasTemplates = hasPermission(params.role, params.grantedPermissions, 'templates');
  if (hasMediaGallery || capSet.has('media_upload')) {
    sections.push('media_admin');
  }
  if (
    params.role === 'super_admin' ||
    hasTemplates ||
    hasMediaGallery ||
    (hasMinRole(params.role, 'council_member') && normCommittee === 'media') ||
    capSet.has('media_upload') ||
    capSet.has('certificates_issue')
  ) {
    sections.push('media_studio');
  }
  if (
    canAccessCommitteeTemplates(params.role, params.grantedPermissions) ||
    canPrintOfficialDocs(params.role, params.grantedPermissions)
  ) {
    sections.push('official_templates');
  }
  if (
    params.role === 'super_admin' ||
    hasMinRole(params.role, 'executive') ||
    canBroadcastNotification(params.role) ||
    hasPermission(params.role, params.grantedPermissions, 'membership_approvals') ||
    hasPermission(params.role, params.grantedPermissions, 'print_official_cards') ||
    params.canEmergencyAppointPresident
  ) {
    sections.push('dashboard');
  }

  return sections;
}

export interface MobileBottomNavItem {
  id: NavSection;
  label: string;
}

export function getMobileBottomNavSections(
  visibleSections: NavSection[],
  isApprovedMember: boolean
): MobileBottomNavItem[] {
  const candidates: MobileBottomNavItem[] = [
    { id: 'overview', label: 'الرئيسية' },
    { id: 'news', label: 'الأخبار' },
    { id: 'events', label: 'الفعاليات' },
    { id: 'initiatives', label: 'المبادرات' },
    { id: 'membership', label: isApprovedMember ? 'بطاقتي' : 'العضوية' },
  ];

  return candidates.filter((item) => visibleSections.includes(item.id));
}

export type DashboardSubTab =
  | 'inbox'
  | 'analytics'
  | 'budget'
  | 'audit'
  | 'broadcast'
  | 'cards_print'
  | 'memberships'
  | 'rbac'
  | 'union_plan';

export type DashboardNavGroupId = 'operations' | 'reports' | 'leadership';

export const DASHBOARD_NAV_GROUPS: {
  id: DashboardNavGroupId;
  label: string;
  hint: string;
}[] = [
  {
    id: 'operations',
    label: 'العمل اليومي',
    hint: 'صندوق اليوم، العضويات، البطاقات، والتنبيهات',
  },
  {
    id: 'reports',
    label: 'المتابعة والتقارير',
    hint: 'الأداء الشهري والميزانية وسجل الرقابة',
  },
  {
    id: 'leadership',
    label: 'الإعدادات المتقدمة',
    hint: 'الأدوار والصلاحيات وخطة الاتحاد',
  },
];

export const DASHBOARD_TAB_META: Record<
  DashboardSubTab,
  { group: DashboardNavGroupId; label: string; description: string }
> = {
  inbox: {
    group: 'operations',
    label: 'يحتاج انتباهك الآن',
    description: 'صندوق موحّد يعرض الطلبات والشكاوى والبطاقات والمهام التي تنتظر إجراءك اليوم.',
  },
  memberships: {
    group: 'operations',
    label: 'العضويات وتكليف اللجان',
    description: 'قبول طلبات الانتساب وتوزيع الأعضاء على اللجان.',
  },
  cards_print: {
    group: 'operations',
    label: 'البطاقات والطباعة',
    description: 'طباعة البطاقات الرسمية، تسليمها، وفحص الدفعات وبدل الفاقد.',
  },
  broadcast: {
    group: 'operations',
    label: 'بث التنبيهات',
    description: 'إرسال إشعارات فورية موجهة للطلبة أو الأعضاء.',
  },
  analytics: {
    group: 'reports',
    label: 'مؤشرات الأداء',
    description: 'متابعة إنجاز اللجان، نسبة الحضور، وتحديث الفصل الدراسي.',
  },
  budget: {
    group: 'reports',
    label: 'الميزانية',
    description: 'توثيق الإيرادات والمصروفات التشغيلية للأنشطة.',
  },
  audit: {
    group: 'reports',
    label: 'سجل الرقابة',
    description: 'عرض سجل القرارات والعمليات الإدارية الموثقة.',
  },
  rbac: {
    group: 'leadership',
    label: 'الصلاحيات والأمان',
    description: 'توزيع الأدوار والأذونات وإعداد استمرارية الرئاسة عند الغياب.',
  },
  union_plan: {
    group: 'leadership',
    label: 'خطة الاتحاد',
    description: 'شرح هيكلية الموقع وآلية عمل المنصة مقروناً بخطة العمل التشغيلية الحية للاتحاد.',
  },
};

export const MEDIA_STUDIO_TAB_ORDER: readonly MediaStudioTab[] = [
  'gallery',
  'appearance',
  'certificates',
  'social_slides',
  'signage',
  'apparel',
  'identity_kit',
] as const;

export const MEDIA_STUDIO_TAB_META: Record<
  MediaStudioTab,
  { label: string; description: string }
> = {
  gallery: {
    label: 'معرض الصور',
    description: 'رفع صور المشاريع والتغطيات الإعلامية وإدارتها وعرضها في الواجهة العامة.',
  },
  appearance: {
    label: 'تخصيص الواجهة والمحتوى',
    description: 'تعديل نصوص الترحيب، ترتيب الأقسام، الخدمات السريعة، والهوية البصرية.',
  },
  certificates: {
    label: 'قوالب الشهادات والتكريم',
    description: 'تصميم وطباعة وتصدير شهادات التقدير الفردية والجماعية (أفقي / عمودي).',
  },
  social_slides: {
    label: 'منشورات التواصل والشرائح',
    description: 'قوالب منصات التواصل والستوري وشرائح العروض الرسمية.',
  },
  signage: {
    label: 'اللافتات والبنرات الميدانية',
    description: 'بنرات المسرح والقاعات والرول أب وبطاقات المنصة بمقاسات الطباعة.',
  },
  apparel: {
    label: 'الملابس والأزياء الإعلامية',
    description: 'السترات والقمصان والقبعات وشارات الفريق الميداني للفعاليات.',
  },
  identity_kit: {
    label: 'الشعار والختم والبطاقات',
    description: 'الشعارات، الختم الرسمي، بطاقات التعريف CR80، والمظاريف.',
  },
};

export function isMediaStudioTabVisible(params: {
  tab: MediaStudioTab;
  role: UserRole;
  grantedPermissions?: PermissionKey[];
  hasMediaUploadTaskGrant?: boolean;
  hasCertificatesTaskGrant?: boolean;
}): boolean {
  const hasGallery = hasPermission(params.role, params.grantedPermissions, 'media_gallery');
  const hasTemplates = hasPermission(params.role, params.grantedPermissions, 'templates');
  switch (params.tab) {
    case 'gallery':
      return params.role === 'super_admin' || hasGallery || Boolean(params.hasMediaUploadTaskGrant);
    case 'appearance':
      // Strictly president and explicit templates grantees — never media_gallery-only or temporary task grants
      return params.role === 'super_admin' || hasTemplates;
    case 'certificates':
      return (
        params.role === 'super_admin' ||
        hasTemplates ||
        hasGallery ||
        Boolean(params.hasCertificatesTaskGrant)
      );
    case 'social_slides':
    case 'signage':
    case 'apparel':
    case 'identity_kit':
      return params.role === 'super_admin' || hasTemplates || hasGallery;
  }
}

export function getVisibleMediaStudioTabs(params: {
  role: UserRole;
  grantedPermissions?: PermissionKey[];
  hasMediaUploadTaskGrant?: boolean;
  hasCertificatesTaskGrant?: boolean;
}): MediaStudioTab[] {
  return MEDIA_STUDIO_TAB_ORDER.filter((tab) =>
    isMediaStudioTabVisible({ ...params, tab })
  );
}

export function isDashboardSubTabVisible(params: {
  tab: DashboardSubTab;
  role: UserRole;
  grantedPermissions?: PermissionKey[];
  canManageCommittees?: boolean;
  safetyValveAllowed: boolean;
  isElectorListed: boolean;
}): boolean {
  switch (params.tab) {
    case 'inbox':
      return (
        hasMinRole(params.role, 'executive') ||
        canApproveMembership(params.role, params.grantedPermissions) ||
        canPrintOfficialCards(params.role, params.grantedPermissions)
      );
    case 'analytics':
    case 'budget':
      return hasMinRole(params.role, 'executive');
    case 'audit':
      return params.role === 'super_admin';
    case 'broadcast':
      return canBroadcastNotification(params.role);
    case 'memberships':
      return (
        canApproveMembership(params.role, params.grantedPermissions) ||
        canAssignMemberCommittee(params.role, params.grantedPermissions) ||
        canToggleMembershipRegistration(params.role)
      );
    case 'cards_print':
      return canPrintOfficialCards(params.role, params.grantedPermissions);
    case 'rbac':
      return (
        params.role === 'super_admin' ||
        params.safetyValveAllowed ||
        params.isElectorListed
      );
    case 'union_plan':
      return params.role === 'super_admin';
  }
}

export function getVisibleDashboardGroups(params: {
  role: UserRole;
  grantedPermissions?: PermissionKey[];
  canManageCommittees?: boolean;
  safetyValveAllowed: boolean;
  isElectorListed: boolean;
}): {
  id: DashboardNavGroupId;
  label: string;
  hint: string;
  items: DashboardSubTab[];
}[] {
  const allTabs: DashboardSubTab[] = [
    'inbox',
    'memberships',
    'cards_print',
    'broadcast',
    'analytics',
    'budget',
    'audit',
    'rbac',
    'union_plan',
  ];
  const visibleTabs = allTabs.filter((tab) =>
    isDashboardSubTabVisible({ ...params, tab })
  );
  return DASHBOARD_NAV_GROUPS.map((group) => ({
    ...group,
    items: visibleTabs.filter((tab) => DASHBOARD_TAB_META[tab].group === group.id),
  })).filter((group) => group.items.length > 0);
}
