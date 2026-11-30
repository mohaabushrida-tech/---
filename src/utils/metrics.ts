import type {
  AcademicEvent,
  Committee,
  CouncilTask,
  EventRsvp,
  TaskStatus,
} from '../types/itsu';

export interface CommitteePerformanceRow {
  committeeId: string;
  committeeName: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  eventsCount: number;
  plannedGoal: number;
  completionRate: number;
}

export interface MonthlyPerformanceReport {
  activityAndCompletionRate: number;
  completedTasksCount: number;
  totalTasksCount: number;
  executedEventsCount: number;
  totalBeneficiaries: number;
  attendanceReachRate: number;
  averageSatisfactionScore: number;
  satisfactionPercentage: number;
  ratingsCount: number;
  committeeRows: CommitteePerformanceRow[];
}

export function getTaskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 'pending':
      return 'قيد الإعداد / متأخرة';
    case 'in_progress':
      return 'قيد التنفيذ';
    case 'completed':
      return 'مكتملة';
  }
}

export function calculateMonthlyReport(params: {
  tasks: CouncilTask[];
  events: AcademicEvent[];
  committees: Committee[];
  rsvps: EventRsvp[];
  registeredStudentsCount: number;
  termLabel?: string;
}): MonthlyPerformanceReport {
  const { committees, rsvps, registeredStudentsCount, termLabel } = params;
  const activeFilter =
    termLabel && termLabel.trim() !== '' && termLabel.trim() !== 'الكل'
      ? termLabel.trim()
      : null;

  const tasks = activeFilter
    ? params.tasks.filter((t) => !t.termLabel || t.termLabel === activeFilter)
    : params.tasks;
  const events = activeFilter
    ? params.events.filter((e) => !e.termLabel || e.termLabel === activeFilter)
    : params.events;

  const completedTasksCount = tasks.filter((t) => t.status === 'completed').length;
  const totalTasksCount = tasks.length;
  const executedEventsCount = events.filter(
    (e) => e.status === 'completed' || e.status === 'ongoing'
  ).length;

  const activeCommittees = committees.filter((c) => c.isActive !== false);
  const totalPlannedGoals = activeCommittees.reduce((acc, c) => acc + Math.max(1, c.plannedGoal), 0);
  const completedActions = completedTasksCount + executedEventsCount;
  const rawCompletion =
    totalPlannedGoals > 0
      ? Math.round((completedActions / Math.max(totalPlannedGoals, totalTasksCount + events.length)) * 100)
      : totalTasksCount > 0
        ? Math.round((completedTasksCount / totalTasksCount) * 100)
        : 0;
  const activityAndCompletionRate = Math.min(100, Math.max(0, rawCompletion));

  const totalBeneficiaries = events.reduce((acc, e) => acc + Math.max(0, e.attendeesCount), 0);
  const totalCapacity = events.reduce((acc, e) => acc + Math.max(1, e.capacity), 0);
  const denominator = Math.max(1, totalCapacity, registeredStudentsCount);
  const attendanceReachRate = Math.min(
    100,
    Math.round((totalBeneficiaries / denominator) * 100)
  );

  const ratedRsvps = rsvps.filter((r) => typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5);
  let ratingsCount = ratedRsvps.length;
  let ratingSumTotal = ratedRsvps.reduce((sum, r) => sum + (r.rating ?? 0), 0);

  if (ratingsCount === 0) {
    for (const ev of events) {
      const evCount = typeof ev.ratingCount === 'number' && ev.ratingCount > 0 ? ev.ratingCount : 0;
      const evSum = typeof ev.ratingSum === 'number' && ev.ratingSum > 0 ? ev.ratingSum : 0;
      ratingsCount += evCount;
      ratingSumTotal += evSum;
    }
  }

  const averageSatisfactionScore =
    ratingsCount > 0 ? Number((ratingSumTotal / ratingsCount).toFixed(1)) : 0;
  const satisfactionPercentage = Math.round((averageSatisfactionScore / 5) * 100);

  const committeeRows: CommitteePerformanceRow[] = activeCommittees
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((committee) => {
      const cTasks = tasks.filter((t) => t.committeeId === committee.id);
      const cEvents = events.filter((e) => e.committeeId === committee.id);
      const cExecutedEvents = cEvents.filter(
        (e) => e.status === 'completed' || e.status === 'ongoing'
      );
      const completed = cTasks.filter((t) => t.status === 'completed').length;
      const inProgress = cTasks.filter((t) => t.status === 'in_progress').length;
      const pending = cTasks.filter((t) => t.status === 'pending').length;
      const total = cTasks.length;
      const achieved = completed + cExecutedEvents.length;
      const target = Math.max(1, committee.plannedGoal);
      const completionRate = Math.min(100, Math.round((achieved / target) * 100));

      return {
        committeeId: committee.id,
        committeeName: committee.name,
        totalTasks: total,
        completedTasks: completed,
        inProgressTasks: inProgress,
        pendingTasks: pending,
        eventsCount: cEvents.length,
        plannedGoal: committee.plannedGoal,
        completionRate,
      };
    });

  return {
    activityAndCompletionRate,
    completedTasksCount,
    totalTasksCount,
    executedEventsCount,
    totalBeneficiaries,
    attendanceReachRate,
    averageSatisfactionScore,
    satisfactionPercentage,
    ratingsCount,
    committeeRows,
  };
}

export interface CommitteeChartPoint {
  committeeId: string;
  committeeName: string;
  shortName: string;
  completionRate: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  totalTasks: number;
  eventsCount: number;
  plannedGoal: number;
}

export function buildCommitteeChartData(
  committeeRows: CommitteePerformanceRow[]
): CommitteeChartPoint[] {
  return committeeRows.map((row) => {
    const cleaned = row.committeeName
      .replace(/^لجنة\s+/u, '')
      .replace(/^المكتب\s+/u, '')
      .trim();
    const shortName =
      cleaned.length > 22 ? `${cleaned.slice(0, 21).trim()}…` : cleaned;
    return {
      committeeId: row.committeeId,
      committeeName: row.committeeName,
      shortName: shortName || row.committeeName,
      completionRate: row.completionRate,
      completedTasks: row.completedTasks,
      inProgressTasks: row.inProgressTasks,
      pendingTasks: row.pendingTasks,
      totalTasks: row.totalTasks,
      eventsCount: row.eventsCount,
      plannedGoal: row.plannedGoal,
    };
  });
}

export function generateMembershipCardNumber(studentId: string, year = '2026'): string {
  const cleaned = studentId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = cleaned.slice(-6).padStart(4, '0');
  return `ITSU-${year}-${suffix}`;
}

export function generateReplacementCardNumber(
  studentId: string,
  revision: number,
  year = '2026'
): string {
  const base = generateMembershipCardNumber(studentId, year);
  const safeRevision = Math.max(1, Math.floor(revision));
  return `${base}-R${safeRevision}`;
}

export function generateInitiativeCardNumber(
  studentId: string,
  initiativeId: string,
  year = '2026'
): string {
  const cleanedSid = studentId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const sidSuffix = cleanedSid.slice(-4).padStart(4, '0');
  const cleanedIni = initiativeId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const iniTag = (cleanedIni.slice(-3) || 'INI').padStart(3, 'X');
  return `ITSU-INI-${year}-${iniTag}${sidSuffix}`;
}

export function generateQrMatrix(payload: string, size = 21): boolean[][] {
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) {
        continue;
      }
      if (r === 6 || c === 6) {
        matrix[r][c] = (r + c) % 2 === 0;
        continue;
      }
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      matrix[r][c] = ((hash >>> 0) % 100) < 46;
    }
  }

  return matrix;
}
