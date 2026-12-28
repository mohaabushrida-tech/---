import test from 'node:test';
import assert from 'node:assert/strict';
import type { NotificationItem } from '../../types/itsu';
import {
  getReadNotificationsStorageKey,
  getUnreadNotifications,
  hasMissingReadNotificationIds,
  mergeReadNotificationIds,
  pickIncomingLiveAlert,
} from './notifications';
import { filterVisibleNotifications } from '../rbac/rbacValidation';

function makeNotification(
  id: string,
  createdAt: string,
  title = `تنبيه ${id}`,
  overrides: Partial<NotificationItem> = {}
): NotificationItem {
  return {
    id,
    title,
    body: 'محتوى التنبيه',
    category: 'تعميم إداري',
    targetAudience: 'all_students',
    authorUid: 'admin-1',
    authorName: 'رئيس الاتحاد',
    isUrgent: false,
    createdAt,
    ...overrides,
  };
}

test('pickIncomingLiveAlert suppresses old notifications during initial hydration and old backfill', () => {
  const nowMs = Date.parse('2026-12-10T10:00:00Z');
  const oldItem = makeNotification('old-1', '2026-11-20T09:00:00Z');
  const recentItem = makeNotification('new-1', '2026-12-10T09:58:00Z');

  // Initial page load / snapshot hydration must never show a live toast for old notifications
  const initialRes = pickIncomingLiveAlert({
    items: [recentItem, oldItem],
    knownIds: new Set(),
    readIds: new Set(),
    isInitialHydration: true,
    nowMs,
  });
  assert.equal(initialRes.alertItem, null);
  assert.deepEqual(initialRes.allItemIds, ['new-1', 'old-1']);

  // An old notification appearing in a re-ordered subsequent snapshot is still suppressed
  const subsequentOldRes = pickIncomingLiveAlert({
    items: [oldItem],
    knownIds: new Set(['other-1']),
    readIds: new Set(),
    isInitialHydration: false,
    nowMs,
  });
  assert.equal(subsequentOldRes.alertItem, null);

  // Already-read notification never fires a live alert
  const alreadyReadRes = pickIncomingLiveAlert({
    items: [recentItem],
    knownIds: new Set(),
    readIds: new Set(['new-1']),
    isInitialHydration: false,
    nowMs,
  });
  assert.equal(alreadyReadRes.alertItem, null);

  // Truly new, unread, recent notification arriving after hydration triggers live alert
  const trueLiveRes = pickIncomingLiveAlert({
    items: [recentItem, oldItem],
    knownIds: new Set(['old-1']),
    readIds: new Set(['old-1']),
    isInitialHydration: false,
    nowMs,
  });
  assert.equal(trueLiveRes.alertItem?.id, 'new-1');
});

test('mergeReadNotificationIds prioritizes newly read IDs, deduplicates, and caps at 100', () => {
  const existing = Array.from({ length: 98 }, (_, i) => `old-${i}`);
  const merged = mergeReadNotificationIds(existing, ['new-1', 'new-2', 'old-0', 'new-3'], 100);
  assert.equal(merged.length, 100);
  assert.equal(merged[0], 'new-1');
  assert.equal(merged[1], 'new-2');
  assert.equal(merged[2], 'old-0');
  assert.equal(merged[3], 'new-3');
  assert.equal(merged.includes('old-97'), false);
});

test('getUnreadNotifications and hasMissingReadNotificationIds detect unread state accurately', () => {
  const items = [
    makeNotification('n1', '2026-12-10T09:00:00Z'),
    makeNotification('n2', '2026-12-10T08:00:00Z'),
  ];
  assert.equal(getUnreadNotifications(items, []).length, 2);
  assert.equal(getUnreadNotifications(items, ['n1']).length, 1);
  assert.equal(getUnreadNotifications(items, ['n1', 'n2']).length, 0);

  assert.equal(hasMissingReadNotificationIds(['n1'], ['n1', 'n2']), true);
  assert.equal(hasMissingReadNotificationIds(['n1', 'n2'], ['n1', 'n2']), false);
});

test('getReadNotificationsStorageKey scopes keys cleanly by uid, studentId, or guest', () => {
  assert.equal(
    getReadNotificationsStorageKey({ uid: 'user-123', studentId: '2024001' }),
    'itsu_read_notifications_v1:user-123'
  );
  assert.equal(
    getReadNotificationsStorageKey({ uid: null, studentId: '2024001' }),
    'itsu_read_notifications_v1:2024001'
  );
  assert.equal(getReadNotificationsStorageKey({}), 'itsu_read_notifications_v1:guest');
});

test('filterVisibleNotifications scopes committee_members and event_attendees cleanly', () => {
  const items: NotificationItem[] = [
    makeNotification('pub', '2026-12-10T09:00:00Z', 'عام', { targetAudience: 'all_students' }),
    makeNotification('comm-tech', '2026-12-10T09:00:00Z', 'تنبيه اللجنة التقنية', {
      targetAudience: 'committee_members',
      committeeId: 'technical',
      committeeName: 'اللجنة التقنية',
      authorUid: 'head-tech',
    }),
    makeNotification('evt-1', '2026-12-10T09:00:00Z', 'تنبيه مسجلي الورشة', {
      targetAudience: 'event_attendees',
      eventId: 'ev_100',
      eventTitle: 'ورشة React',
      authorUid: 'head-tech',
    }),
  ];

  // Approved member in different committee and without RSVP only sees public
  const otherMember = filterVisibleNotifications({
    notifications: items,
    isApprovedMember: true,
    isCouncilMember: false,
    activeParticipantInitiativeIds: [],
    userUid: 'student-1',
    userCommitteeId: 'media',
    rsvpEventIds: [],
  });
  assert.deepEqual(
    otherMember.map((i) => i.id),
    ['pub']
  );

  // Approved member in technical committee with RSVP sees all three
  const techAttendee = filterVisibleNotifications({
    notifications: items,
    isApprovedMember: true,
    isCouncilMember: false,
    activeParticipantInitiativeIds: [],
    userUid: 'student-2',
    userCommitteeId: 'technical',
    rsvpEventIds: ['ev_100'],
  });
  assert.deepEqual(
    techAttendee.map((i) => i.id),
    ['pub', 'comm-tech', 'evt-1']
  );

  // Executive admin sees all scoped notifications
  const execView = filterVisibleNotifications({
    notifications: items,
    isApprovedMember: true,
    isCouncilMember: true,
    activeParticipantInitiativeIds: [],
    userUid: 'exec-1',
    isExecutiveAdmin: true,
  });
  assert.deepEqual(
    execView.map((i) => i.id),
    ['pub', 'comm-tech', 'evt-1']
  );
});

test('filterVisibleNotifications isolates user_direct alerts strictly to targetUid and authorUid', () => {
  const items: NotificationItem[] = [
    makeNotification('direct-1', '2026-12-10T09:00:00Z', 'تكليف جديد', {
      targetAudience: 'user_direct',
      targetUid: 'assignee-1',
      authorUid: 'leader-1',
      linkedTaskId: 'task-1',
    }),
  ];

  assert.equal(
    filterVisibleNotifications({
      notifications: items,
      isApprovedMember: true,
      isCouncilMember: false,
      activeParticipantInitiativeIds: [],
      userUid: 'assignee-1',
    }).length,
    1
  );
  assert.equal(
    filterVisibleNotifications({
      notifications: items,
      isApprovedMember: true,
      isCouncilMember: true,
      activeParticipantInitiativeIds: [],
      userUid: 'other-member',
      isExecutiveAdmin: true,
    }).length,
    0
  );
});


