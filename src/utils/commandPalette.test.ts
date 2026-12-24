import assert from 'node:assert/strict';
import test from 'node:test';
import type { AcademicEvent, Initiative, NewsPost } from '../types/itsu';
import {
  buildQuickJumpCatalog,
  filterQuickJumpItems,
  getQuickJumpGroupLabel,
} from './commandPalette';

test('buildQuickJumpCatalog indexes live news, events, and initiatives under content group', () => {
  const newsPosts = [
    {
      id: 'n1',
      title: 'افتتاح مختبر الذكاء الاصطناعي',
      category: 'بيان رسمي',
      summary: 'تجهيز معمل جديد للطلبة',
    },
  ] as NewsPost[];
  const events = [
    {
      id: 'e1',
      title: 'ملتقى الأمن السيبراني',
      committeeName: 'اللجنة التقنية',
      location: 'المدرج الرئيسي',
    },
  ] as AcademicEvent[];
  const initiatives = [
    {
      id: 'i1',
      title: 'دورة تطوير الواجهات',
      committeeName: 'اللجنة العلمية',
    },
  ] as Initiative[];

  const catalog = buildQuickJumpCatalog({
    visibleSections: ['overview', 'news', 'events', 'initiatives'],
    visibleMediaStudioTabs: [],
    visibleDashboardTabs: [],
    newsPosts,
    events,
    initiatives,
  });

  const contentItems = catalog.filter((item) => item.group === 'content');
  assert.equal(contentItems.length, 3);
  assert.equal(getQuickJumpGroupLabel('content'), 'الأخبار والفعاليات والمبادرات');

  const matches = filterQuickJumpItems(catalog, 'السيبراني');
  assert.equal(matches[0]?.id, 'event_e1');
  assert.equal(matches[0]?.section, 'events');

  const arabicNormalizedMatches = filterQuickJumpItems(catalog, 'ذكاء');
  assert.ok(arabicNormalizedMatches.some((item) => item.id === 'news_n1'));
});

test('buildQuickJumpCatalog omits content slices when user cannot view those sections', () => {
  const catalog = buildQuickJumpCatalog({
    visibleSections: ['overview'],
    visibleMediaStudioTabs: [],
    visibleDashboardTabs: [],
    newsPosts: [{ id: 'n1', title: 'خبر سري', category: 'بيان رسمي', summary: '' }] as NewsPost[],
  });

  assert.equal(
    catalog.some((item) => item.group === 'content'),
    false
  );
});

test('buildQuickJumpCatalog includes semester showcase when visible', () => {
  const catalog = buildQuickJumpCatalog({
    visibleSections: ['overview', 'showcase', 'support'],
    visibleMediaStudioTabs: [],
    visibleDashboardTabs: [],
  });

  const matches = filterQuickJumpItems(catalog, 'انجازات');
  assert.ok(matches.some((item) => item.section === 'showcase'));
  assert.ok(catalog.some((item) => item.section === 'support'));
});
