import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRecipientsTextFromAttendance,
  parseBatchCertificateRecipients,
} from './batchCertificates';

test('parseBatchCertificateRecipients parses multi-format recipient lines and deduplicates names', () => {
  const raw = [
    '1. علي محمد المبروك | المركز الأول في مسابقة البرمجة',
    '2) فاطمة سالم علي — رئيسة فريق التنظيم',
    'سارة عبد الله, مشاركة متميزة',
    'علي محمد المبروك | مكرر',
    'أ',
    'خالد خليفة عمر',
  ].join('\n');

  const parsed = parseBatchCertificateRecipients(raw);
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].recipientName, 'علي محمد المبروك');
  assert.equal(parsed[0].customRole, 'المركز الأول في مسابقة البرمجة');
  assert.equal(parsed[1].recipientName, 'فاطمة سالم علي');
  assert.equal(parsed[1].customRole, 'رئيسة فريق التنظيم');
  assert.equal(parsed[2].recipientName, 'سارة عبد الله');
  assert.equal(parsed[2].customRole, 'مشاركة متميزة');
  assert.equal(parsed[3].recipientName, 'خالد خليفة عمر');
  assert.equal(parsed[3].customRole, undefined);
});

test('buildRecipientsTextFromAttendance includes only present non-empty attendees', () => {
  const text = buildRecipientsTextFromAttendance([
    { id: '1', name: 'محمد أحمد', academicId: '2024001', unit: 'العلمية', status: 'حاضر' },
    { id: '2', name: 'طالب غائب', academicId: '2024002', unit: 'التقنية', status: 'غائب' },
    { id: '3', name: 'عمر سالم', academicId: '2024003', unit: 'الثقافية', status: 'متأخر' },
    { id: '4', name: 'محمد أحمد', academicId: '2024001', unit: 'العلمية', status: 'حاضر' },
  ]);

  assert.equal(text, 'محمد أحمد\nعمر سالم');
});
