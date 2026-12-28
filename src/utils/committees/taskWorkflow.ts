/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: MilestoneProgressSummary، TaskCapabilityDefinition، TASK_CAPABILITY_DEFINITIONS، getTaskCapabilityMeta، getTaskCapabilityLabel
 */
import type {
  AcademicEvent,
  CouncilTask,
  Initiative,
  NavSection,
  TaskCapability,
  TaskMilestone,
  TaskStatus,
  UserRole,
} from '../../types/itsu';
import { isTaskOverdue, parseDueDateEndMs } from '../management/metrics';
import { hasMinRole } from '../rbac/rbacPermissions';

export interface MilestoneProgressSummary {
  total: number;
  done: number;
  percent: number;
}

export interface TaskCapabilityDefinition {
  key: TaskCapability;
  label: string;
  shortLabel: string;
  description: string;
  targetSection: NavSection | null;
}

export const TASK_CAPABILITY_DEFINITIONS: readonly TaskCapabilityDefinition[] = [
  {
    key: 'none',
    label: 'تنفيذ عادي بدون صلاحية إضافية',
    shortLabel: 'مهمة اعتيادية',
    description: 'تكليف تنفيذي اعتيادي يتابع خطواته عبر المهمة دون فتح أدوات إضافية.',
    targetSection: null,
  },
  {
    key: 'event_attendance_qr',
    label: 'تحضير المشاركين بماسح QR',
    shortLabel: 'ماسح حضور QR',
    description: 'يفتح للمكلّف أداة مسح رمز QR وتسجيل حضور الطلبة في الفعالية أو المبادرة المرتبطة.',
    targetSection: 'events',
  },
  {
    key: 'media_upload',
    label: 'رفع صور التغطية للمعرض الإعلامي',
    shortLabel: 'توثيق ورفع صور',
    description: 'يفتح مؤقتاً قسم رفع التغطيات المصورة في معرض فريق الإعلام طوال سريان المهمة.',
    targetSection: 'media_admin',
  },
  {
    key: 'initiative_review',
    label: 'إدارة ومراجعة متقدمي المبادرة',
    shortLabel: 'إدارة المبادرة',
    description: 'يخوّل المكلّف مراجعة قائمة المشاركين، إدارة جلسات المبادرة، والتحضير الميداني.',
    targetSection: 'initiatives',
  },
  {
    key: 'certificates_issue',
    label: 'إصدار شهادات التقدير في الاستوديو',
    shortLabel: 'إصدار الشهادات',
    description: 'يفتح مؤقتاً استوديو التصميم وإصدار شهادات الشكر والهوية البصرية للمشاركين.',
    targetSection: 'media_studio',
  },
] as const;

export function getTaskCapabilityMeta(
  capability?: TaskCapability | null
): TaskCapabilityDefinition {
  const key = capability ?? 'none';
  return (
    TASK_CAPABILITY_DEFINITIONS.find((item) => item.key === key) ??
    TASK_CAPABILITY_DEFINITIONS[0]
  );
}

export function getTaskCapabilityLabel(capability?: TaskCapability | null): string {
  return getTaskCapabilityMeta(capability).shortLabel;
}

export function isTaskActiveStatus(status: TaskStatus): boolean {
  return status === 'pending' || status === 'in_progress' || status === 'submitted_review';
}

export function getTaskParticipantUids(
  task: Pick<CouncilTask, 'assigneeUid' | 'coAssigneeUids'>
): string[] {
  const unique = new Set<string>();
  if (task.assigneeUid?.trim()) {
    unique.add(task.assigneeUid.trim());
  }
  if (Array.isArray(task.coAssigneeUids)) {
    for (const uid of task.coAssigneeUids) {
      if (typeof uid === 'string' && uid.trim()) {
        unique.add(uid.trim());
      }
    }
  }
  return Array.from(unique);
}

export function isTaskParticipant(
  task: Pick<CouncilTask, 'assigneeUid' | 'coAssigneeUids'>,
  uid?: string | null
): boolean {
  const cleaned = uid?.trim();
  if (!cleaned) return false;
  return getTaskParticipantUids(task).includes(cleaned);
}

export function isTaskReadyToAccept(
  task: Pick<CouncilTask, 'status' | 'assigneeUid' | 'coAssigneeUids'>,
  uid?: string | null
): boolean {
  return task.status === 'pending' && isTaskParticipant(task, uid);
}

export function calcTaskMilestoneProgress(
  milestones?: TaskMilestone[] | null
): MilestoneProgressSummary {
  if (!Array.isArray(milestones) || milestones.length === 0) {
    return { total: 0, done: 0, percent: 0 };
  }
  const total = milestones.length;
  const done = milestones.filter((m) => Boolean(m.completed)).length;
  const percent = Math.round((done / total) * 100);
  return { total, done, percent };
}

export function sanitizeMilestones(milestones: TaskMilestone[]): TaskMilestone[] {
  const seen = new Set<string>();
  const cleaned: TaskMilestone[] = [];
  for (const item of milestones) {
    const title = item.title.trim().slice(0, 120);
    if (title.length < 2) continue;
    const id = item.id.trim() || `ms_${cleaned.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    cleaned.push({
      id,
      title,
      completed: Boolean(item.completed),
      ...(item.completedAt ? { completedAt: item.completedAt } : {}),
      ...(item.completedByUid ? { completedByUid: item.completedByUid } : {}),
    });
    if (cleaned.length >= 20) break;
  }
  return cleaned;
}

export function canReopenCompletedTask(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function getAllowedNextTaskStatuses(
  currentStatus: TaskStatus,
  userRole: UserRole,
  options?: { canManageTask?: boolean }
): TaskStatus[] {
  const isLeader =
    options?.canManageTask !== undefined
      ? options.canManageTask
      : hasMinRole(userRole, 'committee_deputy');

  switch (currentStatus) {
    case 'pending':
      return isLeader ? ['pending', 'in_progress', 'cancelled'] : ['pending', 'in_progress'];
    case 'in_progress':
      return isLeader
        ? ['in_progress', 'submitted_review', 'completed', 'pending', 'cancelled']
        : ['in_progress', 'submitted_review', 'pending'];
    case 'submitted_review':
      return isLeader
        ? ['submitted_review', 'completed', 'in_progress', 'cancelled']
        : ['submitted_review', 'in_progress'];
    case 'completed':
      // Completed tasks cannot freely regress via a dropdown; leaders reopen with explicit documented reason.
      return ['completed'];
    case 'cancelled':
      return ['cancelled'];
  }
}

export function canHardDeleteTask(taskStatus: TaskStatus, userRole: UserRole): boolean {
  if (userRole === 'super_admin') {
    return true;
  }
  return hasMinRole(userRole, 'committee_deputy') && taskStatus === 'pending';
}

export function canCancelTask(taskStatus: TaskStatus, userRole: UserRole): boolean {
  if (!hasMinRole(userRole, 'committee_deputy')) {
    return false;
  }
  return (
    taskStatus === 'pending' ||
    taskStatus === 'in_progress' ||
    taskStatus === 'submitted_review'
  );
}

export interface ActiveTaskCapabilitiesSummary {
  activeGrantTasks: CouncilTask[];
  capabilities: TaskCapability[];
  mediaUploadTaskId: string | null;
  certificatesTaskId: string | null;
  eventQrIds: string[];
  initiativeReviewIds: string[];
  hasCapability: (capability: TaskCapability, linkedActivityId?: string) => boolean;
}

export function resolveActiveTaskCapabilities(
  tasks: CouncilTask[],
  uid?: string | null
): ActiveTaskCapabilitiesSummary {
  const cleanedUid = uid?.trim();
  if (!cleanedUid) {
    return {
      activeGrantTasks: [],
      capabilities: [],
      mediaUploadTaskId: null,
      certificatesTaskId: null,
      eventQrIds: [],
      initiativeReviewIds: [],
      hasCapability: () => false,
    };
  }

  const activeGrantTasks = tasks.filter(
    (task) =>
      isTaskActiveStatus(task.status) &&
      Boolean(task.grantedCapability) &&
      task.grantedCapability !== 'none' &&
      isTaskParticipant(task, cleanedUid)
  );

  const capabilitiesSet = new Set<TaskCapability>();
  const eventQrSet = new Set<string>();
  const initiativeReviewSet = new Set<string>();
  let mediaUploadTaskId: string | null = null;
  let certificatesTaskId: string | null = null;

  for (const task of activeGrantTasks) {
    const cap = task.grantedCapability ?? 'none';
    if (cap === 'none') continue;
    capabilitiesSet.add(cap);
    if (cap === 'media_upload' && !mediaUploadTaskId) {
      mediaUploadTaskId = task.id;
    }
    if (cap === 'certificates_issue' && !certificatesTaskId) {
      certificatesTaskId = task.id;
    }
    if (cap === 'event_attendance_qr') {
      if (task.linkedEventId?.trim()) eventQrSet.add(task.linkedEventId.trim());
      if (task.linkedInitiativeId?.trim()) eventQrSet.add(task.linkedInitiativeId.trim());
    }
    if (cap === 'initiative_review' && task.linkedInitiativeId?.trim()) {
      initiativeReviewSet.add(task.linkedInitiativeId.trim());
    }
  }

  const eventQrIds = Array.from(eventQrSet);
  const initiativeReviewIds = Array.from(initiativeReviewSet);
  const capabilities = Array.from(capabilitiesSet);

  return {
    activeGrantTasks,
    capabilities,
    mediaUploadTaskId,
    certificatesTaskId,
    eventQrIds,
    initiativeReviewIds,
    hasCapability: (capability: TaskCapability, linkedActivityId?: string) => {
      if (capability === 'none') return false;
      if (!capabilitiesSet.has(capability)) return false;
      if (!linkedActivityId) return true;
      if (capability === 'event_attendance_qr') {
        return eventQrSet.has(linkedActivityId);
      }
      if (capability === 'initiative_review') {
        return initiativeReviewSet.has(linkedActivityId);
      }
      return true;
    },
  };
}

export interface ActionRequiredQueue {
  unaccepted: CouncilTask[];
  awaitingReview: CouncilTask[];
  urgentOrOverdue: CouncilTask[];
  totalCount: number;
}

export function buildActionRequiredQueue(params: {
  tasks: CouncilTask[];
  uid?: string | null;
  role: UserRole;
  committeeId?: string | null;
  nowMs?: number;
}): ActionRequiredQueue {
  const { tasks, uid, role, committeeId, nowMs = Date.now() } = params;
  const cleanedUid = uid?.trim();
  if (!cleanedUid) {
    return { unaccepted: [], awaitingReview: [], urgentOrOverdue: [], totalCount: 0 };
  }

  const isLeader = hasMinRole(role, 'committee_deputy');
  const isExecutive = hasMinRole(role, 'executive');
  const seenIds = new Set<string>();

  const unaccepted = tasks.filter(
    (task) => task.status === 'pending' && isTaskParticipant(task, cleanedUid)
  );
  for (const t of unaccepted) seenIds.add(t.id);

  const cleanCommittee = committeeId?.trim() || '';
  const canLeadTask = (task: CouncilTask) =>
    isExecutive || (cleanCommittee !== '' && task.committeeId === cleanCommittee);

  const awaitingReview = isLeader
    ? tasks.filter((task) => task.status === 'submitted_review' && canLeadTask(task))
    : [];
  for (const t of awaitingReview) seenIds.add(t.id);

  const urgentOrOverdue = tasks
    .filter((task) => {
      if (seenIds.has(task.id)) return false;
      if (!isTaskActiveStatus(task.status)) return false;
      const relevant =
        isTaskParticipant(task, cleanedUid) || (isLeader && canLeadTask(task));
      if (!relevant) return false;
      return task.priority === 'high' || isTaskOverdue(task.dueDate, task.status, nowMs);
    })
    .sort((a, b) => {
      const aOverdue = isTaskOverdue(a.dueDate, a.status, nowMs) ? 1 : 0;
      const bOverdue = isTaskOverdue(b.dueDate, b.status, nowMs) ? 1 : 0;
      return bOverdue - aOverdue;
    });

  for (const t of urgentOrOverdue) seenIds.add(t.id);

  return {
    unaccepted,
    awaitingReview,
    urgentOrOverdue,
    totalCount: seenIds.size,
  };
}

export interface MemberAchievementSummary {
  completedTasksCount: number;
  activeTasksCount: number;
  onTimeCompletedCount: number;
  onTimeRate: number;
  coordinatedEventsCount: number;
  coordinatedInitiativesCount: number;
  capabilitiesFulfilledCount: number;
  recentCompletedTasks: CouncilTask[];
}

export function buildMemberAchievementSummary(params: {
  uid?: string | null;
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
}): MemberAchievementSummary {
  const uid = params.uid?.trim();
  if (!uid) {
    return {
      completedTasksCount: 0,
      activeTasksCount: 0,
      onTimeCompletedCount: 0,
      onTimeRate: 0,
      coordinatedEventsCount: 0,
      coordinatedInitiativesCount: 0,
      capabilitiesFulfilledCount: 0,
      recentCompletedTasks: [],
    };
  }

  const participating = params.tasks.filter((task) => isTaskParticipant(task, uid));
  const completedTasks = participating
    .filter((task) => task.status === 'completed')
    .sort((a, b) => {
      const aTime = a.completedAt ?? a.approvedAt ?? a.updatedAt;
      const bTime = b.completedAt ?? b.approvedAt ?? b.updatedAt;
      return bTime.localeCompare(aTime);
    });
  const activeTasks = participating.filter((task) => isTaskActiveStatus(task.status));

  let onTimeCompletedCount = 0;
  let capabilitiesFulfilledCount = 0;

  for (const task of completedTasks) {
    if (task.grantedCapability && task.grantedCapability !== 'none') {
      capabilitiesFulfilledCount += 1;
    }
    const dueEndMs = parseDueDateEndMs(task.dueDate);
    if (dueEndMs === null) {
      onTimeCompletedCount += 1;
      continue;
    }
    const finishMs = Date.parse(task.completedAt ?? task.approvedAt ?? task.updatedAt);
    if (!Number.isFinite(finishMs) || finishMs <= dueEndMs) {
      onTimeCompletedCount += 1;
    }
  }

  const completedTasksCount = completedTasks.length;
  const onTimeRate =
    completedTasksCount > 0
      ? Math.round((onTimeCompletedCount / completedTasksCount) * 100)
      : 0;

  const coordinatedEventsCount = params.events.filter(
    (ev) => ev.directorUid === uid || (Array.isArray(ev.organizerUids) && ev.organizerUids.includes(uid))
  ).length;
  const coordinatedInitiativesCount = params.initiatives.filter(
    (ini) => ini.directorUid === uid || (Array.isArray(ini.organizerUids) && ini.organizerUids.includes(uid))
  ).length;

  return {
    completedTasksCount,
    activeTasksCount: activeTasks.length,
    onTimeCompletedCount,
    onTimeRate,
    coordinatedEventsCount,
    coordinatedInitiativesCount,
    capabilitiesFulfilledCount,
    recentCompletedTasks: completedTasks.slice(0, 5),
  };
}

/**
 * Automatic RBAC visibility scoping for tasks (used in both Unified Calendar and Tasks views):
 * - Visitor / unapproved: sees NO tasks.
 * - Executive / President (super_admin): sees all tasks.
 * - Committee Head / Deputy: sees own committee tasks + personally assigned tasks.
 * - Regular member / council_member: sees ONLY personally assigned (primary or co-assignee) tasks.
 */
export function filterVisibleTasksForUser(params: {
  tasks: CouncilTask[];
  uid?: string | null;
  role: UserRole;
  committeeId?: string | null;
  isApprovedMember: boolean;
}): CouncilTask[] {
  const { tasks, uid, role, committeeId, isApprovedMember } = params;
  const cleanedUid = uid?.trim();
  if (!isApprovedMember || !cleanedUid) {
    return [];
  }
  if (hasMinRole(role, 'executive')) {
    return tasks;
  }
  const cleanCommittee = committeeId?.trim() || '';
  if (hasMinRole(role, 'committee_deputy')) {
    return tasks.filter(
      (task) =>
        isTaskParticipant(task, cleanedUid) ||
        (cleanCommittee !== '' && task.committeeId === cleanCommittee)
    );
  }
  return tasks.filter((task) => isTaskParticipant(task, cleanedUid));
}

export type WorkloadLevel = 'free' | 'balanced' | 'busy' | 'overloaded';

export interface MemberWorkloadStats {
  activeCount: number;
  overdueCount: number;
  highPriorityCount: number;
  level: WorkloadLevel;
}

export function getWorkloadLevel(activeCount: number): WorkloadLevel {
  if (activeCount <= 0) return 'free';
  if (activeCount <= 2) return 'balanced';
  if (activeCount <= 4) return 'busy';
  return 'overloaded';
}

export function getWorkloadLevelLabel(level: WorkloadLevel): string {
  switch (level) {
    case 'free':
      return 'متفرغ';
    case 'balanced':
      return 'عبء معتدل';
    case 'busy':
      return 'مشغول';
    case 'overloaded':
      return 'عبء مرتفع';
  }
}

export function computeMemberWorkloadMap(
  tasks: CouncilTask[],
  options?: { excludeTaskId?: string | null; nowMs?: number }
): Map<string, MemberWorkloadStats> {
  const excludeId = options?.excludeTaskId?.trim() || '';
  const nowMs = options?.nowMs ?? Date.now();
  const map = new Map<string, MemberWorkloadStats>();

  for (const task of tasks) {
    if (!isTaskActiveStatus(task.status)) continue;
    if (excludeId && task.id === excludeId) continue;
    const overdue = isTaskOverdue(task.dueDate, task.status, nowMs);
    const highPrio = task.priority === 'high';
    for (const uid of getTaskParticipantUids(task)) {
      const current = map.get(uid) ?? {
        activeCount: 0,
        overdueCount: 0,
        highPriorityCount: 0,
        level: 'free' as WorkloadLevel,
      };
      const nextActive = current.activeCount + 1;
      map.set(uid, {
        activeCount: nextActive,
        overdueCount: current.overdueCount + (overdue ? 1 : 0),
        highPriorityCount: current.highPriorityCount + (highPrio ? 1 : 0),
        level: getWorkloadLevel(nextActive),
      });
    }
  }
  return map;
}

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

export function isTaskDueWithin48Hours(
  dueDate: string,
  status: TaskStatus,
  nowMs: number = Date.now()
): boolean {
  if (!isTaskActiveStatus(status)) return false;
  const dueEndMs = parseDueDateEndMs(dueDate);
  if (dueEndMs === null) return false;
  const diff = dueEndMs - nowMs;
  return diff >= 0 && diff <= FORTY_EIGHT_HOURS_MS;
}

export function canMoveTaskToStatus(params: {
  task: Pick<CouncilTask, 'status' | 'assigneeUid' | 'coAssigneeUids'>;
  targetStatus: TaskStatus;
  userRole: UserRole;
  userUid?: string | null;
  canManageTask?: boolean;
}): boolean {
  const { task, targetStatus, userRole, userUid, canManageTask } = params;
  if (!userUid || task.status === targetStatus) return false;
  if (task.status === 'completed' || task.status === 'cancelled') return false;
  const isLeader =
    canManageTask !== undefined
      ? canManageTask
      : hasMinRole(userRole, 'committee_deputy');
  const allowedActor = isLeader || isTaskParticipant(task, userUid);
  if (!allowedActor) return false;
  return getAllowedNextTaskStatuses(task.status, userRole, {
    canManageTask: isLeader,
  }).includes(targetStatus);
}

