import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateUsersAgainstRoster,
  normalizeAcademicId,
  parseRegistrarRoster,
} from './rosterVerification';

test('normalizeAcademicId converts Arabic-Indic digits and strips whitespace/punctuation', () => {
  assert.equal(normalizeAcademicId(' ٢٠٢٤١٠٨٨ '), '20241088');
  assert.equal(normalizeAcademicId('it-2025-042'), 'IT-2025-042');
  assert.equal(normalizeAcademicId('""'), '');
});

test('parseRegistrarRoster extracts valid academic IDs from CSV headers and Arabic names cleanly', () => {
  const csv = [
    'الاسم,رقم القيد,القسم',
    '"أحمد سالم محمد",٢٠٢٤١٠٠١,علوم الحاسوب',
    '"سارة علي",20241002;هندسة البرمجيات',
    '20241001,IT-2025-009',
  ].join('\n');

  const ids = parseRegistrarRoster(csv);
  assert.deepEqual(ids, ['20241001', '20241002', 'IT-2025-009']);
});

test('evaluateUsersAgainstRoster separates matched pending users from unmatched applicants', () => {
  const roster = new Set(['20241001', '20241002']);
  const evaluation = evaluateUsersAgainstRoster(
    [
      { uid: 'u1', studentId: '20241001', membershipStatus: 'pending' },
      { uid: 'u2', studentId: '20249999', membershipStatus: 'pending' },
      { uid: 'u3', studentId: '٢٠٢٤١٠٠٢', membershipStatus: 'active' },
    ],
    roster
  );

  assert.equal(evaluation.matchedTotalCount, 2);
  assert.deepEqual(evaluation.matchedPendingUids, ['u1']);
  assert.equal(evaluation.unmatchedPendingCount, 1);
  assert.equal(evaluation.matchedUids.has('u1'), true);
  assert.equal(evaluation.matchedUids.has('u2'), false);
  assert.equal(evaluation.matchedUids.has('u3'), true);
});
