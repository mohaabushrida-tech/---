import assert from 'node:assert/strict';
import test from 'node:test';
import { formatFirestoreUiError } from './errorMessages.ts';

test('formatFirestoreUiError translates union_settings/general permission JSON cleanly', () => {
  const jsonErr = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      authInfo: {
        userId: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
        email: 'moha.abushrida@fit.sebhau.edu.ly',
        emailVerified: true,
      },
      operationType: 'update',
      path: 'union_settings/general',
    })
  );

  const formatted = formatFirestoreUiError(jsonErr, 'تعذر حفظ التعديلات.');
  assert.equal(formatted.includes('{'), false);
  assert.equal(formatted.includes('authInfo'), false);
  assert.match(formatted, /الصلاحيات/);
  assert.match(formatted, /رئيس الاتحاد أو فريق الإعلام/);
});

test('formatFirestoreUiError translates generic permission, quota, and offline JSON errors', () => {
  const perm = formatFirestoreUiError(
    new Error(JSON.stringify({ error: 'Missing or insufficient permissions.', path: 'events/1' })),
    'خطأ افتراضي'
  );
  assert.match(perm, /الصلاحيات/);

  const quota = formatFirestoreUiError(
    new Error(JSON.stringify({ error: "Quota exceeded for quota metric 'Free daily write units'" })),
    'خطأ افتراضي'
  );
  assert.match(quota, /الحصة اليومية/);

  const offline = formatFirestoreUiError(
    new Error(JSON.stringify({ error: 'Failed to get document because the client is offline.' })),
    'خطأ افتراضي'
  );
  assert.match(offline, /اتصال الإنترنت/);
});

test('formatFirestoreUiError falls back for unknown JSON or truncated JSON strings', () => {
  assert.equal(
    formatFirestoreUiError(new Error('{"error":"Unknown internal fault","path":"x"}'), 'حدث خطأ غير متوقع.'),
    'حدث خطأ غير متوقع.'
  );
  assert.equal(
    formatFirestoreUiError(new Error('{"error":"truncated'), 'حدث خطأ غير متوقع.'),
    'حدث خطأ غير متوقع.'
  );
});

test('formatFirestoreUiError preserves readable Arabic domain validation messages', () => {
  const customMsg = 'حجم الصورة كبير جداً؛ يرجى اختيار صورة أصغر.';
  assert.equal(formatFirestoreUiError(new Error(customMsg), 'خطأ افتراضي'), customMsg);
  assert.equal(formatFirestoreUiError(null, 'خطأ افتراضي'), 'خطأ افتراضي');
});
