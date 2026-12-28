import assert from 'node:assert/strict';
import test from 'node:test';
import type {
  BudgetEntry,
  Committee,
  CouncilTask,
  Initiative,
  MemberDirectoryEntry,
  RoleAssignment,
  TaskForce,
  UnionSettings,
  UserProfile,
} from '../../types/itsu';
import { calculateMonthlyReport } from './metrics';
import { PERMISSION_DEFINITIONS } from '../rbac/rbac';
import {
  buildUnionPlanData,
  formatUnionPlanJson,
  formatUnionPlanMarkdown,
  formatUnionPlanPlainText,
  resolveActivePresidentName,
} from './unionPlan';

const BASE_SETTINGS: UnionSettings = {
  id: 'general',
  membershipRegistrationOpen: true,
  membershipClosedReason: '',
  activeTermLabel: 'ربيع 2026',
  availableTerms: ['ربيع 2026', 'خريف 2026'],
  departments: ['علوم الحاسوب', 'هندسة البرمجيات', 'الشبكات والاتصالات'],
  brandIdentity: {
    unionName: 'اتحاد طلبة كلية تقنية المعلومات',
    unionCode: 'ITSU',
    institutionLabel: 'كلية تقنية المعلومات',
    universityLabel: 'جامعة سبها',
    academicYear: '2026 / 2027',
    officialEmail: 'itsu@fit.sebhau.edu.ly',
    officialDomain: 'itsu-sebha.ly',
    neutralColorHex: '#F8FAFC',
    primaryColorHex: '#0F172A',
    secondaryColorHex: '#0284C7',
  },
  updatedByUid: 'pres-1',
  updatedAt: '2026-11-28T10:00:00.000Z',
};

const SAMPLE_COMMITTEES: Committee[] = [
  {
    id: 'academic',
    name: 'اللجنة العلمية والأكاديمية',
    englishName: 'Academic Committee',
    description: 'ورش ودورات تخصصية لطلبة الكلية.',
    headName: 'د. أحمد العلمي',
    plannedGoal: 4,
    order: 1,
    isActive: true,
  },
  {
    id: 'media',
    name: 'لجنة الإعلام والهوية البصرية',
    englishName: 'Media Committee',
    description: 'توثيق الأنشطة وإنتاج المحتوى الإعلامي.',
    headName: 'سالم الإعلامي',
    plannedGoal: 3,
    order: 2,
    isActive: true,
  },
  {
    id: 'activities',
    name: 'لجنة الأنشطة الطلابية',
    englishName: 'Activities Committee',
    description: 'مسابقات وبرامج طلابية.',
    headName: 'طارق النشط',
    plannedGoal: 2,
    order: 3,
    isActive: false,
  },
];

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
    'رئيس الاتحاد'
  );
});

test('buildUnionPlanData counts real active members per department and committee from allUsers', () => {
  const users: UserProfile[] = [
    {
      uid: 'u1',
      fullName: 'طالب 1',
      email: 'u1@fit.sebhau.edu.ly',
      studentId: '2026001',
      department: 'علوم الحاسوب',
      semester: 'الرابع',
      committeeInterest: 'اللجنة العلمية والأكاديمية',
      membershipStatus: 'active',
      cardNumber: 'ITSU-1',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
    {
      uid: 'u2',
      fullName: 'طالب 2',
      email: 'u2@fit.sebhau.edu.ly',
      studentId: '2026002',
      department: 'علوم الحاسوب',
      semester: 'الخامس',
      committeeInterest: 'media', // matches committee id!
      membershipStatus: 'active',
      cardNumber: 'ITSU-2',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
    {
      uid: 'u3',
      fullName: 'طالب 3',
      email: 'u3@fit.sebhau.edu.ly',
      studentId: '2026003',
      department: 'هندسة البرمجيات',
      semester: 'السادس',
      committeeInterest: '',
      membershipStatus: 'active',
      cardNumber: 'ITSU-3',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
    {
      uid: 'u4',
      fullName: 'طلب معلق',
      email: 'u4@fit.sebhau.edu.ly',
      studentId: '2026004',
      department: 'علوم الحاسوب',
      semester: 'الأول',
      committeeInterest: 'اللجنة العلمية والأكاديمية',
      membershipStatus: 'pending',
      cardNumber: 'ITSU-4',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
  ];

  const tasks: CouncilTask[] = [
    {
      id: 't1',
      title: 'ورشة الأمن السيبراني',
      committeeId: 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      assigneeUid: 'u1',
      assigneeName: 'طالب 1',
      dueDate: '2026-12-01',
      status: 'completed',
      priority: 'high',
      termLabel: 'ربيع 2026',
      createdByUid: 'pres-1',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-15T00:00:00Z',
    },
    {
      id: 't2',
      title: 'تغطية افتتاح الفصل',
      committeeId: 'media',
      committeeName: 'لجنة الإعلام والهوية البصرية',
      assigneeUid: 'u2',
      assigneeName: 'طالب 2',
      dueDate: '2026-11-20',
      status: 'in_progress',
      priority: 'medium',
      termLabel: 'ربيع 2026',
      createdByUid: 'pres-1',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ];

  const report = calculateMonthlyReport({
    tasks,
    events: [],
    committees: SAMPLE_COMMITTEES,
    rsvps: [],
    registeredStudentsCount: 3,
    termLabel: 'ربيع 2026',
    nowMs: Date.parse('2026-11-30T12:00:00Z'),
  });

  const budgetEntries: BudgetEntry[] = [
    {
      id: 'b1',
      type: 'allocation',
      committeeId: 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      title: 'مخصص الورش',
      amount: 1500,
      dateLabel: '2026-11-01',
      authorUid: 'pres-1',
      createdAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'b2',
      type: 'expense',
      committeeId: 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      title: 'شهادات وضيافة',
      amount: 450,
      dateLabel: '2026-11-10',
      authorUid: 'pres-1',
      createdAt: '2026-11-10T00:00:00Z',
    },
  ];

  const taskForces: TaskForce[] = [
    {
      id: 'tf1',
      title: 'فريق تنظيم أسبوع البرمجة',
      coordinatorName: 'طالب 1',
      committeeId: 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      membersSummary: '5 أعضاء',
      status: 'active',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ];

  const initiatives: Initiative[] = [
    {
      id: 'init1',
      title: 'معسكر أساسيات الشبكات',
      category: 'معسكر تقني',
      description: 'تدريب عملي للطلبة.',
      committeeId: 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      dateLabel: '2026-12-10',
      location: 'معمل 2',
      capacity: 40,
      acceptedCount: 18,
      status: 'open',
      formFields: [],
      authorUid: 'pres-1',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ];

  const data = buildUnionPlanData({
    unionSettings: BASE_SETTINGS,
    committees: SAMPLE_COMMITTEES,
    taskForces,
    initiatives,
    tasks,
    budgetEntries,
    allUsers: users,
    allRoles: [
      { uid: 'pres-1', role: 'super_admin', displayName: 'محمد علي', updatedAt: '2026-11-01T00:00:00Z' },
      { uid: 'ed-1', role: 'council_member', grantedPermissions: ['templates', 'media_gallery'], updatedAt: '2026-11-01T00:00:00Z' },
    ],
    safetyValveGovernance: null,
    report,
    nowIso: '2026-11-30T12:00:00.000Z',
  });

  assert.equal(data.unionCode, 'ITSU');
  assert.equal(data.academicYear, 'ربيع 2026');
  assert.equal(data.presidentName, 'رئيس اتحاد الطلبة');
  assert.equal(data.membershipStats.activeCount, 3);
  assert.equal(data.membershipStats.pendingCount, 1);
  assert.equal(data.governance.permissionsCount, PERMISSION_DEFINITIONS.length);
  assert.equal(data.governance.permissionsCount, 10);
  assert.equal(data.governance.delegatedCouncilUsersCount, 1);

  const csDept = data.membershipStats.byDepartment.find((d) => d.name === 'علوم الحاسوب');
  const seDept = data.membershipStats.byDepartment.find((d) => d.name === 'هندسة البرمجيات');
  const netDept = data.membershipStats.byDepartment.find((d) => d.name === 'الشبكات والاتصالات');
  assert.equal(csDept?.count, 2);
  assert.equal(seDept?.count, 1);
  assert.equal(netDept?.count, 0);

  const academicRow = data.committees.rows.find((r) => r.committeeId === 'academic');
  const mediaRow = data.committees.rows.find((r) => r.committeeId === 'media');
  const activitiesRow = data.committees.rows.find((r) => r.committeeId === 'activities');
  assert.equal(academicRow?.activeMembersCount, 1);
  assert.equal(academicRow?.completedOutcomes, 1);
  assert.equal(academicRow?.attainmentPercent, 25);
  assert.equal(mediaRow?.activeMembersCount, 1);
  assert.equal(mediaRow?.overdueTasks, 1);
  assert.equal(activitiesRow?.statusLabel, 'مجمّدة مؤقتاً');

  assert.equal(data.budget.totalAllocated, 1500);
  assert.equal(data.budget.totalSpent, 450);
  assert.equal(data.budget.remainingBalance, 1050);

  assert.equal(data.portalArchitecture.length, 5);
  assert.equal('paletteColors' in data, false);

  const md = formatUnionPlanMarkdown(data);
  const txt = formatUnionPlanPlainText(data);
  const json = JSON.parse(formatUnionPlanJson(data));

  assert.match(md, /اتحاد طلبة كلية تقنية المعلومات/);
  assert.match(md, /هيكلية المنصة/);
  assert.match(md, /رئيس اتحاد الطلبة/);
  assert.doesNotMatch(md, /محمد علي/);
  assert.match(txt, /هيكلية المنصة/);
  assert.doesNotMatch(txt, /محمد علي/);
  assert.match(md, /10 أذونات/);
  assert.doesNotMatch(md, /7 أذونات/);
  assert.doesNotMatch(md, /UNION-STD/);
  assert.doesNotMatch(md, /foundational/i);
  assert.doesNotMatch(txt, /7 أذونات/);
  assert.doesNotMatch(txt, /UNION-STD/);

  assert.equal(json.schemaVersion, '1.0-itsu-operational');
  assert.equal(json.identity.unionCode, 'ITSU');
  assert.equal(json.identity.paletteColors, undefined);
  assert.equal(json.portalArchitecture.length, 5);
  assert.equal(json.kpis.activeMembersCount, 3);
  assert.equal(json.governance.delegatedPermissionsCount, 10);
});

test('buildUnionPlanData falls back to memberDirectory when full allUsers list is empty', () => {
  const directory: MemberDirectoryEntry[] = [
    {
      uid: 'd1',
      fullName: 'عضو 1',
      department: 'علوم الحاسوب',
      committeeInterest: 'اللجنة العلمية والأكاديمية',
      role: 'student',
      membershipStatus: 'active',
      updatedAt: '2026-11-01T00:00:00Z',
    },
    {
      uid: 'd2',
      fullName: 'عضو 2',
      department: 'الشبكات والاتصالات',
      committeeInterest: 'لجنة الإعلام والهوية البصرية',
      role: 'council_member',
      membershipStatus: 'active',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ];

  const data = buildUnionPlanData({
    unionSettings: BASE_SETTINGS,
    committees: SAMPLE_COMMITTEES,
    taskForces: [],
    initiatives: [],
    allUsers: [],
    memberDirectory: directory,
    allRoles: [],
    safetyValveGovernance: null,
    nowIso: '2026-11-30T12:00:00.000Z',
  });

  assert.equal(data.membershipStats.sourceLabel, 'directory');
  assert.equal(data.membershipStats.activeCount, 2);
  assert.equal(
    data.membershipStats.byDepartment.find((d) => d.name === 'الشبكات والاتصالات')?.count,
    1
  );
  assert.equal(
    data.committees.rows.find((r) => r.committeeId === 'academic')?.activeMembersCount,
    1
  );
});
