import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildClientErrorPayload,
  reportClientError,
  resetClientTelemetryCooldownForTests,
} from './clientTelemetry';

test('buildClientErrorPayload normalizes multiline messages and truncates cleanly', () => {
  const longErr = new Error(`Line1\nLine2\t${'x'.repeat(300)}`);
  const payload = buildClientErrorPayload('react', longErr, {
    operationType: 'render',
    path: '/dashboard',
  });

  assert.equal(payload.source, 'react');
  assert.equal(payload.operationType, 'render');
  assert.equal(payload.path, '/dashboard');
  assert.ok(!payload.message.includes('\n'));
  assert.ok(payload.message.length <= 240);
});

test('buildClientErrorPayload handles non-Error and empty string inputs safely', () => {
  const fromEmpty = buildClientErrorPayload('window', '   ');
  assert.equal(fromEmpty.source, 'window');
  assert.equal(fromEmpty.message, 'Unexpected error');

  const fromObj = buildClientErrorPayload('firestore', { code: 500 });
  assert.equal(fromObj.source, 'firestore');
  assert.equal(fromObj.message, 'Unknown client error');
});

test('reportClientError skips gracefully outside browser context', async () => {
  resetClientTelemetryCooldownForTests();
  const sent = await reportClientError('window', new Error('SSR test'));
  assert.equal(sent, false);
});
