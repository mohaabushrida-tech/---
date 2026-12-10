import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSupportSubject,
  parseSupportSubject,
  SUPPORT_CATEGORIES,
  SUPPORT_URGENCY_LEVELS,
} from './supportFormatting';

test('formatSupportSubject and parseSupportSubject preserve category, urgency, and 160-char rule ceiling', () => {
  assert.equal(SUPPORT_CATEGORIES.length, 5);
  assert.equal(SUPPORT_URGENCY_LEVELS.length, 2);

  const urgentFormatted = formatSupportSubject({
    rawSubject: 'تعطل أجهزة العرض في معمل الشبكات 2',
    category: 'معامل ومرافق',
    urgency: 'مستعجل',
  });
  assert.equal(urgentFormatted, '[معامل ومرافق · مستعجل] تعطل أجهزة العرض في معمل الشبكات 2');
  assert.ok(urgentFormatted.length <= 160);

  const parsedUrgent = parseSupportSubject(urgentFormatted);
  assert.equal(parsedUrgent.category, 'معامل ومرافق');
  assert.equal(parsedUrgent.urgency, 'مستعجل');
  assert.equal(parsedUrgent.cleanSubject, 'تعطل أجهزة العرض في معمل الشبكات 2');

  const normalFormatted = formatSupportSubject({
    rawSubject: 'استفسار عن معادلة مادة اختيارية',
    category: 'أكاديمي',
    urgency: 'عادي',
  });
  assert.equal(normalFormatted, '[أكاديمي] استفسار عن معادلة مادة اختيارية');
  const parsedNormal = parseSupportSubject(normalFormatted);
  assert.equal(parsedNormal.category, 'أكاديمي');
  assert.equal(parsedNormal.urgency, 'عادي');
  assert.equal(parsedNormal.cleanSubject, 'استفسار عن معادلة مادة اختيارية');

  const veryLong = formatSupportSubject({
    rawSubject: 'موضوع '.repeat(50),
    category: 'شكوى خاصة',
    urgency: 'مستعجل',
  });
  assert.ok(veryLong.length <= 160);

  const legacyParsed = parseSupportSubject('موضوع قديم بدون تصنيف');
  assert.equal(legacyParsed.category, null);
  assert.equal(legacyParsed.urgency, 'عادي');
  assert.equal(legacyParsed.cleanSubject, 'موضوع قديم بدون تصنيف');
});
