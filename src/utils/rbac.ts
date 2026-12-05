import type {
  DepartmentName,
  Initiative,
  InitiativeApplication,
  InitiativeFormField,
  MembershipStatus,
  NavSection,
  NotificationItem,
  PermissionKey,
  ReplacementPhotoChoice,
  RoleAssignment,
  SafetyValveGovernance,
  TaskStatus,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';

export const PRESIDENT_INACTIVITY_THRESHOLD_DAYS = 14;
export const PRESIDENT_INACTIVITY_THRESHOLD_MS =
  PRESIDENT_INACTIVITY_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

const viteEnv =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env?: Record<string, string | undefined> }).env
    : undefined;

export const BOOTSTRAPPED_ADMIN_EMAIL = (
  viteEnv?.VITE_ADMIN_BOOTSTRAP_EMAIL?.trim() || 'moha.abushrida@fit.sebhau.edu.ly'
).toLowerCase();

export const DEFAULT_DEPARTMENTS: DepartmentName[] = [
  'علوم الحاسوب',
  'هندسة البرمجيات',
  'نظم المعلومات',
  'الشبكات والأمن السيبراني',
  'الذكاء الاصطناعي',
];

export const DEPARTMENTS: DepartmentName[] = DEFAULT_DEPARTMENTS;

export function resolveDepartments(
  settings?: Pick<UnionSettings, 'departments'> | null
): string[] {
  const raw = settings?.departments;
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_DEPARTMENTS;
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (cleaned.length < 2 || cleaned.length > 80) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(cleaned);
    }
  }
  return unique.length > 0 ? unique : DEFAULT_DEPARTMENTS;
}

export function validateDepartmentName(
  name: string,
  existingDepartments: string[],
  ignoreIndex?: number
): string | null {
  const cleaned = name.trim();
  if (cleaned.length < 2 || cleaned.length > 80) {
    return 'اسم القسم العلمي أو التخصص يجب أن يكون بين حرفين و80 حرفاً.';
  }
  const lower = cleaned.toLowerCase();
  const duplicate = existingDepartments.some(
    (item, idx) => idx !== ignoreIndex && item.trim().toLowerCase() === lower
  );
  if (duplicate) {
    return 'هذا القسم أو التخصص مضاف مسبقاً في القائمة.';
  }
  return null;
}

const ROLE_LEVELS: Record<UserRole, number> = {
  student: 1,
  council_member: 2,
  committee_head: 3,
  executive: 4,
  super_admin: 5,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'رئيس الاتحاد / المشرف العام',
  executive: 'نائب الرئيس / أمين السر',
  committee_head: 'رئيس لجنة متخصصة',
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
    description: 'الوصول الحصري للرئيس والمخوّل له لإصدار الترويسة، القرارات، المحاضر، طلبات الميزانية، والأرشيف الرسمي.',
  },
  {
    key: 'templates',
    label: 'استوديو الإعلام وشهادات الشكر والهوية',
    description: 'إصدار شهادات الشكر والملابس الإعلامية واللافتات ومنشورات العرض والهوية البصرية.',
  },
  {
    key: 'media_gallery',
    label: 'إدارة معرض فريق الإعلام',
    description: 'رفع صور المشاريع والأنشطة وإدارتها وعرضها في الواجهة العامة للزوار.',
  },
  {
    key: 'manage_committees',
    label: 'إدارة الهيكلة واللجان المرنة',
    description: 'إضافة لجان جديدة أو تعديلها وتنقيصها، وتعيين أو تغيير لجان الأعضاء بعد قبولهم.',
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
    description: 'قبول أو رفض طلبات الانتساب، تعيين لجان الأعضاء بعد القبول، ومراجعة طلبات تعديل البيانات.',
  },
  {
    key: 'print_official_cards',
    label: 'طباعة وإصدار البطاقات الكاملة',
    description: 'الوصول الحصري للبطاقة الرسمية الكاملة وطباعتها للتسليم يداً بيد وإدارة بدل الفاقد.',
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
    level: 5,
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
    role: 'committee_head',
    label: ROLE_LABELS.committee_head,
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
    hasMinRole(role, 'committee_head') ||
    hasPermission(role, grantedPermissions, 'official_docs')
  );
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
  if (!hasExecutive && !hasCommittee) {
    return [];
  }
  if (hasExecutive) {
    return [...EXECUTIVE_TEMPLATE_TABS, ...COMMITTEE_TEMPLATE_TABS];
  }
  return [...COMMITTEE_TEMPLATE_TABS];
}

export function getVisibleSections(params: {
  isSignedIn: boolean;
  role: UserRole;
  membershipStatus?: MembershipStatus | null;
  grantedPermissions?: PermissionKey[];
  canEmergencyAppointPresident?: boolean;
}): NavSection[] {
  if (!isApprovedMemberAccess(params)) {
    return ['overview', 'news', 'events', 'initiatives', 'guide', 'membership', 'support'];
  }

  const sections: NavSection[] = [
    'overview',
    'news',
    'membership',
    'initiatives',
    'events',
    'guide',
    'support',
  ];

  if (canAccessTasks(params.role)) {
    sections.push('tasks');
  }
  if (hasPermission(params.role, params.grantedPermissions, 'media_gallery')) {
    sections.push('media_admin');
  }
  if (
    hasPermission(params.role, params.grantedPermissions, 'templates') ||
    hasPermission(params.role, params.grantedPermissions, 'media_gallery')
  ) {
    sections.push('media_studio');
  }
  if (canAccessCommitteeTemplates(params.role, params.grantedPermissions)) {
    sections.push('official_templates');
  }
  if (
    params.role === 'super_admin' ||
    hasMinRole(params.role, 'executive') ||
    hasPermission(params.role, params.grantedPermissions, 'manage_committees') ||
    hasPermission(params.role, params.grantedPermissions, 'membership_approvals') ||
    hasPermission(params.role, params.grantedPermissions, 'print_official_cards') ||
    params.canEmergencyAppointPresident
  ) {
    sections.push('dashboard');
  }

  return sections;
}

export function getEffectiveScopedCommitteeId(
  role: UserRole,
  committeeId?: string | null
): string | null {
  if (role !== 'committee_head') {
    return null;
  }
  const trimmed = (committeeId ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function canAccessTasks(role: UserRole): boolean {
  return hasMinRole(role, 'council_member');
}

export function canCreateTask(role: UserRole): boolean {
  return hasMinRole(role, 'committee_head');
}

export function canUpdateTaskStatus(params: {
  role: UserRole;
  userUid: string;
  assigneeUid: string;
  currentStatus: TaskStatus;
}): boolean {
  if (hasMinRole(params.role, 'committee_head')) {
    return true;
  }
  if (params.role === 'council_member') {
    return params.userUid === params.assigneeUid && params.currentStatus !== 'completed';
  }
  return false;
}

export function canPublishEvent(role: UserRole): boolean {
  return hasMinRole(role, 'committee_head');
}

export function canManageInitiatives(role: UserRole): boolean {
  return hasMinRole(role, 'committee_head');
}

export function canToggleMembershipRegistration(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canBroadcastNotification(role: UserRole): boolean {
  return hasMinRole(role, 'committee_head');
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

export function canEditPresidentAccount(params: {
  actorUid: string | null;
  targetUid: string;
  targetRole: UserRole;
}): { allowed: boolean; reason?: string } {
  if (params.targetRole !== 'super_admin') {
    return { allowed: true };
  }
  if (params.actorUid && params.actorUid === params.targetUid) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'لا يمكن التعديل على حساب رئيس الاتحاد إلا من الرئيس نفسه فقط.',
  };
}

export function getRoleEffectiveLastActiveMs(
  role: Pick<RoleAssignment, 'lastActiveAt' | 'updatedAt'>
): number {
  const raw = role.lastActiveAt ?? role.updatedAt;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export interface PresidentInactivityStatus {
  hasPresident: boolean;
  primaryPresidentUid: string | null;
  lastActiveAt: string | null;
  inactiveMs: number;
  inactiveDays: number;
  isInactive14Days: boolean;
  remainingDays: number;
}

export function evaluatePresidentInactivity(
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'lastActiveAt' | 'updatedAt'>[],
  primaryPresidentUid?: string | null,
  nowMs: number = Date.now()
): PresidentInactivityStatus {
  const superAdmins = roles.filter((r) => r.role === 'super_admin');
  if (superAdmins.length === 0) {
    return {
      hasPresident: false,
      primaryPresidentUid: primaryPresidentUid ?? null,
      lastActiveAt: null,
      inactiveMs: 0,
      inactiveDays: 0,
      isInactive14Days: false,
      remainingDays: PRESIDENT_INACTIVITY_THRESHOLD_DAYS,
    };
  }

  const primary = primaryPresidentUid
    ? superAdmins.find((r) => r.uid === primaryPresidentUid)
    : superAdmins[0];
  const mostRecentPresident = superAdmins.reduce((latest, cur) =>
    getRoleEffectiveLastActiveMs(cur) > getRoleEffectiveLastActiveMs(latest) ? cur : latest
  );
  const evaluated = primary ?? mostRecentPresident;
  const effectiveMs = Math.max(
    getRoleEffectiveLastActiveMs(mostRecentPresident),
    getRoleEffectiveLastActiveMs(evaluated)
  );

  const inactiveMs = Math.max(0, nowMs - effectiveMs);
  const inactiveDays = Math.floor(inactiveMs / (24 * 60 * 60 * 1000));
  const isInactive14Days =
    effectiveMs > 0 && inactiveMs >= PRESIDENT_INACTIVITY_THRESHOLD_MS;
  const remainingDays = isInactive14Days
    ? 0
    : Math.max(
        1,
        Math.ceil((PRESIDENT_INACTIVITY_THRESHOLD_MS - inactiveMs) / (24 * 60 * 60 * 1000))
      );

  return {
    hasPresident: true,
    primaryPresidentUid: evaluated.uid,
    lastActiveAt: effectiveMs > 0 ? new Date(effectiveMs).toISOString() : null,
    inactiveMs,
    inactiveDays,
    isInactive14Days,
    remainingDays,
  };
}

export interface TopDelegateCandidate {
  uid: string;
  displayName?: string;
  role: UserRole;
  grantedPermissions: PermissionKey[];
  permissionCount: number;
}

export interface SafetyValveElector extends TopDelegateCandidate {
  source: 'selected' | 'auto_top3';
}

export interface SafetyValveVoteQuorum {
  requiredVotes: number;
  currentVotes: number;
  reached: boolean;
  electorUids: string[];
  voterUids: string[];
}

export function getTopPermissionDelegates(
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'grantedPermissions' | 'displayName'>[],
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[],
  limit: number = 3
): TopDelegateCandidate[] {
  const statusByUid = users
    ? new Map(users.map((u) => [u.uid, u.membershipStatus]))
    : null;
  const nameByUid = users
    ? new Map(users.map((u) => [u.uid, u.fullName]))
    : null;

  const candidates = roles
    .filter((r) => {
      if (r.role === 'super_admin') return false;
      const uniquePerms = Array.from(new Set(r.grantedPermissions ?? []));
      if (uniquePerms.length === 0 && getRoleLevel(r.role) < 2) return false;
      if (statusByUid) {
        const st = statusByUid.get(r.uid);
        if (st && st !== 'active') return false;
      }
      return true;
    })
    .map((r) => {
      const uniquePerms = Array.from(new Set(r.grantedPermissions ?? []));
      return {
        uid: r.uid,
        displayName: r.displayName || nameByUid?.get(r.uid),
        role: r.role,
        grantedPermissions: uniquePerms,
        permissionCount: uniquePerms.length,
      };
    });

  candidates.sort((a, b) => {
    if (b.permissionCount !== a.permissionCount) {
      return b.permissionCount - a.permissionCount;
    }
    const levelDiff = getRoleLevel(b.role) - getRoleLevel(a.role);
    if (levelDiff !== 0) {
      return levelDiff;
    }
    return a.uid.localeCompare(b.uid);
  });

  return candidates.slice(0, Math.max(0, limit));
}

export function getTopPermissionDelegate(
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'grantedPermissions' | 'displayName'>[],
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[]
): TopDelegateCandidate | null {
  return getTopPermissionDelegates(roles, users, 1)[0] ?? null;
}

export function resolveSafetyValveElectors(params: {
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'grantedPermissions' | 'displayName'>[];
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[];
  selectedGuardianUids?: string[] | null;
}): SafetyValveElector[] {
  const statusByUid = params.users
    ? new Map(params.users.map((u) => [u.uid, u.membershipStatus]))
    : null;
  const nameByUid = params.users
    ? new Map(params.users.map((u) => [u.uid, u.fullName]))
    : null;
  const roleByUid = new Map(params.roles.map((r) => [r.uid, r]));

  const selectedList: SafetyValveElector[] = [];
  const seen = new Set<string>();
  for (const rawUid of params.selectedGuardianUids ?? []) {
    const uid = rawUid.trim();
    if (!uid || seen.has(uid)) continue;
    const roleDoc = roleByUid.get(uid);
    if (!roleDoc || roleDoc.role === 'super_admin') continue;
    if (statusByUid) {
      const st = statusByUid.get(uid);
      if (st && st !== 'active') continue;
    }
    seen.add(uid);
    const uniquePerms = Array.from(new Set(roleDoc.grantedPermissions ?? []));
    selectedList.push({
      uid,
      displayName: roleDoc.displayName || nameByUid?.get(uid),
      role: roleDoc.role,
      grantedPermissions: uniquePerms,
      permissionCount: uniquePerms.length,
      source: 'selected',
    });
    if (selectedList.length >= 3) break;
  }

  if (selectedList.length > 0) {
    return selectedList;
  }

  return getTopPermissionDelegates(params.roles, params.users, 3).map((candidate) => ({
    ...candidate,
    source: 'auto_top3',
  }));
}

export function evaluateSafetyValveVoteQuorum(params: {
  electors: Pick<SafetyValveElector, 'uid'>[];
  votes?: Record<string, string> | null;
  proposedPresidentUid?: string | null;
}): SafetyValveVoteQuorum {
  const electorUids = params.electors.map((e) => e.uid);
  const electorSet = new Set(electorUids);
  const requiredVotes = electorUids.length >= 3 ? 2 : Math.max(1, electorUids.length);
  const candidateUid = (params.proposedPresidentUid ?? '').trim();

  const voterUids: string[] = [];
  if (candidateUid && params.votes) {
    for (const [voterUid, votedForUid] of Object.entries(params.votes)) {
      if (electorSet.has(voterUid) && votedForUid === candidateUid) {
        voterUids.push(voterUid);
      }
    }
  }

  return {
    requiredVotes,
    currentVotes: voterUids.length,
    reached: Boolean(candidateUid) && electorUids.length > 0 && voterUids.length >= requiredVotes,
    electorUids,
    voterUids,
  };
}

export function canParticipateInSafetyValveVote(params: {
  actorUid: string | null;
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'grantedPermissions' | 'displayName' | 'lastActiveAt' | 'updatedAt'>[];
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[];
  governance?: Pick<SafetyValveGovernance, 'primaryPresidentUid' | 'selectedGuardianUids' | 'activeVote'> | null;
  nowMs?: number;
}): {
  allowed: boolean;
  reason?: string;
  inactivity: PresidentInactivityStatus;
  electors: SafetyValveElector[];
  quorum: SafetyValveVoteQuorum;
} {
  const nowMs = params.nowMs ?? Date.now();
  const inactivity = evaluatePresidentInactivity(
    params.roles,
    params.governance?.primaryPresidentUid,
    nowMs
  );
  const electors = resolveSafetyValveElectors({
    roles: params.roles,
    users: params.users,
    selectedGuardianUids: params.governance?.selectedGuardianUids,
  });
  const quorum = evaluateSafetyValveVoteQuorum({
    electors,
    votes: params.governance?.activeVote?.votes,
    proposedPresidentUid: params.governance?.activeVote?.proposedPresidentUid,
  });

  if (!inactivity.hasPresident) {
    return {
      allowed: false,
      reason: 'لا يوجد حساب رئيس مسجل حالياً.',
      inactivity,
      electors,
      quorum,
    };
  }
  if (!inactivity.isInactive14Days) {
    return {
      allowed: false,
      reason: `حساب الرئيس نشط حالياً (متبقي ${inactivity.remainingDays} يوم من أصل 14 يوماً لتفعيل تصويت صمام الأمان).`,
      inactivity,
      electors,
      quorum,
    };
  }
  if (electors.length === 0) {
    return {
      allowed: false,
      reason: 'لا توجد حسابات مؤهلة ضمن قائمة صمام الأمان الثلاثية حالياً.',
      inactivity,
      electors,
      quorum,
    };
  }
  if (!params.actorUid || !electors.some((e) => e.uid === params.actorUid)) {
    return {
      allowed: false,
      reason: 'التصويت على تغيير الرئيس بعد أسبوعين متاح لأعضاء صمام الأمان الثلاثة المعتمدين فقط.',
      inactivity,
      electors,
      quorum,
    };
  }

  return {
    allowed: true,
    inactivity,
    electors,
    quorum,
  };
}

export function canDeleteUserAccount(params: {
  actorRole: UserRole;
  actorUid: string | null;
  targetUid: string;
  targetRole: UserRole;
  allRoles: { uid: string; role: UserRole }[];
}): { allowed: boolean; reason?: string; handoffToUid?: string } {
  if (params.actorRole !== 'super_admin') {
    return {
      allowed: false,
      reason: 'صلاحية حذف الحسابات متاحة لرئيس الاتحاد فقط.',
    };
  }
  if (params.actorUid && params.actorUid === params.targetUid) {
    return {
      allowed: false,
      reason: 'لا يمكنك حذف حسابك الشخصي النشط حالياً.',
    };
  }
  if (params.targetRole === 'super_admin') {
    return {
      allowed: false,
      reason: 'لا يمكن التعديل على حساب رئيس الاتحاد أو حذفه إلا من الرئيس نفسه فقط.',
    };
  }
  return { allowed: true };
}

export function canChangeUserRole(params: {
  actorRole: UserRole;
  actorUid?: string | null;
  targetUid: string;
  currentTargetRole: UserRole;
  nextRole: UserRole;
  allRoles: { uid: string; role: UserRole }[];
}): { allowed: boolean; reason?: string; handoffToUid?: string } {
  if (!canAssignRoles(params.actorRole)) {
    return {
      allowed: false,
      reason: 'صلاحية تعديل الأدوار متاحة لرئيس الاتحاد فقط.',
    };
  }

  if (
    params.currentTargetRole === 'super_admin' &&
    params.actorUid !== undefined &&
    params.actorUid !== params.targetUid
  ) {
    return {
      allowed: false,
      reason: 'لا يمكن التعديل على حساب رئيس الاتحاد أو صلاحياته إلا من الرئيس نفسه فقط.',
    };
  }

  if (params.currentTargetRole === 'super_admin' && params.nextRole !== 'super_admin') {
    const otherSuperAdmin = params.allRoles.find(
      (r) => r.uid !== params.targetUid && r.role === 'super_admin'
    );
    if (!otherSuperAdmin) {
      return {
        allowed: false,
        reason:
          'لا يمكن تغيير منصب «رئيس الاتحاد» أو التنازل عنه إلا بعد منح صفة «رئيس الاتحاد / المشرف العام» لحساب آخر أولاً.',
      };
    }
    return {
      allowed: true,
      handoffToUid: otherSuperAdmin.uid,
    };
  }

  return { allowed: true };
}

export function canMarkOfficialAnswer(role: UserRole): boolean {
  return hasMinRole(role, 'council_member');
}

export function isParticipantPassActive(
  application: InitiativeApplication | null | undefined,
  initiative: Initiative | null | undefined
): boolean {
  if (!application || !initiative) {
    return false;
  }
  return application.status === 'active' && initiative.status !== 'ended';
}

export function getActiveParticipantInitiativeIds(
  applications: InitiativeApplication[],
  initiatives: Initiative[]
): string[] {
  const byId = new Map(initiatives.map((i) => [i.id, i]));
  const ids: string[] = [];
  for (const app of applications) {
    const init = byId.get(app.initiativeId);
    if (isParticipantPassActive(app, init)) {
      ids.push(app.initiativeId);
    }
  }
  return ids;
}

export function filterVisibleNotifications(params: {
  notifications: NotificationItem[];
  isApprovedMember: boolean;
  isCouncilMember: boolean;
  activeParticipantInitiativeIds: string[];
}): NotificationItem[] {
  const activeInitSet = new Set(params.activeParticipantInitiativeIds);
  return params.notifications.filter((n) => {
    if (n.targetAudience === 'all_students') {
      return true;
    }
    if (n.targetAudience === 'members_only') {
      return params.isApprovedMember;
    }
    if (n.targetAudience === 'council_only') {
      return params.isApprovedMember && params.isCouncilMember;
    }
    if (n.targetAudience === 'initiative_participants') {
      if (params.isApprovedMember && params.isCouncilMember) {
        return true;
      }
      return Boolean(n.initiativeId && activeInitSet.has(n.initiativeId));
    }
    return false;
  });
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function validateUsernameInput(username: string): string | null {
  const normalized = normalizeUsername(username);
  if (normalized.length < 3 || normalized.length > 24 || !/^[a-z0-9_\-]+$/.test(normalized)) {
    return 'اسم المستخدم يجب أن يكون من 3 إلى 24 خانة (أحرف إنجليزية صغيرة، أرقام، _ أو - فقط).';
  }
  return null;
}

export function validateMembershipInput(input: {
  fullName: string;
  studentId: string;
  department: string;
  semester: string;
  phone?: string;
  allowedDepartments?: string[];
}): string | null {
  const name = input.fullName.trim();
  const sid = input.studentId.trim();
  const sem = input.semester.trim();
  const dept = input.department.trim();
  const validDepts =
    input.allowedDepartments && input.allowedDepartments.length > 0
      ? input.allowedDepartments
      : DEFAULT_DEPARTMENTS;
  if (name.length < 2 || name.length > 120) {
    return 'يرجى إدخال الاسم الكامل (من 2 إلى 120 حرفاً).';
  }
  if (sid.length < 4 || sid.length > 24 || !/^[a-zA-Z0-9\-]+$/.test(sid)) {
    return 'يرجى إدخال رقم قيد جامعي صحيح (4 إلى 24 حرفاً/رقماً).';
  }
  if (dept.length < 2 || dept.length > 80 || !validDepts.includes(dept)) {
    return 'يرجى اختيار القسم العلمي من القائمة المعتمدة.';
  }
  if (sem.length < 1 || sem.length > 40) {
    return 'يرجى تحديد الفصل الدراسي.';
  }
  if (input.phone && input.phone.trim().length > 30) {
    return 'رقم الهاتف يجب ألا يتجاوز 30 خانة.';
  }
  return null;
}

export function validateMembershipRegistrationWithCredentials(input: {
  fullName: string;
  email: string;
  username: string;
  password?: string;
  confirmPassword?: string;
  requiresCredentials: boolean;
  studentId: string;
  department: string;
  semester: string;
  phone?: string;
  allowedDepartments?: string[];
}): string | null {
  const baseErr = validateMembershipInput(input);
  if (baseErr) {
    return baseErr;
  }
  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return 'يرجى إدخال بريد إلكتروني جامعي أو شخصي صالح.';
  }
  const cleanedUsername = input.username.trim();
  if (input.requiresCredentials || cleanedUsername.length > 0) {
    const usernameErr = validateUsernameInput(cleanedUsername);
    if (usernameErr) {
      return usernameErr;
    }
  }
  if (input.requiresCredentials) {
    const pass = input.password ?? '';
    const confirm = input.confirmPassword ?? '';
    if (pass.length < 6 || pass.length > 64) {
      return 'الرمز السري (كلمة المرور) يجب أن يكون 6 خانات على الأقل.';
    }
    if (pass !== confirm) {
      return 'تأكيد الرمز السري غير مطابق للرمز المدخل.';
    }
  }
  return null;
}

export function validatePersonalPhotoDataUrl(dataUrl: string): string | null {
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
    return 'يرجى اختيار صورة شخصية صالحة بصيغة JPEG أو PNG أو WebP.';
  }
  if (dataUrl.length > 400000) {
    return 'حجم الصورة الشخصية بعد الضغط يتجاوز الحد المسموح (300 كيلوبايت).';
  }
  return null;
}

export function validateProfileChangeRequestInput(input: {
  current: Pick<
    UserProfile,
    'fullName' | 'studentId' | 'department' | 'semester' | 'phone'
  >;
  proposedFullName: string;
  proposedStudentId: string;
  proposedDepartment: DepartmentName;
  proposedSemester: string;
  proposedPhone: string;
  reason: string;
  allowedDepartments?: string[];
}): string | null {
  const baseErr = validateMembershipInput({
    fullName: input.proposedFullName,
    studentId: input.proposedStudentId,
    department: input.proposedDepartment,
    semester: input.proposedSemester,
    phone: input.proposedPhone,
    allowedDepartments: input.allowedDepartments,
  });
  if (baseErr) {
    return baseErr;
  }
  const changed =
    input.proposedFullName.trim() !== input.current.fullName.trim() ||
    input.proposedStudentId.trim() !== input.current.studentId.trim() ||
    input.proposedDepartment !== input.current.department ||
    input.proposedSemester.trim() !== input.current.semester.trim() ||
    input.proposedPhone.trim() !== (input.current.phone ?? '').trim();

  if (!changed) {
    return 'يرجى تعديل حقل واحد على الأقل قبل إرسال طلب التعديل.';
  }
  const reason = input.reason.trim();
  if (reason.length < 5 || reason.length > 400) {
    return 'يرجى كتابة سبب واضح لطلب تعديل البيانات (من 5 إلى 400 حرف).';
  }
  return null;
}

export function validateLostCardRequestInput(input: {
  reason: string;
  photoChoice: ReplacementPhotoChoice;
  newPhotoDataUrl?: string;
  hasExistingPhoto: boolean;
}): string | null {
  const reason = input.reason.trim();
  if (reason.length < 5 || reason.length > 400) {
    return 'يرجى توضيح سبب طلب البطاقة البديلة أو الجديدة (من 5 إلى 400 حرف).';
  }
  if (input.photoChoice === 'keep_existing' && !input.hasExistingPhoto) {
    return 'لا توجد صورة شخصية قديمة محفوظة؛ يرجى اختيار رفع صورة شخصية جديدة.';
  }
  if (input.photoChoice === 'new_photo') {
    if (!input.newPhotoDataUrl) {
      return 'يرجى رفع الصورة الشخصية الجديدة لإدراجها في البطاقة.';
    }
    const photoErr = validatePersonalPhotoDataUrl(input.newPhotoDataUrl);
    if (photoErr) {
      return photoErr;
    }
  }
  return null;
}

export function validateTaskInput(input: {
  title: string;
  committeeId: string;
  assigneeName: string;
  dueDate: string;
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 160) {
    return 'عنوان المهمة يجب أن يكون بين 3 و160 حرفاً.';
  }
  if (!input.committeeId.trim()) {
    return 'يرجى تحديد اللجنة المسؤولة.';
  }
  if (input.assigneeName.trim().length < 2) {
    return 'يرجى تحديد العضو المكلف بالتنفيذ.';
  }
  if (input.dueDate.trim().length < 3 || input.dueDate.trim().length > 40) {
    return 'يرجى تحديد تاريخ التسليم / الموعد النهائي.';
  }
  return null;
}

export function validateNotificationInput(input: {
  title: string;
  body: string;
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 140) {
    return 'عنوان التنبيه يجب أن يكون بين 3 و140 حرفاً.';
  }
  if (input.body.trim().length < 5 || input.body.trim().length > 600) {
    return 'نص التنبيه يجب أن يكون بين 5 و600 حرف.';
  }
  return null;
}

export function validateCommitteeInput(input: {
  name: string;
  englishName: string;
  headName: string;
  description: string;
  plannedGoal: number;
}): string | null {
  if (input.name.trim().length < 2 || input.name.trim().length > 100) {
    return 'اسم اللجنة يجب أن يكون بين 2 و100 حرف.';
  }
  if (input.englishName.trim().length < 2 || input.englishName.trim().length > 100) {
    return 'الاسم الإنجليزي المختصر مطلوب (من 2 إلى 100 حرف).';
  }
  if (input.headName.trim().length < 2 || input.headName.trim().length > 100) {
    return 'اسم رئيس اللجنة مطلوب.';
  }
  if (input.description.trim().length < 5 || input.description.trim().length > 500) {
    return 'وصف مهام اللجنة يجب أن يكون بين 5 و500 حرف.';
  }
  if (!Number.isFinite(input.plannedGoal) || input.plannedGoal < 1 || input.plannedGoal > 1000) {
    return 'الهدف المخطط يجب أن يكون رقماً بين 1 و1000.';
  }
  return null;
}

export function validateMediaPhotoInput(input: {
  title: string;
  projectTag: string;
  caption: string;
  imageDataUrl: string;
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 120) {
    return 'عنوان الصورة أو المشروع يجب أن يكون بين 3 و120 حرفاً.';
  }
  if (input.projectTag.trim().length < 2 || input.projectTag.trim().length > 60) {
    return 'يرجى تحديد تصنيف المشروع أو الفعالية.';
  }
  if (input.caption.trim().length < 5 || input.caption.trim().length > 300) {
    return 'وصف الصورة يجب أن يكون بين 5 و300 حرف.';
  }
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(input.imageDataUrl)) {
    return 'يرجى رفع صورة صالحة بصيغة JPEG أو PNG أو WebP.';
  }
  if (input.imageDataUrl.length > 400000) {
    return 'حجم الصورة بعد الضغط يتجاوز الحد المسموح (300 كيلوبايت).';
  }
  return null;
}

export function validateInitiativeInput(input: {
  title: string;
  description: string;
  dateLabel: string;
  location: string;
  capacity: number;
  formFields: InitiativeFormField[];
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 140) {
    return 'عنوان المبادرة أو الدورة يجب أن يكون بين 3 و140 حرفاً.';
  }
  if (input.description.trim().length < 10 || input.description.trim().length > 1200) {
    return 'وصف المبادرة يجب أن يكون بين 10 و1200 حرف.';
  }
  if (input.dateLabel.trim().length < 3 || input.dateLabel.trim().length > 60) {
    return 'يرجى تحديد الموعد أو الفترة الزمنية للمبادرة.';
  }
  if (input.location.trim().length < 2 || input.location.trim().length > 120) {
    return 'يرجى تحديد مكان الانعقاد أو المعمل.';
  }
  if (!Number.isFinite(input.capacity) || input.capacity < 1 || input.capacity > 2000) {
    return 'السعة الاستيعابية يجب أن تكون بين 1 و2000 مشارك.';
  }
  if (!Array.isArray(input.formFields) || input.formFields.length < 1 || input.formFields.length > 10) {
    return 'يجب إضافة حقل واحد على الأقل وبحد أقصى 10 حقول في استمارة المبادرة.';
  }
  for (const field of input.formFields) {
    if (!field.id.trim() || !/^[a-zA-Z0-9_]+$/.test(field.id.trim())) {
      return 'معرّف أحد حقول الاستمارة غير صالح.';
    }
    if (field.label.trim().length < 2 || field.label.trim().length > 80) {
      return 'عنوان كل حقل في الاستمارة يجب أن يكون بين 2 و80 حرفاً.';
    }
    if (field.type === 'select' && (!field.options || field.options.length < 2)) {
      return `حقل الاختيار «${field.label}» يجب أن يحتوي على خيارين على الأقل.`;
    }
  }
  return null;
}

export function normalizeStudentId(studentId: string): string {
  return studentId
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-_]/g, '');
}

export function validateFourPartName(fullName: string): string | null {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 8 || cleaned.length > 120) {
    return 'يرجى إدخال الاسم الرباعي كاملاً (من 8 إلى 120 حرفاً).';
  }
  const parts = cleaned.split(' ').filter((p) => p.length >= 2);
  if (parts.length < 4) {
    return 'يرجى كتابة الاسم الرباعي كاملاً (4 مقاطع اسم على الأقل).';
  }
  return null;
}

export function validatePhoneNumber(phone: string): string | null {
  const cleaned = phone.trim();
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (digitsOnly.length < 7 || cleaned.length > 25 || !/^[0-9+\-\s()]+$/.test(cleaned)) {
    return 'يرجى إدخال رقم هاتف صحيح للتواصل (7 أرقام على الأقل).';
  }
  return null;
}

export function validateInitiativeApplicationInput(
  input: {
    applicantName: string;
    studentId: string;
    phone: string;
    applicantEmail?: string;
    department?: string;
    responses: Record<string, string>;
    allowedDepartments?: string[];
  },
  initiative: Initiative
): string | null {
  if (initiative.status !== 'open') {
    return initiative.status === 'ended'
      ? 'انتهت هذه المبادرة وأُغلق التسجيل بها.'
      : 'باب التسجيل لهذه المبادرة مغلق حالياً.';
  }
  const nameErr = validateFourPartName(input.applicantName);
  if (nameErr) {
    return nameErr;
  }
  const sid = input.studentId.trim();
  if (sid.length < 4 || sid.length > 24 || !/^[a-zA-Z0-9\-]+$/.test(sid)) {
    return 'يرجى إدخال رقم قيد جامعي / أكاديمي صحيح (4 إلى 24 خانة).';
  }
  const phoneErr = validatePhoneNumber(input.phone);
  if (phoneErr) {
    return phoneErr;
  }

  const email = (input.applicantEmail ?? '').trim();
  if (email.length > 0 && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160)) {
    return 'البريد الإلكتروني الاختياري المدخل غير صالح.';
  }

  const dept = (input.department ?? '').trim();
  if (dept.length > 0) {
    const validDepts =
      input.allowedDepartments && input.allowedDepartments.length > 0
        ? input.allowedDepartments
        : DEFAULT_DEPARTMENTS;
    if (dept.length < 2 || dept.length > 80 || !validDepts.includes(dept)) {
      return 'يرجى اختيار القسم العلمي من القائمة المعتمدة.';
    }
  }

  for (const field of initiative.formFields) {
    const val = (input.responses[field.id] ?? '').trim();
    if (field.required && !val) {
      return `يرجى تعبئة الحقل المطلوب: ${field.label}`;
    }
    if (val.length > 500) {
      return `النص المدخل في حقل «${field.label}» يتجاوز 500 حرف.`;
    }
    if (val && field.type === 'select' && field.options && !field.options.includes(val)) {
      return `يرجى اختيار قيمة معتمدة لحقل «${field.label}».`;
    }
    if (val && field.type === 'number' && !/^-?\d+(\.\d+)?$/.test(val)) {
      return `الحقل «${field.label}» يتطلب قيمة رقمية صحيحة.`;
    }
  }
  return null;
}

export function validateTaskCommentInput(body: string): string | null {
  const cleaned = body.trim();
  if (cleaned.length < 2 || cleaned.length > 800) {
    return 'نص التعليق أو التحديث يجب أن يكون بين حرفين و800 حرف.';
  }
  return null;
}

export function validateDeliverableInput(input: {
  deliverableUrl?: string;
  deliverableNote?: string;
}): string | null {
  const url = (input.deliverableUrl ?? '').trim();
  const note = (input.deliverableNote ?? '').trim();
  if (!url && !note) {
    return 'يرجى إدخال رابط المخرج أو ملاحظة التسليم على الأقل.';
  }
  if (url && (!/^https?:\/\/\S+$/i.test(url) || url.length > 400)) {
    return 'رابط المخرج يجب أن يبدأ بـ http:// أو https:// ولا يتجاوز 400 حرف.';
  }
  if (note.length > 500) {
    return 'ملاحظة التسليم يجب ألا تتجاوز 500 حرف.';
  }
  return null;
}

export function validateNewsPostInput(input: {
  title: string;
  summary: string;
  body: string;
  committeeId: string;
}): string | null {
  if (input.title.trim().length < 4 || input.title.trim().length > 160) {
    return 'عنوان الخبر أو البيان يجب أن يكون بين 4 و160 حرفاً.';
  }
  if (input.summary.trim().length < 10 || input.summary.trim().length > 320) {
    return 'ملخص الخبر يجب أن يكون بين 10 و320 حرفاً.';
  }
  if (input.body.trim().length < 15 || input.body.trim().length > 3500) {
    return 'نص البيان أو الخبر يجب أن يكون بين 15 و3500 حرف.';
  }
  if (!input.committeeId.trim()) {
    return 'يرجى تحديد اللجنة أو الجهة المصدرة للبيان.';
  }
  return null;
}

export function validateSupportMessageInput(body: string): string | null {
  const cleaned = body.trim();
  if (cleaned.length < 3 || cleaned.length > 1200) {
    return 'نص الرسالة يجب أن يكون بين 3 و1200 حرف.';
  }
  return null;
}

export const DEFAULT_TERM_LABELS = ['خريف 2026', 'ربيع 2026', 'صيف 2026'];

export function resolveAvailableTerms(
  settings?: Pick<UnionSettings, 'activeTermLabel' | 'availableTerms'> | null
): string[] {
  const raw = Array.isArray(settings?.availableTerms) ? settings.availableTerms : [];
  const active = settings?.activeTermLabel?.trim();
  const list = [...raw, ...(active ? [active] : []), ...DEFAULT_TERM_LABELS];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (cleaned.length < 2 || cleaned.length > 40) continue;
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      unique.push(cleaned);
    }
  }
  return unique;
}

export const VOLUNTEER_PROGRESSION_STEPS: {
  step: string;
  title: string;
  description: string;
}[] = [
  {
    step: '01',
    title: 'طالب مستكشف ومستفيد من الخدمات',
    description:
      'يستعرض الفعاليات والأخبار والبيانات الرسمية، ويحضر الورش والندوات، ويستخدم صندوق الشكاوى السري بخصوصية تامة.',
  },
  {
    step: '02',
    title: 'مشارك نشط في المبادرات التطوعية والتدريبية',
    description:
      'يسجل برقم قيده الأكاديمي دون الحاجة لعضوية مسبقة، ويحصل على بطاقة مشارك QR ويراكم خبرة عملية داخل لجان الأنشطة.',
  },
  {
    step: '03',
    title: 'عضو منتسب ومعتمد في لجنة متخصصة',
    description:
      'يتقدم بطلب الانتساب عبر البوابة مع تحديد اللجنة الأقرب لمهاراته، وبعد الاعتماد يستلم البطاقة الرسمية وتُفتح له تنبيهات الأعضاء.',
  },
  {
    step: '04',
    title: 'عضو فاعل ومنسق مهام إدارية',
    description:
      'بناءً على الالتزام التطوعي وكفاءة تنفيذ التكليفات في اللجان، يُكلّف إدارياً بمهام تنسيقية أو قيادة فرق العمل المؤقتة لخدمة طلبة الكلية.',
  },
];

export const UNION_BYLAWS_ITEMS: { title: string; details: string }[] = [
  {
    title: '1. شروط الأهلية والانتساب للاتحاد',
    details:
      'أن يكون المتقدم طالباً مقيداً بكلية تقنية المعلومات بنظام الدراسة الاعتيادي، وأن يقدم بياناته الصحيحة ورقم قيده الجامعي دون تكرار.',
  },
  {
    title: '2. معايير مراجعة الطلبات والشفافية',
    details:
      'تُراجع طلبات العضوية من قبل لجنة العضويات والأمانة العامة وفق احتياج اللجان التطوعية، مع توثيق سبب القرار كتابياً وإتاحة إعادة التقديم بعد تصحيح البيانات.',
  },
  {
    title: '3. مسار التطوع والتكليف داخل اللجان',
    details:
      'ينضم العضو إلى إحدى اللجان المتخصصة بناءً على رغبته وتقييم منسق اللجنة لجاهزيته التطوعية، ويتم التدرج نحو تنسيق الفرق عبر الأداء والالتزام الإداري الموثق.',
  },
  {
    title: '4. حقوق وواجبات العضو المعتمد',
    details:
      'يحصل العضو المعتمد على البطاقة الرقمية الرسمية وحق المشاركة في الفعاليات والمبادرات والتكليف ضمن اللجان مقابل الالتزام بالساعات التطوعية والميثاق الأخلاقي.',
  },
  {
    title: '5. المشاركة غير المشروطة في المبادرات',
    details:
      'يمكن لجميع طلبة الكلية التقديم على الدورات والمبادرات المفتوحة بالرقم الأكاديمي والاسم الرباعي حتى في فترات إغلاق الانتساب العام للاتحاد.',
  },
  {
    title: '6. النقل بين اللجان وطلبات تعديل البيانات وبدل الفاقد',
    details:
      'تُقفل البيانات الأساسية بعد اعتماد العضوية لضمان سلامة البطاقة الرسمية، ويُتاح للعضو تقديم طلب تعديل موثق أو طلب بدل فاقد مع إلغاء البطاقة السابقة تلقائياً.',
  },
  {
    title: '7. سرية الشكاوى وحماية الخصوصية',
    details:
      'تُعالج الشكاوى والمقترحات عبر قنوات معزولة لشؤون الطلاب وشؤون الطالبات برقم متابعة ورمز تحقق سري، ولا تُنشر أي بيانات شخصية للعامة بأي حال.',
  },
];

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
  | 'analytics'
  | 'budget'
  | 'audit'
  | 'committees'
  | 'broadcast'
  | 'memberships'
  | 'cards_print'
  | 'rbac'
  | 'union_plan';

export type DashboardNavGroupId = 'reports' | 'operations' | 'leadership';

export const DASHBOARD_NAV_GROUPS: {
  id: DashboardNavGroupId;
  label: string;
  hint: string;
}[] = [
  {
    id: 'reports',
    label: 'المتابعة والتقارير',
    hint: 'الأداء الشهري والميزانية وسجل الرقابة',
  },
  {
    id: 'operations',
    label: 'الأعضاء واللجان',
    hint: 'العضويات واللجان وبث التنبيهات والبطاقات',
  },
  {
    id: 'leadership',
    label: 'الإدارة العليا',
    hint: 'الأدوار والأذونات وخطة الاتحاد للرئيس',
  },
];

export const DASHBOARD_TAB_META: Record<
  DashboardSubTab,
  { group: DashboardNavGroupId; label: string; description: string }
> = {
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
  memberships: {
    group: 'operations',
    label: 'العضويات وتكليف اللجان',
    description: 'قبول طلبات الانتساب وتوزيع الأعضاء على اللجان.',
  },
  committees: {
    group: 'operations',
    label: 'اللجان والتخصصات',
    description: 'إضافة وتعديل لجان الاتحاد والأقسام العلمية بالكلية.',
  },
  broadcast: {
    group: 'operations',
    label: 'بث التنبيهات',
    description: 'إرسال إشعارات فورية موجهة للطلبة أو الأعضاء.',
  },
  cards_print: {
    group: 'operations',
    label: 'طباعة البطاقات',
    description: 'طباعة البطاقات الرسمية ومعالجة طلبات بدل الفاقد.',
  },
  rbac: {
    group: 'leadership',
    label: 'الصلاحيات والأمان',
    description: 'توزيع الأدوار والأذونات ومتابعة صمام الأمان.',
  },
  union_plan: {
    group: 'leadership',
    label: 'خطة الاتحاد',
    description: 'صياغة وتصدير خطة الاتحاد الرسمية (مرئية لرئيس الاتحاد فقط).',
  },
};

export function isDashboardSubTabVisible(params: {
  tab: DashboardSubTab;
  role: UserRole;
  grantedPermissions?: PermissionKey[];
  canManageCommittees: boolean;
  safetyValveAllowed: boolean;
  isElectorListed: boolean;
}): boolean {
  switch (params.tab) {
    case 'analytics':
    case 'budget':
    case 'audit':
      return hasMinRole(params.role, 'executive');
    case 'committees':
      return params.canManageCommittees;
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
  canManageCommittees: boolean;
  safetyValveAllowed: boolean;
  isElectorListed: boolean;
}): {
  id: DashboardNavGroupId;
  label: string;
  hint: string;
  items: DashboardSubTab[];
}[] {
  const allTabs: DashboardSubTab[] = [
    'analytics',
    'budget',
    'audit',
    'memberships',
    'committees',
    'broadcast',
    'cards_print',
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




