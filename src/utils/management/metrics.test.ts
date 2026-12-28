import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCommitteeChartData,
  calculateMonthlyReport,
  extractAcademicYearFromTerm,
  generateInitiativeCardNumber,
  generateMembershipCardNumber,
  generateQrMatrix,
  generateReplacementCardNumber,
  getTaskStatusLabel,
  resolveIssuedYearLabel,
  resolvePublicMetricsDisplay,
} from './metrics';
import type { AcademicEvent, Committee, CouncilTask, EventRsvp } from '../../types/itsu';

test('generates deterministic, collision-free membership, replacement, and initiative participant card numbers', () => {
  assert.equal(generateMembershipCardNumber('20241088', '2026'), 'ITSU-2026-20241088');
  assert.notEqual(
    generateMembershipCardNumber('20241088', '2026'),
    generateMembershipCardNumber('21241088', '2026')
  );
  assert.equal(generateMembershipCardNumber('99', '2026'), 'ITSU-2026-0099');
  assert.equal(generateReplacementCardNumber('20241088', 1, '2026'), 'ITSU-2026-20241088-R1');
  assert.equal(generateReplacementCardNumber('20241088', 2, '2026'), 'ITSU-2026-20241088-R2');

  const ini1 = generateInitiativeCardNumber('20241088', 'ini_web_01', '2026');
  const ini2 = generateInitiativeCardNumber('21241088', 'ini_web_01', '2026');
  const ini3 = generateInitiativeCardNumber('20241088', 'ini_ai_01', '2026');
  assert.match(ini1, /^ITSU-INI-2026-[A-Z0-9]{4}-20241088$/);
  assert.notEqual(ini1, ini2);
  assert.notEqual(ini1, ini3);
  assert.equal(ini1.length <= 40, true);

  assert.equal(extractAcademicYearFromTerm('خريف 2027'), '2027');
  assert.equal(resolveIssuedYearLabel('ربيع 2027'), '2027 / 2028');
});

test('QR matrix generator produces valid square matrix with finder corners', () => {
  const matrix = generateQrMatrix('ITSU-2026-001', 21);
  assert.equal(matrix.length, 21);
  assert.equal(matrix[0].length, 21);
  assert.equal(matrix[0][0], true);
  assert.equal(matrix[3][3], true);
  assert.equal(matrix[0][20], true);
  assert.equal(matrix[20][0], true);
});

test('task status labels distinguish pending from real overdue calculation', () => {
  assert.equal(getTaskStatusLabel('pending'), 'قيد الإعداد');
  assert.equal(getTaskStatusLabel('in_progress'), 'قيد التنفيذ');
  assert.equal(getTaskStatusLabel('completed'), 'مكتملة');
  assert.equal(getTaskStatusLabel('cancelled'), 'ملغاة / مؤرشفة');
});

test('monthly report calculates activity, attendance, satisfaction, and excludes inactive committees', () => {
  const committees: Committee[] = [
    {
      id: 'tech',
      name: 'اللجنة التقنية',
      englishName: 'Technical',
      description: 'التحول الرقمي',
      headName: 'طارق الغرياني',
      plannedGoal: 4,
      order: 1,
      isActive: true,
    },
    {
      id: 'paused',
      name: 'لجنة مجمّدة',
      englishName: 'Paused',
      description: 'لجنة غير مفعلة حالياً',
      headName: 'منسق',
      plannedGoal: 4,
      order: 2,
      isActive: false,
    },
  ];
  const tasks: CouncilTask[] = [
    {
      id: 't1',
      title: 'مهمة 1',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      assigneeUid: 'u1',
      assigneeName: 'طارق',
      dueDate: '2026-11-30',
      status: 'completed',
      priority: 'high',
      createdByUid: 'admin',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-02T00:00:00Z',
    },
    {
      id: 't2',
      title: 'مهمة 2',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      assigneeUid: 'u1',
      assigneeName: 'طارق',
      dueDate: '2026-12-05',
      status: 'in_progress',
      priority: 'medium',
      createdByUid: 'admin',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-02T00:00:00Z',
    },
  ];
  const events: AcademicEvent[] = [
    {
      id: 'e1',
      title: 'ورشة الأمن السيبراني',
      description: 'ورشة تطبيقية لطلبة الكلية',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      category: 'ورشة تقنية',
      dateLabel: '2026-11-20',
      location: 'مدرج الكلية',
      capacity: 100,
      attendeesCount: 80,
      status: 'completed',
      authorUid: 'admin',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-20T00:00:00Z',
    },
  ];
  const rsvps: EventRsvp[] = [
    {
      uid: 'u1',
      studentName: 'أحمد',
      rating: 5,
      createdAt: '2026-11-20T00:00:00Z',
      updatedAt: '2026-11-20T00:00:00Z',
    },
    {
      uid: 'u2',
      studentName: 'سارة',
      rating: 4,
      createdAt: '2026-11-20T00:00:00Z',
      updatedAt: '2026-11-20T00:00:00Z',
    },
  ];

  const report = calculateMonthlyReport({
    tasks,
    events,
    committees,
    rsvps,
    registeredStudentsCount: 100,
  });

  assert.equal(report.completedTasksCount, 1);
  assert.equal(report.executedEventsCount, 1);
  assert.equal(report.activityAndCompletionRate, 50);
  assert.equal(report.totalBeneficiaries, 80);
  assert.equal(report.attendanceReachRate, 80);
  assert.equal(report.averageSatisfactionScore, 4.5);
  assert.equal(report.satisfactionPercentage, 90);
  assert.equal(report.committeeRows.length, 1);
  assert.equal(report.committeeRows[0].completionRate, 50);
});

test('clean launch state returns zero completion, zero beneficiaries, and zero satisfaction when no work or ratings exist', () => {
  const committees: Committee[] = [
    {
      id: 'presidency',
      name: 'المكتب التنفيذي والرئاسة',
      englishName: 'Executive Office',
      description: 'الإشراف العام',
      headName: 'يُكلّف من رئيس الاتحاد',
      plannedGoal: 6,
      order: 1,
      isActive: true,
    },
  ];
  const report = calculateMonthlyReport({
    tasks: [],
    events: [],
    committees,
    rsvps: [],
    registeredStudentsCount: 0,
  });

  assert.equal(report.activityAndCompletionRate, 0);
  assert.equal(report.completedTasksCount, 0);
  assert.equal(report.totalTasksCount, 0);
  assert.equal(report.executedEventsCount, 0);
  assert.equal(report.totalBeneficiaries, 0);
  assert.equal(report.attendanceReachRate, 0);
  assert.equal(report.averageSatisfactionScore, 0);
  assert.equal(report.satisfactionPercentage, 0);
  assert.equal(report.ratingsCount, 0);
  assert.equal(report.committeeRows[0].completionRate, 0);
});

test('buildCommitteeChartData formats short Arabic labels and preserves task breakdown counts', () => {
  const rows = [
    {
      committeeId: 'tech',
      committeeName: 'لجنة التقنية والتحول الرقمي',
      totalTasks: 5,
      completedTasks: 2,
      inProgressTasks: 2,
      pendingTasks: 1,
      overdueTasks: 0,
      eventsCount: 1,
      plannedGoal: 4,
      completionRate: 75,
    },
    {
      committeeId: 'exec',
      committeeName: 'المكتب التنفيذي والرئاسة واللجان الفرعية المتقدمة',
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      pendingTasks: 0,
      overdueTasks: 0,
      eventsCount: 0,
      plannedGoal: 6,
      completionRate: 0,
    },
  ];

  const chartPoints = buildCommitteeChartData(rows);
  assert.equal(chartPoints.length, 2);
  assert.equal(chartPoints[0].shortName, 'التقنية والتحول الرقمي');
  assert.equal(chartPoints[0].completionRate, 75);
  assert.equal(chartPoints[0].completedTasks, 2);
  assert.equal(chartPoints[0].inProgressTasks, 2);
  assert.equal(chartPoints[0].pendingTasks, 1);

  assert.equal(chartPoints[1].shortName.endsWith('…'), true);
  assert.equal(chartPoints[1].shortName.length <= 22, true);
  assert.equal(chartPoints[1].completionRate, 0);
});

test('satisfaction falls back to public event aggregates when raw rsvps are withheld and filters by term', () => {
  const committees: Committee[] = [
    {
      id: 'tech',
      name: 'اللجنة التقنية',
      englishName: 'Technical',
      description: 'التحول الرقمي',
      headName: 'طارق',
      plannedGoal: 4,
      order: 1,
      isActive: true,
    },
  ];
  const events: AcademicEvent[] = [
    {
      id: 'e_upcoming',
      title: 'فعالية قادمة',
      description: 'وصف الفعالية القادمة',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      category: 'ورشة تقنية',
      dateLabel: '2026-12-10',
      location: 'مدرج الكلية',
      capacity: 100,
      attendeesCount: 40,
      ratingSum: 14,
      ratingCount: 3,
      termLabel: 'خريف 2026',
      status: 'upcoming',
      authorUid: 'admin',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'e_old',
      title: 'فعالية فصل سابق',
      description: 'وصف فعالية فصل سابق',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      category: 'ندوة أكاديمية',
      dateLabel: '2026-04-10',
      location: 'قاعة 2',
      capacity: 50,
      attendeesCount: 50,
      ratingSum: 10,
      ratingCount: 2,
      termLabel: 'ربيع 2026',
      status: 'completed',
      authorUid: 'admin',
      createdAt: '2026-04-01T00:00:00Z',
      updatedAt: '2026-04-10T00:00:00Z',
    },
  ];

  const fallReport = calculateMonthlyReport({
    tasks: [],
    events,
    committees,
    rsvps: [],
    registeredStudentsCount: 50,
    termLabel: 'خريف 2026',
  });

  // Public visitor gets 14 / 3 = 4.7 rating without reading raw rsvp docs
  assert.equal(fallReport.ratingsCount, 3);
  assert.equal(fallReport.averageSatisfactionScore, 4.7);
  // Upcoming unexecuted event does NOT inflate completionRate
  assert.equal(fallReport.executedEventsCount, 0);
  assert.equal(fallReport.committeeRows[0].completionRate, 0);
});

test('resolvePublicMetricsDisplay hides zero metrics at start, allows manual start-of-term estimates, and supports live_auto', () => {
  const zeroReport = calculateMonthlyReport({
    tasks: [],
    events: [],
    committees: [],
    rsvps: [],
    registeredStudentsCount: 0,
  });

  // Unconfigured clean start defaults to prep_hidden so no 0% KPI boxes appear to visitors
  const defaultFresh = resolvePublicMetricsDisplay(zeroReport, null);
  assert.equal(defaultFresh.mode, 'prep_hidden');
  assert.equal(defaultFresh.isVisibleOnOverview, false);
  assert.equal(defaultFresh.showCommitteeTargetsPublicly, false);

  // President sets start-of-term custom expectations
  const manual = resolvePublicMetricsDisplay(zeroReport, {
    publicMetricsConfig: {
      mode: 'manual_override',
      completionRate: 78,
      beneficiariesCount: 140,
      satisfactionScore: 4.8,
      headline: 'توقعات الفصل الحالي',
      note: 'خطة الانطلاق المعتمدة',
      showCommitteeTargetsPublicly: false,
    },
  });
  assert.equal(manual.mode, 'manual_override');
  assert.equal(manual.isVisibleOnOverview, true);
  assert.equal(manual.completionRate, 78);
  assert.equal(manual.beneficiariesCount, 140);
  assert.equal(manual.satisfactionScore, 4.8);
  assert.equal(manual.satisfactionPercentage, 96);
  assert.equal(manual.headline, 'توقعات الفصل الحالي');
  assert.equal(manual.showCommitteeTargetsPublicly, false);

  // Explicit live_auto mode shows computed numbers
  const live = resolvePublicMetricsDisplay(
    {
      ...zeroReport,
      activityAndCompletionRate: 64,
      totalTasksCount: 5,
      completedTasksCount: 3,
      totalBeneficiaries: 55,
      averageSatisfactionScore: 4.4,
      satisfactionPercentage: 88,
      ratingsCount: 10,
    },
    { publicMetricsConfig: { mode: 'live_auto', showCommitteeTargetsPublicly: true } }
  );
  assert.equal(live.mode, 'live_auto');
  assert.equal(live.isVisibleOnOverview, true);
  assert.equal(live.completionRate, 64);
  assert.equal(live.beneficiariesCount, 55);
  assert.equal(live.showCommitteeTargetsPublicly, true);
});


