import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_UNION_SETTINGS } from '../../data/seedData';
import { buildArchiveDownloadFilename, buildUnionArchiveSnapshot } from './archiveExport';

test('buildUnionArchiveSnapshot exports institutional metrics while stripping personal PII', () => {
  const snapshot = buildUnionArchiveSnapshot({
    unionSettings: SEED_UNION_SETTINGS,
    committees: [
      {
        id: 'tech',
        name: 'اللجنة التقنية',
        englishName: 'Technical Committee',
        description: 'تطوير المنصة',
        headName: 'رئيس اللجنة التقنية',
        order: 1,
        isActive: true,
        plannedGoal: 5,
      },
    ],
    initiatives: [],
    events: [],
    tasks: [],
    budgetEntries: [
      {
        id: 'b1',
        type: 'allocation',
        committeeId: 'tech',
        committeeName: 'اللجنة التقنية',
        title: 'ميزانية النشاط',
        amount: 500,
        dateLabel: '2026-10-01',
        authorUid: 'uid-secret',
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ],
    auditLogs: [],
    allUsers: [
      {
        uid: 'u1',
        fullName: 'طالب سري',
        email: 'private@fit.sebhau.edu.ly',
        studentId: '20249999',
        phone: '0911234567',
        department: 'هندسة البرمجيات',
        semester: 'الخامس',
        membershipStatus: 'active',
        cardNumber: 'ITSU-2026-0001',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        uid: 'u2',
        fullName: 'طالب معلق',
        email: 'pending@fit.sebhau.edu.ly',
        studentId: '20248888',
        department: 'علوم الحاسوب',
        semester: 'الثالث',
        membershipStatus: 'pending',
        cardNumber: 'ITSU-2026-0002',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    exportedAt: '2026-12-16T02:00:00.000Z',
  });

  const serialized = JSON.stringify(snapshot);
  assert.equal(snapshot.schemaVersion, '1.0');
  assert.equal(snapshot.summary.activeMembersCount, 1);
  assert.equal(snapshot.summary.pendingMembersCount, 1);
  assert.equal(snapshot.summary.committeesCount, 1);
  assert.equal(snapshot.budgetEntries[0]?.amount, 500);
  // Assert no personal contact/PII/UID fields leaked into exported snapshot
  assert.equal(serialized.includes('private@fit.sebhau.edu.ly'), false);
  assert.equal(serialized.includes('0911234567'), false);
  assert.equal(serialized.includes('20249999'), false);
  assert.equal(serialized.includes('uid-secret'), false);
  assert.equal(serialized.includes('طالب سري'), false);
});

test('buildArchiveDownloadFilename formats deterministic archive filename', () => {
  assert.equal(
    buildArchiveDownloadFilename('2026-12-16T02:40:00.000Z'),
    'itsu-archive-2026-12-16.json'
  );
});
