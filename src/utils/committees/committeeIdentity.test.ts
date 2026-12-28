import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessPortraitAspect,
  calculateBudgetRequestTotal,
  resolveCommitteeVisualTheme,
} from './committeeIdentity';

test('resolveCommitteeVisualTheme maps core committee IDs and Arabic names deterministically', () => {
  assert.equal(resolveCommitteeVisualTheme('technical').key, 'technical');
  assert.equal(resolveCommitteeVisualTheme('media').iconKey, 'camera');
  assert.equal(resolveCommitteeVisualTheme(undefined, 'اللجنة العلمية والأكاديمية').key, 'academic');
  assert.equal(resolveCommitteeVisualTheme(undefined, 'لجنة العلاقات العامة').key, 'pr');

  const custom1 = resolveCommitteeVisualTheme('comm_custom_9', 'لجنة الابتكار');
  const custom2 = resolveCommitteeVisualTheme('comm_custom_9', 'لجنة الابتكار');
  assert.equal(custom1.key, custom2.key);
});

test('calculateBudgetRequestTotal sums valid quantities and unit prices accurately', () => {
  const total = calculateBudgetRequestTotal([
    { id: '1', label: 'طباعة شهادات', quantity: 50, unitPrice: 4.5 },
    { id: '2', label: 'ضيافة', quantity: 2, unitPrice: 120 },
    { id: '3', label: 'بند فارغ', quantity: -1, unitPrice: 100 },
  ]);
  assert.equal(total, 465);
});

test('assessPortraitAspect distinguishes ideal 4:5 portrait photos from landscape ones', () => {
  const ideal = assessPortraitAspect(400, 500);
  assert.equal(ideal.isRecommendedPortrait, true);

  const wide = assessPortraitAspect(1200, 800);
  assert.equal(wide.isRecommendedPortrait, false);
});
