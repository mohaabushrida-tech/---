import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOST_CARD_REASON_PRESETS,
  PROFILE_CHANGE_REASON_PRESETS,
  buildLostCardTimeline,
  buildMembershipTimeline,
  buildProfileChangeTimeline,
  summarizeProfileChanges,
} from './membershipJourney';

test('buildMembershipTimeline covers pending, rejected, suspended, and active states clearly', () => {
  const pending = buildMembershipTimeline('pending');
  assert.equal(pending.length, 4);
  assert.equal(pending[0].state, 'done');
  assert.equal(pending[1].state, 'current');
  assert.equal(pending[2].state, 'upcoming');
  assert.equal(pending[3].state, 'upcoming');

  const rejected = buildMembershipTimeline('rejected', {
    rejectionReason: 'رقم القيد غير مطابق للكشف.',
  });
  assert.equal(rejected[2].state, 'attention');
  assert.equal(rejected[2].description, 'رقم القيد غير مطابق للكشف.');
  assert.equal(rejected[3].state, 'upcoming');

  const suspended = buildMembershipTimeline('suspended');
  assert.equal(suspended[2].state, 'attention');

  const activeNoPhoto = buildMembershipTimeline('active', {
    hasPhoto: false,
    cardDelivered: false,
  });
  assert.equal(activeNoPhoto[2].state, 'done');
  assert.equal(activeNoPhoto[3].state, 'current');
  assert.match(activeNoPhoto[3].description, /صورتك/);

  const activeDelivered = buildMembershipTimeline('active', {
    hasPhoto: true,
    cardDelivered: true,
  });
  assert.equal(activeDelivered[3].state, 'done');
});

test('buildLostCardTimeline and buildProfileChangeTimeline track every request lifecycle stage', () => {
  const lostPending = buildLostCardTimeline('pending');
  assert.equal(lostPending.length, 4);
  assert.equal(lostPending[1].state, 'current');
  assert.equal(lostPending[2].state, 'upcoming');

  const lostIssued = buildLostCardTimeline('issued');
  assert.equal(lostIssued[1].state, 'done');
  assert.equal(lostIssued[2].state, 'current');
  assert.equal(lostIssued[3].state, 'upcoming');

  const lostDelivered = buildLostCardTimeline('delivered');
  assert.equal(lostDelivered.every((s) => s.state === 'done'), true);

  const lostRejected = buildLostCardTimeline('rejected');
  assert.equal(lostRejected[1].state, 'attention');

  const pcrPending = buildProfileChangeTimeline('pending');
  assert.equal(pcrPending[1].state, 'current');
  const pcrApproved = buildProfileChangeTimeline('approved');
  assert.equal(pcrApproved.every((s) => s.state === 'done'), true);
  const pcrRejected = buildProfileChangeTimeline('rejected');
  assert.equal(pcrRejected[1].state, 'attention');

  assert.ok(LOST_CARD_REASON_PRESETS.length >= 3);
  assert.ok(PROFILE_CHANGE_REASON_PRESETS.length >= 3);
});

test('summarizeProfileChanges detects trimmed differences and ignores unchanged fields', () => {
  const diffs = summarizeProfileChanges(
    {
      fullName: 'محمد سالم علي',
      studentId: '20241001',
      department: 'الشبكات',
      semester: 'الفصل الخامس',
      phone: '',
    },
    {
      fullName: '  محمد سالم علي ',
      studentId: '20241001',
      department: 'الذكاء الاصطناعي',
      semester: 'الفصل السادس',
      phone: '0911234567',
    }
  );

  assert.equal(diffs.length, 3);
  assert.deepEqual(
    diffs.map((d) => d.field),
    ['department', 'semester', 'phone']
  );
  assert.equal(diffs[2].before, 'غير مسجل');
  assert.equal(diffs[2].after, '0911234567');
});
