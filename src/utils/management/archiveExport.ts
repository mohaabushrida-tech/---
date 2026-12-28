/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: UnionArchiveSnapshot، buildUnionArchiveSnapshot، buildArchiveDownloadFilename
 */
import type {
  AcademicEvent,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilTask,
  Initiative,
  UnionSettings,
  UserProfile,
} from '../../types/itsu';

export interface UnionArchiveSnapshot {
  schemaVersion: '1.0';
  exportedAt: string;
  institution: {
    unionName: string;
    institutionLabel: string;
    activeTermLabel: string;
    membershipRegistrationOpen: boolean;
  };
  summary: {
    committeesCount: number;
    initiativesCount: number;
    eventsCount: number;
    tasksCount: number;
    budgetEntriesCount: number;
    auditLogsCount: number;
    activeMembersCount: number;
    pendingMembersCount: number;
  };
  committees: Array<{
    id: string;
    name: string;
    englishName: string;
    description: string;
    headName: string;
    isActive: boolean;
    plannedGoal: number;
  }>;
  initiatives: Array<{
    id: string;
    title: string;
    category: string;
    committeeName: string;
    status: string;
    capacity: number;
    acceptedCount: number;
    createdAt: string;
  }>;
  events: Array<{
    id: string;
    title: string;
    category: string;
    dateLabel: string;
    location: string;
    status: string;
    capacity: number;
    attendeesCount: number;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    committeeName: string;
    priority: string;
    status: string;
    dueDate: string;
    createdAt: string;
  }>;
  budgetEntries: Array<{
    id: string;
    type: string;
    committeeName: string;
    title: string;
    amount: number;
    dateLabel: string;
    refNumber?: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actorName: string;
    targetLabel: string;
    details?: string;
    createdAt: string;
  }>;
}

export function buildUnionArchiveSnapshot(params: {
  unionSettings: UnionSettings;
  committees: Committee[];
  initiatives: Initiative[];
  events: AcademicEvent[];
  tasks: CouncilTask[];
  budgetEntries: BudgetEntry[];
  auditLogs: AuditLogEntry[];
  allUsers: UserProfile[];
  exportedAt?: string;
}): UnionArchiveSnapshot {
  const {
    unionSettings,
    committees,
    initiatives,
    events,
    tasks,
    budgetEntries,
    auditLogs,
    allUsers,
    exportedAt = new Date().toISOString(),
  } = params;

  const activeMembersCount = allUsers.filter((u) => u.membershipStatus === 'active').length;
  const pendingMembersCount = allUsers.filter((u) => u.membershipStatus === 'pending').length;

  return {
    schemaVersion: '1.0',
    exportedAt,
    institution: {
      unionName: unionSettings.brandIdentity?.unionName || 'اتحاد طلبة كلية تقنية المعلومات',
      institutionLabel: unionSettings.brandIdentity?.institutionLabel || 'جامعة سبها',
      activeTermLabel: unionSettings.activeTermLabel || '2026 / 2027',
      membershipRegistrationOpen: unionSettings.membershipRegistrationOpen !== false,
    },
    summary: {
      committeesCount: committees.length,
      initiativesCount: initiatives.length,
      eventsCount: events.length,
      tasksCount: tasks.length,
      budgetEntriesCount: budgetEntries.length,
      auditLogsCount: auditLogs.length,
      activeMembersCount,
      pendingMembersCount,
    },
    committees: committees.map((c) => ({
      id: c.id,
      name: c.name,
      englishName: c.englishName,
      description: c.description,
      headName: c.headName,
      isActive: c.isActive !== false,
      plannedGoal: c.plannedGoal ?? 0,
    })),
    initiatives: initiatives.map((i) => ({
      id: i.id,
      title: i.title,
      category: i.category,
      committeeName: i.committeeName,
      status: i.status,
      capacity: i.capacity,
      acceptedCount: i.acceptedCount ?? 0,
      createdAt: i.createdAt,
    })),
    events: events.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      dateLabel: e.dateLabel,
      location: e.location,
      status: e.status,
      capacity: e.capacity,
      attendeesCount: e.attendeesCount,
    })),
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      committeeName: t.committeeName,
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate,
      createdAt: t.createdAt,
    })),
    budgetEntries: budgetEntries.map((b) => ({
      id: b.id,
      type: b.type,
      committeeName: b.committeeName,
      title: b.title,
      amount: b.amount,
      dateLabel: b.dateLabel,
      ...(b.refNumber ? { refNumber: b.refNumber } : {}),
    })),
    auditLogs: auditLogs.map((a) => ({
      id: a.id,
      action: a.action,
      actorName: a.actorName,
      targetLabel: a.targetLabel,
      ...(a.details ? { details: a.details } : {}),
      createdAt: a.createdAt,
    })),
  };
}

export function buildArchiveDownloadFilename(isoTimestamp = new Date().toISOString()): string {
  const datePart = isoTimestamp.slice(0, 10).replace(/[^0-9-]/g, '') || 'snapshot';
  return `itsu-archive-${datePart}.json`;
}
