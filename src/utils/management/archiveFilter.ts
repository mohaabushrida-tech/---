/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: ArchiveCategoryFilter، ArchiveEntry، ArchiveFilterCriteria، extractYearFromDate، inferSemesterBucket
 */
import type {
  AcademicEvent,
  CommitteeResourceItem,
  Initiative,
  MediaPhoto,
  NewsPost,
} from '../../types/itsu';

export type ArchiveCategoryFilter =
  | 'all'
  | 'events'
  | 'initiatives'
  | 'media'
  | 'resources'
  | 'reports';

export interface ArchiveEntry {
  id: string;
  category: Exclude<ArchiveCategoryFilter, 'all'>;
  title: string;
  subtitle: string;
  description: string;
  committeeId: string;
  committeeName: string;
  dateIso: string;
  year: string;
  semester: string;
  imageUrl?: string;
  externalUrl?: string;
  badgeLabel: string;
}

export interface ArchiveFilterCriteria {
  category: ArchiveCategoryFilter;
  year: string;
  semester: string;
  committeeId: string;
  search: string;
}

export function extractYearFromDate(value?: string): string {
  if (!value) return '';
  const match = value.match(/(20\d{2})/);
  return match ? match[1] : '';
}

export function inferSemesterBucket(dateIso?: string, explicitSemester?: string): string {
  if (explicitSemester && explicitSemester.trim()) {
    return explicitSemester.trim();
  }
  if (!dateIso) return 'عام';
  const monthMatch = dateIso.match(/^20\d{2}-(\d{2})/);
  if (!monthMatch) return 'عام';
  const month = Number(monthMatch[1]);
  if (month >= 9 || month <= 1) return 'خريف';
  if (month >= 2 && month <= 6) return 'ربيع';
  return 'صيف';
}

export function buildArchiveCatalog(input: {
  events: AcademicEvent[];
  initiatives: Initiative[];
  newsPosts: NewsPost[];
  mediaPhotos: MediaPhoto[];
  resources: CommitteeResourceItem[];
  activeTermLabel?: string;
}): ArchiveEntry[] {
  const defaultYear = extractYearFromDate(input.activeTermLabel) || String(new Date().getFullYear());
  const entries: ArchiveEntry[] = [];

  for (const ev of input.events) {
    const dateIso = ev.dateLabel || ev.createdAt || '';
    entries.push({
      id: `event:${ev.id}`,
      category: 'events',
      title: ev.title,
      subtitle: ev.location || 'كلية تقنية المعلومات',
      description: ev.description || '',
      committeeId: ev.committeeId || 'activities',
      committeeName: ev.committeeName || 'لجنة الأنشطة',
      dateIso,
      year: extractYearFromDate(dateIso) || defaultYear,
      semester: inferSemesterBucket(/^20\d{2}-\d{2}/.test(dateIso) ? dateIso : ev.createdAt),
      badgeLabel: ev.status === 'completed' ? 'فعالية مكتملة' : ev.category || 'فعالية',
    });
  }

  for (const ini of input.initiatives) {
    const dateIso = ini.dateLabel || ini.createdAt || '';
    entries.push({
      id: `initiative:${ini.id}`,
      category: 'initiatives',
      title: ini.title,
      subtitle: ini.category || 'مبادرة طلابية',
      description: ini.description || '',
      committeeId: ini.committeeId || 'academic',
      committeeName: ini.committeeName || 'اللجنة المنظمة',
      dateIso,
      year: extractYearFromDate(dateIso) || defaultYear,
      semester: inferSemesterBucket(/^20\d{2}-\d{2}/.test(dateIso) ? dateIso : ini.createdAt),
      badgeLabel: ini.status === 'ended' ? 'مبادرة مختتمة' : 'مبادرة طلابية',
    });
  }

  for (const post of input.newsPosts) {
    if (post.category !== 'تقرير إنجاز' && post.category !== 'بيان رسمي') continue;
    const dateIso = post.createdAt || '';
    entries.push({
      id: `report:${post.id}`,
      category: 'reports',
      title: post.title,
      subtitle: post.authorName || 'اتحاد الطلبة',
      description: post.summary || '',
      committeeId: post.committeeId || 'media',
      committeeName: post.committeeName || 'إعلام الاتحاد',
      dateIso,
      year: extractYearFromDate(dateIso) || defaultYear,
      semester: inferSemesterBucket(dateIso),
      imageUrl: post.imageDataUrl,
      badgeLabel: post.category,
    });
  }

  for (const photo of input.mediaPhotos) {
    const dateIso = photo.createdAt || '';
    entries.push({
      id: `media:${photo.id}`,
      category: 'media',
      title: photo.title,
      subtitle: photo.projectTag || 'تغطية إعلامية',
      description: photo.caption || '',
      committeeId: 'media',
      committeeName: 'لجنة الإعلام والهوية',
      dateIso,
      year: extractYearFromDate(dateIso) || defaultYear,
      semester: inferSemesterBucket(dateIso),
      imageUrl: photo.imageDataUrl,
      badgeLabel: 'تغطية مصوّرة',
    });
  }

  for (const res of input.resources) {
    const dateIso = res.createdAt || '';
    entries.push({
      id: `resource:${res.id}`,
      category: 'resources',
      title: res.title,
      subtitle: res.categoryTag || 'مرجع أكاديمي',
      description: res.notes || '',
      committeeId: res.committeeId || 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      dateIso,
      year: extractYearFromDate(dateIso) || defaultYear,
      semester: inferSemesterBucket(dateIso, res.semester),
      externalUrl: res.url,
      badgeLabel: 'مصدر علمي',
    });
  }

  return entries.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
}

export function getArchiveFacetOptions(entries: ArchiveEntry[]): {
  years: string[];
  semesters: string[];
} {
  const years = Array.from(new Set(entries.map((e) => e.year).filter(Boolean))).sort((a, b) =>
    b.localeCompare(a)
  );
  const semesters = Array.from(new Set(entries.map((e) => e.semester).filter(Boolean)));
  return { years, semesters };
}

export function filterArchiveCatalog(
  entries: ArchiveEntry[],
  criteria: ArchiveFilterCriteria
): ArchiveEntry[] {
  const q = criteria.search.trim().toLowerCase();
  return entries.filter((entry) => {
    if (criteria.category !== 'all' && entry.category !== criteria.category) return false;
    if (criteria.year !== 'all' && entry.year !== criteria.year) return false;
    if (criteria.semester !== 'all' && entry.semester !== criteria.semester) return false;
    if (criteria.committeeId !== 'all' && entry.committeeId !== criteria.committeeId) return false;
    if (q) {
      const hay = `${entry.title} ${entry.subtitle} ${entry.description} ${entry.committeeName} ${entry.badgeLabel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
