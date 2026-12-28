/**
 * المنطق المساعد · الصلاحيات والأمان والوصول
 * أبرز الصادرات: BOOTSTRAPPED_ADMIN_EMAIL، ROLE_LABELS، PERMISSION_DEFINITIONS، PermissionPreset، PERMISSION_PRESETS
 */
import type {
  PermissionKey,
  RoleAssignment,
  UserRole,
} from '../../types/itsu';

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
