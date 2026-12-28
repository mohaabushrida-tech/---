/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: InboxToneFilter، STUDIO_SECTION_BY_TARGET، resolveStudioIdForCommittee، sortInboxItemsByPriority، computeInboxToneCounts
 */
import type { NavSection, StudioId } from '../../types/itsu';
import type { AdminInboxItem } from '../communications/notificationEvents';
import type { CommitteePerformanceRow } from './metrics';

export type InboxToneFilter = 'all' | 'danger' | 'warning' | 'info';

const TONE_PRIORITY: Record<AdminInboxItem['tone'], number> = {
  danger: 0,
  warning: 1,
  info: 2,
  positive: 3,
};

export const STUDIO_SECTION_BY_TARGET: Record<StudioId, NavSection> = {
  media: 'media_studio',
  technical: 'studio_tech',
  academic: 'studio_academic',
  activities: 'studio_activities',
  pr: 'studio_pr',
  presidency: 'tasks',
};

export function resolveStudioIdForCommittee(committeeId?: string | null): StudioId | null {
  if (!committeeId) return null;
  const clean = committeeId.trim().toLowerCase();
  if (
    clean === 'media' ||
    clean === 'technical' ||
    clean === 'academic' ||
    clean === 'activities' ||
    clean === 'pr' ||
    clean === 'presidency'
  ) {
    return clean;
  }
  return null;
}

export function sortInboxItemsByPriority(items: readonly AdminInboxItem[]): AdminInboxItem[] {
  return [...items].sort((a, b) => {
    const rankDiff = (TONE_PRIORITY[a.tone] ?? 9) - (TONE_PRIORITY[b.tone] ?? 9);
    if (rankDiff !== 0) return rankDiff;
    return (b.latestAt || '').localeCompare(a.latestAt || '');
  });
}

export function computeInboxToneCounts(items: readonly AdminInboxItem[]): Record<InboxToneFilter, number> {
  let danger = 0;
  let warning = 0;
  let info = 0;
  for (const item of items) {
    if (item.tone === 'danger') danger += 1;
    else if (item.tone === 'warning') warning += 1;
    else info += 1;
  }
  return {
    all: items.length,
    danger,
    warning,
    info,
  };
}

export function filterInboxItemsByTone(
  items: readonly AdminInboxItem[],
  filter: InboxToneFilter
): AdminInboxItem[] {
  const sorted = sortInboxItemsByPriority(items);
  if (filter === 'all') return sorted;
  if (filter === 'info') {
    return sorted.filter((item) => item.tone === 'info' || item.tone === 'positive');
  }
  return sorted.filter((item) => item.tone === filter);
}

export function getTopPriorityInboxItem(items: readonly AdminInboxItem[]): AdminInboxItem | null {
  const sorted = sortInboxItemsByPriority(items);
  const top = sorted[0];
  if (!top) return null;
  return top.tone === 'danger' || top.tone === 'warning' ? top : null;
}

function escapeCsvCell(value: string | number): string {
  let raw = String(value ?? '');
  // Guard against spreadsheet formula injection on string cells
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(raw)) {
    raw = `'${raw}`;
  }
  const escaped = raw.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCommitteeMetricsCsv(
  rows: readonly CommitteePerformanceRow[],
  activeTermLabel: string
): string {
  const header = [
    'الفصل الدراسي',
    'اللجنة الفعّالة',
    'الهدف المخطط',
    'مهام مكتملة',
    'قيد التنفيذ',
    'قيد الإعداد / متأخرة',
    'الفعاليات',
    'نسبة الإنجاز (%)',
  ]
    .map(escapeCsvCell)
    .join(',');

  const body = rows.map((row) =>
    [
      activeTermLabel,
      row.committeeName,
      row.plannedGoal,
      row.completedTasks,
      row.inProgressTasks,
      row.pendingTasks,
      row.eventsCount,
      row.completionRate,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  // Prefix UTF-8 BOM so Microsoft Excel renders Arabic text accurately
  return `\uFEFF${[header, ...body].join('\r\n')}`;
}

export function downloadCommitteeMetricsCsv(
  rows: readonly CommitteePerformanceRow[],
  activeTermLabel: string
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const csv = buildCommitteeMetricsCsv(rows, activeTermLabel);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeTerm = activeTermLabel
      .trim()
      .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '-')
      .slice(0, 32);
    a.href = url;
    a.download = `itsu-committees-${safeTerm || 'report'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
