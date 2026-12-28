import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ArchiveEntry } from '../management/archiveFilter';
import {
  buildCommitteeBreakdown,
  buildHarvestCsvFilename,
  buildSemesterComparison,
  buildSemesterHarvestCsv,
  computeSemesterDelta,
  sanitizeCsvCell,
} from './semesterHarvest';

const SAMPLE_ENTRIES: ArchiveEntry[] = [
  {
    id: 'e1',
    category: 'events',
    title: 'ندوة الأمن السيبراني',
    subtitle: 'مدرج الكلية',
    description: 'ندوة توعوية للطلبة',
    committeeId: 'academic',
    committeeName: 'اللجنة العلمية',
    dateIso: '2026-10-12',
    year: '2026',
    semester: 'خريف',
    badgeLabel: 'فعالية مكتملة',
  },
  {
    id: 'e2',
    category: 'initiatives',
    title: 'مبادرة مهارات Git',
    subtitle: 'ورشة عملية',
    description: 'تدريب عملي',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    dateIso: '2026-11-01',
    year: '2026',
    semester: 'خريف',
    badgeLabel: 'مبادرة طلابية',
  },
  {
    id: 'e3',
    category: 'resources',
    title: 'ملخص هياكل البيانات',
    subtitle: 'علوم الحاسوب',
    description: 'ملخص مراجَع',
    committeeId: 'academic',
    committeeName: 'اللجنة العلمية',
    dateIso: '2026-11-10',
    year: '2026',
    semester: 'خريف',
    externalUrl: 'https://example.com/cs201.pdf',
    badgeLabel: 'مصدر علمي',
  },
  {
    id: 'e4',
    category: 'reports',
    title: 'تقرير إنجاز ربيع 2026',
    subtitle: 'الإعلام',
    description: '=SUM(A1:A2)',
    committeeId: 'media',
    committeeName: 'لجنة الإعلام',
    dateIso: '2026-04-20',
    year: '2026',
    semester: 'ربيع',
    badgeLabel: 'تقرير إنجاز',
  },
  {
    id: 'e5',
    category: 'media',
    title: 'صور الحفل',
    subtitle: 'تغطية',
    description: 'ألبوم صور',
    committeeId: 'media',
    committeeName: 'لجنة الإعلام',
    dateIso: '2026-04-22',
    year: '2026',
    semester: 'ربيع',
    badgeLabel: 'تغطية مصوّرة',
  },
];

describe('semesterHarvest', () => {
  it('returns empty rows and null delta when there are no real records', () => {
    const rows = buildSemesterComparison([]);
    assert.deepEqual(rows, []);
    assert.equal(computeSemesterDelta(rows), null);
    assert.deepEqual(buildCommitteeBreakdown([]), []);
  });

  it('aggregates real archive records by semester newest-first and calculates delta', () => {
    const rows = buildSemesterComparison(SAMPLE_ENTRIES);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].label, 'خريف 2026');
    assert.equal(rows[0].total, 3);
    assert.equal(rows[0].events, 1);
    assert.equal(rows[0].initiatives, 1);
    assert.equal(rows[0].resources, 1);

    assert.equal(rows[1].label, 'ربيع 2026');
    assert.equal(rows[1].total, 2);
    assert.equal(rows[1].reports, 1);
    assert.equal(rows[1].media, 1);

    const delta = computeSemesterDelta(rows);
    assert.ok(delta);
    assert.equal(delta.totalDelta, 1);
    assert.equal(delta.percentChange, 50);
    assert.equal(delta.eventsDelta, 1);
    assert.equal(delta.reportsDelta, -1);

    assert.equal(computeSemesterDelta([rows[0]]), null);
  });

  it('aggregates committee breakdown sorted by total descending', () => {
    const breakdown = buildCommitteeBreakdown(SAMPLE_ENTRIES);
    assert.equal(breakdown.length, 3);
    assert.equal(breakdown[0].total, 2);
    assert.equal(breakdown[1].total, 2);
    assert.equal(breakdown[2].committeeId, 'technical');
    assert.equal(breakdown[2].total, 1);
  });

  it('sanitizes CSV cells against formula injection and builds UTF-8 BOM CSV output', () => {
    assert.equal(sanitizeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
    assert.equal(sanitizeCsvCell('عادي "نص"'), '"عادي ""نص"""');
    assert.equal(sanitizeCsvCell('+123'), '"\'+123"');
    assert.equal(sanitizeCsvCell('-5'), '"\'-5"');

    const semesterRows = buildSemesterComparison(SAMPLE_ENTRIES);
    const committeeRows = buildCommitteeBreakdown(SAMPLE_ENTRIES);
    const csv = buildSemesterHarvestCsv({
      unionName: 'اتحاد طلبة كلية تقنية المعلومات',
      institutionLabel: 'جامعة سبها',
      activeTermLabel: '2026 / 2027',
      generatedAtIso: '2026-12-27T10:00:00.000Z',
      semesterRows,
      committeeRows,
      entries: SAMPLE_ENTRIES,
    });

    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('"ملخص مقارنة الفصول الدراسية"'));
    assert.ok(csv.includes('"ملخص المنجزات حسب اللجان"'));
    assert.ok(csv.includes('"تفاصيل السجلات الموثّقة"'));
    assert.ok(csv.includes('"\'=SUM(A1:A2)"'));
    assert.equal(buildHarvestCsvFilename('2026-12-27T10:00:00.000Z'), 'itsu-semester-harvest-2026-12-27.csv');
  });
});
