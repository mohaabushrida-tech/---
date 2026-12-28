/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: UnifiedCalendarItemKind، UnifiedCalendarItem، CalendarDayCell، CalendarCommitteeOption، CalendarAgendaGroup
 */
import type { AcademicEvent, CouncilTask, Initiative } from '../../types/itsu';
import { escapeIcsText } from './eventEnhancements';

export type UnifiedCalendarItemKind = 'event' | 'initiative' | 'task';

export interface UnifiedCalendarItem {
  id: string;
  kind: UnifiedCalendarItemKind;
  title: string;
  dateLabel: string;
  dateKey: string | null; // YYYY-MM-DD when parseable
  committeeId?: string;
  committeeName: string;
  statusLabel: string;
  location?: string;
  description?: string;
}

export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export interface CalendarCommitteeOption {
  id: string;
  name: string;
}

export interface CalendarAgendaGroup {
  dateKey: string;
  items: UnifiedCalendarItem[];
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

export const ARABIC_WEEKDAYS_SUNDAY_FIRST = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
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
      committeeId: ev.committeeId,
      committeeName: ev.committeeName,
      statusLabel: EVENT_STATUS_LABELS[ev.status],
      location: ev.location,
      description: ev.description,
    });
  }

  for (const ini of params.initiatives) {
    items.push({
      id: ini.id,
      kind: 'initiative',
      title: ini.title,
      dateLabel: ini.dateLabel,
      dateKey: parseFlexibleActivityDate(ini.dateLabel),
      committeeId: ini.committeeId,
      committeeName: ini.committeeName,
      statusLabel: INITIATIVE_STATUS_LABELS[ini.status],
      location: ini.location,
      description: ini.description,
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
        committeeId: task.committeeId,
        committeeName: task.committeeName,
        statusLabel: TASK_STATUS_LABELS[task.status],
        description: task.description,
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

export function extractCalendarCommittees(
  items: UnifiedCalendarItem[]
): CalendarCommitteeOption[] {
  const byId = new Map<string, string>();
  for (const item of items) {
    const key = item.committeeId?.trim() || item.committeeName.trim();
    const label = item.committeeName.trim();
    if (!key || !label) continue;
    if (!byId.has(key)) {
      byId.set(key, label);
    }
  }
  return Array.from(byId.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
}

export function groupCalendarItemsByDate(
  items: UnifiedCalendarItem[]
): CalendarAgendaGroup[] {
  const map = new Map<string, UnifiedCalendarItem[]>();
  for (const item of items) {
    if (!item.dateKey) continue;
    const list = map.get(item.dateKey) ?? [];
    list.push(item);
    map.set(item.dateKey, list);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, groupItems]) => ({
      dateKey,
      items: groupItems,
    }));
}

export function formatArabicDayHeading(dateKey: string, todayKey?: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return dateKey;
  }
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  const weekday = ARABIC_WEEKDAYS_SUNDAY_FIRST[dt.getDay()] ?? '';
  const monthName = ARABIC_MONTH_NAMES[m - 1] ?? '';
  const base = `${weekday}، ${d} ${monthName} ${y}`;
  return todayKey && dateKey === todayKey ? `اليوم · ${base}` : base;
}

function formatIcsDateCompact(dateKey: string): string {
  return dateKey.replace(/-/g, '');
}

function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function extractTimePair(raw?: string): { hour: number; minute: number } | null {
  if (!raw) return null;
  const normalized = raw.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const match = normalized.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function formatIcsDateTimeLocal(dateKey: string, hour: number, minute: number): string {
  return `${formatIcsDateCompact(dateKey)}T${String(hour).padStart(2, '0')}${String(
    minute
  ).padStart(2, '0')}00`;
}

function formatIcsUtcStamp(date: Date): string {
  return `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(
    date.getUTCDate()
  ).padStart(2, '0')}T${String(date.getUTCHours()).padStart(2, '0')}${String(
    date.getUTCMinutes()
  ).padStart(2, '0')}${String(date.getUTCSeconds()).padStart(2, '0')}Z`;
}

const CALENDAR_KIND_LABEL_ICS: Record<UnifiedCalendarItemKind, string> = {
  event: 'فعالية',
  initiative: 'مبادرة / دورة',
  task: 'مهمة مجلس',
};

export function buildCalendarIcsContent(
  items: UnifiedCalendarItem[],
  calendarTitle = 'تقويم اتحاد طلبة كلية تقنية المعلومات (ITSU)',
  now: Date = new Date()
): string | null {
  const datedItems = items.filter((item): item is UnifiedCalendarItem & { dateKey: string } =>
    Boolean(item.dateKey)
  );
  if (datedItems.length === 0) return null;

  const dtStamp = formatIcsUtcStamp(now);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ITSU//Unified Calendar//AR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarTitle)}`,
  ];

  for (const item of datedItems) {
    const startTime = extractTimePair(item.dateLabel);
    const safeId = `${item.kind}-${item.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'item'}@itsu.portal`;
    const descParts = [
      `النوع: ${CALENDAR_KIND_LABEL_ICS[item.kind]}`,
      item.committeeName ? `اللجنة: ${item.committeeName}` : '',
      item.statusLabel ? `الحالة: ${item.statusLabel}` : '',
      item.description?.trim() ?? '',
    ].filter(Boolean);

    lines.push('BEGIN:VEVENT', `UID:${safeId}`, `DTSTAMP:${dtStamp}`);
    if (startTime) {
      lines.push(`DTSTART:${formatIcsDateTimeLocal(item.dateKey, startTime.hour, startTime.minute)}`);
      const endHour = startTime.hour + 2;
      if (endHour < 24) {
        lines.push(`DTEND:${formatIcsDateTimeLocal(item.dateKey, endHour, startTime.minute)}`);
      } else {
        lines.push(
          `DTEND:${addDaysToDateKey(item.dateKey, 1)}T${String(endHour - 24).padStart(
            2,
            '0'
          )}${String(startTime.minute).padStart(2, '0')}00`
        );
      }
    } else {
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDateCompact(item.dateKey)}`);
      lines.push(`DTEND;VALUE=DATE:${addDaysToDateKey(item.dateKey, 1)}`);
    }

    lines.push(`SUMMARY:${escapeIcsText(item.title.trim())}`);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
    if (item.location?.trim()) {
      lines.push(`LOCATION:${escapeIcsText(item.location.trim())}`);
    }
    lines.push('STATUS:CONFIRMED', 'END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function downloadCalendarIcs(
  items: UnifiedCalendarItem[],
  filenameBase: string,
  calendarTitle?: string
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const content = buildCalendarIcsContent(items, calendarTitle);
  if (!content) return false;

  const safeBase = filenameBase.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 56) || 'itsu-calendar';
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBase}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
