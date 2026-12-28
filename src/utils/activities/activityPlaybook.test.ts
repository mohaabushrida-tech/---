import assert from 'node:assert/strict';
import test from 'node:test';
import type { CouncilTask } from '../../types/itsu';
import {
  buildActivityPlaybookTasks,
  computeActivityLifecycleStages,
} from './activityPlaybook';

test('buildActivityPlaybookTasks creates conditional PR and certificate tasks only when selected', () => {
  const minimal = buildActivityPlaybookTasks({
    playbookType: 'training_course',
    activityType: 'initiative',
    activityTitle: 'دورة أمن سيبراني',
    hasExternalTrainer: false,
    hasSponsors: false,
    hasCertificates: false,
    needsHallBooking: false,
  });

  assert.equal(minimal.some((t) => t.committeeId === 'pr'), false);
  assert.equal(minimal.some((t) => t.grantedCapability === 'certificates_issue'), false);
  assert.equal(minimal.some((t) => t.committeeId === 'activities'), false);
  assert.equal(minimal.some((t) => t.grantedCapability === 'initiative_review'), true);

  const full = buildActivityPlaybookTasks({
    playbookType: 'training_course',
    activityType: 'initiative',
    activityTitle: 'دورة أمن سيبراني',
    startDateIso: '2027-01-15',
    hasExternalTrainer: true,
    hasSponsors: true,
    hasCertificates: true,
    needsHallBooking: true,
  });

  assert.equal(full.filter((t) => t.committeeId === 'pr').length, 2);
  assert.equal(full.some((t) => t.grantedCapability === 'certificates_issue'), true);
  assert.equal(full.some((t) => t.committeeId === 'activities'), true);
  assert.equal(full.some((t) => t.grantedCapability === 'event_attendance_qr'), true);
});

test('computeActivityLifecycleStages tracks multi-committee completion accurately', () => {
  const baseTask = {
    description: '',
    assigneeName: 'عضو',
    assigneeUid: 'u1',
    createdByUid: 'admin',
    priority: 'medium' as const,
    dueDate: '2027-01-20',
    createdAt: '2026-12-20T00:00:00Z',
    updatedAt: '2026-12-20T00:00:00Z',
  };

  const tasks: CouncilTask[] = [
    {
      ...baseTask,
      id: 't1',
      title: 'مهمة علمية',
      committeeId: 'academic',
      committeeName: 'العلمية',
      status: 'completed',
    },
    {
      ...baseTask,
      id: 't2',
      title: 'مهمة إعلامية',
      committeeId: 'media',
      committeeName: 'الإعلام',
      status: 'in_progress',
    },
  ];

  const stages = computeActivityLifecycleStages({
    linkedTasks: tasks,
    isPublishedToStudents: true,
    isFinished: false,
  });

  assert.equal(stages.length, 6);
  assert.equal(stages[1].status, 'completed');
  assert.equal(stages[2].status, 'active');
  assert.equal(stages[2].detail, '1 من 2 لجان أنجزت');
  assert.equal(stages[3].status, 'completed');
  assert.equal(stages[4].status, 'active');
  assert.equal(stages[5].status, 'pending');
});
