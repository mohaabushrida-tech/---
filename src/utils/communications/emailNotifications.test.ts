import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMembershipStatusEmailPayload,
  escapeHtml,
  getEmailDeliveryStatusLabel,
  sanitizeEmailHeaderValue,
  validateMembershipEmailInput,
} from './emailNotifications';

test('validateMembershipEmailInput validates recipient email, status, and bounds', () => {
  assert.equal(
    validateMembershipEmailInput({
      recipientEmail: 'student@fit.sebhau.edu.ly',
      recipientName: 'أحمد محمد الصالح',
      studentId: '20261012',
      status: 'active',
    }),
    null
  );
  assert.ok(
    validateMembershipEmailInput({
      recipientEmail: 'bad-email',
      recipientName: 'أحمد',
      studentId: '20261012',
      status: 'active',
    })
  );
  assert.ok(
    validateMembershipEmailInput({
      recipientEmail: 'student@fit.sebhau.edu.ly',
      recipientName: 'أ',
      studentId: '20261012',
      status: 'rejected',
    })
  );
});

test('buildMembershipStatusEmailPayload generates active and rejected Arabic templates with escaped HTML', () => {
  const activeEmail = buildMembershipStatusEmailPayload({
    recipientEmail: 'sara@fit.sebhau.edu.ly',
    recipientName: 'سارة علي <script>alert(1)</script>',
    studentId: '20262044',
    status: 'active',
    cardNumber: 'ITSU-2026-262044',
  });

  assert.match(activeEmail.subject, /قبول وتفعيل/);
  assert.match(activeEmail.text, /ITSU-2026-262044/);
  assert.ok(!activeEmail.html.includes('<script>'));
  assert.match(activeEmail.html, /&lt;script&gt;/);

  const rejectedEmail = buildMembershipStatusEmailPayload({
    recipientEmail: 'ali@fit.sebhau.edu.ly',
    recipientName: 'علي سالم',
    studentId: '20263055',
    status: 'rejected',
    rejectionReason: 'رقم القيد غير مطابق للسجل الأكاديمي',
  });

  assert.match(rejectedEmail.subject, /تحديث بخصوص طلب العضوية/);
  assert.match(rejectedEmail.text, /مرفوض/);
  assert.match(rejectedEmail.html, /رقم القيد غير مطابق للسجل الأكاديمي/);
});

test('sanitizeEmailHeaderValue strips CRLF and escapeHtml escapes special chars', () => {
  assert.equal(
    sanitizeEmailHeaderValue('user@example.com\r\nBcc: evil@attacker.com'),
    'user@example.com Bcc: evil@attacker.com'
  );
  assert.equal(escapeHtml(`"a" & <b>`), '&quot;a&quot; &amp; &lt;b&gt;');
  assert.equal(getEmailDeliveryStatusLabel('sent'), 'تم إرسال البريد الإلكتروني');
  assert.equal(
    getEmailDeliveryStatusLabel('queued_no_smtp'),
    'مسجل (بانتظار ضبط خادم البريد)'
  );
});
