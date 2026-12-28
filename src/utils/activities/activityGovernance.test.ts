import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canManageSpecificActivity,
  computeParticipantAttendanceStats,
  isSessionAttended,
} from './activityGovernance';
import type { ActivitySession, TaskForce } from '../../types/itsu';

const SAMPLE_TASK_FORCES: TaskForce[] = [
  {
    id: 'tf-1',
    title: 'فريق تنظيم أسبوع البرمجة',
    coordinatorUid: 'coord-1',
    coordinatorName: 'أحمد',
    committeeId: 'com-tech',
    committeeName: 'اللجنة التقنية',
    memberUids: ['coord-1', 'member-2'],
    memberNames: ['أحمد', 'سارة'],
    membersSummary: 'أحمد، سارة',
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

test('canManageSpecificActivity grants access to super_admin, scoped committee deputy, director, organizer, and task force members', () => {
  const activity = {
    committeeId: 'com-tech',
    directorUid: 'dir-1',
    organizerUids: ['org-1'],
    taskForceId: 'tf-1',
  };

  assert.equal(canManageSpecificActivity({ uid: 'u1', role: 'super_admin', activity }), true);
  assert.equal(
    canManageSpecificActivity({
      uid: 'u2',
      role: 'committee_deputy',
      userCommitteeId: 'com-tech',
      activity,
    }),
    true
  );
  assert.equal(
    canManageSpecificActivity({
      uid: 'u3',
      role: 'committee_deputy',
      userCommitteeId: 'com-media',
      activity,
    }),
    false
  );
  assert.equal(
    canManageSpecificActivity({
      uid: 'dir-1',
      role: 'student',
      activity,
      taskForces: SAMPLE_TASK_FORCES,
    }),
    true
  );
  assert.equal(
    canManageSpecificActivity({
      uid: 'org-1',
      role: 'student',
      activity,
      taskForces: SAMPLE_TASK_FORCES,
    }),
    true
  );
  assert.equal(
    canManageSpecificActivity({
      uid: 'member-2',
      role: 'student',
      activity,
      taskForces: SAMPLE_TASK_FORCES,
    }),
    true
  );
  assert.equal(
    canManageSpecificActivity({
      uid: 'stranger',
      role: 'student',
      activity,
      taskForces: SAMPLE_TASK_FORCES,
    }),
    false
  );
});

test('multi-session attendance tracking computes per-session and legacy stats accurately', () => {
  const sessions: ActivitySession[] = [
    { id: 's1', title: 'اليوم الأول', createdAt: '2026-01-01T09:00:00.000Z' },
    { id: 's2', title: 'اليوم الثاني', createdAt: '2026-01-02T09:00:00.000Z' },
    { id: 's3', title: 'اليوم الثالث', createdAt: '2026-01-03T09:00:00.000Z' },
  ];

  const record = {
    attended: true,
    attendanceBySession: {
      s1: { attended: true, markedAt: '2026-01-01T10:00:00.000Z' },
      s2: { attended: false },
      s3: { attended: true, markedAt: '2026-01-03T10:00:00.000Z' },
    },
  };

  assert.equal(isSessionAttended(record, 's1'), true);
  assert.equal(isSessionAttended(record, 's2'), false);
  assert.equal(isSessionAttended(record), true);

  const stats = computeParticipantAttendanceStats(record, sessions);
  assert.equal(stats.attendedSessionsCount, 2);
  assert.equal(stats.totalSessionsCount, 3);
  assert.equal(stats.ratePercent, 67);
  assert.equal(stats.overallAttended, true);

  const legacyStats = computeParticipantAttendanceStats({ attended: true }, []);
  assert.equal(legacyStats.attendedSessionsCount, 1);
  assert.equal(legacyStats.totalSessionsCount, 1);
  assert.equal(legacyStats.ratePercent, 100);
});
