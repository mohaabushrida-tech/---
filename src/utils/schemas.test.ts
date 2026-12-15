import assert from 'node:assert/strict';
import test from 'node:test';
import {
  budgetEntrySchema,
  certificateIssueSchema,
  clientErrorTelemetrySchema,
  eventGuestPassSchema,
  getFirstZodErrorMessage,
} from './schemas';

test('certificateIssueSchema validates required certificate fields and rejects short/invalid inputs', () => {
  const bad = certificateIssueSchema.safeParse({
    recipientName: 'أ',
    eventTitle: 'دورة الذكاء الاصطناعي',
    roleSummary: 'مشاركة متميزة',
    committeeName: 'اللجنة التقنية',
    issuedDateLabel: '2026-12-15',
  });
  assert.equal(bad.success, false);
  if (!bad.success) {
    assert.ok(getFirstZodErrorMessage(bad.error).includes('اسم المستفيد'));
  }

  const good = certificateIssueSchema.safeParse({
    recipientName: 'محمد سالم أبوشريدة',
    eventTitle: 'هاكاثون تقنية المعلومات',
    roleSummary: 'المركز الأول — المسار التقني',
    committeeName: 'اللجنة التقنية',
    issuedDateLabel: '2026-12-15',
  });
  assert.equal(good.success, true);
});

test('eventGuestPassSchema enforces Academic ID format and full student name', () => {
  const badId = eventGuestPassSchema.safeParse({
    studentId: '2202 100',
    studentName: 'أحمد سالم محمد علي',
    department: 'علوم الحاسوب',
  });
  assert.equal(badId.success, false);

  const good = eventGuestPassSchema.safeParse({
    studentId: '220210045',
    studentName: 'أحمد سالم محمد علي',
    department: 'علوم الحاسوب',
  });
  assert.equal(good.success, true);
});

test('budgetEntrySchema validates amounts up to 10M and requires https receipt URLs when supplied', () => {
  const validWithReceipt = budgetEntrySchema.safeParse({
    type: 'expense',
    committeeId: 'technical',
    title: 'طباعة شهادات الورشة',
    amount: 450,
    dateLabel: '2026-12-15',
    linkedEventId: 'evt_123',
    receiptUrl: 'https://firebasestorage.googleapis.com/v0/b/app/o/receipt.jpg',
  });
  assert.equal(validWithReceipt.success, true);

  const invalidReceipt = budgetEntrySchema.safeParse({
    type: 'expense',
    committeeId: 'technical',
    title: 'طباعة شهادات الورشة',
    amount: 450,
    dateLabel: '2026-12-15',
    receiptUrl: 'http://insecure.example.com/receipt.jpg',
  });
  assert.equal(invalidReceipt.success, false);
});

test('clientErrorTelemetrySchema parses sanitized telemetry payloads and defaults source', () => {
  const parsed = clientErrorTelemetrySchema.safeParse({
    message: 'Permission denied',
    path: 'events/evt_1',
    userId: null,
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.source, 'firestore');
  }
});
