import assert from 'node:assert/strict';
import test from 'node:test';
import type { AcademicEvent, Initiative, NewsPost } from '../../types/itsu.ts';
import {
  buildOverviewHighlights,
  pickLatestOfficialStatement,
  pickNextOpenInitiative,
  sortUpcomingEventsByNearestDate,
} from './overviewHighlights.ts';

function makeEvent(partial: Partial<AcademicEvent> & { id: string; title: string }): AcademicEvent {
  return {
    description: 'وصف الفعالية',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    category: 'ورشة تقنية',
    dateLabel: '2026-12-30',
    location: 'مدرج 1',
    capacity: 50,
    attendeesCount: 10,
    status: 'upcoming',
    authorUid: 'u1',
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    ...partial,
  };
}

function makeInitiative(partial: Partial<Initiative> & { id: string; title: string }): Initiative {
  return {
    category: 'دورة تدريبية',
    description: 'وصف المبادرة',
    committeeId: 'academic',
    committeeName: 'اللجنة العلمية',
    dateLabel: '2027-01-05',
    location: 'معمل 2',
    capacity: 30,
    status: 'open',
    formFields: [],
    authorUid: 'u1',
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    ...partial,
  };
}

function makeNews(partial: Partial<NewsPost> & { id: string; title: string }): NewsPost {
  return {
    summary: 'ملخص',
    body: 'نص',
    category: 'خبر طلابي',
    committeeName: 'الإعلام',
    isPinned: false,
    authorUid: 'u1',
    authorName: 'محرر',
    authorRoleLabel: 'رئيس لجنة',
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    ...partial,
  };
}

test('sortUpcomingEventsByNearestDate prioritizes ongoing then nearest future date and hides completed', () => {
  const now = new Date('2026-12-26T09:00:00Z');
  const sorted = sortUpcomingEventsByNearestDate(
    [
      makeEvent({ id: 'done', title: 'منتهية', status: 'completed', dateLabel: '2026-12-27' }),
      makeEvent({ id: 'later', title: 'لاحقة', dateLabel: '2027-01-15', createdAt: '2026-12-25T10:00:00Z' }),
      makeEvent({ id: 'soon', title: 'قريبة', dateLabel: '2026-12-28', createdAt: '2026-12-10T10:00:00Z' }),
      makeEvent({ id: 'live', title: 'جارية الآن', status: 'ongoing', dateLabel: '2026-12-26' }),
      makeEvent({ id: 'past', title: 'قديمة', dateLabel: '2026-12-10' }),
    ],
    now
  );

  assert.deepEqual(
    sorted.map((e) => e.id),
    ['live', 'soon', 'later', 'past']
  );
});

test('pickNextOpenInitiative ignores closed/ended initiatives and chooses nearest future open date', () => {
  const now = new Date('2026-12-26T09:00:00Z');
  const picked = pickNextOpenInitiative(
    [
      makeInitiative({ id: 'closed', title: 'مغلقة', status: 'registration_closed', dateLabel: '2026-12-27' }),
      makeInitiative({ id: 'far', title: 'بعيدة', status: 'open', dateLabel: '2027-02-01' }),
      makeInitiative({ id: 'near', title: 'أقرب', status: 'open', dateLabel: '2026/12/30' }),
      makeInitiative({ id: 'ended', title: 'منتهية', status: 'ended', dateLabel: '2026-12-28' }),
    ],
    now
  );

  assert.equal(picked?.id, 'near');
});

test('pickLatestOfficialStatement favors official statements and pinned items before general news', () => {
  assert.equal(pickLatestOfficialStatement([]), null);

  const picked = pickLatestOfficialStatement([
    makeNews({ id: 'general-new', title: 'خبر جديد', category: 'خبر طلابي', createdAt: '2026-12-26T10:00:00Z' }),
    makeNews({ id: 'official-old', title: 'بيان رسمي', category: 'بيان رسمي', createdAt: '2026-12-22T10:00:00Z' }),
    makeNews({ id: 'official-pin', title: 'بيان مثبت', category: 'بيان رسمي', isPinned: true, createdAt: '2026-12-20T10:00:00Z' }),
  ]);

  assert.equal(picked?.id, 'official-pin');
});

test('buildOverviewHighlights returns empty state safely when database has no records', () => {
  const result = buildOverviewHighlights({
    events: [],
    initiatives: [],
    newsPosts: [],
  });
  assert.equal(result.hasAny, false);
  assert.equal(result.nextEvent, null);
  assert.equal(result.nextInitiative, null);
  assert.equal(result.latestStatement, null);
});
