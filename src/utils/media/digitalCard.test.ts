import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDigitalCardDepartmentLine,
  hasRealIssuedCardNumber,
  resolveDigitalCardStatus,
} from './digitalCard';

test('resolveDigitalCardStatus distinguishes active, pending, rejected, suspended, and draft cleanly', () => {
  const activeDelivered = resolveDigitalCardStatus({
    membershipStatus: 'active',
    isApprovedMember: true,
    cardDelivered: true,
  });
  assert.equal(activeDelivered.variant, 'active');
  assert.equal(activeDelivered.shortLabel, 'معتمدة وسارية');
  assert.match(activeDelivered.deliverySummary, /يداً بيد/);

  const activePendingHandover = resolveDigitalCardStatus({
    membershipStatus: 'active',
    isApprovedMember: true,
    cardDelivered: false,
  });
  assert.equal(activePendingHandover.variant, 'active');
  assert.match(activePendingHandover.deliverySummary, /مفعّلة رقمياً/);

  const pending = resolveDigitalCardStatus({
    membershipStatus: 'pending',
    isApprovedMember: false,
  });
  assert.equal(pending.variant, 'pending');
  assert.equal(pending.shortLabel, 'قيد المراجعة');

  const rejected = resolveDigitalCardStatus({
    membershipStatus: 'rejected',
  });
  assert.equal(rejected.variant, 'rejected');
  assert.equal(rejected.shortLabel, 'مرفوضة');

  const suspended = resolveDigitalCardStatus({
    membershipStatus: 'suspended',
  });
  assert.equal(suspended.variant, 'suspended');

  const draft = resolveDigitalCardStatus({});
  assert.equal(draft.variant, 'draft');
  assert.equal(draft.shortLabel, 'معاينة أولية');
});

test('formatDigitalCardDepartmentLine builds clean dot-separated metadata without clutter', () => {
  assert.equal(
    formatDigitalCardDepartmentLine({
      department: 'هندسة البرمجيات',
      committeeInterest: 'اللجنة التقنية',
      semester: 'الفصل السادس',
    }),
    'قسم هندسة البرمجيات · اللجنة التقنية · الفصل السادس'
  );

  assert.equal(
    formatDigitalCardDepartmentLine({
      department: 'الشبكات',
    }),
    'قسم الشبكات'
  );
});

test('hasRealIssuedCardNumber rejects placeholder pending numbers and accepts valid serials', () => {
  assert.equal(hasRealIssuedCardNumber(''), false);
  assert.equal(hasRealIssuedCardNumber('PENDING'), false);
  assert.equal(hasRealIssuedCardNumber('PENDING-0000'), false);
  assert.equal(hasRealIssuedCardNumber('ITSU-2026-0042'), true);
});
