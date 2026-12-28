import assert from 'node:assert/strict';
import test from 'node:test';
import type { AcademicEvent, Initiative, NewsPost } from '../../types/itsu';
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

test('filterQuickJumpItems supports multi-word Arabic matching and new calendar/guide synonyms', () => {
  const catalog = buildQuickJumpCatalog({
    visibleSections: ['overview', 'calendar', 'showcase', 'guide', 'resources', 'support'],
    visibleMediaStudioTabs: [],
    visibleDashboardTabs: [],
  });

  assert.equal(filterQuickJumpItems(catalog, 'حصاد دراسي')[0]?.section, 'showcase');
  assert.equal(filterQuickJumpItems(catalog, 'فحص شهادة')[0]?.section, 'guide');
  assert.equal(filterQuickJumpItems(catalog, 'فعاليات الشهر')[0]?.section, 'calendar');
  assert.equal(filterQuickJumpItems(catalog, 'امتحانات')[0]?.section, 'resources');
  assert.equal(filterQuickJumpItems(catalog, 'متابعة شكوى')[0]?.section, 'support');
});

test('recent quick jump helpers persist up to 4 deduplicated ids and respect visible permissions', async () => {
  const { readRecentQuickJumpIds, resolveRecentQuickJumpItems, saveRecentQuickJumpId } =
    await import('./commandPalette');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  saveRecentQuickJumpId('nav_calendar', mockStorage);
  saveRecentQuickJumpId('nav_showcase', mockStorage);
  saveRecentQuickJumpId('nav_guide', mockStorage);
  saveRecentQuickJumpId('nav_resources', mockStorage);
  saveRecentQuickJumpId('nav_support', mockStorage);
  saveRecentQuickJumpId('nav_showcase', mockStorage);

  const ids = readRecentQuickJumpIds(mockStorage);
  assert.deepEqual(ids, ['nav_showcase', 'nav_support', 'nav_resources', 'nav_guide']);

  const restrictedCatalog = buildQuickJumpCatalog({
    visibleSections: ['overview', 'showcase'],
    visibleMediaStudioTabs: [],
    visibleDashboardTabs: [],
  });
  const resolved = resolveRecentQuickJumpItems(restrictedCatalog, ids);
  assert.deepEqual(
    resolved.map((i) => i.id),
    ['nav_showcase']
  );
});
