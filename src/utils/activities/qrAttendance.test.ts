import test from 'node:test';
import assert from 'node:assert/strict';
import type { CardVerification, EventRsvp, InitiativeApplication } from '../../types/itsu';
import {
  findMatchingEventRsvp,
  findMatchingInitiativeApplication,
  parseAttendanceQrPayload,
} from './qrAttendance';

test('parseAttendanceQrPayload distinguishes initiative passes, member cards, and student IDs', () => {
  assert.deepEqual(
    parseAttendanceQrPayload('ITSU-INI:ITSU-INI-2026-NI101:ini_ai_2026'),
    {
      kind: 'initiative_pass',
      cardNumber: 'ITSU-INI-2026-NI101',
      initiativeId: 'ini_ai_2026',
      raw: 'ITSU-INI:ITSU-INI-2026-NI101:ini_ai_2026',
    }
  );

  assert.deepEqual(parseAttendanceQrPayload('ITSU:ITSU-2026-0042:أحمد'), {
    kind: 'member_card',
    cardNumber: 'ITSU-2026-0042',
    raw: 'ITSU:ITSU-2026-0042:أحمد',
  });

  assert.deepEqual(parseAttendanceQrPayload('https://portal.edu/?verify=ITSU-2026-0007'), {
    kind: 'member_card',
    cardNumber: 'ITSU-2026-0007',
    raw: 'https://portal.edu/?verify=ITSU-2026-0007',
  });

  assert.deepEqual(parseAttendanceQrPayload('20241088'), {
    kind: 'identifier',
    value: '20241088',
    raw: '20241088',
  });
});

test('findMatchingInitiativeApplication resolves pass QR, student ID, and detects attended/wrong-initiative states', () => {
  const apps: InitiativeApplication[] = [
    {
      id: 'app-1',
      initiativeId: 'ini_1',
      initiativeTitle: 'معسكر الأمن السيبراني',
      applicantUid: 'uid-1',
      applicantName: 'سالم علي الشريف',
      phone: '0910000001',
      studentId: '20241001',
      responses: {},
      status: 'active',
      participantCardNumber: 'ITSU-INI-2026-NI1001',
      attended: false,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'app-2',
      initiativeId: 'ini_2',
      initiativeTitle: 'دورة بايثون',
      applicantUid: 'uid-2',
      applicantName: 'هدى فرج المهدي',
      phone: '0910000002',
      studentId: '20241002',
      responses: {},
      status: 'active',
      participantCardNumber: 'ITSU-INI-2026-NI1002',
      attended: true,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'app-3',
      initiativeId: 'ini_1',
      initiativeTitle: 'معسكر الأمن السيبراني',
      applicantUid: 'uid-3',
      applicantName: 'طارق الغرياني',
      phone: '0910000003',
      studentId: '20241003',
      responses: {},
      status: 'pending',
      participantCardNumber: 'PENDING-INI',
      attended: false,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
  ];

  const passMatch = findMatchingInitiativeApplication({
    rawPayload: 'ITSU-INI:ITSU-INI-2026-NI1001:ini_1',
    applications: apps,
  });
  assert.equal(passMatch.status, 'matched');
  if (passMatch.status === 'matched') {
    assert.equal(passMatch.application.id, 'app-1');
  }

  const sidMatch = findMatchingInitiativeApplication({
    rawPayload: '20241001',
    applications: apps,
    selectedInitiativeId: 'ini_1',
  });
  assert.equal(sidMatch.status, 'matched');

  const alreadyAttended = findMatchingInitiativeApplication({
    rawPayload: 'ITSU-INI:ITSU-INI-2026-NI1002:ini_2',
    applications: apps,
  });
  assert.equal(alreadyAttended.status, 'already_attended');

  const wrongInitiative = findMatchingInitiativeApplication({
    rawPayload: 'ITSU-INI:ITSU-INI-2026-NI1001:ini_1',
    applications: apps,
    selectedInitiativeId: 'ini_2',
  });
  assert.equal(wrongInitiative.status, 'wrong_initiative');

  const pendingMember = findMatchingInitiativeApplication({
    rawPayload: '20241003',
    applications: apps,
    selectedInitiativeId: 'ini_1',
  });
  assert.equal(pendingMember.status, 'not_active');
});

test('findMatchingEventRsvp validates active cards and matches registered attendees', () => {
  const rsvps: EventRsvp[] = [
    {
      uid: 'uid-member-1',
      studentName: 'طارق الغرياني',
      attended: false,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      uid: 'uid-member-2',
      studentName: 'سالمة الزوي',
      attended: true,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
  ];

  const activeCard: CardVerification = {
    cardNumber: 'ITSU-2026-0001',
    uid: 'uid-member-1',
    holderName: 'طارق الغرياني',
    department: 'علوم الحاسوب',
    roleTitle: 'عضو',
    status: 'active',
    issuedYear: '2026',
    updatedAt: '2026-12-01T10:00:00Z',
  };

  const matched = findMatchingEventRsvp({
    rawPayload: 'ITSU-2026-0001',
    rsvps,
    cardVerification: activeCard,
  });
  assert.equal(matched.status, 'matched');

  const suspendedCard: CardVerification = {
    ...activeCard,
    status: 'suspended',
  };
  assert.equal(
    findMatchingEventRsvp({
      rawPayload: 'ITSU-2026-0001',
      rsvps,
      cardVerification: suspendedCard,
    }).status,
    'card_inactive'
  );

  const unregisteredCard: CardVerification = {
    ...activeCard,
    uid: 'uid-outside',
    holderName: 'طالب غير مسجل',
  };
  assert.equal(
    findMatchingEventRsvp({
      rawPayload: 'ITSU-2026-0001',
      rsvps,
      cardVerification: unregisteredCard,
    }).status,
    'not_registered'
  );
});
