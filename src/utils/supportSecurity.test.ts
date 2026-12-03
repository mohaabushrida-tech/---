import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkSupportCooldown,
  generateSupportReceiptCode,
  isValidSupportReceiptCode,
  SUPPORT_TICKET_COOLDOWN_MS,
} from './supportSecurity';

test('generateSupportReceiptCode returns 8-char unambiguous alphanumeric code valid for Firestore IDs', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 20; i += 1) {
    const code = generateSupportReceiptCode();
    assert.equal(code.length, 8);
    assert.equal(isValidSupportReceiptCode(code), true);
    assert.equal(/[01OIL]/.test(code), false);
    seen.add(code);
  }
  assert.ok(seen.size >= 18);
});

test('isValidSupportReceiptCode accepts legacy 6-digit and new 8-char codes while rejecting invalid tokens', () => {
  assert.equal(isValidSupportReceiptCode('123456'), true);
  assert.equal(isValidSupportReceiptCode('k7m9p2x4'), true);
  assert.equal(isValidSupportReceiptCode('AB'), false);
  assert.equal(isValidSupportReceiptCode('ABC$1234'), false);
});

test('checkSupportCooldown enforces waiting window between anonymous submissions', () => {
  const now = 1_000_000;
  assert.deepEqual(checkSupportCooldown(null, now), { allowed: true, remainingSeconds: 0 });
  assert.deepEqual(checkSupportCooldown(now - 10_000, now), {
    allowed: false,
    remainingSeconds: 35,
  });
  assert.deepEqual(checkSupportCooldown(now - SUPPORT_TICKET_COOLDOWN_MS, now), {
    allowed: true,
    remainingSeconds: 0,
  });
});
