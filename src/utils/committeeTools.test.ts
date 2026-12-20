import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildCommitteeHandoverSummary,
  buildSemesterShowcaseSummary,
  buildVolunteerExperienceSummary,
  formatFriendlyCompletionSummary,
  getAcademicResourceTypeLabel,
  getCommitteeQuickStartSteps,
  getSemesterLabel,
  isValidHttpsUrl,
  normalizeOptionalHttpsUrl,
  resolveCommitteeToolMode,
  validateCommitteeResourceInput,
  validatePrPartnerInput,
} from './committeeTools';

describe('committeeTools helpers', () => {
  it('allows only valid https URLs and rejects http/javascript/data schemes', () => {
    assert.equal(isValidHttpsUrl('https://github.com/itsu/portal'), true);
    assert.equal(isValidHttpsUrl('https://drive.google.com/file/d/abc/view'), true);
    assert.equal(isValidHttpsUrl('http://insecure.example.com'), false);
    assert.equal(isValidHttpsUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpsUrl('data:text/html,<h1>x</h1>'), false);
    assert.equal(normalizeOptionalHttpsUrl('').valid, true);
    assert.equal(normalizeOptionalHttpsUrl('http://bad.com').valid, false);
  });

  it('validates committee resource input and PR partner records strictly', () => {
    assert.equal(
      validateCommitteeResourceInput({
        title: 'ملخص هياكل بيانات',
        url: 'https://example.com/ds.pdf',
        categoryTag: 'علوم الحاسوب',
      }).valid,
      true
    );
    assert.equal(
      validateCommitteeResourceInput({
        title: 'x',
        categoryTag: 'تقنية',
      }).valid,
      false
    );
    assert.equal(
      validateCommitteeResourceInput({
        title: 'ملخص',
        url: 'http://example.com/file',
        categoryTag: 'نظم',
      }).valid,
      false
    );

    assert.equal(
      validatePrPartnerInput({
        orgName: 'شركة المدار التقنية',
        contactName: 'أحمد سالم',
        contactInfo: '091-1234567',
      }).valid,
      true
    );
    assert.equal(
      validatePrPartnerInput({
        orgName: 'أ',
        contactName: 'س',
        contactInfo: '12',
      }).valid,
      false
    );
  });

  it('formats cold-start summaries cleanly without 0/0 walls', () => {
    const empty = formatFriendlyCompletionSummary(0, 0, 'ابدأ بأول مهمة');
    assert.equal(empty.isEmpty, true);
    assert.equal(empty.headline, 'بداية جديدة');
    assert.equal(empty.detail, 'ابدأ بأول مهمة');

    const active = formatFriendlyCompletionSummary(3, 4, 'ابدأ بأول مهمة');
    assert.equal(active.isEmpty, false);
    assert.equal(active.headline, '3 / 4');
    assert.equal(active.detail, 'نسبة الإنجاز 75%');
  });

  it('resolves committee tool modes and builds handover summary', () => {
    assert.equal(resolveCommitteeToolMode('technical', 'اللجنة التقنية'), 'tech');
    assert.equal(resolveCommitteeToolMode('academic', 'اللجنة العلمية والأكاديمية'), 'academic');
    assert.equal(resolveCommitteeToolMode('pr', 'لجنة العلاقات العامة'), 'pr');
    assert.equal(resolveCommitteeToolMode('custom_x', 'لجنة المبادرات البيئية'), 'general');

    const handover = buildCommitteeHandoverSummary({
      committee: {
        id: 'academic',
        name: 'اللجنة الأكاديمية',
        englishName: 'Academic',
        description: 'دعم الطلبة',
        headName: 'ليلى محمد',
        plannedGoal: 5,
        order: 3,
        isActive: true,
      },
      members: [
        {
          uid: 'u1',
          fullName: 'طالب 1',
          department: 'CS',
          committeeInterest: 'اللجنة الأكاديمية',
          role: 'council_member',
          membershipStatus: 'active',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      tasks: [
        {
          id: 't1',
          title: 'تجهيز ملخصات الفصل',
          committeeId: 'academic',
          committeeName: 'اللجنة الأكاديمية',
          assigneeUid: 'u1',
          assigneeName: 'طالب 1',
          dueDate: '2026-05-01',
          status: 'in_progress',
          priority: 'high',
          createdByUid: 'u0',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      events: [],
      initiatives: [],
      now: new Date('2026-05-01T12:00:00Z'),
    });
    assert.equal(handover.activeMembersCount, 1);
    assert.equal(handover.openTasks.length, 1);
    assert.equal(handover.completedTasksCount, 0);

    assert.equal(getCommitteeQuickStartSteps('super_admin', 'tech').length, 3);
    assert.equal(getCommitteeQuickStartSteps('council_member', 'academic').length, 3);
    assert.equal(getCommitteeQuickStartSteps('council_member', 'academic')[0]?.actionKind, 'resources');
  });

  it('formats semester/type labels and validates required URL + courseCode', () => {
    assert.equal(getSemesterLabel('4'), 'الفصل الرابع');
    assert.equal(getSemesterLabel(undefined), 'عام / مشترك');
    assert.equal(getAcademicResourceTypeLabel('past_exams'), 'أسئلة امتحانات سابقة');
    assert.equal(getAcademicResourceTypeLabel(undefined), 'مصدر أكاديمي');

    assert.equal(
      validateCommitteeResourceInput({
        title: 'امتحان قواعد بيانات',
        categoryTag: 'نظم المعلومات',
        courseCode: 'IS204',
        url: '',
        requireUrl: true,
      }).valid,
      false
    );
    assert.equal(
      validateCommitteeResourceInput({
        title: 'امتحان قواعد بيانات',
        categoryTag: 'نظم المعلومات',
        courseCode: 'IS204',
        url: 'https://drive.google.com/file/d/123',
        requireUrl: true,
      }).valid,
      true
    );
    assert.equal(
      validateCommitteeResourceInput({
        title: 'مصدر',
        categoryTag: 'نظم',
        courseCode: 'X'.repeat(45),
      }).valid,
      false
    );
  });

  it('builds volunteer experience and semester showcase summaries accurately', () => {
    const vol = buildVolunteerExperienceSummary({
      memberUid: 'u1',
      memberName: 'طالب مجتهد',
      roleLabel: 'عضو لجنة',
      committeeName: 'اللجنة التقنية',
      termLabel: '2026 / 2027',
      tasks: [
        {
          id: 't1',
          title: 'بناء صفحة التسجيل',
          committeeId: 'technical',
          committeeName: 'اللجنة التقنية',
          assigneeUid: 'u1',
          assigneeName: 'طالب مجتهد',
          dueDate: '2026-05-01',
          status: 'completed',
          priority: 'medium',
          createdByUid: 'admin',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 't2',
          title: 'مهمة جماعية',
          committeeId: 'technical',
          committeeName: 'اللجنة التقنية',
          assigneeUid: 'u9',
          assigneeName: 'زميل',
          coAssigneeUids: ['u1'],
          dueDate: '2026-05-02',
          status: 'completed',
          priority: 'low',
          createdByUid: 'admin',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      events: [
        {
          id: 'e1',
          title: 'ورشة الأمن السيبراني',
          description: 'ورشة عملية حول أساسيات الأمن السيبراني.',
          category: 'ورشة تقنية',
          committeeId: 'technical',
          committeeName: 'اللجنة التقنية',
          dateLabel: '2026-05-10',
          location: 'مدرج الكلية',
          capacity: 50,
          attendeesCount: 20,
          status: 'completed',
          directorUid: 'u1',
          authorUid: 'admin',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      initiatives: [],
      now: new Date('2026-05-20T12:00:00Z'),
    });

    assert.equal(vol.completedTasks.length, 2);
    assert.equal(vol.coordinatedActivities.length, 1);
    assert.equal(vol.estimatedVolunteerHours, 12);

    const showcase = buildSemesterShowcaseSummary({
      activeTermLabel: '2026 / 2027',
      events: [
        {
          id: 'e1',
          title: 'فعالية مكتملة',
          description: 'ندوة طلابية مكتملة ضمن الخطة الفصلية.',
          category: 'ندوة أكاديمية',
          committeeId: 'academic',
          committeeName: 'اللجنة الأكاديمية',
          dateLabel: '2026-05-10',
          location: 'القاعة',
          capacity: 30,
          attendeesCount: 15,
          status: 'completed',
          authorUid: 'admin',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      initiatives: [],
      newsPosts: [
        {
          id: 'n1',
          title: 'تقرير إنجاز الندوة',
          summary: 'ملخص',
          body: 'تفاصيل',
          category: 'تقرير إنجاز',
          committeeName: 'اللجنة الأكاديمية',
          authorUid: 'admin',
          authorName: 'الإعلام',
          authorRoleLabel: 'لجنة الإعلام',
          isPinned: false,
          createdAt: '2026-05-11T00:00:00.000Z',
          updatedAt: '2026-05-11T00:00:00.000Z',
        },
      ],
      academicResources: [
        {
          id: 'r1',
          committeeId: 'academic',
          committeeName: 'الأكاديمية',
          kind: 'academic_resource',
          title: 'ملخص منشور',
          categoryTag: 'الشبكات',
          status: 'published',
          authorUid: 'u1',
          authorName: 'عضو',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'r2',
          committeeId: 'academic',
          committeeName: 'الأكاديمية',
          kind: 'academic_resource',
          title: 'مقترح قيد المراجعة',
          categoryTag: 'الشبكات',
          status: 'planning',
          authorUid: 'u2',
          authorName: 'طالب',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      committees: [
        {
          id: 'academic',
          name: 'اللجنة الأكاديمية',
          englishName: 'Academic',
          description: 'وصف',
          headName: 'أحمد',
          plannedGoal: 3,
          order: 1,
          isActive: true,
        },
      ],
    });
    assert.equal(showcase.completedEvents, 1);
    assert.equal(showcase.totalReports, 1);
    assert.equal(showcase.publishedAcademicResources, 1);
    assert.equal(showcase.activeCommitteesCount, 1);
  });
});
