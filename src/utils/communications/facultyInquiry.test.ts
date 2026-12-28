import assert from 'node:assert/strict';
import test from 'node:test';
import type { FacultyInquiry } from '../../types/itsu';
import {
  buildFacultyInquiryTimeline,
  canReviewFacultyInquiryCategory,
  formatFacultyInquiryReceiptText,
  resolveFacultyInquiryScope,
  summarizeFacultyInquiryQueue,
  validateFacultyInquiryDraft,
} from './facultyInquiry';

function makeInquiry(id: string, overrides: Partial<FacultyInquiry> = {}): FacultyInquiry {
  return {
    id,
    track: 'faculty',
    category: 'academic_announcement',
    subject: 'تعديل موعد محاضرة تراكيب البيانات',
    details: 'نرجو تعميم نقل محاضرة الثلاثاء إلى القاعة 204.',
    requesterName: 'د. سالم الهادي',
    trackerKey: `${id}__A7K9M2X4`,
    status: 'new',
    createdAt: '2026-12-27T08:00:00.000Z',
    updatedAt: '2026-12-27T08:00:00.000Z',
    ...overrides,
  };
}

test('validateFacultyInquiryDraft validates track/category pairing, lengths, and optional email', () => {
  assert.equal(
    validateFacultyInquiryDraft({
      track: 'faculty',
      category: 'academic_announcement',
      requesterName: 'د. أحمد محمد',
      subject: 'إعلان موعد الامتحان النصفي',
      details: 'يرجى تعميم الموعد المعتمد للقسم لجميع طلبة الفصل الثالث.',
      requesterEmail: 'a.mohamed@fit.sebhau.edu.ly',
    }),
    null
  );

  assert.match(
    validateFacultyInquiryDraft({
      track: 'general',
      category: 'resource_review',
      requesterName: 'زائر',
      subject: 'موضوع صالح',
      details: 'تفاصيل كافية لاختبار التحقق.',
    }) ?? '',
    /لا يطابق المسار/
  );

  assert.match(
    validateFacultyInquiryDraft({
      track: 'general',
      category: 'general_inquiry',
      requesterName: 'زائر',
      subject: 'استفسار',
      details: 'تفاصيل كافية لاختبار البريد الإلكتروني.',
      requesterEmail: 'invalid-email',
    }) ?? '',
    /بريد إلكتروني/
  );
});

test('resolveFacultyInquiryScope and canReviewFacultyInquiryCategory enforce scoped reviewer access', () => {
  assert.equal(resolveFacultyInquiryScope('super_admin', null), 'all');
  assert.equal(resolveFacultyInquiryScope('executive', 'media'), 'all');
  assert.equal(resolveFacultyInquiryScope('committee_head', 'academic'), 'academic');
  assert.equal(resolveFacultyInquiryScope('committee_deputy', 'activities'), 'activities');
  assert.equal(resolveFacultyInquiryScope('committee_head', 'media'), 'none');
  assert.equal(resolveFacultyInquiryScope('student', 'academic'), 'none');

  assert.equal(
    canReviewFacultyInquiryCategory({
      role: 'committee_head',
      committeeId: 'academic',
      category: 'academic_announcement',
    }),
    true
  );
  assert.equal(
    canReviewFacultyInquiryCategory({
      role: 'committee_head',
      committeeId: 'academic',
      category: 'event_coordination',
    }),
    false
  );
  assert.equal(
    canReviewFacultyInquiryCategory({
      role: 'committee_deputy',
      committeeId: 'activities',
      category: 'event_coordination',
    }),
    true
  );
  assert.equal(
    canReviewFacultyInquiryCategory({
      role: 'committee_head',
      committeeId: 'activities',
      category: 'general_inquiry',
    }),
    false
  );
});

test('buildFacultyInquiryTimeline, summarizeFacultyInquiryQueue, and formatFacultyInquiryReceiptText work cleanly', () => {
  const newSteps = buildFacultyInquiryTimeline('new');
  assert.equal(newSteps[0].state, 'done');
  assert.equal(newSteps[1].state, 'current');
  assert.equal(newSteps[2].state, 'upcoming');

  const answeredSteps = buildFacultyInquiryTimeline('answered', true);
  assert.equal(answeredSteps.every((s) => s.state === 'done'), true);
  assert.match(answeredSteps[2].description, /الرد الرسمي/);

  const summary = summarizeFacultyInquiryQueue([
    makeInquiry('fac_1', { status: 'new', track: 'faculty' }),
    makeInquiry('fac_2', { status: 'in_review', track: 'faculty', category: 'event_coordination' }),
    makeInquiry('inq_3', { status: 'answered', track: 'general', category: 'general_inquiry' }),
    makeInquiry('inq_4', { status: 'archived', track: 'general', category: 'general_inquiry' }),
  ]);
  assert.equal(summary.newCount, 1);
  assert.equal(summary.inReviewCount, 1);
  assert.equal(summary.answeredCount, 1);
  assert.equal(summary.facultyCount, 2);
  assert.equal(summary.generalCount, 1);
  assert.equal(summary.pendingActionCount, 2);

  const txt = formatFacultyInquiryReceiptText({
    id: 'fac_123_ab12',
    receiptCode: 'K7M9P2X4',
    track: 'faculty',
    category: 'resource_review',
    subject: 'اعتماد مرجع مادة الشبكات',
    createdAt: '2026-12-27',
  });
  assert.match(txt, /fac_123_ab12/);
  assert.match(txt, /K7M9P2X4/);
  assert.match(txt, /مراجعة أو اعتماد مصدر أكاديمي/);
});
