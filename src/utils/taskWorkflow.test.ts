import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcTaskMilestoneProgress,
  canCancelTask,
  canHardDeleteTask,
  canReopenCompletedTask,
  getAllowedNextTaskStatuses,
  sanitizeMilestones,
} from './taskWorkflow';

test('calculates milestone progress cleanly including empty and mixed states', () => {
  assert.deepEqual(calcTaskMilestoneProgress(undefined), { total: 0, done: 0, percent: 0 });
  assert.deepEqual(calcTaskMilestoneProgress([]), { total: 0, done: 0, percent: 0 });
  assert.deepEqual(
    calcTaskMilestoneProgress([
      { id: 'm1', title: 'تحديد القاعة', completed: true },
      { id: 'm2', title: 'اعتماد الملصق', completed: false },
      { id: 'm3', title: 'رفع التقرير', completed: true },
    ]),
    { total: 3, done: 2, percent: 67 }
  );
});

test('sanitizes task milestones by removing empty items and deduplicating ids', () => {
  const cleaned = sanitizeMilestones([
    { id: 'm1', title: '  تجهيز العرض  ', completed: true },
    { id: 'm1', title: 'مكرر', completed: false },
    { id: 'm2', title: ' ', completed: false },
    { id: 'm3', title: 'إرسال الدعوات', completed: false },
  ]);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0].title, 'تجهيز العرض');
  assert.equal(cleaned[1].id, 'm3');
});

test('enforces strict task workflow transitions and protects completed tasks from accidental regression', () => {
  assert.deepEqual(getAllowedNextTaskStatuses('pending', 'council_member'), [
    'pending',
    'in_progress',
  ]);
  assert.deepEqual(getAllowedNextTaskStatuses('pending', 'committee_deputy'), [
    'pending',
    'in_progress',
    'cancelled',
  ]);
  assert.deepEqual(getAllowedNextTaskStatuses('in_progress', 'council_member'), [
    'in_progress',
    'completed',
    'pending',
  ]);
  assert.deepEqual(getAllowedNextTaskStatuses('completed', 'committee_head'), ['completed']);
  assert.deepEqual(getAllowedNextTaskStatuses('completed', 'super_admin'), ['completed']);
  assert.deepEqual(getAllowedNextTaskStatuses('cancelled', 'super_admin'), ['cancelled']);

  assert.equal(canReopenCompletedTask('council_member'), false);
  assert.equal(canReopenCompletedTask('committee_deputy'), true);
  assert.equal(canReopenCompletedTask('committee_head'), true);
});

test('restricts hard delete to pending tasks for leaders or any task for super_admin, while allowing cancellation for active tasks', () => {
  assert.equal(canHardDeleteTask('pending', 'committee_head'), true);
  assert.equal(canHardDeleteTask('in_progress', 'committee_head'), false);
  assert.equal(canHardDeleteTask('completed', 'committee_head'), false);
  assert.equal(canHardDeleteTask('completed', 'super_admin'), true);

  assert.equal(canCancelTask('pending', 'committee_deputy'), true);
  assert.equal(canCancelTask('in_progress', 'committee_head'), true);
  assert.equal(canCancelTask('completed', 'committee_head'), false);
  assert.equal(canCancelTask('in_progress', 'council_member'), false);
});
