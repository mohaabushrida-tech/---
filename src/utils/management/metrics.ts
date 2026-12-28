/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: CommitteePerformanceRow، MonthlyPerformanceReport، getTaskStatusLabel، parseDueDateEndMs، normalizeDateInputValue
 */
import QRCode from 'qrcode';
import type {
  AcademicEvent,
  Committee,
  CouncilTask,
  EventRsvp,
  PublicMetricsMode,
  TaskStatus,
  UnionSettings,
} from '../../types/itsu';

export interface CommitteePerformanceRow {
  committeeId: string;
  committeeName: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  eventsCount: number;
  plannedGoal: number;
  completionRate: number;
}

export interface MonthlyPerformanceReport {
  activityAndCompletionRate: number;
  completedTasksCount: number;
  totalTasksCount: number;
  overdueTasksCount: number;
  executedEventsCount: number;
  ongoingEventsCount: number;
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
      return 'قيد الإعداد';
    case 'in_progress':
      return 'قيد التنفيذ';
    case 'submitted_review':
      return 'بانتظار الاعتماد';
    case 'completed':
      return 'مكتملة';
    case 'cancelled':
      return 'ملغاة / مؤرشفة';
  }
}

export function parseDueDateEndMs(dueDate: string): number | null {
  const cleaned = dueDate.trim();
  if (!cleaned) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    const parsed = Date.parse(`${cleaned}T23:59:59.999Z`);
    return Number.isFinite(parsed) ? parsed : null;
  }
  const direct = Date.parse(cleaned);
  return Number.isFinite(direct) ? direct : null;
}

export function normalizeDateInputValue(dueDate: string): string {
  const cleaned = dueDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return cleaned;
  }
  const ms = Date.parse(cleaned);
  if (Number.isFinite(ms)) {
    return new Date(ms).toISOString().slice(0, 10);
  }
  return '';
}

export function isTaskOverdue(
  dueDate: string,
  status: TaskStatus,
  nowMs: number = Date.now()
): boolean {
  if (status === 'completed' || status === 'cancelled') return false;
  const dueEndMs = parseDueDateEndMs(dueDate);
  if (dueEndMs === null) return false;
  return nowMs > dueEndMs;
}

export function calculateMonthlyReport(params: {
  tasks: CouncilTask[];
  events: AcademicEvent[];
  committees: Committee[];
  rsvps: EventRsvp[];
  registeredStudentsCount: number;
  termLabel?: string;
  nowMs?: number;
}): MonthlyPerformanceReport {
  const { committees, rsvps, registeredStudentsCount, termLabel, nowMs = Date.now() } = params;
  const activeFilter =
    termLabel && termLabel.trim() !== '' && termLabel.trim() !== 'الكل'
      ? termLabel.trim()
      : null;

  const activeTasks = activeFilter
    ? params.tasks.filter((t) => t.termLabel === activeFilter && t.status !== 'cancelled')
    : params.tasks.filter((t) => t.status !== 'cancelled');
  const tasks = activeTasks;
  const events = activeFilter
    ? params.events.filter((e) => e.termLabel === activeFilter)
    : params.events;

  const completedTasksCount = tasks.filter((t) => t.status === 'completed').length;
  const totalTasksCount = tasks.length;
  const overdueTasksCount = tasks.filter((t) => isTaskOverdue(t.dueDate, t.status, nowMs)).length;
  const executedEventsCount = events.filter((e) => e.status === 'completed').length;
  const ongoingEventsCount = events.filter((e) => e.status === 'ongoing').length;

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
      const cExecutedEvents = cEvents.filter((e) => e.status === 'completed');
      const completed = cTasks.filter((t) => t.status === 'completed').length;
      const inProgress = cTasks.filter(
        (t) => t.status === 'in_progress' || t.status === 'submitted_review'
      ).length;
      const pending = cTasks.filter((t) => t.status === 'pending').length;
      const overdue = cTasks.filter((t) => isTaskOverdue(t.dueDate, t.status, nowMs)).length;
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
        overdueTasks: overdue,
        eventsCount: cEvents.length,
        plannedGoal: committee.plannedGoal,
        completionRate,
      };
    });

  return {
    activityAndCompletionRate,
    completedTasksCount,
    totalTasksCount,
    overdueTasksCount,
    executedEventsCount,
    ongoingEventsCount,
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

export interface ResolvedPublicMetricsDisplay {
  mode: PublicMetricsMode;
  isVisibleOnOverview: boolean;
  showCommitteeTargetsPublicly: boolean;
  headline: string;
  note: string;
  completionRate: number;
  beneficiariesCount: number;
  satisfactionScore: number;
  satisfactionPercentage: number;
  completedTasksCount: number;
  totalTasksCount: number;
  executedEventsCount: number;
}

export function resolvePublicMetricsDisplay(
  report: MonthlyPerformanceReport,
  unionSettings?: Pick<UnionSettings, 'publicMetricsConfig'> | null
): ResolvedPublicMetricsDisplay {
  const cfg = unionSettings?.publicMetricsConfig;
  const hasLiveWork =
    report.totalTasksCount > 0 ||
    report.executedEventsCount > 0 ||
    report.totalBeneficiaries > 0 ||
    report.ratingsCount > 0;
  const mode: PublicMetricsMode = cfg?.mode ?? (hasLiveWork ? 'live_auto' : 'prep_hidden');

  if (mode === 'manual_override') {
    const completionRate = Math.min(100, Math.max(0, Math.round(Number(cfg?.completionRate ?? 0))));
    const beneficiariesCount = Math.max(0, Math.round(Number(cfg?.beneficiariesCount ?? 0)));
    const satisfactionScore = Math.min(
      5,
      Math.max(0, Number(Number(cfg?.satisfactionScore ?? 0).toFixed(1)))
    );
    return {
      mode,
      isVisibleOnOverview: true,
      showCommitteeTargetsPublicly: Boolean(cfg?.showCommitteeTargetsPublicly),
      headline: cfg?.headline?.trim() || 'أرقام الواجهة الرئيسية',
      note: cfg?.note?.trim() || 'أرقام تقديرية معتمدة من رئاسة الاتحاد لفترة الانطلاق.',
      completionRate,
      beneficiariesCount,
      satisfactionScore,
      satisfactionPercentage: Math.round((satisfactionScore / 5) * 100),
      completedTasksCount: report.completedTasksCount,
      totalTasksCount: report.totalTasksCount,
      executedEventsCount: report.executedEventsCount,
    };
  }

  if (mode === 'live_auto') {
    return {
      mode,
      isVisibleOnOverview: true,
      showCommitteeTargetsPublicly: cfg?.showCommitteeTargetsPublicly ?? hasLiveWork,
      headline: cfg?.headline?.trim() || 'مؤشرات الأداء المباشرة',
      note: cfg?.note?.trim() || 'إحصائيات محدثة تلقائياً من المهام والفعاليات المنفذة.',
      completionRate: report.activityAndCompletionRate,
      beneficiariesCount: report.totalBeneficiaries,
      satisfactionScore: report.averageSatisfactionScore,
      satisfactionPercentage: report.satisfactionPercentage,
      completedTasksCount: report.completedTasksCount,
      totalTasksCount: report.totalTasksCount,
      executedEventsCount: report.executedEventsCount,
    };
  }

  return {
    mode: 'prep_hidden',
    isVisibleOnOverview: false,
    showCommitteeTargetsPublicly: false,
    headline: cfg?.headline?.trim() || 'فترة الاستعداد والانطلاق',
    note: cfg?.note?.trim() || '',
    completionRate: report.activityAndCompletionRate,
    beneficiariesCount: report.totalBeneficiaries,
    satisfactionScore: report.averageSatisfactionScore,
    satisfactionPercentage: report.satisfactionPercentage,
    completedTasksCount: report.completedTasksCount,
    totalTasksCount: report.totalTasksCount,
    executedEventsCount: report.executedEventsCount,
  };
}

function deterministicTag4(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase().padStart(4, '0').slice(-4);
}

export function extractAcademicYearFromTerm(termLabel?: string | null): string {
  const match = termLabel?.match(/\b(20\d{2})\b/);
  return match?.[1] ?? String(new Date().getFullYear());
}

export function resolveIssuedYearLabel(termLabel?: string | null): string {
  const cleaned = termLabel?.trim();
  const baseYear = Number(extractAcademicYearFromTerm(cleaned));
  if (Number.isFinite(baseYear) && baseYear >= 2020 && baseYear <= 2099) {
    return `${baseYear} / ${baseYear + 1}`;
  }
  const current = new Date().getFullYear();
  return `${current} / ${current + 1}`;
}

export function generateMembershipCardNumber(
  studentId: string,
  year: string = extractAcademicYearFromTerm()
): string {
  const cleaned = studentId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const safeToken =
    cleaned.length <= 16
      ? cleaned.padStart(4, '0')
      : `${cleaned.slice(0, 12)}${deterministicTag4(cleaned)}`;
  return `ITSU-${year}-${safeToken}`;
}

export function generateReplacementCardNumber(
  studentId: string,
  revision: number,
  year: string = extractAcademicYearFromTerm()
): string {
  const base = generateMembershipCardNumber(studentId, year);
  const safeRevision = Math.max(1, Math.floor(revision));
  return `${base}-R${safeRevision}`;
}

export function generateInitiativeCardNumber(
  studentId: string,
  initiativeId: string,
  year: string = extractAcademicYearFromTerm()
): string {
  const cleanedSid = studentId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const sidToken =
    cleanedSid.length <= 12
      ? cleanedSid.padStart(4, '0')
      : `${cleanedSid.slice(0, 8)}${deterministicTag4(cleanedSid)}`;
  const iniHash = deterministicTag4(initiativeId.trim() || 'INI');
  return `ITSU-INI-${year}-${iniHash}-${sidToken}`;
}

export function generateQrMatrix(payload: string, _fallbackSize = 21): boolean[][] {
  const safePayload = payload.trim() || 'ITSU';
  try {
    const qr = QRCode.create(safePayload, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const data = qr.modules.data;
    const matrix: boolean[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => Boolean(data[r * size + c]))
    );
    return matrix;
  } catch {
    const size = _fallbackSize;
    return Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => (r === 0 || c === 0) && (r + c) % 2 === 0)
    );
  }
}
