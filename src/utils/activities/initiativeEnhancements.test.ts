import assert from 'node:assert/strict';
import test from 'node:test';
import type { InitiativeApplication } from '../../types/itsu';
import {
  buildInitiativeIcsContent,
  canJoinInitiativeWaitlist,
  computeInitiativeWaitlistQueue,
  getNextInitiativeSession,
  isAttendanceSatisfiedForCertificate,
  isInitiativeFull,
  isValidInitiativeCertificateCode,
  resolveApplicantWaitlistOrder,
} from './initiativeEnhancements';

function makeApp(overrides: Partial<InitiativeApplication>): InitiativeApplication {
  return {
    id: overrides.id ?? 'ini1__20240001',
    initiativeId: overrides.initiativeId ?? 'ini1',
    initiativeTitle: overrides.initiativeTitle ?? 'دورة تطوير الويب',
    applicantUid: overrides.applicantUid ?? 'uid_1',
    applicantName: overrides.applicantName ?? 'محمد علي عمر الشريف',
    phone: overrides.phone ?? '0912345678',
    studentId: overrides.studentId ?? '20240001',
    responses: overrides.responses ?? {},
    status: overrides.status ?? 'waitlisted',
    participantCardNumber: overrides.participantCardNumber ?? 'PENDING-INI',
    createdAt: overrides.createdAt ?? '2026-03-01T10:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-03-01T10:00:00.000Z',
    ...overrides,
  };
}

test('isInitiativeFull and canJoinInitiativeWaitlist respect capacity and status', () => {
  assert.equal(isInitiativeFull({ capacity: 20 }, 19), false);
  assert.equal(isInitiativeFull({ capacity: 20 }, 20), true);
  assert.equal(isInitiativeFull({ capacity: 20 }, 25), true);

  assert.equal(canJoinInitiativeWaitlist({ status: 'open', capacity: 20 }, 20), true);
  assert.equal(canJoinInitiativeWaitlist({ status: 'open', capacity: 20 }, 10), false);
  assert.equal(
    canJoinInitiativeWaitlist({ status: 'registration_closed', capacity: 20 }, 20),
    false
  );
  assert.equal(canJoinInitiativeWaitlist({ status: 'ended', capacity: 20 }, 20), false);
});

test('computeInitiativeWaitlistQueue orders waitlisted applicants chronologically with 1-based positions', () => {
  const queue = computeInitiativeWaitlistQueue(
    [
      makeApp({ id: 'ini1__B', createdAt: '2026-03-01T12:00:00.000Z', status: 'waitlisted' }),
      makeApp({ id: 'ini1__X', createdAt: '2026-03-01T09:00:00.000Z', status: 'active' }),
      makeApp({ id: 'ini1__A', createdAt: '2026-03-01T10:00:00.000Z', status: 'waitlisted' }),
      makeApp({ id: 'ini2__C', initiativeId: 'ini2', createdAt: '2026-03-01T08:00:00.000Z', status: 'waitlisted' }),
    ],
    'ini1'
  );

  assert.equal(queue.length, 2);
  assert.equal(queue[0].application.id, 'ini1__A');
  assert.equal(queue[0].position, 1);
  assert.equal(queue[1].application.id, 'ini1__B');
  assert.equal(queue[1].position, 2);
});

test('resolveApplicantWaitlistOrder prefers live queue and clamps fallback position conservatively', () => {
  const live = resolveApplicantWaitlistOrder({
    record: { id: 'ini1__B', initiativeId: 'ini1', status: 'waitlisted', waitlistPosition: 5 },
    initiative: { waitlistCount: 2 },
    allApplications: [
      makeApp({ id: 'ini1__A', createdAt: '2026-03-01T09:00:00.000Z' }),
      makeApp({ id: 'ini1__B', createdAt: '2026-03-01T10:00:00.000Z' }),
    ],
  });
  assert.deepEqual(live, { position: 2, totalWaitlist: 2 });

  const clamped = resolveApplicantWaitlistOrder({
    record: { id: 'ini1__B', initiativeId: 'ini1', status: 'waitlisted', waitlistPosition: 5 },
    initiative: { waitlistCount: 3 },
  });
  assert.deepEqual(clamped, { position: 3, totalWaitlist: 3 });

  const nonWaitlisted = resolveApplicantWaitlistOrder({
    record: { id: 'ini1__B', initiativeId: 'ini1', status: 'active', waitlistPosition: 2 },
    initiative: { waitlistCount: 3 },
  });
  assert.deepEqual(nonWaitlisted, { position: null, totalWaitlist: null });
});

test('getNextInitiativeSession highlights the earliest upcoming session and handles fallbacks', () => {
  const now = new Date('2026-04-10T08:00:00.000Z');
  const next = getNextInitiativeSession(
    [
      { id: 's1', title: 'الجلسة الأولى', dateLabel: '2026-04-05 10:00', createdAt: '' },
      { id: 's3', title: 'الجلسة الثالثة', dateLabel: '2026-04-20 14:00', createdAt: '' },
      { id: 's2', title: 'الجلسة الثانية', dateLabel: '2026-04-12 10:00', createdAt: '' },
    ],
    now
  );
  assert.ok(next);
  assert.equal(next.session.id, 's2');
  assert.equal(next.dateKey, '2026-04-12');
  assert.equal(next.isUpcoming, true);
  assert.equal(next.isPast, false);

  const pastOnly = getNextInitiativeSession(
    [
      { id: 's1', title: 'الأولى', dateLabel: '2026-03-01', createdAt: '' },
      { id: 's2', title: 'الثانية', dateLabel: '2026-03-10', createdAt: '' },
    ],
    now
  );
  assert.ok(pastOnly);
  assert.equal(pastOnly.session.id, 's2');
  assert.equal(pastOnly.isPast, true);
  assert.equal(pastOnly.isUpcoming, false);
});

test('buildInitiativeIcsContent produces valid RFC 5545 CRLF output with escaped text', () => {
  const ics = buildInitiativeIcsContent(
    {
      id: 'ini_10',
      title: 'معسكر البرمجة, المتقدم',
      description: 'شرح عملي\nمع تطبيقات',
      dateLabel: '2026-05-01',
      location: 'معمل 2; الدور الأول',
      committeeName: 'اللجنة التقنية',
    },
    {
      id: 'sess_2',
      title: 'جلسة React',
      dateLabel: '2026-05-03 10:30',
    },
    new Date('2026-04-01T12:00:00.000Z')
  );

  assert.ok(ics);
  assert.ok(ics.includes('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('DTSTART:20260503T103000\r\n'));
  assert.ok(ics.includes('DTEND:20260503T123000\r\n'));
  assert.ok(ics.includes('SUMMARY:معسكر البرمجة\\, المتقدم — جلسة React\r\n'));
  assert.ok(ics.includes('LOCATION:معمل 2\\; الدور الأول\r\n'));
  assert.ok(ics.includes('END:VCALENDAR\r\n'));

  assert.equal(
    buildInitiativeIcsContent(
      {
        id: 'ini_free',
        title: 'مبادرة مفتوحة',
        description: 'وصف',
        dateLabel: 'قريباً خلال الفصل',
        location: 'الكلية',
        committeeName: 'العلمية',
      },
      null
    ),
    null
  );
});

test('isAttendanceSatisfiedForCertificate and certificate code validator work accurately', () => {
  assert.equal(
    isAttendanceSatisfiedForCertificate({
      record: { status: 'active', attended: false },
      initiative: { sessions: [] },
    }),
    false
  );
  assert.equal(
    isAttendanceSatisfiedForCertificate({
      record: { status: 'active', attended: true },
      initiative: { sessions: [] },
    }),
    true
  );
  assert.equal(
    isAttendanceSatisfiedForCertificate({
      record: {
        status: 'ended',
        attendanceBySession: {
          s1: { attended: true, markedAt: '2026-04-01T10:00:00.000Z', markedByUid: 'u1' },
        },
      },
      initiative: {
        sessions: [{ id: 's1', title: 'جلسة 1', createdAt: '2026-04-01T00:00:00.000Z' }],
      },
    }),
    true
  );
  assert.equal(
    isAttendanceSatisfiedForCertificate({
      record: { status: 'pending', attended: true },
    }),
    false
  );
  assert.equal(
    isAttendanceSatisfiedForCertificate({
      record: { status: 'active', attended: false, certificateCode: 'ITSU-CERT-2026-ABC12' },
    }),
    true
  );

  assert.equal(isValidInitiativeCertificateCode('ITSU-CERT-2026-ABC12'), true);
  assert.equal(isValidInitiativeCertificateCode('BAD-CODE'), false);
});
