/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: UnionPlanDepartmentCount، UnionPlanCommitteeCount، UnionPlanCommitteeExecutionRow، UnionPlanBudgetSummary، UnionPlanTasksSummary
 */
import type {
  BudgetEntry,
  Committee,
  CouncilTask,
  Initiative,
  MemberDirectoryEntry,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
} from '../../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../media/cardVerification';
import { isTaskOverdue, type MonthlyPerformanceReport } from './metrics';
import {
  getRoleLabel,
  PERMISSION_DEFINITIONS,
  PRESIDENT_INACTIVITY_THRESHOLD_DAYS,
  resolveSafetyValveElectors,
  ROLE_PERMISSIONS_MATRIX,
} from '../rbac/rbac';

export interface UnionPlanDepartmentCount {
  name: string;
  count: number;
  percentage: number;
}

export interface UnionPlanCommitteeCount {
  name: string;
  count: number;
}

export interface UnionPlanCommitteeExecutionRow {
  committeeId: string;
  committeeName: string;
  englishName: string;
  headName: string;
  isActive: boolean;
  activeMembersCount: number;
  plannedGoal: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  eventsCount: number;
  completedOutcomes: number;
  attainmentPercent: number;
  statusLabel: string;
}

export interface UnionPlanBudgetSummary {
  entriesCount: number;
  totalAllocated: number;
  totalSpent: number;
  remainingBalance: number;
  utilizationPercent: number;
}

export interface UnionPlanTasksSummary {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  completionPercent: number;
}

export interface UnionPlanPortalPillar {
  id: string;
  order: number;
  title: string;
  scope: string;
  workflow: string;
}

export const PORTAL_OPERATIONAL_ARCHITECTURE: UnionPlanPortalPillar[] = [
  {
    id: 'public_portal_verification',
    order: 1,
    title: 'البوابة العامة والتحقق الرقمي المباشر',
    scope: 'الواجهة الرئيسية، دليل الاتحاد، والتحقق من البطاقات',
    workflow:
      'يعرض الموقع حالة الانتساب والهوية المعتمدة (ITSU) والإحصائيات الحية للطلبة، ويتيح التسجيل في المبادرات برقم القيد مباشرة مع بطاقة عضوية رقمية مزوّدة برمز QR للتحقق الفوري.',
  },
  {
    id: 'committees_departments_taskforces',
    order: 2,
    title: 'هيكلة اللجان والأقسام العلمية وفرق العمل',
    scope: 'التنظيم الأكاديمي والطلابي عبر لجان الكلية',
    workflow:
      'تربط المنصة الأعضاء المعتمدين بأقسام الكلية العلمية ولجانها التنفيذية ذات الأهداف الفصلية المحددة، مع فرق عمل مؤقتة عابرة للجان لتنفيذ الفعاليات الكبرى.',
  },
  {
    id: 'tasks_archive_lifecycle',
    order: 3,
    title: 'المهام الرقابية ثلاثية الحالات والأرشيف السحابي',
    scope: 'متابعة التكليفات اليومية وتوثيق المخرجات',
    workflow:
      'تمر كل مهمة بثلاث حالات (معلقة ← قيد التنفيذ ← مكتملة)، مع فصل تسجيل مخرجات المكلّف عن صلاحية الإغلاق والاعتماد النهائي، وحفظ الوثائق في الأرشيف السحابي.',
  },
  {
    id: 'student_affairs_analytics',
    order: 4,
    title: 'شؤون الطلبة السرية ومؤشرات الأداء والميزانية',
    scope: 'قناتا الطلاب والطالبات وسجل الإنجاز المالي',
    workflow:
      'تعزل المنصة قناتي شؤون الطلبة (طلاب وطالبات) بأرقام تتبع سرية من 8 خانات، وتغذي لوحة المؤشرات تلقائياً بنسب الإنجاز والحضور ورضا الطلبة وسجل الميزانية.',
  },
  {
    id: 'rbac_safety_valve',
    order: 5,
    title: 'حوكمة الأذونات التسعة وصمام الأمان الدستوري',
    scope: 'صلاحيات المجلس واستمرارية القيادة',
    workflow:
      'يوزع النظام الصلاحيات عبر هرم إداري منضبط مع 9 أذونات تفويضية مستقلة، ويحمي استمرارية الاتحاد بصمام أمان بعد 14 يوماً من غياب القيادة بتصويت 3 أمناء ومفتاح طوارئ مشفر.',
  },
];

export interface UnionPlanSummaryData {
  generatedAtIso: string;
  generatedDateLabel: string;
  unionName: string;
  unionCode: string;
  institutionLabel: string;
  universityLabel: string;
  academicYear: string;
  officialEmail: string;
  officialDomain: string;
  presidentName: string;
  membershipRegistrationOpen: boolean;
  membershipClosedReason: string;
  portalArchitecture: UnionPlanPortalPillar[];
  departments: string[];
  safetyValve: {
    inactivityDaysThreshold: number;
    guardiansTargetCount: number;
    guardiansCount: number;
    guardianNames: string[];
    isRecoveryConfigured: boolean;
    hasActiveVote: boolean;
  };
  governance: {
    rolesCount: number;
    permissionsCount: number;
    delegatedCouncilUsersCount: number;
    roleMatrix: typeof ROLE_PERMISSIONS_MATRIX;
    permissionDefinitions: typeof PERMISSION_DEFINITIONS;
  };
  committees: {
    total: number;
    activeCount: number;
    frozenCount: number;
    totalPlannedGoals: number;
    totalCompletedOutcomes: number;
    overallAttainmentPercent: number;
    rows: UnionPlanCommitteeExecutionRow[];
  };
  tasksSummary: UnionPlanTasksSummary;
  taskForces: {
    total: number;
    activeCount: number;
    completedCount: number;
    items: TaskForce[];
  };
  initiatives: {
    total: number;
    openCount: number;
    closedCount: number;
    endedCount: number;
    items: Initiative[];
  };
  membershipStats: {
    isDetailedAvailable: boolean;
    sourceLabel: 'users' | 'directory' | 'none';
    totalRecords: number;
    activeCount: number;
    pendingCount: number;
    rejectedCount: number;
    suspendedCount: number;
    byDepartment: UnionPlanDepartmentCount[];
    byCommittee: UnionPlanCommitteeCount[];
  };
  budget: UnionPlanBudgetSummary;
  performance: MonthlyPerformanceReport;
}

export interface BuildUnionPlanParams {
  unionSettings: UnionSettings;
  committees: Committee[];
  taskForces: TaskForce[];
  initiatives: Initiative[];
  tasks?: CouncilTask[];
  budgetEntries?: BudgetEntry[];
  allUsers: UserProfile[];
  memberDirectory?: MemberDirectoryEntry[];
  allRoles: RoleAssignment[];
  safetyValveGovernance: SafetyValveGovernance | null;
  report?: MonthlyPerformanceReport | null;
  registeredMembersFallbackCount?: number;
  presidentName?: string | null;
  departmentsOverride?: string[];
  nowIso?: string;
}

const EMPTY_PERFORMANCE_REPORT: MonthlyPerformanceReport = {
  activityAndCompletionRate: 0,
  completedTasksCount: 0,
  overdueTasksCount: 0,
  totalTasksCount: 0,
  executedEventsCount: 0,
  ongoingEventsCount: 0,
  totalBeneficiaries: 0,
  attendanceReachRate: 0,
  averageSatisfactionScore: 0,
  satisfactionPercentage: 0,
  ratingsCount: 0,
  committeeRows: [],
};

export function resolveActivePresidentName(params: {
  allRoles: Pick<RoleAssignment, 'uid' | 'role' | 'displayName'>[];
  allUsers: Pick<UserProfile, 'uid' | 'fullName'>[];
  fallbackName?: string | null;
}): string {
  const presidentRole = params.allRoles.find((r) => r.role === 'super_admin');
  if (presidentRole) {
    const matchedUser = params.allUsers.find((u) => u.uid === presidentRole.uid);
    const resolved = matchedUser?.fullName?.trim() || presidentRole.displayName?.trim();
    if (resolved) return resolved;
  }
  const fallback = params.fallbackName?.trim();
  return fallback && fallback.length > 0 ? fallback : 'رئيس الاتحاد';
}

function normalizeLookupKey(value?: string | null): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function resolveCommitteeStatusLabel(params: {
  isActive: boolean;
  attainmentPercent: number;
  totalTasks: number;
  eventsCount: number;
}): string {
  if (!params.isActive) return 'مجمّدة مؤقتاً';
  if (params.attainmentPercent >= 100) return 'مكتمل الهدف';
  if (params.attainmentPercent >= 50) return 'على المسار';
  if (params.totalTasks > 0 || params.eventsCount > 0) return 'قيد التنفيذ';
  return 'بانتظار الإطلاق';
}

export function buildUnionPlanData(params: BuildUnionPlanParams): UnionPlanSummaryData {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const effectiveNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const generatedDateLabel = nowIso.slice(0, 10);
  const brand = params.unionSettings.brandIdentity;

  const unionName = brand?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = (brand?.unionCode?.trim() || 'ITSU').toUpperCase();
  const institutionLabel = brand?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const universityLabel = brand?.universityLabel?.trim() || 'جامعة سبها';
  const academicYear =
    params.unionSettings.activeTermLabel?.trim() ||
    brand?.academicYear?.trim() ||
    'ربيع 2026';
  const officialEmail = brand?.officialEmail?.trim() || 'itsu@fit.sebhau.edu.ly';
  const officialDomain = brand?.officialDomain?.trim() || OFFICIAL_PORTAL_DISPLAY;

  const departments = Array.from(
    new Set(
      (params.departmentsOverride && params.departmentsOverride.length > 0
        ? params.departmentsOverride
        : params.unionSettings.departments ?? []
      )
        .map((d) => d.trim())
        .filter(Boolean)
    )
  );

  const sortedCommittees = params.committees.slice().sort((a, b) => a.order - b.order);
  const activeCommitteesCount = sortedCommittees.filter((c) => c.isActive !== false).length;
  const frozenCommitteesCount = sortedCommittees.length - activeCommitteesCount;

  // Real active member pool (from full users or directory fallback)
  const hasFullUsers = params.allUsers.length > 0;
  const directoryEntries = params.memberDirectory ?? [];
  const activeUsers = params.allUsers.filter((u) => u.membershipStatus === 'active');
  const pendingUsers = params.allUsers.filter((u) => u.membershipStatus === 'pending');
  const rejectedUsers = params.allUsers.filter((u) => u.membershipStatus === 'rejected');
  const suspendedUsers = params.allUsers.filter((u) => u.membershipStatus === 'suspended');

  const activeDirectoryPool = directoryEntries.filter(
    (d) => d.membershipStatus === 'active'
  );

  const memberPool: Array<{ department?: string; committeeInterest?: string }> = hasFullUsers
    ? activeUsers.map((u) => ({
        department: u.department,
        committeeInterest: u.committeeInterest,
      }))
    : activeDirectoryPool.map((d) => ({
        department: d.department,
        committeeInterest: d.committeeInterest,
      }));

  const sourceLabel: 'users' | 'directory' | 'none' = hasFullUsers
    ? 'users'
    : activeDirectoryPool.length > 0
      ? 'directory'
      : 'none';
  const isDetailedAvailable = sourceLabel !== 'none';

  const activeMembersCount = isDetailedAvailable
    ? memberPool.length
    : Math.max(0, params.registeredMembersFallbackCount ?? 0);

  // Department member counts
  const deptKeyToCanonical = new Map<string, string>();
  const deptCountMap = new Map<string, number>();
  for (const dept of departments) {
    deptCountMap.set(dept, 0);
    deptKeyToCanonical.set(normalizeLookupKey(dept), dept);
  }
  for (const member of memberPool) {
    const rawDept = member.department?.trim() ?? '';
    if (!rawDept) {
      deptCountMap.set('غير محدد', (deptCountMap.get('غير محدد') ?? 0) + 1);
      continue;
    }
    const matched = deptKeyToCanonical.get(normalizeLookupKey(rawDept)) ?? rawDept;
    deptCountMap.set(matched, (deptCountMap.get(matched) ?? 0) + 1);
  }

  const byDepartment: UnionPlanDepartmentCount[] = Array.from(deptCountMap.entries()).map(
    ([name, count]) => ({
      name,
      count,
      percentage:
        activeMembersCount > 0 ? Math.round((count / activeMembersCount) * 100) : 0,
    })
  );

  // Committee member counts (match committee name, id, or englishName)
  const commKeyToCanonical = new Map<string, string>();
  const commCountMap = new Map<string, number>();
  for (const comm of sortedCommittees) {
    commCountMap.set(comm.name, 0);
    commKeyToCanonical.set(normalizeLookupKey(comm.name), comm.name);
    commKeyToCanonical.set(normalizeLookupKey(comm.id), comm.name);
    if (comm.englishName?.trim()) {
      commKeyToCanonical.set(normalizeLookupKey(comm.englishName), comm.name);
    }
  }

  for (const member of memberPool) {
    const rawComm = member.committeeInterest?.trim() ?? '';
    if (!rawComm) {
      commCountMap.set('غير معيّن في لجنة', (commCountMap.get('غير معيّن في لجنة') ?? 0) + 1);
      continue;
    }
    const matched = commKeyToCanonical.get(normalizeLookupKey(rawComm)) ?? rawComm;
    commCountMap.set(matched, (commCountMap.get(matched) ?? 0) + 1);
  }

  const byCommittee: UnionPlanCommitteeCount[] = Array.from(commCountMap.entries()).map(
    ([name, count]) => ({ name, count })
  );

  // Live tasks aggregation
  const tasksList = params.tasks ?? [];
  const activeTermTasks =
    params.unionSettings.activeTermLabel?.trim()
      ? tasksList.filter(
          (t) =>
            !t.termLabel?.trim() ||
            t.termLabel.trim() === params.unionSettings.activeTermLabel?.trim()
        )
      : tasksList;

  const taskCompletedFromList = activeTermTasks.filter((t) => t.status === 'completed').length;
  const taskInProgressFromList = activeTermTasks.filter((t) => t.status === 'in_progress').length;
  const taskPendingFromList = activeTermTasks.filter((t) => t.status === 'pending').length;
  const taskOverdueFromList = activeTermTasks.filter((t) =>
    isTaskOverdue(t.dueDate, t.status, effectiveNowMs)
  ).length;

  const performance = params.report ?? EMPTY_PERFORMANCE_REPORT;
  const totalTasks =
    activeTermTasks.length > 0 ? activeTermTasks.length : performance.totalTasksCount;
  const completedTasks =
    activeTermTasks.length > 0 ? taskCompletedFromList : performance.completedTasksCount;
  const overdueTasks =
    activeTermTasks.length > 0 ? taskOverdueFromList : performance.overdueTasksCount;
  const inProgressTasks =
    activeTermTasks.length > 0
      ? taskInProgressFromList
      : performance.committeeRows.reduce((acc, r) => acc + r.inProgressTasks, 0);
  const pendingTasks =
    activeTermTasks.length > 0
      ? taskPendingFromList
      : performance.committeeRows.reduce((acc, r) => acc + r.pendingTasks, 0);

  const tasksSummary: UnionPlanTasksSummary = {
    total: totalTasks,
    completed: completedTasks,
    inProgress: inProgressTasks,
    pending: pendingTasks,
    overdue: overdueTasks,
    completionPercent:
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
  };

  // Committee execution rows connecting plannedGoal, real members, tasks, and events
  const committeeRows: UnionPlanCommitteeExecutionRow[] = sortedCommittees.map((c) => {
    const reportRow = performance.committeeRows.find(
      (r) =>
        r.committeeId === c.id ||
        normalizeLookupKey(r.committeeName) === normalizeLookupKey(c.name)
    );
    const commTasks = activeTermTasks.filter(
      (t) =>
        t.committeeId === c.id ||
        normalizeLookupKey(t.committeeName) === normalizeLookupKey(c.name)
    );

    const rowTotalTasks = reportRow ? reportRow.totalTasks : commTasks.length;
    const rowCompletedTasks = reportRow
      ? reportRow.completedTasks
      : commTasks.filter((t) => t.status === 'completed').length;
    const rowInProgressTasks = reportRow
      ? reportRow.inProgressTasks
      : commTasks.filter((t) => t.status === 'in_progress').length;
    const rowPendingTasks = reportRow
      ? reportRow.pendingTasks
      : commTasks.filter((t) => t.status === 'pending').length;
    const rowOverdueTasks = reportRow
      ? reportRow.overdueTasks
      : commTasks.filter((t) => isTaskOverdue(t.dueDate, t.status, effectiveNowMs)).length;
    const eventsCount = reportRow?.eventsCount ?? 0;

    const plannedGoal = Math.max(1, c.plannedGoal);
    const completedOutcomes = rowCompletedTasks + eventsCount;
    const attainmentPercent = Math.min(
      100,
      Math.round((completedOutcomes / plannedGoal) * 100)
    );
    const isActive = c.isActive !== false;

    return {
      committeeId: c.id,
      committeeName: c.name,
      englishName: c.englishName,
      headName: c.headName,
      isActive,
      activeMembersCount: commCountMap.get(c.name) ?? 0,
      plannedGoal,
      totalTasks: rowTotalTasks,
      completedTasks: rowCompletedTasks,
      inProgressTasks: rowInProgressTasks,
      pendingTasks: rowPendingTasks,
      overdueTasks: rowOverdueTasks,
      eventsCount,
      completedOutcomes,
      attainmentPercent,
      statusLabel: resolveCommitteeStatusLabel({
        isActive,
        attainmentPercent,
        totalTasks: rowTotalTasks,
        eventsCount,
      }),
    };
  });

  const activeRows = committeeRows.filter((r) => r.isActive);
  const totalPlannedGoals = activeRows.reduce((acc, r) => acc + r.plannedGoal, 0);
  const totalCompletedOutcomes = activeRows.reduce((acc, r) => acc + r.completedOutcomes, 0);
  const overallAttainmentPercent =
    totalPlannedGoals > 0
      ? Math.min(100, Math.round((totalCompletedOutcomes / totalPlannedGoals) * 100))
      : 0;

  // Task Forces & Initiatives
  const activeTaskForcesCount = params.taskForces.filter((tf) => tf.status === 'active').length;
  const completedTaskForcesCount = params.taskForces.length - activeTaskForcesCount;

  const openInitiativesCount = params.initiatives.filter((i) => i.status === 'open').length;
  const closedInitiativesCount = params.initiatives.filter(
    (i) => i.status === 'registration_closed'
  ).length;
  const endedInitiativesCount = params.initiatives.filter((i) => i.status === 'ended').length;

  // Budget ledger summary
  const budgetEntries = params.budgetEntries ?? [];
  const totalAllocated = budgetEntries
    .filter((b) => b.type === 'allocation')
    .reduce((acc, b) => acc + Math.max(0, Number(b.amount) || 0), 0);
  const totalSpent = budgetEntries
    .filter((b) => b.type === 'expense')
    .reduce((acc, b) => acc + Math.max(0, Number(b.amount) || 0), 0);
  const remainingBalance = totalAllocated - totalSpent;
  const utilizationPercent =
    totalAllocated > 0 ? Math.min(100, Math.round((totalSpent / totalAllocated) * 100)) : 0;

  // Safety Valve & Governance
  const electors = resolveSafetyValveElectors({
    roles: params.allRoles,
    users: params.allUsers,
    selectedGuardianUids: params.safetyValveGovernance?.selectedGuardianUids,
  });

  const livePresidentName = params.presidentName?.trim() || 'رئيس اتحاد الطلبة';

  const delegatedCouncilUsersCount = params.allRoles.filter(
    (r) =>
      r.role !== 'super_admin' &&
      Array.isArray(r.grantedPermissions) &&
      r.grantedPermissions.length > 0
  ).length;

  return {
    generatedAtIso: nowIso,
    generatedDateLabel,
    unionName,
    unionCode,
    institutionLabel,
    universityLabel,
    academicYear,
    officialEmail,
    officialDomain,
    presidentName: livePresidentName,
    membershipRegistrationOpen: params.unionSettings.membershipRegistrationOpen,
    membershipClosedReason: params.unionSettings.membershipClosedReason?.trim() ?? '',
    portalArchitecture: PORTAL_OPERATIONAL_ARCHITECTURE.map((pillar) => ({ ...pillar })),
    departments,
    safetyValve: {
      inactivityDaysThreshold: PRESIDENT_INACTIVITY_THRESHOLD_DAYS,
      guardiansTargetCount: 3,
      guardiansCount: electors.length,
      guardianNames: electors.map(
        (e) => `${e.displayName || e.uid} (${getRoleLabel(e.role)})`
      ),
      isRecoveryConfigured: Boolean(params.safetyValveGovernance?.isRecoveryConfigured),
      hasActiveVote: Boolean(params.safetyValveGovernance?.activeVote),
    },
    governance: {
      rolesCount: ROLE_PERMISSIONS_MATRIX.length,
      permissionsCount: PERMISSION_DEFINITIONS.length,
      delegatedCouncilUsersCount,
      roleMatrix: ROLE_PERMISSIONS_MATRIX,
      permissionDefinitions: PERMISSION_DEFINITIONS,
    },
    committees: {
      total: sortedCommittees.length,
      activeCount: activeCommitteesCount,
      frozenCount: frozenCommitteesCount,
      totalPlannedGoals,
      totalCompletedOutcomes,
      overallAttainmentPercent,
      rows: committeeRows,
    },
    tasksSummary,
    taskForces: {
      total: params.taskForces.length,
      activeCount: activeTaskForcesCount,
      completedCount: completedTaskForcesCount,
      items: params.taskForces,
    },
    initiatives: {
      total: params.initiatives.length,
      openCount: openInitiativesCount,
      closedCount: closedInitiativesCount,
      endedCount: endedInitiativesCount,
      items: params.initiatives,
    },
    membershipStats: {
      isDetailedAvailable,
      sourceLabel,
      totalRecords: hasFullUsers ? params.allUsers.length : activeMembersCount,
      activeCount: activeMembersCount,
      pendingCount: pendingUsers.length,
      rejectedCount: rejectedUsers.length,
      suspendedCount: suspendedUsers.length,
      byDepartment,
      byCommittee,
    },
    budget: {
      entriesCount: budgetEntries.length,
      totalAllocated,
      totalSpent,
      remainingBalance,
      utilizationPercent,
    },
    performance,
  };
}

export function formatUnionPlanJson(data: UnionPlanSummaryData): string {
  const operationalExport = {
    schemaVersion: '1.0-itsu-operational',
    exportedAt: data.generatedAtIso,
    identity: {
      unionName: data.unionName,
      unionCode: data.unionCode,
      institutionLabel: data.institutionLabel,
      universityLabel: data.universityLabel,
      academicYear: data.academicYear,
      officialEmail: data.officialEmail,
      officialDomain: data.officialDomain,
      presidentName: data.presidentName,
      membershipRegistrationOpen: data.membershipRegistrationOpen,
    },
    portalArchitecture: data.portalArchitecture,
    kpis: {
      activeMembersCount: data.membershipStats.activeCount,
      pendingMembersCount: data.membershipStats.pendingCount,
      activeCommitteesCount: data.committees.activeCount,
      overallGoalAttainmentPercent: data.committees.overallAttainmentPercent,
      tasksCompletionPercent: data.tasksSummary.completionPercent,
      executedEventsCount: data.performance.executedEventsCount,
      totalBeneficiaries: data.performance.totalBeneficiaries,
      satisfactionPercentage: data.performance.satisfactionPercentage,
      activeTaskForcesCount: data.taskForces.activeCount,
      openInitiativesCount: data.initiatives.openCount,
    },
    departments: data.membershipStats.byDepartment,
    committeesExecution: data.committees.rows,
    taskForces: data.taskForces.items.map((tf) => ({
      id: tf.id,
      title: tf.title,
      committeeName: tf.committeeName,
      coordinatorName: tf.coordinatorName,
      status: tf.status,
    })),
    initiatives: data.initiatives.items.map((init) => ({
      id: init.id,
      title: init.title,
      category: init.category,
      committeeName: init.committeeName,
      dateLabel: init.dateLabel,
      capacity: init.capacity,
      acceptedCount: init.acceptedCount ?? 0,
      status: init.status,
    })),
    budget: data.budget,
    governance: {
      rolesCount: data.governance.rolesCount,
      delegatedPermissionsCount: data.governance.permissionsCount,
      delegatedPermissions: data.governance.permissionDefinitions.map((p) => p.key),
      delegatedCouncilUsersCount: data.governance.delegatedCouncilUsersCount,
      safetyValveInactivityDays: data.safetyValve.inactivityDaysThreshold,
      guardiansCount: data.safetyValve.guardiansCount,
      isRecoveryConfigured: data.safetyValve.isRecoveryConfigured,
    },
  };
  return JSON.stringify(operationalExport, null, 2);
}

export function formatUnionPlanMarkdown(data: UnionPlanSummaryData): string {
  const lines: string[] = [];

  lines.push(`# الخطة التشغيلية التنفيذية — ${data.unionName} (${data.unionCode})`);
  lines.push('');
  lines.push(`- **الكلية والجامعة:** ${data.institutionLabel} — ${data.universityLabel}`);
  lines.push(`- **الفصل / العام الدراسي:** ${data.academicYear}`);
  lines.push(`- **الاعتماد:** ${data.presidentName}`);
  lines.push(`- **البريد والنطاق الرسمي:** ${data.officialEmail} · ${data.officialDomain}`);
  lines.push(
    `- **باب الانتساب:** ${
      data.membershipRegistrationOpen
        ? 'مفتوح للطلبة'
        : `مغلق (${data.membershipClosedReason || 'بقرار إداري'})`
    }`
  );
  lines.push(`- **تاريخ الاستخراج:** ${data.generatedDateLabel}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  lines.push('## أولاً: هيكلية المنصة وآلية عملها');
  for (const pillar of data.portalArchitecture) {
    lines.push(`${pillar.order}. **${pillar.title}** (${pillar.scope}): ${pillar.workflow}`);
  }
  lines.push('');

  lines.push('## ثانياً: الخطة التشغيلية والبيانات الحية');
  lines.push('### 1. مؤشرات التنفيذ الحالية');
  lines.push(`- **الأعضاء المعتمدون:** ${data.membershipStats.activeCount} عضو (طلبات قيد المراجعة: ${data.membershipStats.pendingCount})`);
  lines.push(`- **اللجان التنفيذية:** ${data.committees.activeCount} مفعّلة من أصل ${data.committees.total} (نسبة تحقيق الأهداف: ${data.committees.overallAttainmentPercent}%)`);
  lines.push(`- **مهام المجلس:** ${data.tasksSummary.completed} مكتملة من ${data.tasksSummary.total} (${data.tasksSummary.completionPercent}% · متأخرة: ${data.tasksSummary.overdue})`);
  lines.push(`- **الفعاليات والمستفيدون:** ${data.performance.executedEventsCount} فعالية منجزة · ${data.performance.totalBeneficiaries} مستفيد · رضا ${data.performance.satisfactionPercentage}%`);
  lines.push(`- **الميزانية التشغيلية:** المخصص ${data.budget.totalAllocated} · المصروف ${data.budget.totalSpent} · المتاح ${data.budget.remainingBalance}`);
  lines.push('');

  lines.push('### 2. خطة اللجان التنفيذية والأهداف الشهرية');
  if (data.committees.rows.length === 0) {
    lines.push('لا توجد لجان مسجلة حالياً.');
  } else {
    lines.push('| اللجنة | المنسق | الأعضاء الفعليون | المهام (مكتمل/إجمالي) | الفعاليات | الهدف | الإنجاز | الحالة |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const r of data.committees.rows) {
      lines.push(
        `| ${r.committeeName} | ${r.headName} | ${r.activeMembersCount} | ${r.completedTasks}/${r.totalTasks} | ${r.eventsCount} | ${r.plannedGoal} | ${r.attainmentPercent}% | ${r.statusLabel} |`
      );
    }
  }
  lines.push('');

  lines.push(`## 3. توزيع الأعضاء المعتمدين حسب الأقسام العلمية (${data.membershipStats.byDepartment.length})`);
  for (const dept of data.membershipStats.byDepartment) {
    lines.push(`- **${dept.name}:** ${dept.count} عضو (${dept.percentage}%)`);
  }
  lines.push('');

  lines.push('## 4. فرق العمل المؤقتة والمبادرات الطلابية');
  lines.push(`- **فرق العمل:** ${data.taskForces.activeCount} نشطة · ${data.taskForces.completedCount} منجزة (الإجمالي ${data.taskForces.total})`);
  for (const tf of data.taskForces.items) {
    lines.push(`  - ${tf.title} — ${tf.committeeName} (${tf.status === 'active' ? 'نشطة' : 'منجزة'})`);
  }
  lines.push(`- **المبادرات والدورات:** ${data.initiatives.openCount} مفتوحة · ${data.initiatives.closedCount} مغلق التسجيل · ${data.initiatives.endedCount} منتهية (الإجمالي ${data.initiatives.total})`);
  for (const init of data.initiatives.items) {
    lines.push(
      `  - ${init.title} [${init.category}] — ${init.committeeName} (${init.acceptedCount ?? 0}/${init.capacity})`
    );
  }
  lines.push('');

  lines.push(`## 5. الحوكمة والصلاحيات (${data.governance.rolesCount} أدوار و ${data.governance.permissionsCount} أذونات تفويضية)`);
  lines.push(
    `- **صمام الأمان:** ${data.safetyValve.guardiansCount} أمناء من أصل ${data.safetyValve.guardiansTargetCount} · مهلة التفعيل ${data.safetyValve.inactivityDaysThreshold} يوماً · مفتاح الاسترداد: ${
      data.safetyValve.isRecoveryConfigured ? 'مهيأ' : 'غير مهيأ'
    }`
  );
  if (data.safetyValve.guardianNames.length > 0) {
    lines.push(`- **الأمناء المعينون:** ${data.safetyValve.guardianNames.join('، ')}`);
  }
  lines.push(`- **الأعضاء المفوّضون بأذونات إضافية:** ${data.governance.delegatedCouncilUsersCount}`);
  lines.push('');
  lines.push(`**الأذونات التفويضية المستقلة (${data.governance.permissionsCount} أذونات):**`);
  data.governance.permissionDefinitions.forEach((p, idx) => {
    lines.push(`${idx + 1}. **${p.label}:** ${p.description}`);
  });

  return lines.join('\n');
}

export function formatUnionPlanPlainText(data: UnionPlanSummaryData): string {
  const lines: string[] = [];
  const sep = '================================================================';
  const subSep = '----------------------------------------------------------------';

  lines.push(sep);
  lines.push(`الخطة التشغيلية التنفيذية — ${data.unionName} (${data.unionCode})`);
  lines.push(sep);
  lines.push(`الكلية والجامعة: ${data.institutionLabel} — ${data.universityLabel}`);
  lines.push(`الفصل الدراسي: ${data.academicYear}`);
  lines.push(`الاعتماد: ${data.presidentName}`);
  lines.push(`البريد والنطاق: ${data.officialEmail} | ${data.officialDomain}`);
  lines.push(
    `حالة الانتساب: ${
      data.membershipRegistrationOpen ? 'مفتوح للطلبة' : 'مغلق مؤقتاً'
    }`
  );
  lines.push(`تاريخ التصدير: ${data.generatedDateLabel}`);
  lines.push('');

  lines.push('أولاً: هيكلية المنصة وطريقة عملها');
  lines.push(subSep);
  data.portalArchitecture.forEach((pillar) => {
    lines.push(`${pillar.order}) ${pillar.title} [${pillar.scope}]`);
    lines.push(`   ${pillar.workflow}`);
  });
  lines.push('');

  lines.push('ثانياً: ملخص الأداء التشغيلي والمالي الحي');
  lines.push(subSep);
  lines.push(
    `الأعضاء المعتمدون: ${data.membershipStats.activeCount} (قيد المراجعة: ${data.membershipStats.pendingCount})`
  );
  lines.push(
    `اللجان المفعّلة: ${data.committees.activeCount}/${data.committees.total} | تحقيق الأهداف: ${data.committees.overallAttainmentPercent}%`
  );
  lines.push(
    `مهام المجلس: ${data.tasksSummary.completed}/${data.tasksSummary.total} (${data.tasksSummary.completionPercent}%) | متأخرة: ${data.tasksSummary.overdue}`
  );
  lines.push(
    `الفعاليات المنجزة: ${data.performance.executedEventsCount} | المستفيدون: ${data.performance.totalBeneficiaries} | الرضا: ${data.performance.satisfactionPercentage}%`
  );
  lines.push(
    `الميزانية: المخصص ${data.budget.totalAllocated} | المصروف ${data.budget.totalSpent} | المتبقي ${data.budget.remainingBalance}`
  );
  lines.push('');

  lines.push('2. متابعة أهداف اللجان التنفيذية');
  lines.push(subSep);
  if (data.committees.rows.length === 0) {
    lines.push('لا توجد لجان مسجلة حالياً.');
  } else {
    data.committees.rows.forEach((r, idx) => {
      lines.push(
        `${idx + 1}) ${r.committeeName} — المنسق: ${r.headName} | الأعضاء: ${r.activeMembersCount} | المنجز: ${r.completedOutcomes}/${r.plannedGoal} (${r.attainmentPercent}%) | ${r.statusLabel}`
      );
    });
  }
  lines.push('');

  lines.push(`3. توزيع الأعضاء حسب الأقسام العلمية (${data.membershipStats.byDepartment.length})`);
  lines.push(subSep);
  data.membershipStats.byDepartment.forEach((d, idx) => {
    lines.push(`${idx + 1}) ${d.name}: ${d.count} عضو (${d.percentage}%)`);
  });
  lines.push('');

  lines.push('4. فرق العمل المؤقتة والمبادرات');
  lines.push(subSep);
  lines.push(
    `فرق العمل: ${data.taskForces.activeCount} نشطة | ${data.taskForces.completedCount} منجزة`
  );
  lines.push(
    `المبادرات: ${data.initiatives.openCount} مفتوحة | ${data.initiatives.closedCount} مغلقة | ${data.initiatives.endedCount} منتهية`
  );
  lines.push('');

  lines.push(
    `5. حوكمة الصلاحيات (${data.governance.rolesCount} أدوار و ${data.governance.permissionsCount} أذونات) واستمرارية الرئاسة`
  );
  lines.push(subSep);
  lines.push(
    `استمرارية الرئاسة: ${data.safetyValve.guardiansCount}/${data.safetyValve.guardiansTargetCount} مسؤولين | المهلة ${data.safetyValve.inactivityDaysThreshold} يوماً`
  );
  data.governance.permissionDefinitions.forEach((p, idx) => {
    lines.push(`${idx + 1}) ${p.label}: ${p.description}`);
  });
  lines.push(sep);

  return lines.join('\n');
}
