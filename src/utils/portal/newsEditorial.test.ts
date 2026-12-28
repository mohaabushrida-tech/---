import assert from 'node:assert/strict';
import test from 'node:test';
import type { NewsPost } from '../../types/itsu';
import {
  buildNewsReferenceCode,
  buildNewsShareMetadata,
  calculateNewsReadingMinutes,
  filterPublicNewsPosts,
  formatNewsReadingTimeArabic,
  isNewsPostPubliclyVisible,
  resolveNewsPublicationStatus,
  validateNewsScheduleInput,
} from './newsEditorial';

function makePost(id: string, overrides: Partial<NewsPost> = {}): NewsPost {
  return {
    id,
    title: `خبر ${id}`,
    summary: 'ملخص رسمي مختصر لاختبار مركز الأخبار والتحرير.',
    body: 'نص تفصيلي للبيان الرسمي الصادر عن اتحاد طلبة كلية تقنية المعلومات.',
    category: 'بيان رسمي',
    committeeId: 'pr',
    committeeName: 'لجنة الإعلام',
    isPinned: false,
    authorUid: 'u1',
    authorName: 'أحمد',
    authorRoleLabel: 'رئيس لجنة',
    createdAt: '2026-12-10T10:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
    ...overrides,
  };
}

test('resolveNewsPublicationStatus treats legacy posts without status as published', () => {
  assert.equal(resolveNewsPublicationStatus(makePost('legacy')), 'published');
  assert.equal(resolveNewsPublicationStatus(makePost('d', { publicationStatus: 'draft' })), 'draft');
  assert.equal(
    resolveNewsPublicationStatus(makePost('s', { publicationStatus: 'scheduled' })),
    'scheduled'
  );
  assert.equal(
    resolveNewsPublicationStatus(makePost('a', { publicationStatus: 'archived' })),
    'archived'
  );
});

test('isNewsPostPubliclyVisible and filterPublicNewsPosts hide drafts, archived, and future scheduled posts', () => {
  const nowMs = Date.parse('2026-12-15T12:00:00Z');
  const posts: NewsPost[] = [
    makePost('legacy_pub'),
    makePost('explicit_pub', { publicationStatus: 'published' }),
    makePost('draft_1', { publicationStatus: 'draft' }),
    makePost('archived_1', { publicationStatus: 'archived' }),
    makePost('sched_future', {
      publicationStatus: 'scheduled',
      publishAt: '2026-12-16T12:00:00Z',
    }),
    makePost('sched_due', {
      publicationStatus: 'scheduled',
      publishAt: '2026-12-15T10:00:00Z',
    }),
    makePost('sched_missing', {
      publicationStatus: 'scheduled',
      publishAt: '',
    }),
  ];

  assert.equal(isNewsPostPubliclyVisible(posts[2], nowMs), false);
  assert.equal(isNewsPostPubliclyVisible(posts[4], nowMs), false);
  assert.equal(isNewsPostPubliclyVisible(posts[5], nowMs), true);

  assert.deepEqual(
    filterPublicNewsPosts(posts, nowMs).map((p) => p.id),
    ['legacy_pub', 'explicit_pub', 'sched_due']
  );
});

test('calculateNewsReadingMinutes and Arabic formatting scale accurately', () => {
  const shortPost = makePost('short');
  assert.equal(calculateNewsReadingMinutes(shortPost), 1);
  assert.equal(formatNewsReadingTimeArabic(1), 'دقيقة قراءة');
  assert.equal(formatNewsReadingTimeArabic(2), 'دقيقتان للقراءة');
  assert.equal(formatNewsReadingTimeArabic(5), '5 دقائق قراءة');
  assert.equal(formatNewsReadingTimeArabic(12), '12 دقيقة قراءة');

  const longBody = Array.from({ length: 420 }, (_, i) => `كلمة${i}`).join(' ');
  const longPost = makePost('long', { body: longBody });
  assert.equal(calculateNewsReadingMinutes(longPost), 3);
});

test('validateNewsScheduleInput, buildNewsReferenceCode, and buildNewsShareMetadata behave cleanly', () => {
  assert.equal(validateNewsScheduleInput('published', ''), null);
  assert.equal(validateNewsScheduleInput('draft', ''), null);
  assert.ok(validateNewsScheduleInput('scheduled', ''));
  assert.ok(validateNewsScheduleInput('scheduled', 'not-a-date'));
  assert.equal(validateNewsScheduleInput('scheduled', '2026-12-20T09:30:00Z'), null);

  assert.equal(buildNewsReferenceCode('news_17654321'), 'ITSU-NEWS-654321');
  const meta = buildNewsShareMetadata(
    makePost('m1', {
      title: 'بيان انطلاق الفصل الدراسي',
      summary: 'تفاصيل التسجيل والجدول الزمني للطلبة الجدد.',
      category: 'بيان رسمي',
    })
  );
  assert.equal(meta.title, 'بيان انطلاق الفصل الدراسي | بيان رسمي — ITSU');
  assert.equal(meta.description, 'تفاصيل التسجيل والجدول الزمني للطلبة الجدد.');
  assert.equal(meta.ogTitle, 'بيان انطلاق الفصل الدراسي');
});
