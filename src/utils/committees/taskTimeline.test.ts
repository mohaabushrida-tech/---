import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CouncilTask } from '../../types/itsu';
import { groupTasksByTimeline } from './taskTimeline';

function makeTask(id: string, dueDate: string, status: CouncilTask['status'] = 'pending'): CouncilTask {
  return {
    id,
    title: `مهمة ${id}`,
    description: '',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    assigneeUid: 'u-assignee',
    assigneeName: 'عضو',
    createdByUid: 'u-leader',
    dueDate,
    priority: 'medium',
    status,
    createdAt: '2026-04-01T10:00:00Z',
    updatedAt: '2026-04-01T10:00:00Z',
  };
}

describe('taskTimeline', () => {
  it('groups tasks chronologically into overdue, today, this_week, later, and unscheduled', () => {
    const ref = new Date('2026-04-10T12:00:00');
    const tasks: CouncilTask[] = [
      makeTask('late', '2026-04-08', 'in_progress'),
      makeTask('done_old', '2026-04-01', 'completed'),
      makeTask('now', '2026-04-10', 'pending'),
      makeTask('week', '2026-04-15', 'pending'),
      makeTask('future', '2026-05-01', 'pending'),
      makeTask('none', '', 'pending'),
    ];

    const buckets = groupTasksByTimeline(tasks, ref);
    const ids = buckets.map((b) => b.id);
    assert.deepEqual(ids, ['overdue', 'today', 'this_week', 'later', 'unscheduled']);
    assert.deepEqual(buckets.find((b) => b.id === 'overdue')?.tasks.map((t) => t.id), ['late']);
    assert.deepEqual(buckets.find((b) => b.id === 'today')?.tasks.map((t) => t.id), ['now']);
    assert.deepEqual(buckets.find((b) => b.id === 'this_week')?.tasks.map((t) => t.id), ['week']);
    assert.deepEqual(buckets.find((b) => b.id === 'later')?.tasks.map((t) => t.id), ['future']);
    assert.deepEqual(buckets.find((b) => b.id === 'unscheduled')?.tasks.map((t) => t.id), [
      'done_old',
      'none',
    ].sort());
  });
});
