import assert from 'node:assert/strict';
import test from 'node:test';
import type { StudioRecord } from '../../types/itsu';
import {
  STUDIO_REGISTRY,
  buildCsvContent,
  calculateBudgetTotals,
  canAccessStudio,
  canUseAdvancedStudioTools,
  detectHallConflict,
  resolveFollowUpDueStatus,
  resolveRequestTargetStudio,
} from './studioCore';

test('STUDIO_REGISTRY registers all 6 standalone committee studios with unique sections', () => {
  assert.equal(STUDIO_REGISTRY.length, 6);
  const sections = new Set(STUDIO_REGISTRY.map((s) => s.section));
  assert.equal(sections.size, 6);
});

test('canAccessStudio enforces super_admin universal access and PR committee scoping', () => {
  assert.equal(canAccessStudio({ studioId: 'pr', role: 'super_admin' }), true);
  assert.equal(canAccessStudio({ studioId: 'presidency', role: 'super_admin' }), true);
  assert.equal(canAccessStudio({ studioId: 'pr', role: 'council_member', userCommitteeId: 'pr' }), true);
  assert.equal(canAccessStudio({ studioId: 'pr', role: 'council_member', userCommitteeId: 'technical' }), false);
  assert.equal(canAccessStudio({ studioId: 'pr', role: 'committee_head', userCommitteeId: 'pr' }), true);
  assert.equal(canAccessStudio({ studioId: 'pr', role: 'committee_head', userCommitteeId: 'technical' }), false);
  assert.equal(canAccessStudio({ studioId: 'presidency', role: 'committee_head', userCommitteeId: 'academic' }), false);
  assert.equal(canAccessStudio({ studioId: 'technical', role: 'council_member', userCommitteeId: 'technical' }), true);
});

test('canUseAdvancedStudioTools restricts advanced tools to leadership and presidency', () => {
  assert.equal(canUseAdvancedStudioTools({ studioId: 'academic', role: 'council_member', userCommitteeId: 'academic' }), false);
  assert.equal(canUseAdvancedStudioTools({ studioId: 'academic', role: 'committee_deputy', userCommitteeId: 'academic' }), true);
  assert.equal(canUseAdvancedStudioTools({ studioId: 'academic', role: 'committee_head', userCommitteeId: 'technical' }), false);
  assert.equal(canUseAdvancedStudioTools({ studioId: 'academic', role: 'super_admin' }), true);
});

test('detectHallConflict catches overlapping times and ignores cancelled bookings or other halls', () => {
  const existing: StudioRecord[] = [
    {
      id: 'b1',
      studioId: 'activities',
      recordType: 'hall_booking',
      title: 'ورشة أمن المعلومات',
      status: 'confirmed',
      hallName: 'القاعة الكبرى',
      eventDate: '2026-12-28',
      startTime: '10:00',
      endTime: '12:00',
      authorUid: 'u1',
      authorName: 'منظم',
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-20T00:00:00Z',
    },
    {
      id: 'b2',
      studioId: 'activities',
      recordType: 'hall_booking',
      title: 'نشاط ملغى',
      status: 'cancelled',
      hallName: 'القاعة الكبرى',
      eventDate: '2026-12-28',
      startTime: '13:00',
      endTime: '15:00',
      authorUid: 'u1',
      authorName: 'منظم',
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-20T00:00:00Z',
    },
  ];

  assert.equal(
    detectHallConflict(
      { hallName: 'القاعة الكبرى', eventDate: '2026-12-28', startTime: '11:30', endTime: '13:00' },
      existing
    )?.id,
    'b1'
  );
  assert.equal(
    detectHallConflict(
      { hallName: 'القاعة الكبرى', eventDate: '2026-12-28', startTime: '12:00', endTime: '14:00' },
      existing
    ),
    null
  );
  assert.equal(
    detectHallConflict(
      { hallName: 'معمل 2', eventDate: '2026-12-28', startTime: '10:00', endTime: '12:00' },
      existing
    ),
    null
  );
});

test('calculateBudgetTotals computes estimated, actual, and variance cleanly', () => {
  const result = calculateBudgetTotals([
    { amount: 250.5, secondaryAmount: 200 },
    { amount: 150, secondaryAmount: 180.25 },
    { amount: undefined, secondaryAmount: undefined },
  ]);
  assert.deepEqual(result, { estimatedTotal: 400.5, actualTotal: 380.25, variance: 20.25 });
});

test('resolveFollowUpDueStatus identifies overdue, due_soon, and scheduled dates', () => {
  assert.equal(resolveFollowUpDueStatus('2026-12-19', '2026-12-21'), 'overdue');
  assert.equal(resolveFollowUpDueStatus('2026-12-25', '2026-12-21'), 'due_soon');
  assert.equal(resolveFollowUpDueStatus('2027-01-15', '2026-12-21'), 'scheduled');
  assert.equal(resolveFollowUpDueStatus('', '2026-12-21'), 'none');
});

test('buildCsvContent adds UTF-8 BOM and neutralizes formula injection', () => {
  const csv = buildCsvContent(['العنوان', 'القيمة'], [['=SUM(A1:A2)', 'نص "مقتبس"']]);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.ok(csv.includes('"\'=SUM(A1:A2)"'));
  assert.ok(csv.includes('"نص ""مقتبس"""'));
});

test('resolveRequestTargetStudio routes every cross-committee request accurately', () => {
  assert.equal(resolveRequestTargetStudio('design_request'), 'media');
  assert.equal(resolveRequestTargetStudio('event_report'), 'media');
  assert.equal(resolveRequestTargetStudio('tech_support'), 'technical');
  assert.equal(resolveRequestTargetStudio('pr_sponsorship'), 'pr');
  assert.equal(resolveRequestTargetStudio('doc_approval'), 'presidency');
});
