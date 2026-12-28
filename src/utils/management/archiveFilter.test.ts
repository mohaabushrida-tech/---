import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildArchiveCatalog,
  extractYearFromDate,
  filterArchiveCatalog,
  getArchiveFacetOptions,
  inferSemesterBucket,
} from './archiveFilter';

describe('archiveFilter', () => {
  it('extracts 4-digit year and infers semester buckets accurately', () => {
    assert.equal(extractYearFromDate('2026-10-15'), '2026');
    assert.equal(extractYearFromDate('2025 / 2026'), '2025');
    assert.equal(extractYearFromDate('بدون تاريخ'), '');

    assert.equal(inferSemesterBucket('2026-10-01'), 'خريف');
    assert.equal(inferSemesterBucket('2026-03-14'), 'ربيع');
    assert.equal(inferSemesterBucket('2026-07-20'), 'صيف');
    assert.equal(inferSemesterBucket('2026-03-14', 'الفصل الرابع'), 'الفصل الرابع');
  });

  it('builds and filters archive entries across category, year, semester, committee, and search', () => {
    const entries = buildArchiveCatalog({
      activeTermLabel: '2026 / 2027',
      events: [
        {
          id: 'ev1',
          title: 'هاكاثون سبها للبرمجة',
          category: 'مسابقة برمجية',
          dateLabel: '2026-04-10',
          location: 'مدرج الكلية',
          description: 'تحدي برمجي للطلبة',
          committeeId: 'technical',
          committeeName: 'اللجنة التقنية',
          status: 'completed',
          capacity: 60,
          attendeesCount: 40,
          authorUid: 'u1',
          createdAt: '2026-04-10T10:00:00Z',
          updatedAt: '2026-04-10T10:00:00Z',
        },
      ],
      initiatives: [],
      newsPosts: [
        {
          id: 'n1',
          title: 'تقرير إنجاز المعسكر الصيفي',
          category: 'تقرير إنجاز',
          summary: 'ملخص الأنشطة',
          body: 'تفاصيل',
          committeeId: 'media',
          committeeName: 'اللجنة الإعلامية',
          authorName: 'الإعلام',
          authorUid: 'u1',
          authorRoleLabel: 'اللجنة الإعلامية',
          isPinned: false,
          createdAt: '2025-11-01T10:00:00Z',
          updatedAt: '2025-11-01T10:00:00Z',
        },
        {
          id: 'n2',
          title: 'خبر عادي لا يدخل التقارير',
          category: 'خبر طلابي',
          summary: 'ملخص',
          body: 'تفاصيل',
          committeeId: 'media',
          committeeName: 'اللجنة الإعلامية',
          authorName: 'الإعلام',
          authorUid: 'u1',
          authorRoleLabel: 'اللجنة الإعلامية',
          isPinned: false,
          createdAt: '2026-05-01T10:00:00Z',
          updatedAt: '2026-05-01T10:00:00Z',
        },
      ],
      mediaPhotos: [
        {
          id: 'p1',
          title: 'صور حفل الافتتاح',
          caption: 'تغطية مباشرة',
          projectTag: 'حفل 2026',
          imageDataUrl: 'data:image/png;base64,abc',
          uploaderName: 'عدسة الاتحاد',
          uploadedByUid: 'u1',
          isFeaturedPublic: true,
          createdAt: '2026-04-12T10:00:00Z',
        },
      ],
      resources: [],
    });

    assert.equal(entries.length, 3);
    const facets = getArchiveFacetOptions(entries);
    assert.deepEqual(facets.years, ['2026', '2025']);

    const tech2026 = filterArchiveCatalog(entries, {
      category: 'events',
      year: '2026',
      semester: 'all',
      committeeId: 'technical',
      search: 'هاكاثون',
    });
    assert.equal(tech2026.length, 1);
    assert.equal(tech2026[0].id, 'event:ev1');

    const mediaOnly = filterArchiveCatalog(entries, {
      category: 'media',
      year: 'all',
      semester: 'all',
      committeeId: 'all',
      search: '',
    });
    assert.equal(mediaOnly.length, 1);
  });
});
