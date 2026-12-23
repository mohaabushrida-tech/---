import type {
  MediaStudioTab,
  MembershipStatus,
  NavSection,
  PermissionKey,
  RoleAssignment,
  TaskCapability,
  TaskStatus,
  UserRole,
} from '../types/itsu';

const viteEnv =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env?: Record<string, string | undefined> }).env
    : undefined;

export const BOOTSTRAPPED_ADMIN_EMAIL = (
  viteEnv?.VITE_ADMIN_BOOTSTRAP_EMAIL?.trim() || 'moha.abushrida@fit.sebhau.edu.ly'
).toLowerCase();

const ROLE_LEVELS: Record<UserRole, number> = {
  student: 1,
  council_member: 2,
  committee_deputy: 3,
  committee_head: 4,
  executive: 5,
  super_admin: 6,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'رئيس الاتحاد / المشرف العام',
  executive: 'نائب الرئيس / أمين السر',
  committee_head: 'رئيس لجنة متخصصة',
  committee_deputy: 'نائب رئيس لجنة',
  council_member: 'عضو مجلس الاتحاد',
  student: 'طالب مسجل',
};

export const PERMISSION_DEFINITIONS: {
  key: PermissionKey;
  label: string;
  description: string;
}[] = [
  {
    key: 'official_docs',
    label: 'الأوراق والقرارات الإدارية للرئاسة',
    description:
      'الوصول الحصري للرئيس والمخوّل له لإصدار الترويسة، القرارات، المحاضر، طلبات الميزانية، والأرشيف الرسمي.',
  },
  {
    key: 'templates',
    label: 'استوديو الإعلام وشهادات الشكر والهوية',
    description:
      'إصدار شهادات الشكر والملابس الإعلامية واللافتات ومنشورات العرض والهوية البصرية.',
  },
  {
    key: 'media_gallery',
    label: 'إدارة معرض فريق الإعلام',
    description: 'رفع صور المشاريع والأنشطة وإدارتها وعرضها في الواجهة العامة للزوار.',
  },
  {
    key: 'manage_committees',
    label: 'إدارة الهيكلة واللجان المرنة',
    description:
      'إضافة لجان جديدة أو تعديلها وتنقيصها، وتعيين أو تغيير لجان الأعضاء بعد قبولهم.',
  },
  {
    key: 'confidential_support',
    label: 'وحدة شؤون الطلاب السرية (كامل القنوات)',
    description: 'مراجعة ومعالجة الشكاوى والاستفسارات السرية لقسمي الطلاب والطالبات معاً.',
  },
  {
    key: 'confidential_support_male',
    label: 'شؤون الطلاب السرية — قسم الطلاب',
    description: 'صلاحية معزولة لمراجعة والرد على رسائل قسم شؤون الطلاب فقط.',
  },
  {
    key: 'confidential_support_female',
    label: 'شؤون الطالبات السرية — قسم الطالبات',
    description: 'صلاحية معزولة لمراجعة والرد على رسائل قسم شؤون الطالبات فقط.',
  },
  {
    key: 'membership_approvals',
    label: 'إدارة العضويات وطلبات التعديل',
    description:
      'قبول أو رفض طلبات الانتساب، تعيين لجان الأعضاء بعد القبول، ومراجعة طلبات تعديل البيانات.',
  },
  {
    key: 'print_official_cards',
    label: 'طباعة وإصدار البطاقات الكاملة',
    description:
      'الوصول إلى البطاقة الرسمية الكاملة وطباعتها للتسليم وإدارة بدل الفاقد.',
  },
  {
    key: 'print_official_docs',
    label: 'طباعة الوثائق الرسمية من الأرشيف',
    description:
      'السماح بطباعة وإصدار المراسلات والمحاضر وتقارير الميزانية المحفوظة في الأرشيف الرسمي.',
  },
];

export interface PermissionPreset {
  id:
    | 'media_unit'
    | 'membership_officer'
    | 'committee_leader'
    | 'committee_deputy_preset'
    | 'support_male'
    | 'support_female'
    | 'executive_helper';
  label: string;
  description: string;
  recommendedRole: UserRole;
  permissions: PermissionKey[];
}

export const PERMISSION_PRESETS: PermissionPreset[] = [
  {
    id: 'committee_leader',
    label: 'حزمة رئيس لجنة متخصصة',
    description: 'إدارة مهام وأنشطة ومبادرات اللجنة، تنبيهات اللجنة، والقوالب التشغيلية.',
    recommendedRole: 'committee_head',
    permissions: [],
  },
  {
    id: 'committee_deputy_preset',
    label: 'حزمة نائب رئيس لجنة',
    description: 'مساندة رئيس اللجنة في متابعة المهام، الفعاليات، المبادرات، وبث تنبيهات اللجنة.',
    recommendedRole: 'committee_deputy',
    permissions: [],
  },
  {
    id: 'media_unit',
    label: 'حزمة مسؤول الإعلام والتوثيق',
    description: 'إدارة معرض فريق الإعلام واستوديو الشهادات والهوية البصرية.',
    recommendedRole: 'council_member',
    permissions: ['media_gallery', 'templates'],
  },
  {
    id: 'membership_officer',
    label: 'حزمة مسؤول العضوية والبطاقات',
    description: 'مراجعة واعتماد طلبات العضوية، تعيين اللجان، وطباعة البطاقات الرسمية.',
    recommendedRole: 'council_member',
    permissions: ['membership_approvals', 'print_official_cards'],
  },
  {
    id: 'support_male',
    label: 'وحدة شؤون الطلاب السرية (طلاب)',
    description: 'استلام والرد على رسائل وشكاوى قسم شؤون الطلاب فقط بعزل تام.',
    recommendedRole: 'council_member',
    permissions: ['confidential_support_male'],
  },
  {
    id: 'support_female',
    label: 'وحدة شؤون الطالبات السرية (طالبات)',
    description: 'استلام والرد على رسائل وشكاوى قسم شؤون الطالبات فقط بعزل تام.',
    recommendedRole: 'council_member',
    permissions: ['confidential_support_female'],
  },
  {
    id: 'executive_helper',
    label: 'حزمة النائب التنفيذي الشاملة',
    description: 'صلاحيات تنفيذية متكاملة للأرشيف والعضويات واللجان والبطاقات دون صلاحية تغيير دور الرئيس.',
    recommendedRole: 'executive',
    permissions: [
      'membership_approvals',
      'manage_committees',
      'confidential_support',
      'print_official_cards',
      'official_docs',
      'print_official_docs',
      'templates',
    ],
  },
];

export interface RolePermissionSummary {
  role: UserRole;
  label: string;
  level: number;
  permissions: {
    digitalCard: boolean;
    officialReplies: boolean;
    viewTasks: boolean;
    createAssignTasks: boolean;
    publishEvents: boolean;
    broadcastAlerts: boolean;
    approveMemberships: boolean;
    manageRoles: boolean;
  };
}

export const ROLE_PERMISSIONS_MATRIX: RolePermissionSummary[] = [
  {
    role: 'super_admin',
    label: ROLE_LABELS.super_admin,
    level: 6,
    permissions: {
      digitalCard: true,
      officialReplies: true,
      viewTasks: true,
      createAssignTasks: true,
      publishEvents: true,
      broadcastAlerts: true,
      approveMemberships: true,
      manageRoles: true,
    },
  },
  {
    role: 'executive',
    label: ROLE_LABELS.executive,
    level: 5,
    permissions: {
      digitalCard: true,
      officialReplies: true,
      viewTasks: true,
      createAssignTasks: true,
      publishEvents: true,
      broadcastAlerts: true,
      approveMemberships: false,
      manageRoles: false,
    },
  },
  {
    role: 'committee_head',
    label: ROLE_LABELS.committee_head,
    level: 4,
    permissions: {
      digitalCard: true,
      officialReplies: true,
      viewTasks: true,
      createAssignTasks: true,
      publishEvents: true,
      broadcastAlerts: true,
      approveMemberships: false,
      manageRoles: false,
    },
  },
  {
    role: 'committee_deputy',
    label: ROLE_LABELS.committee_deputy,
    level: 3,
    permissions: {
      digitalCard: true,
      officialReplies: true,
      viewTasks: true,
      createAssignTasks: true,
      publishEvents: true,
      broadcastAlerts: true,
      approveMemberships: false,
      manageRoles: false,
    },
  },
  {
    role: 'council_member',
    label: ROLE_LABELS.council_member,
    level: 2,
    permissions: {
      digitalCard: true,
      officialReplies: true,
      viewTasks: true,
      createAssignTasks: false,
      publishEvents: false,
      broadcastAlerts: false,
      approveMemberships: false,
      manageRoles: false,
    },
  },
  {
    role: 'student',
    label: ROLE_LABELS.student,
    level: 1,
    permissions: {
      digitalCard: true,
      officialReplies: false,
      viewTasks: false,
      createAssignTasks: false,
      publishEvents: false,
      broadcastAlerts: false,
      approveMemberships: false,
      manageRoles: false,
    },
  },
];

export function isBootstrappedAdminEmail(email?: string | null): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
}

export function shouldAutoPromoteBootstrappedAdmin(
  roleDoc: Pick<RoleAssignment, 'role' | 'handoffToUid'> | null | undefined,
  email?: string | null
): boolean {
  if (!isBootstrappedAdminEmail(email)) {
    return false;
  }
  if (roleDoc?.handoffToUid?.trim()) {
    return false;
  }
  return roleDoc?.role !== 'super_admin';
}

export function resolveEffectiveUserRole(
  roleDoc: Pick<RoleAssignment, 'role' | 'handoffToUid'> | null | undefined,
  email?: string | null
): UserRole {
  if (isBootstrappedAdminEmail(email) && !roleDoc?.handoffToUid?.trim()) {
    return 'super_admin';
  }
  return roleDoc?.role ?? 'student';
}

export function getRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role] ?? ROLE_LABELS.student;
}

export function getRoleLevel(role: UserRole): number {
  return ROLE_LEVELS[role] ?? 1;
}

export function hasMinRole(role: UserRole, required: UserRole): boolean {
  return getRoleLevel(role) >= getRoleLevel(required);
}

export function hasPermission(
  role: UserRole,
  grantedPermissions: PermissionKey[] | undefined,
  permission: PermissionKey
): boolean {
  if (role === 'super_admin') {
    return true;
  }
  return Array.isArray(grantedPermissions) && grantedPermissions.includes(permission);
}

export function hasSupportChannelAccess(
  role: UserRole,
  grantedPermissions: PermissionKey[] | undefined,
  channelType: 'male_affairs' | 'female_affairs'
): boolean {
  if (hasPermission(role, grantedPermissions, 'confidential_support')) {
    return true;
  }
  if (channelType === 'male_affairs') {
    return hasPermission(role, grantedPermissions, 'confidential_support_male');
  }
  return hasPermission(role, grantedPermissions, 'confidential_support_female');
}

export function hasAnySupportUnitAccess(
  role: UserRole,
  grantedPermissions: PermissionKey[] | undefined
): boolean {
  return (
    hasPermission(role, grantedPermissions, 'confidential_support') ||
    hasPermission(role, grantedPermissions, 'confidential_support_male') ||
    hasPermission(role, grantedPermissions, 'confidential_support_female')
  );
}

export function isApprovedMemberAccess(params: {
  isSignedIn: boolean;
  role: UserRole;
  membershipStatus?: MembershipStatus | null;
}): boolean {
  if (!params.isSignedIn) {
    return false;
  }
  return params.role === 'super_admin' || params.membershipStatus === 'active';
}

export type OfficialTemplateTabId =
  | 'letterhead'
  | 'decision'
  | 'minutes'
  | 'invitation'
  | 'attendance'
  | 'budget_request'
  | 'quick_doc'
  | 'archive';

export const COMMITTEE_TEMPLATE_TABS: readonly OfficialTemplateTabId[] = [
  'attendance',
  'invitation',
  'quick_doc',
];

export const EXECUTIVE_TEMPLATE_TABS: readonly OfficialTemplateTabId[] = [
  'letterhead',
  'decision',
  'minutes',
  'budget_request',
  'archive',
];

export function canAccessCommitteeTemplates(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return (
    hasMinRole(role, 'committee_deputy') ||
    hasPermission(role, grantedPermissions, 'official_docs')
  );
}

export function canPrintOfficialDocs(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'print_official_docs');
}

export function canAccessExecutiveTemplates(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'official_docs');
}

export function getVisibleOfficialTemplateTabs(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): OfficialTemplateTabId[] {
  const hasExecutive = canAccessExecutiveTemplates(role, grantedPermissions);
  const hasCommittee = canAccessCommitteeTemplates(role, grantedPermissions);
  const hasPrintArchive = canPrintOfficialDocs(role, grantedPermissions);
  if (!hasExecutive && !hasCommittee && !hasPrintArchive) {
    return [];
  }
  if (hasExecutive) {
    return [...EXECUTIVE_TEMPLATE_TABS, ...COMMITTEE_TEMPLATE_TABS];
  }
  const tabs: OfficialTemplateTabId[] = [];
  if (hasCommittee) {
    tabs.push(...COMMITTEE_TEMPLATE_TABS);
  }
  if (hasPrintArchive) {
    tabs.push('archive');
  }
  return tabs;
}

export function getVisibleSections(params: {
  isSignedIn: boolean;
  role: UserRole;
  membershipStatus?: MembershipStatus | null;
  grantedPermissions?: PermissionKey[];
  canEmergencyAppointPresident?: boolean;
  hasCommittee?: boolean;
  committeeId?: string;
  hasAssignedTasks?: boolean;
  activeTaskCapabilities?: TaskCapability[];
}): NavSection[] {
  if (!isApprovedMemberAccess(params)) {
    return ['overview', 'news', 'events', 'initiatives', 'resources', 'calendar', 'showcase', 'guide', 'membership', 'support'];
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
    'showcase',
    'guide',
    'support',
  ];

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

export function canAccessCommitteesAdmin(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return (
    hasMinRole(role, 'committee_deputy') ||
    hasPermission(role, grantedPermissions, 'manage_committees')
  );
}

export function getEffectiveScopedCommitteeId(
  role: UserRole,
  committeeId?: string | null
): string | null {
  if (role !== 'committee_head' && role !== 'committee_deputy') {
    return null;
  }
  const trimmed = (committeeId ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function canAccessTasks(role: UserRole): boolean {
  return hasMinRole(role, 'council_member');
}

export function canCreateTask(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canUpdateTaskStatus(params: {
  role: UserRole;
  userUid: string;
  assigneeUid: string;
  coAssigneeUids?: string[];
  currentStatus: TaskStatus;
}): boolean {
  if (hasMinRole(params.role, 'committee_deputy')) {
    return true;
  }
  const isAssigneeOrCo =
    Boolean(params.userUid) &&
    (params.userUid === params.assigneeUid ||
      (Array.isArray(params.coAssigneeUids) &&
        params.coAssigneeUids.includes(params.userUid)));
  if (isAssigneeOrCo) {
    return (
      params.currentStatus !== 'completed' &&
      params.currentStatus !== 'cancelled'
    );
  }
  return false;
}

export function canPublishEvent(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canManageInitiatives(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canToggleMembershipRegistration(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canBroadcastNotification(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canApproveMembership(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'membership_approvals');
}

export function canPrintOfficialCards(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'print_official_cards');
}

export function canAssignMemberCommittee(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return (
    hasPermission(role, grantedPermissions, 'membership_approvals') ||
    hasPermission(role, grantedPermissions, 'manage_committees')
  );
}

export function canAssignRoles(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canMarkOfficialAnswer(role: UserRole): boolean {
  return hasMinRole(role, 'council_member');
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
    visibleSections.includes('events') && !visibleSections.includes('initiatives')
      ? { id: 'events', label: 'الفعاليات' }
      : { id: 'initiatives', label: 'المبادرات' },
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
    case 'audit':
      return hasMinRole(params.role, 'executive');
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
        hasMinRole(params.role, 'executive') ||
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
