import assert from 'node:assert/strict';
import test from 'node:test';
import type {
  Committee,
  Initiative,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
} from '../types/itsu';
import type { MonthlyPerformanceReport } from './metrics';
import {
  buildUnionPlanData,
  formatUnionPlanJson,
  formatUnionPlanMarkdown,
  formatUnionPlanPlainText,
  resolveActivePresidentName,
  UNION_FACULTY_PRESETS,
} from './unionPlan';

const BASE_SETTINGS: UnionSettings = {
  id: 'general',
  membershipRegistrationOpen: false,
  membershipClosedReason: 'تم الاكتفاء بدفعة الفصل الحالي',
  departments: ['علوم الحاسوب', 'هندسة البرمجيات', 'الأمن السيبراني'],
  updatedByUid: 'pres-1',
  updatedAt: '2026-11-28T10:00:00.000Z',
};

const BASE_COMMITTEES: Committee[] = [
  {
    id: 'tech',
    name: 'اللجنة التقنية والتحول الرقمي',
    englishName: 'Technical & Digital',
    description: 'تطوير الأنظمة والمنصات الرقمية والورش التقنية.',
    headName: 'طارق الغرياني',
    plannedGoal: 6,
    order: 1,
    isActive: true,
  },
  {
    id: 'sports',
    name: 'لجنة الرياضة والأنشطة',
    englishName: 'Sports',
    description: 'تنظيم الدوريات والفعاليات الرياضية.',
    headName: 'غير محدد',
    plannedGoal: 3,
    order: 2,
    isActive: false,
  },
];

const BASE_REPORT: MonthlyPerformanceReport = {
  activityAndCompletionRate: 75,
  completedTasksCount: 3,
  totalTasksCount: 4,
  executedEventsCount: 2,
  totalBeneficiaries: 85,
  attendanceReachRate: 71,
  averageSatisfactionScore: 4.7,
  satisfactionPercentage: 94,
  ratingsCount: 18,
  committeeRows: [],
};

test('resolveActivePresidentName picks super_admin name from users/roles with clean fallback', () => {
  const roles: RoleAssignment[] = [
    { uid: 'u1', role: 'executive', displayName: 'نائب', updatedAt: '2026-11-28T00:00:00Z' },
    { uid: 'u2', role: 'super_admin', displayName: 'محمد أبوشريدة', updatedAt: '2026-11-28T00:00:00Z' },
  ];
  const users: Pick<UserProfile, 'uid' | 'fullName'>[] = [
    { uid: 'u2', fullName: 'محمد علي أبوشريدة' },
  ];
  assert.equal(
    resolveActivePresidentName({ allRoles: roles, allUsers: users }),
    'محمد علي أبوشريدة'
  );
  assert.equal(
    resolveActivePresidentName({ allRoles: [], allUsers: [], fallbackName: 'أحمد' }),
    'أحمد'
  );
  assert.equal(
    resolveActivePresidentName({ allRoles: [], allUsers: [] }),
    'رئيس اتحاد الطلبة'
  );
});

test('buildUnionPlanData aggregates detailed membership, committees, task forces, initiatives, and safety valve', () => {
  const users: UserProfile[] = [
    {
      uid: 'u-pres',
      fullName: 'محمد أبوشريدة',
      email: 'pres@it.edu.ly',
      studentId: '20220001',
      department: 'علوم الحاسوب',
      semester: 'الثامن',
      committeeInterest: 'اللجنة التقنية والتحول الرقمي',
      membershipStatus: 'active',
      cardNumber: 'ITSU-2026-0001',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-11-28T00:00:00Z',
    },
    {
      uid: 'u-exec',
      fullName: 'سالم الفيتوري',
      email: 'exec@it.edu.ly',
      studentId: '20220002',
      department: 'هندسة البرمجيات',
      semester: 'السابع',
      committeeInterest: '',
      membershipStatus: 'active',
      cardNumber: 'ITSU-2026-0002',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-11-28T00:00:00Z',
    },
    {
      uid: 'u-pend',
      fullName: 'آمنة الصادق',
      email: 'pend@it.edu.ly',
      studentId: '20240010',
      department: 'هندسة البرمجيات',
      semester: 'الثالث',
      membershipStatus: 'pending',
      cardNumber: 'PENDING-0000',
      createdAt: '2026-11-20T00:00:00Z',
      updatedAt: '2026-11-20T00:00:00Z',
    },
  ];

  const roles: RoleAssignment[] = [
    { uid: 'u-pres', role: 'super_admin', displayName: 'محمد أبوشريدة', updatedAt: '2026-11-28T00:00:00Z' },
    {
      uid: 'u-exec',
      role: 'executive',
      displayName: 'سالم الفيتوري',
      grantedPermissions: ['official_docs', 'templates'],
      updatedAt: '2026-11-28T00:00:00Z',
    },
  ];

  const governance: SafetyValveGovernance = {
    id: 'safety_valve',
    primaryPresidentUid: 'u-pres',
    selectedGuardianUids: ['u-exec'],
    isRecoveryConfigured: true,
    activeVote: null,
    updatedByUid: 'u-pres',
    updatedAt: '2026-11-25T00:00:00Z',
  };

  const taskForces: TaskForce[] = [
    {
      id: 'tf1',
      title: 'فريق التحول الرقمي',
      coordinatorName: 'طارق',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية والتحول الرقمي',
      membersSummary: '3 أعضاء',
      status: 'active',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ];

  const initiatives: Initiative[] = [
    {
      id: 'ini1',
      title: 'معسكر الويب',
      category: 'معسكر تقني',
      description: 'تدريب عملي',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية والتحول الرقمي',
      dateLabel: 'ديسمبر 2026',
      location: 'معمل 1',
      capacity: 40,
      status: 'open',
      formFields: [{ id: 'f1', label: 'المستوى', type: 'text', required: true }],
      authorUid: 'u-pres',
      createdAt: '2026-11-10T00:00:00Z',
      updatedAt: '2026-11-10T00:00:00Z',
    },
  ];

  const data = buildUnionPlanData({
    unionSettings: BASE_SETTINGS,
    committees: BASE_COMMITTEES,
    taskForces,
    initiatives,
    allUsers: users,
    allRoles: roles,
    safetyValveGovernance: governance,
    report: BASE_REPORT,
    nowIso: '2026-11-28T12:00:00.000Z',
  });

  assert.equal(data.generatedDateLabel, '2026-11-28');
  assert.equal(data.presidentName, 'محمد أبوشريدة');
  assert.equal(data.membershipRegistrationOpen, false);
  assert.equal(data.committees.total, 2);
  assert.equal(data.committees.activeCount, 1);
  assert.equal(data.committees.frozenCount, 1);
  assert.equal(data.membershipStats.isDetailedAvailable, true);
  assert.equal(data.membershipStats.totalRecords, 3);
  assert.equal(data.membershipStats.activeCount, 2);
  assert.equal(data.membershipStats.pendingCount, 1);
  assert.equal(data.safetyValve.guardiansCount, 1);
  assert.equal(data.safetyValve.isRecoveryConfigured, true);
  assert.equal(data.rolloutPhases.length, 4);
  assert.equal(data.modules.length >= 9, true);

  const md = formatUnionPlanMarkdown(data);
  assert.match(md, /خطة البنية التنظيمية والتقنية/);
  assert.match(md, /هندسة البرمجيات: 2/);
  assert.match(md, /غير مكلّف بلجنة بعد: 1/);
  assert.match(md, /تم الاكتفاء بدفعة الفصل الحالي/);

  const txt = formatUnionPlanPlainText(data);
  assert.match(txt, /اللجنة التقنية والتحول الرقمي/);
  assert.doesNotMatch(txt, /^# /m);
});

test('buildUnionPlanData handles empty allUsers gracefully without losing summary stats', () => {
  const data = buildUnionPlanData({
    unionSettings: { ...BASE_SETTINGS, membershipRegistrationOpen: true },
    committees: BASE_COMMITTEES,
    taskForces: [],
    initiatives: [],
    allUsers: [],
    allRoles: [],
    safetyValveGovernance: null,
    report: BASE_REPORT,
    registeredMembersFallbackCount: 120,
    presidentName: 'محمد أبوشريدة',
    nowIso: '2026-11-28T12:00:00.000Z',
  });

  assert.equal(data.membershipStats.isDetailedAvailable, false);
  assert.equal(data.membershipStats.activeCount, 120);
  const md = formatUnionPlanMarkdown(data);
  assert.match(md, /\*\*الأعضاء المعتمدون المسجلون بالبوابة:\*\* 120/);
});

test('buildUnionPlanData supports custom multi-union presets and JSON blueprint export', () => {
  const engPreset = UNION_FACULTY_PRESETS.engineering;
  const data = buildUnionPlanData({
    unionSettings: BASE_SETTINGS,
    committees: BASE_COMMITTEES,
    taskForces: [],
    initiatives: [],
    allUsers: [],
    allRoles: [],
    safetyValveGovernance: null,
    overrides: {
      presetId: 'engineering',
      unionName: engPreset.unionName,
      unionCode: engPreset.unionCode,
      facultyName: engPreset.facultyName,
      universityName: 'جامعة بنغازي',
      departments: engPreset.departments,
      committees: engPreset.committees,
      safetyValveDays: 21,
      enabledModuleIds: ['membership_cards', 'initiatives_engine', 'rbac_safety_valve'],
      customNotes: 'نسخة مخصصة لاجتماع تأسيس اتحاد الهندسة',
    },
    nowIso: '2026-11-30T10:00:00.000Z',
  });

  assert.equal(data.isCustomizedBlueprint, true);
  assert.equal(data.unionCode, 'ENGU');
  assert.equal(data.facultyName, 'كلية الهندسة — جامعة بنغازي');
  assert.equal(data.safetyValve.inactivityDaysThreshold, 21);
  assert.equal(data.departments.includes('الهندسة المدنية'), true);
  assert.equal(data.departments.includes('علوم الحاسوب'), false);
  assert.equal(data.modules.filter((m) => m.enabled).length, 3);

  const json = JSON.parse(formatUnionPlanJson(data));
  assert.equal(json.identity.unionCode, 'ENGU');
  assert.equal(json.governance.safetyValveInactivityDays, 21);
  assert.equal(json.enabledModules.length, 3);
});
