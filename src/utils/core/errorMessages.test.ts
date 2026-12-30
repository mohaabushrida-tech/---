import assert from 'node:assert/strict';
import test from 'node:test';
import { formatFirestoreUiError, mapFirebaseAuthErrorCode } from './errorMessages.ts';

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

test('formatFirestoreUiError translates tasks/* permission JSON with clear task guidance', () => {
  const jsonErr = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      authInfo: {
        userId: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
        email: 'moha.abushrida@fit.sebhau.edu.ly',
        emailVerified: true,
      },
      operationType: 'update',
      path: 'tasks/eval_demo_task_01',
    })
  );

  const formatted = formatFirestoreUiError(jsonErr, 'تعذر تحديث حالة المهمة.');
  assert.equal(formatted.includes('{'), false);
  assert.equal(formatted.includes('authInfo'), false);
  assert.match(formatted, /تعذر تحديث المهمة/);
  assert.match(formatted, /المكلف بها/);
  assert.match(formatted, /سبب إعادة الفتح/);
  assert.match(formatted, /البيانات التجريبية/);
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

test('mapFirebaseAuthErrorCode and formatFirestoreUiError translate Auth errors into plain Arabic', () => {
  assert.match(mapFirebaseAuthErrorCode('auth/user-disabled') ?? '', /تعطيل/);
  assert.match(mapFirebaseAuthErrorCode('auth/popup-closed-by-user') ?? '', /إغلاق نافذة/);
  assert.match(mapFirebaseAuthErrorCode('auth/popup-blocked') ?? '', /حظر نافذة/);
  assert.match(mapFirebaseAuthErrorCode('auth/too-many-requests') ?? '', /كثرة الطلبات/);
  assert.match(
    mapFirebaseAuthErrorCode('auth/account-exists-with-different-credential') ?? '',
    /Google/
  );
  assert.match(mapFirebaseAuthErrorCode('auth/expired-action-code') ?? '', /انتهت صلاحية/);
  assert.match(mapFirebaseAuthErrorCode('auth/invalid-action-code') ?? '', /غير صالح/);
  assert.equal(mapFirebaseAuthErrorCode('auth/some-unknown-code'), null);

  // Code object error
  assert.match(
    formatFirestoreUiError({ code: 'auth/invalid-credential', message: 'Firebase: Error (auth/invalid-credential).' }, 'خطأ'),
    /بيانات الدخول غير صحيحة/
  );
  // Embedded code inside Error message
  assert.match(
    formatFirestoreUiError(new Error('Firebase: Error (auth/network-request-failed).'), 'خطأ'),
    /اتصال الإنترنت/
  );
  // Unknown raw Firebase Error string falls back instead of leaking English code
  assert.equal(
    formatFirestoreUiError(new Error('Firebase: Error (auth/unknown-internal-xyz).'), 'تعذر إتمام العملية.'),
    'تعذر إتمام العملية.'
  );
});
