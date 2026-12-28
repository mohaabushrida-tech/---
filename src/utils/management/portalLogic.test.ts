import test from 'node:test';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';
import {
  calculateMonthlyReport,
  generateQrMatrix,
  getTaskStatusLabel,
  isTaskOverdue,
  normalizeDateInputValue,
} from './metrics';
import {
  hasAnySupportUnitAccess,
  hasSupportChannelAccess,
  UNION_BYLAWS_ITEMS,
  validateNewsPostInput,
  validateSupportMessageInput,
  VOLUNTEER_PROGRESSION_STEPS,
} from '../rbac/rbac';
import type { AcademicEvent, Committee, CouncilTask } from '../../types/itsu';

test('generateQrMatrix produces real ISO QR modules matching qrcode library', () => {
  const payload = 'https://union.example.edu/?verify=ITSU-2026-0012';
  const expected = QRCode.create(payload, { errorCorrectionLevel: 'M' });
  const matrix = generateQrMatrix(payload);

  assert.equal(matrix.length, expected.modules.size);
  assert.equal(matrix[0].length, expected.modules.size);
  assert.equal(matrix[0][0], Boolean(expected.modules.data[0]));
  assert.equal(matrix[3][3], true);
  assert.equal(matrix[0][matrix.length - 1], true);
  assert.equal(matrix[matrix.length - 1][0], true);
});

test('overdue calculation distinguishes future pending tasks from genuinely overdue tasks', () => {
  const nowMs = Date.parse('2026-12-01T12:00:00.000Z');
  assert.equal(getTaskStatusLabel('pending'), 'قيد الإعداد');
  assert.equal(isTaskOverdue('2026-12-01', 'pending', nowMs), false);
  assert.equal(isTaskOverdue('2026-11-30', 'pending', nowMs), true);
  assert.equal(isTaskOverdue('2026-11-30', 'in_progress', nowMs), true);
  assert.equal(isTaskOverdue('2026-11-30', 'completed', nowMs), false);
  assert.equal(isTaskOverdue('2026-11-30', 'cancelled', nowMs), false);
  assert.equal(normalizeDateInputValue('2026-12-15T10:00:00Z'), '2026-12-15');
  assert.equal(normalizeDateInputValue('2026-12-15'), '2026-12-15');
});

test('strict term filtering excludes untagged or other-term records and separates ongoing vs completed events', () => {
  const committees: Committee[] = [
    {
      id: 'tech',
      name: 'اللجنة التقنية',
      englishName: 'Technical',
      description: 'تطوير الأنظمة والورش',
      headName: 'منسق',
      plannedGoal: 4,
      order: 1,
      isActive: true,
    },
  ];
  const tasks: CouncilTask[] = [
    {
      id: 't_fall',
      title: 'مهمة خريف',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      assigneeUid: 'u1',
      assigneeName: 'عضو',
      dueDate: '2026-11-20',
      status: 'pending',
      priority: 'high',
      termLabel: 'خريف 2026',
      createdByUid: 'admin',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 't_untagged',
      title: 'مهمة قديمة غير مصنفة',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      assigneeUid: 'u1',
      assigneeName: 'عضو',
      dueDate: '2026-10-01',
      status: 'completed',
      priority: 'medium',
      createdByUid: 'admin',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
  ];
  const events: AcademicEvent[] = [
    {
      id: 'e_ongoing',
      title: 'معسكر برمجي جاري',
      description: 'فعال الآن خلال الأسبوع الحالي',
      committeeId: 'tech',
      committeeName: 'اللجنة التقنية',
      category: 'ورشة تقنية',
      dateLabel: '2026-12-01',
      location: 'معمل 1',
      capacity: 50,
      attendeesCount: 30,
      termLabel: 'خريف 2026',
      status: 'ongoing',
      authorUid: 'admin',
      createdAt: '2026-11-25T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];

  const fall = calculateMonthlyReport({
    tasks,
    events,
    committees,
    rsvps: [],
    registeredStudentsCount: 50,
    termLabel: 'خريف 2026',
    nowMs: Date.parse('2026-12-01T12:00:00.000Z'),
  });

  assert.equal(fall.totalTasksCount, 1);
  assert.equal(fall.completedTasksCount, 0);
  assert.equal(fall.overdueTasksCount, 1);
  assert.equal(fall.executedEventsCount, 0);
  assert.equal(fall.ongoingEventsCount, 1);
});

test('channel-scoped confidential support permissions strictly isolate male and female channels', () => {
  assert.equal(hasSupportChannelAccess('council_member', ['confidential_support_male'], 'male_affairs'), true);
  assert.equal(hasSupportChannelAccess('council_member', ['confidential_support_male'], 'female_affairs'), false);
  assert.equal(hasSupportChannelAccess('council_member', ['confidential_support_female'], 'female_affairs'), true);
  assert.equal(hasSupportChannelAccess('council_member', ['confidential_support_female'], 'male_affairs'), false);
  assert.equal(hasSupportChannelAccess('council_member', ['confidential_support'], 'male_affairs'), true);
  assert.equal(hasSupportChannelAccess('council_member', ['confidential_support'], 'female_affairs'), true);
  assert.equal(hasSupportChannelAccess('super_admin', [], 'female_affairs'), true);
  assert.equal(hasAnySupportUnitAccess('council_member', ['confidential_support_female']), true);
  assert.equal(hasAnySupportUnitAccess('council_member', ['official_docs']), false);
});

test('news and support message validators and non-electoral volunteer bylaws are well-formed', () => {
  assert.ok(validateNewsPostInput({ title: 'أب', summary: 'ملخص مناسب جداً للخبر', body: 'نص الخبر الكامل هنا بشكل واضح', committeeId: 'media' }));
  assert.equal(
    validateNewsPostInput({
      title: 'إطلاق التسجيل في ورش الفصل',
      summary: 'تعلن اللجنة العلمية عن جدول ورش العمل الفصلية لطلبة الكلية.',
      body: 'تبدأ ورش العمل التطبيقية يوم الأحد القادم في المعامل التخصصية بكلية تقنية المعلومات.',
      committeeId: 'academic',
    }),
    null
  );
  assert.ok(validateSupportMessageInput('لا'));
  assert.equal(validateSupportMessageInput('تمت متابعة رسالتك مع رئيس القسم وسيتم الرد غداً.'), null);

  assert.equal(VOLUNTEER_PROGRESSION_STEPS.length, 4);
  assert.equal(UNION_BYLAWS_ITEMS.length >= 7, true);
  const allText = `${VOLUNTEER_PROGRESSION_STEPS.map((s) => `${s.title} ${s.description}`).join(' ')} ${UNION_BYLAWS_ITEMS.map((b) => `${b.title} ${b.details}`).join(' ')}`;
  assert.doesNotMatch(allText, /انتخاب|ترشيح|اقتراع/);
});
