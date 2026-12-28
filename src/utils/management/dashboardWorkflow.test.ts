import assert from 'node:assert/strict';
import test from 'node:test';
import type { AdminInboxItem } from '../communications/notificationEvents';
import {
  buildCommitteeMetricsCsv,
  computeInboxToneCounts,
  filterInboxItemsByTone,
  getTopPriorityInboxItem,
  resolveStudioIdForCommittee,
  sortInboxItemsByPriority,
} from './dashboardWorkflow';

const SAMPLE_ITEMS: AdminInboxItem[] = [
  {
    id: 'info-1',
    kind: 'undelivered_cards',
    title: 'بطاقات جاهزة',
    description: 'وصف',
    count: 2,
    tone: 'info',
    actionLabel: 'فتح',
    actionSection: 'dashboard',
    latestAt: '2026-12-28T10:00:00.000Z',
  },
  {
    id: 'warn-1',
    kind: 'pending_memberships',
    title: 'طلبات عضوية',
    description: 'وصف',
    count: 4,
    tone: 'warning',
    actionLabel: 'مراجعة',
    actionSection: 'dashboard',
    latestAt: '2026-12-28T09:00:00.000Z',
  },
  {
    id: 'danger-old',
    kind: 'overdue_tasks',
    title: 'مهام متأخرة',
    description: 'وصف',
    count: 1,
    tone: 'danger',
    actionLabel: 'متابعة',
    actionSection: 'tasks',
    latestAt: '2026-12-27T08:00:00.000Z',
  },
  {
    id: 'danger-new',
    kind: 'open_support',
    title: 'شكاوى مفتوحة',
    description: 'وصف',
    count: 3,
    tone: 'danger',
    actionLabel: 'فتح',
    actionSection: 'support',
    latestAt: '2026-12-28T11:00:00.000Z',
  },
];

test('sortInboxItemsByPriority ranks danger > warning > info and newest first inside same tone', () => {
  const sorted = sortInboxItemsByPriority(SAMPLE_ITEMS);
  assert.deepEqual(
    sorted.map((i) => i.id),
    ['danger-new', 'danger-old', 'warn-1', 'info-1']
  );
});

test('computeInboxToneCounts and filterInboxItemsByTone slice accurately', () => {
  assert.deepEqual(computeInboxToneCounts(SAMPLE_ITEMS), {
    all: 4,
    danger: 2,
    warning: 1,
    info: 1,
  });
  assert.deepEqual(
    filterInboxItemsByTone(SAMPLE_ITEMS, 'danger').map((i) => i.id),
    ['danger-new', 'danger-old']
  );
  assert.deepEqual(
    filterInboxItemsByTone(SAMPLE_ITEMS, 'warning').map((i) => i.id),
    ['warn-1']
  );
  assert.deepEqual(
    filterInboxItemsByTone(SAMPLE_ITEMS, 'info').map((i) => i.id),
    ['info-1']
  );
});

test('getTopPriorityInboxItem returns top urgent/warning item or null when only info items exist', () => {
  assert.equal(getTopPriorityInboxItem(SAMPLE_ITEMS)?.id, 'danger-new');
  assert.equal(
    getTopPriorityInboxItem(SAMPLE_ITEMS.filter((i) => i.tone === 'info')),
    null
  );
  assert.equal(getTopPriorityInboxItem([]), null);
});

test('resolveStudioIdForCommittee maps valid studio IDs and rejects unknown values', () => {
  assert.equal(resolveStudioIdForCommittee('media'), 'media');
  assert.equal(resolveStudioIdForCommittee('PR'), 'pr');
  assert.equal(resolveStudioIdForCommittee('technical'), 'technical');
  assert.equal(resolveStudioIdForCommittee('unknown_committee'), null);
  assert.equal(resolveStudioIdForCommittee(null), null);
});

test('buildCommitteeMetricsCsv includes UTF-8 BOM, Arabic headers, and guards against formula injection', () => {
  const csv = buildCommitteeMetricsCsv(
    [
      {
        committeeId: 'technical',
        committeeName: '=SUM(A1:A2)',
        plannedGoal: 10,
        totalTasks: 10,
        completedTasks: 8,
        inProgressTasks: 1,
        pendingTasks: 1,
        overdueTasks: 0,
        eventsCount: 3,
        completionRate: 80,
      },
    ],
    'ربيع 2026'
  );
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /اللجنة الفعّالة/);
  assert.match(csv, /"'=SUM\(A1:A2\)"/);
  assert.match(csv, /"80"/);
});
