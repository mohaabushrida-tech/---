import test from 'node:test';
import assert from 'node:assert/strict';
import type { AcademicEvent, CouncilTask, Initiative } from '../../types/itsu';
import {
  buildActionRequiredQueue,
  buildMemberAchievementSummary,
  calcTaskMilestoneProgress,
  canCancelTask,
  canHardDeleteTask,
  canMoveTaskToStatus,
  canReopenCompletedTask,
  computeMemberWorkloadMap,
  filterVisibleTasksForUser,
  getAllowedNextTaskStatuses,
  getWorkloadLevelLabel,
  isTaskDueWithin48Hours,
  isTaskParticipant,
  isTaskReadyToAccept,
  resolveActiveTaskCapabilities,
  sanitizeMilestones,
} from './taskWorkflow';

function makeTask(id: string, overrides: Partial<CouncilTask> = {}): CouncilTask {
  return {
    id,
    title: `مهمة ${id}`,
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    assigneeUid: 'u1',
    assigneeName: 'عضو أول',
    dueDate: '2026-12-20',
    status: 'pending',
    priority: 'medium',
    createdByUid: 'head-1',
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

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

test('enforces 4-stage task workflow transitions including submitted_review and leader approval', () => {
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
    'submitted_review',
    'pending',
  ]);
  assert.deepEqual(getAllowedNextTaskStatuses('in_progress', 'committee_head'), [
    'in_progress',
    'submitted_review',
    'completed',
    'pending',
    'cancelled',
  ]);
  assert.deepEqual(getAllowedNextTaskStatuses('submitted_review', 'council_member'), [
    'submitted_review',
    'in_progress',
  ]);
  assert.deepEqual(getAllowedNextTaskStatuses('submitted_review', 'committee_deputy'), [
    'submitted_review',
    'completed',
    'in_progress',
    'cancelled',
  ]);
  assert.deepEqual(getAllowedNextTaskStatuses('completed', 'committee_head'), ['completed']);
  assert.deepEqual(getAllowedNextTaskStatuses('completed', 'super_admin'), ['completed']);
  assert.deepEqual(getAllowedNextTaskStatuses('cancelled', 'super_admin'), ['cancelled']);

  assert.equal(canReopenCompletedTask('council_member'), false);
  assert.equal(canReopenCompletedTask('committee_deputy'), true);
  assert.equal(canReopenCompletedTask('committee_head'), true);
});

test('restricts hard delete and supports cancellation across active stages including submitted_review', () => {
  assert.equal(canHardDeleteTask('pending', 'committee_head'), true);
  assert.equal(canHardDeleteTask('in_progress', 'committee_head'), false);
  assert.equal(canHardDeleteTask('completed', 'committee_head'), false);
  assert.equal(canHardDeleteTask('completed', 'super_admin'), true);

  assert.equal(canCancelTask('pending', 'committee_deputy'), true);
  assert.equal(canCancelTask('in_progress', 'committee_head'), true);
  assert.equal(canCancelTask('submitted_review', 'committee_head'), true);
  assert.equal(canCancelTask('completed', 'committee_head'), false);
  assert.equal(canCancelTask('in_progress', 'council_member'), false);
});

test('resolves active task capabilities for primary and co-assignees and auto-revokes on completion or cancellation', () => {
  const tasks: CouncilTask[] = [
    makeTask('t_qr', {
      assigneeUid: 'u_primary',
      coAssigneeUids: ['u_co'],
      grantedCapability: 'event_attendance_qr',
      linkedEventId: 'ev_10',
      status: 'in_progress',
    }),
    makeTask('t_media_active', {
      assigneeUid: 'u_co',
      grantedCapability: 'media_upload',
      status: 'submitted_review',
    }),
    makeTask('t_cert_done', {
      assigneeUid: 'u_co',
      grantedCapability: 'certificates_issue',
      status: 'completed',
    }),
    makeTask('t_ini_cancelled', {
      assigneeUid: 'u_co',
      grantedCapability: 'initiative_review',
      linkedInitiativeId: 'ini_5',
      status: 'cancelled',
    }),
  ];

  assert.equal(isTaskParticipant(tasks[0], 'u_primary'), true);
  assert.equal(isTaskParticipant(tasks[0], 'u_co'), true);
  assert.equal(isTaskParticipant(tasks[0], 'u_other'), false);
  assert.equal(isTaskReadyToAccept(makeTask('t_acc', { assigneeUid: 'u_co', status: 'pending' }), 'u_co'), true);

  const coSummary = resolveActiveTaskCapabilities(tasks, 'u_co');
  assert.deepEqual(coSummary.capabilities.sort(), ['event_attendance_qr', 'media_upload']);
  assert.equal(coSummary.mediaUploadTaskId, 't_media_active');
  assert.equal(coSummary.certificatesTaskId, null);
  assert.equal(coSummary.hasCapability('event_attendance_qr', 'ev_10'), true);
  assert.equal(coSummary.hasCapability('event_attendance_qr', 'ev_99'), false);
  assert.equal(coSummary.hasCapability('certificates_issue'), false);
  assert.equal(coSummary.hasCapability('initiative_review', 'ini_5'), false);
});

test('buildActionRequiredQueue prioritizes unaccepted tasks, review queue for leaders, and urgent/overdue items', () => {
  const nowMs = Date.parse('2026-12-15T12:00:00Z');
  const tasks: CouncilTask[] = [
    makeTask('t_unaccepted', {
      assigneeUid: 'head-1',
      status: 'pending',
    }),
    makeTask('t_review', {
      committeeId: 'technical',
      assigneeUid: 'member-2',
      status: 'submitted_review',
      createdByUid: 'head-1',
    }),
    makeTask('t_overdue', {
      committeeId: 'technical',
      assigneeUid: 'member-3',
      status: 'in_progress',
      dueDate: '2026-12-10',
    }),
  ];

  const leaderQueue = buildActionRequiredQueue({
    tasks,
    uid: 'head-1',
    role: 'committee_head',
    committeeId: 'technical',
    nowMs,
  });
  assert.deepEqual(
    leaderQueue.unaccepted.map((t) => t.id),
    ['t_unaccepted']
  );
  assert.deepEqual(
    leaderQueue.awaitingReview.map((t) => t.id),
    ['t_review']
  );
  assert.deepEqual(
    leaderQueue.urgentOrOverdue.map((t) => t.id),
    ['t_overdue']
  );
  assert.equal(leaderQueue.totalCount, 3);

  const memberQueue = buildActionRequiredQueue({
    tasks,
    uid: 'member-3',
    role: 'council_member',
    committeeId: 'technical',
    nowMs,
  });
  assert.equal(memberQueue.awaitingReview.length, 0);
  assert.deepEqual(
    memberQueue.urgentOrOverdue.map((t) => t.id),
    ['t_overdue']
  );
});

test('buildMemberAchievementSummary calculates verified completed tasks, on-time ratio, and coordinated activities', () => {
  const tasks: CouncilTask[] = [
    makeTask('done_ontime', {
      assigneeUid: 'u1',
      status: 'completed',
      dueDate: '2026-12-10',
      completedAt: '2026-12-09T14:00:00Z',
      grantedCapability: 'media_upload',
    }),
    makeTask('done_late_co', {
      assigneeUid: 'u2',
      coAssigneeUids: ['u1'],
      status: 'completed',
      dueDate: '2026-12-05',
      completedAt: '2026-12-08T14:00:00Z',
    }),
    makeTask('active_1', {
      assigneeUid: 'u1',
      status: 'in_progress',
    }),
  ];
  const events: Partial<AcademicEvent>[] = [
    { id: 'ev1', directorUid: 'other', organizerUids: ['u1'] },
  ];
  const initiatives: Partial<Initiative>[] = [
    { id: 'ini1', directorUid: 'u1', organizerUids: [] },
  ];

  const summary = buildMemberAchievementSummary({
    uid: 'u1',
    tasks,
    events: events as AcademicEvent[],
    initiatives: initiatives as Initiative[],
  });

  assert.equal(summary.completedTasksCount, 2);
  assert.equal(summary.activeTasksCount, 1);
  assert.equal(summary.onTimeCompletedCount, 1);
  assert.equal(summary.onTimeRate, 50);
  assert.equal(summary.coordinatedEventsCount, 1);
  assert.equal(summary.coordinatedInitiativesCount, 1);
  assert.equal(summary.capabilitiesFulfilledCount, 1);
});

test('filterVisibleTasksForUser enforces visitor, member, committee leader, and executive scoping', () => {
  const tasks: CouncilTask[] = [
    makeTask('t_tech_u1', { committeeId: 'technical', assigneeUid: 'u1' }),
    makeTask('t_tech_u2_co', {
      committeeId: 'technical',
      assigneeUid: 'u2',
      coAssigneeUids: ['u1'],
    }),
    makeTask('t_media_u3', { committeeId: 'media', assigneeUid: 'u3' }),
  ];

  assert.deepEqual(
    filterVisibleTasksForUser({ tasks, uid: null, role: 'student', isApprovedMember: false }),
    []
  );
  assert.deepEqual(
    filterVisibleTasksForUser({ tasks, uid: 'u1', role: 'council_member', committeeId: 'technical', isApprovedMember: false }),
    []
  );
  assert.deepEqual(
    filterVisibleTasksForUser({
      tasks,
      uid: 'u1',
      role: 'council_member',
      committeeId: 'technical',
      isApprovedMember: true,
    }).map((t) => t.id),
    ['t_tech_u1', 't_tech_u2_co']
  );
  assert.deepEqual(
    filterVisibleTasksForUser({
      tasks,
      uid: 'head_media',
      role: 'committee_head',
      committeeId: 'media',
      isApprovedMember: true,
    }).map((t) => t.id),
    ['t_media_u3']
  );
  assert.deepEqual(
    filterVisibleTasksForUser({
      tasks,
      uid: 'u1',
      role: 'committee_deputy',
      committeeId: 'media',
      isApprovedMember: true,
    }).map((t) => t.id),
    ['t_tech_u1', 't_tech_u2_co', 't_media_u3']
  );
  assert.equal(
    filterVisibleTasksForUser({
      tasks,
      uid: 'exec_1',
      role: 'executive',
      committeeId: 'media',
      isApprovedMember: true,
    }).length,
    3
  );
});

test('computeMemberWorkloadMap counts active, overdue, and high-priority tasks across assignees', () => {
  const nowMs = Date.parse('2026-12-15T12:00:00Z');
  const tasks: CouncilTask[] = [
    makeTask('t1', { assigneeUid: 'u1', status: 'in_progress', dueDate: '2026-12-10', priority: 'high' }),
    makeTask('t2', { assigneeUid: 'u2', coAssigneeUids: ['u1'], status: 'pending', dueDate: '2026-12-20' }),
    makeTask('t3', { assigneeUid: 'u1', status: 'submitted_review', dueDate: '2026-12-22' }),
    makeTask('t4', { assigneeUid: 'u1', status: 'completed', dueDate: '2026-12-01' }),
    makeTask('t5', { assigneeUid: 'u1', status: 'pending', dueDate: '2026-12-25' }),
    makeTask('t6', { assigneeUid: 'u1', status: 'pending', dueDate: '2026-12-26' }),
  ];

  const map = computeMemberWorkloadMap(tasks, { excludeTaskId: 't6', nowMs });
  const u1 = map.get('u1');
  assert.ok(u1);
  assert.equal(u1.activeCount, 4);
  assert.equal(u1.overdueCount, 1);
  assert.equal(u1.highPriorityCount, 1);
  assert.equal(u1.level, 'busy');
  assert.equal(getWorkloadLevelLabel(u1.level), 'مشغول');

  const u2 = map.get('u2');
  assert.ok(u2);
  assert.equal(u2.activeCount, 1);
  assert.equal(u2.level, 'balanced');
});

test('isTaskDueWithin48Hours detects active tasks expiring within 48 hours without overlapping overdue', () => {
  const nowMs = Date.parse('2026-12-15T12:00:00Z');
  assert.equal(isTaskDueWithin48Hours('2026-12-14', 'in_progress', nowMs), false);
  assert.equal(isTaskDueWithin48Hours('2026-12-15', 'pending', nowMs), true);
  assert.equal(isTaskDueWithin48Hours('2026-12-16', 'in_progress', nowMs), true);
  assert.equal(isTaskDueWithin48Hours('2026-12-20', 'pending', nowMs), false);
  assert.equal(isTaskDueWithin48Hours('2026-12-15', 'completed', nowMs), false);
});

test('canMoveTaskToStatus enforces allowed drag-and-drop transitions and actor role permissions', () => {
  const pendingTask = makeTask('t_drag', { assigneeUid: 'u1', status: 'pending' });
  assert.equal(
    canMoveTaskToStatus({ task: pendingTask, targetStatus: 'in_progress', userRole: 'council_member', userUid: 'u1' }),
    true
  );
  assert.equal(
    canMoveTaskToStatus({ task: pendingTask, targetStatus: 'completed', userRole: 'council_member', userUid: 'u1' }),
    false
  );
  assert.equal(
    canMoveTaskToStatus({ task: pendingTask, targetStatus: 'in_progress', userRole: 'council_member', userUid: 'stranger' }),
    false
  );
  const reviewTask = makeTask('t_rev', { assigneeUid: 'u1', status: 'submitted_review' });
  assert.equal(
    canMoveTaskToStatus({ task: reviewTask, targetStatus: 'completed', userRole: 'council_member', userUid: 'u1' }),
    false
  );
  assert.equal(
    canMoveTaskToStatus({ task: reviewTask, targetStatus: 'completed', userRole: 'committee_head', userUid: 'head_1' }),
    true
  );
  const doneTask = makeTask('t_done', { assigneeUid: 'u1', status: 'completed' });
  assert.equal(
    canMoveTaskToStatus({ task: doneTask, targetStatus: 'in_progress', userRole: 'super_admin', userUid: 'admin_1' }),
    false
  );
  // Cross-committee leader participating on another committee's task cannot approve/cancel it
  assert.equal(
    canMoveTaskToStatus({
      task: reviewTask,
      targetStatus: 'completed',
      userRole: 'committee_head',
      userUid: 'u1',
      canManageTask: false,
    }),
    false
  );
  assert.equal(
    canMoveTaskToStatus({
      task: reviewTask,
      targetStatus: 'in_progress',
      userRole: 'committee_head',
      userUid: 'u1',
      canManageTask: false,
    }),
    true
  );
});

test('caps sanitized milestones at 20 to match firestore.rules and scopes awaitingReview to own committee', () => {
  const many = Array.from({ length: 24 }, (_, idx) => ({
    id: `ms_${idx + 1}`,
    title: `بند إنجاز رقم ${idx + 1}`,
    completed: false,
  }));
  assert.equal(sanitizeMilestones(many).length, 20);

  const crossCommitteeTask = makeTask('t_other', {
    committeeId: 'media',
    assigneeUid: 'member_media',
    createdByUid: 'head_tech',
    status: 'submitted_review',
  });
  const techQueue = buildActionRequiredQueue({
    tasks: [crossCommitteeTask],
    uid: 'head_tech',
    role: 'committee_head',
    committeeId: 'technical',
  });
  assert.equal(techQueue.awaitingReview.length, 0);
  assert.equal(techQueue.totalCount, 0);

  const execQueue = buildActionRequiredQueue({
    tasks: [crossCommitteeTask],
    uid: 'exec_1',
    role: 'executive',
    committeeId: 'technical',
  });
  assert.deepEqual(
    execQueue.awaitingReview.map((t) => t.id),
    ['t_other']
  );
});
