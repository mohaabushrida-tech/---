/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: SemesterComparisonRow، CommitteeContributionRow، SemesterDelta، buildSemesterComparison، computeSemesterDelta
 */
import type { ArchiveEntry } from '../management/archiveFilter';

export interface SemesterComparisonRow {
  key: string;
  year: string;
  semester: string;
  label: string;
  events: number;
  initiatives: number;
  resources: number;
  reports: number;
  media: number;
  total: number;
}

export interface CommitteeContributionRow {
  committeeId: string;
  committeeName: string;
  events: number;
  initiatives: number;
  resources: number;
  reports: number;
  media: number;
  total: number;
}

export interface SemesterDelta {
  currentLabel: string;
  previousLabel: string;
  totalDelta: number;
  percentChange: number | null;
  eventsDelta: number;
  initiativesDelta: number;
  resourcesDelta: number;
  reportsDelta: number;
  mediaDelta: number;
}

function getSemesterSortRank(semester: string): number {
  const s = semester.trim();
  if (s === 'خريف') return 30;
  if (s === 'صيف') return 20;
  if (s === 'ربيع') return 10;
  const num = Number(s);
  if (Number.isFinite(num) && num > 0) return num;
  return 0;
}

/**
 * Aggregates real archive catalog entries by academic year and semester.
 * Returns newest semesters first with zero synthetic or hardcoded rows.
 */
export function buildSemesterComparison(entries: ArchiveEntry[]): SemesterComparisonRow[] {
  const map = new Map<string, SemesterComparisonRow>();

  for (const entry of entries) {
    const year = (entry.year || 'غير محدد').trim() || 'غير محدد';
    const semester = (entry.semester || 'عام').trim() || 'عام';
    const key = `${year}::${semester}`;

    let row = map.get(key);
    if (!row) {
      const label =
        year === 'غير محدد' ? semester : `${semester} ${year}`;
      row = {
        key,
        year,
        semester,
        label,
        events: 0,
        initiatives: 0,
        resources: 0,
        reports: 0,
        media: 0,
        total: 0,
      };
      map.set(key, row);
    }

    if (entry.category === 'events') row.events += 1;
    else if (entry.category === 'initiatives') row.initiatives += 1;
    else if (entry.category === 'resources') row.resources += 1;
    else if (entry.category === 'reports') row.reports += 1;
    else if (entry.category === 'media') row.media += 1;
    row.total += 1;
  }

  return Array.from(map.values()).sort((a, b) => {
    const yearA = /^\d{4}$/.test(a.year) ? Number(a.year) : 0;
    const yearB = /^\d{4}$/.test(b.year) ? Number(b.year) : 0;
    if (yearB !== yearA) return yearB - yearA;
    const rankDiff = getSemesterSortRank(b.semester) - getSemesterSortRank(a.semester);
    if (rankDiff !== 0) return rankDiff;
    return b.semester.localeCompare(a.semester, 'ar');
  });
}

/**
 * Computes real period-over-period delta between the two most recent semesters.
 * Returns null if fewer than two semester rows exist.
 */
export function computeSemesterDelta(
  rows: SemesterComparisonRow[]
): SemesterDelta | null {
  if (rows.length < 2) return null;
  const current = rows[0];
  const previous = rows[1];
  const totalDelta = current.total - previous.total;
  const percentChange =
    previous.total > 0 ? Math.round((totalDelta / previous.total) * 100) : null;

  return {
    currentLabel: current.label,
    previousLabel: previous.label,
    totalDelta,
    percentChange,
    eventsDelta: current.events - previous.events,
    initiativesDelta: current.initiatives - previous.initiatives,
    resourcesDelta: current.resources - previous.resources,
    reportsDelta: current.reports - previous.reports,
    mediaDelta: current.media - previous.media,
  };
}

/**
 * Aggregates real archive entries by committee for formal deanery reporting.
 */
export function buildCommitteeBreakdown(entries: ArchiveEntry[]): CommitteeContributionRow[] {
  const map = new Map<string, CommitteeContributionRow>();

  for (const entry of entries) {
    const committeeId = (entry.committeeId || 'general').trim() || 'general';
    const committeeName = (entry.committeeName || 'عام / مشترك').trim() || 'عام / مشترك';
    let row = map.get(committeeId);
    if (!row) {
      row = {
        committeeId,
        committeeName,
        events: 0,
        initiatives: 0,
        resources: 0,
        reports: 0,
        media: 0,
        total: 0,
      };
      map.set(committeeId, row);
    }

    if (entry.category === 'events') row.events += 1;
    else if (entry.category === 'initiatives') row.initiatives += 1;
    else if (entry.category === 'resources') row.resources += 1;
    else if (entry.category === 'reports') row.reports += 1;
    else if (entry.category === 'media') row.media += 1;
    row.total += 1;
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    return a.committeeName.localeCompare(b.committeeName, 'ar');
  });
}

const ARCHIVE_CATEGORY_AR: Record<ArchiveEntry['category'], string> = {
  events: 'فعالية',
  initiatives: 'مبادرة',
  resources: 'مصدر علمي',
  reports: 'تقرير / بيان',
  media: 'تغطية مصوّرة',
};

export function getArchiveCategoryLabelAr(category: ArchiveEntry['category']): string {
  return ARCHIVE_CATEGORY_AR[category] ?? 'سجل';
}

/**
 * Escapes a single CSV cell safely and neutralizes spreadsheet formula injection.
 */
export function sanitizeCsvCell(value: unknown): string {
  let raw = value == null ? '' : String(value);
  raw = raw.replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(raw)) {
    raw = `'${raw}`;
  }
  const escaped = raw.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildSemesterHarvestCsv(params: {
  unionName: string;
  institutionLabel: string;
  activeTermLabel: string;
  generatedAtIso?: string;
  semesterRows: SemesterComparisonRow[];
  committeeRows: CommitteeContributionRow[];
  entries: ArchiveEntry[];
}): string {
  const generatedDate = (params.generatedAtIso || new Date().toISOString()).slice(0, 10);
  const lines: string[] = [];

  const pushRow = (cols: unknown[]) => {
    lines.push(cols.map(sanitizeCsvCell).join(','));
  };

  // Report Header
  pushRow(['تقرير حصاد الفصل الدراسي للعمادة']);
  pushRow(['الجهة', params.unionName]);
  pushRow(['المؤسسة', params.institutionLabel]);
  pushRow(['الفصل / العام الدراسي', params.activeTermLabel]);
  pushRow(['تاريخ التصدير', generatedDate]);
  pushRow(['إجمالي السجلات المصدّرة', params.entries.length]);
  lines.push('');

  // Semester comparison summary
  pushRow(['ملخص مقارنة الفصول الدراسية']);
  pushRow([
    'الفصل الدراسي',
    'السنة',
    'الفعاليات',
    'المبادرات',
    'المصادر العلمية',
    'التقارير والبيانات',
    'التغطيات المصوّرة',
    'الإجمالي',
  ]);
  for (const r of params.semesterRows) {
    pushRow([
      r.semester,
      r.year,
      r.events,
      r.initiatives,
      r.resources,
      r.reports,
      r.media,
      r.total,
    ]);
  }
  lines.push('');

  // Committee contribution summary
  pushRow(['ملخص المنجزات حسب اللجان']);
  pushRow([
    'اللجنة',
    'الفعاليات',
    'المبادرات',
    'المصادر العلمية',
    'التقارير والبيانات',
    'التغطيات المصوّرة',
    'الإجمالي',
  ]);
  for (const c of params.committeeRows) {
    pushRow([
      c.committeeName,
      c.events,
      c.initiatives,
      c.resources,
      c.reports,
      c.media,
      c.total,
    ]);
  }
  lines.push('');

  // Detailed filtered records
  pushRow(['تفاصيل السجلات الموثّقة']);
  pushRow(['الفئة', 'العنوان', 'اللجنة', 'السنة', 'الفصل', 'التاريخ', 'الوصف المختصر', 'الرابط']);
  for (const e of params.entries) {
    pushRow([
      getArchiveCategoryLabelAr(e.category),
      e.title,
      e.committeeName,
      e.year,
      e.semester,
      (e.dateIso || '').slice(0, 10),
      e.description || e.subtitle || '',
      e.externalUrl || '',
    ]);
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildHarvestCsvFilename(isoDate = new Date().toISOString()): string {
  const safeDate = isoDate.slice(0, 10).replace(/[^0-9-]/g, '') || 'report';
  return `itsu-semester-harvest-${safeDate}.csv`;
}
