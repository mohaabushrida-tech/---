import type { AcademicEvent, CouncilTask, Initiative } from '../types/itsu';

export type UnifiedCalendarItemKind = 'event' | 'initiative' | 'task';

export interface UnifiedCalendarItem {
  id: string;
  kind: UnifiedCalendarItemKind;
  title: string;
  dateLabel: string;
  dateKey: string | null; // YYYY-MM-DD when parseable
  committeeName: string;
  statusLabel: string;
}

export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export const ARABIC_WEEKDAYS_SAT_FIRST = [
  'السبت',
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
];

export const ARABIC_MONTH_NAMES = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Extracts YYYY-MM-DD from ISO timestamps, YYYY-MM-DD, or YYYY/MM/DD date labels safely.
 * Returns null for free-text Arabic labels so they still show cleanly under "مواعيد أخرى".
 */
export function parseFlexibleActivityDate(raw?: string): string | null {
  if (!raw) return null;
  const normalized = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const ymdMatch = normalized.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    if (year >= 2020 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return toDateKey(year, month - 1, day);
    }
  }
  const dmyMatch = normalized.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (year >= 2020 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return toDateKey(year, month - 1, day);
    }
  }
  return null;
}

/**
 * Builds a 7-column Saturday-first calendar grid for the given year & 0-based monthIndex.
 */
export function buildMonthCalendarGrid(
  year: number,
  monthIndex: number,
  today: Date = new Date()
): CalendarDayCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  // JS getDay(): 0=Sun..6=Sat -> map to Saturday-first: Sat=0, Sun=1, ..., Fri=6
  const startOffset = (firstDay.getDay() + 1) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const cells: CalendarDayCell[] = [];
  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const day = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, day);
    const key = toDateKey(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate());
    cells.push({ dateKey: key, dayNumber: day, inCurrentMonth: false, isToday: key === todayKey });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = toDateKey(year, monthIndex, day);
    cells.push({ dateKey: key, dayNumber: day, inCurrentMonth: true, isToday: key === todayKey });
  }

  const remainder = cells.length % 7;
  if (remainder > 0) {
    const fillCount = 7 - remainder;
    for (let day = 1; day <= fillCount; day += 1) {
      const nextDate = new Date(year, monthIndex + 1, day);
      const key = toDateKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
      cells.push({ dateKey: key, dayNumber: day, inCurrentMonth: false, isToday: key === todayKey });
    }
  }

  return cells;
}

const EVENT_STATUS_LABELS: Record<AcademicEvent['status'], string> = {
  upcoming: 'قادمة',
  ongoing: 'جارية',
  completed: 'مكتملة',
};

const INITIATIVE_STATUS_LABELS: Record<Initiative['status'], string> = {
  open: 'التسجيل مفتوح',
  registration_closed: 'قيد التنفيذ',
  ended: 'مكتملة',
};

const TASK_STATUS_LABELS: Record<CouncilTask['status'], string> = {
  pending: 'قيد الإعداد',
  in_progress: 'قيد التنفيذ',
  submitted_review: 'بانتظار الاعتماد',
  completed: 'مكتملة',
  cancelled: 'ملغاة',
};

export function buildUnifiedCalendarItems(params: {
  events: AcademicEvent[];
  initiatives: Initiative[];
  tasks?: CouncilTask[];
  includeTasks?: boolean;
}): UnifiedCalendarItem[] {
  const items: UnifiedCalendarItem[] = [];

  for (const ev of params.events) {
    items.push({
      id: ev.id,
      kind: 'event',
      title: ev.title,
      dateLabel: ev.dateLabel,
      dateKey: parseFlexibleActivityDate(ev.dateLabel),
      committeeName: ev.committeeName,
      statusLabel: EVENT_STATUS_LABELS[ev.status],
    });
  }

  for (const ini of params.initiatives) {
    items.push({
      id: ini.id,
      kind: 'initiative',
      title: ini.title,
      dateLabel: ini.dateLabel,
      dateKey: parseFlexibleActivityDate(ini.dateLabel),
      committeeName: ini.committeeName,
      statusLabel: INITIATIVE_STATUS_LABELS[ini.status],
    });
  }

  if (params.includeTasks && Array.isArray(params.tasks)) {
    for (const task of params.tasks) {
      if (task.status === 'cancelled') continue;
      items.push({
        id: task.id,
        kind: 'task',
        title: task.title,
        dateLabel: task.dueDate,
        dateKey: parseFlexibleActivityDate(task.dueDate),
        committeeName: task.committeeName,
        statusLabel: TASK_STATUS_LABELS[task.status],
      });
    }
  }

  return items.sort((a, b) => {
    if (a.dateKey && b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    if (a.dateKey) return -1;
    if (b.dateKey) return 1;
    return a.title.localeCompare(b.title, 'ar');
  });
}
