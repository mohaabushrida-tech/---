import test from 'node:test';
import assert from 'node:assert/strict';
import type { BudgetEntry, Committee } from '../../types/itsu';
import { calculateBudgetLedger, validateBudgetEntryInput } from './budget';

test('budget entry validator rejects invalid amounts and empty descriptions', () => {
  assert.ok(
    validateBudgetEntryInput({
      type: 'expense',
      committeeId: 'technical',
      title: 'ab',
      amount: 100,
      dateLabel: '2026-11-28',
    })
  );
  assert.ok(
    validateBudgetEntryInput({
      type: 'allocation',
      committeeId: 'technical',
      title: 'مخصص ورشة الأمن السيبراني',
      amount: 0,
      dateLabel: '2026-11-28',
    })
  );
  assert.equal(
    validateBudgetEntryInput({
      type: 'allocation',
      committeeId: 'technical',
      title: 'مخصص ورشة الأمن السيبراني',
      amount: 1500,
      dateLabel: '2026-11-28',
      refNumber: 'FIN-2026-01',
      receiptUrl: 'https://firebasestorage.googleapis.com/v0/b/test/o/inv.jpg',
    }),
    null
  );
  assert.ok(
    validateBudgetEntryInput({
      type: 'expense',
      committeeId: 'technical',
      title: 'مشتريات قرطاسية',
      amount: 200,
      dateLabel: '2026-11-28',
      receiptUrl: 'http://example.com/inv.jpg',
    })
  );
});

test('calculateBudgetLedger computes allocated, spent, remaining, and utilization per active committee', () => {
  const committees: Committee[] = [
    {
      id: 'technical',
      name: 'اللجنة التقنية',
      englishName: 'Technical',
      description: 'اللجنة التقنية',
      headName: 'طارق',
      plannedGoal: 6,
      order: 1,
      isActive: true,
    },
    {
      id: 'media',
      name: 'لجنة الإعلام',
      englishName: 'Media',
      description: 'لجنة الإعلام',
      headName: 'سالم',
      plannedGoal: 5,
      order: 2,
      isActive: true,
    },
  ];
  const entries: BudgetEntry[] = [
    {
      id: 'b1',
      type: 'allocation',
      committeeId: 'technical',
      committeeName: 'اللجنة التقنية',
      title: 'ميزانية مسابقة الهاكاثون',
      amount: 2000,
      dateLabel: '2026-11-01',
      authorUid: 'pres_1',
      createdAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'b2',
      type: 'expense',
      committeeId: 'technical',
      committeeName: 'اللجنة التقنية',
      title: 'تجهيز الضيافة والشهادات',
      amount: 500,
      dateLabel: '2026-11-15',
      authorUid: 'pres_1',
      createdAt: '2026-11-15T00:00:00Z',
    },
    {
      id: 'b3',
      type: 'allocation',
      committeeId: 'media',
      committeeName: 'لجنة الإعلام',
      title: 'مطبوعات الحملة التعريفية',
      amount: 1000,
      dateLabel: '2026-11-05',
      authorUid: 'pres_1',
      createdAt: '2026-11-05T00:00:00Z',
    },
  ];

  const report = calculateBudgetLedger(entries, committees);
  assert.equal(report.totalAllocated, 3000);
  assert.equal(report.totalSpent, 500);
  assert.equal(report.totalRemaining, 2500);
  assert.equal(report.utilizationPercent, 17);

  const techRow = report.committeeSummaries.find((c) => c.committeeId === 'technical');
  assert.ok(techRow);
  assert.equal(techRow.allocated, 2000);
  assert.equal(techRow.spent, 500);
  assert.equal(techRow.remaining, 1500);
  assert.equal(techRow.utilizationPercent, 25);
});
