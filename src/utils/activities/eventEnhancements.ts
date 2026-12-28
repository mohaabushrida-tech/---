/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: WaitlistEntryItem، EventRatingSummary، FeedbackModerationCandidate، isEventFull، canJoinEventWaitlist
 */
import type {
  AcademicEvent,
  EventGuestPass,
  EventPublicFeedbackHighlight,
  EventRsvp,
} from '../../types/itsu';
import { parseFlexibleActivityDate } from './portalCalendar';

export type WaitlistEntryItem =
  | {
      kind: 'rsvp';
      id: string;
      name: string;
      createdAt: string;
      position: number;
      rsvp: EventRsvp;
    }
  | {
      kind: 'guest_pass';
      id: string;
      name: string;
      studentId: string;
      department: string;
      passCode: string;
      createdAt: string;
      position: number;
      pass: EventGuestPass;
    };

export interface EventRatingSummary {
  average: number;
  count: number;
  highlights: EventPublicFeedbackHighlight[];
}

export interface FeedbackModerationCandidate {
  id: string;
  rating: number;
  sanitizedComment: string;
  studentName: string;
  createdAt: string;
  isPublished: boolean;
}

export function isEventFull(event: Pick<AcademicEvent, 'capacity' | 'attendeesCount'>): boolean {
  return event.capacity > 0 && event.attendeesCount >= event.capacity;
}

export function canJoinEventWaitlist(
  event: Pick<AcademicEvent, 'status' | 'capacity' | 'attendeesCount'>
): boolean {
  return event.status !== 'completed' && isEventFull(event);
}

export function isWaitlistedRsvp(rsvp: Pick<EventRsvp, 'rsvpStatus'>): boolean {
  return rsvp.rsvpStatus === 'waitlisted';
}

export function isWaitlistedGuestPass(pass: Pick<EventGuestPass, 'status'>): boolean {
  return pass.status === 'waitlisted';
}

type WaitlistEntryDraft =
  | {
      kind: 'rsvp';
      id: string;
      name: string;
      createdAt: string;
      rsvp: EventRsvp;
    }
  | {
      kind: 'guest_pass';
      id: string;
      name: string;
      studentId: string;
      department: string;
      passCode: string;
      createdAt: string;
      pass: EventGuestPass;
    };

export function computeUnifiedWaitlistQueue(params: {
  rsvps: EventRsvp[];
  guestPasses: EventGuestPass[];
}): WaitlistEntryItem[] {
  const combined: WaitlistEntryDraft[] = [];

  for (const rsvp of params.rsvps) {
    if (!isWaitlistedRsvp(rsvp)) continue;
    combined.push({
      kind: 'rsvp',
      id: rsvp.uid,
      name: rsvp.studentName,
      createdAt: rsvp.createdAt || '',
      rsvp,
    });
  }

  for (const pass of params.guestPasses) {
    if (!isWaitlistedGuestPass(pass)) continue;
    combined.push({
      kind: 'guest_pass',
      id: pass.id,
      name: pass.studentName,
      studentId: pass.studentId,
      department: pass.department,
      passCode: pass.passCode,
      createdAt: pass.createdAt || '',
      pass,
    });
  }

  combined.sort((a, b) => {
    const timeDiff = (a.createdAt || '').localeCompare(b.createdAt || '');
    if (timeDiff !== 0) return timeDiff;
    return a.id.localeCompare(b.id);
  });

  return combined.map((entry, idx) => ({
    ...entry,
    position: idx + 1,
  }));
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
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

export function buildEventIcsContent(
  event: Pick<
    AcademicEvent,
    'id' | 'title' | 'description' | 'dateLabel' | 'location' | 'committeeName' | 'status'
  >,
  now: Date = new Date()
): string | null {
  const dateKey = parseFlexibleActivityDate(event.dateLabel);
  if (!dateKey) return null;

  const startTime = extractTimePair(event.dateLabel);
  const dtStamp = formatIcsUtcStamp(now);
  const summary = escapeIcsText(event.title.trim());
  const descParts = [event.description.trim()];
  if (event.committeeName?.trim()) {
    descParts.push(`اللجنة المنظمة: ${event.committeeName.trim()}`);
  }
  const description = escapeIcsText(descParts.filter(Boolean).join('\n'));
  const location = escapeIcsText(event.location.trim());
  const safeUid = `${event.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'event'}@itsu.portal`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ITSU//Student Union Portal//AR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${safeUid}`,
    `DTSTAMP:${dtStamp}`,
  ];

  if (startTime) {
    lines.push(`DTSTART:${formatIcsDateTimeLocal(dateKey, startTime.hour, startTime.minute)}`);
    const endHour = startTime.hour + 2;
    if (endHour < 24) {
      lines.push(`DTEND:${formatIcsDateTimeLocal(dateKey, endHour, startTime.minute)}`);
    } else {
      lines.push(`DTEND:${addDaysToDateKey(dateKey, 1)}T${String(endHour - 24).padStart(2, '0')}${String(startTime.minute).padStart(2, '0')}00`);
    }
  } else {
    lines.push(`DTSTART;VALUE=DATE:${formatIcsDateCompact(dateKey)}`);
    lines.push(`DTEND;VALUE=DATE:${addDaysToDateKey(dateKey, 1)}`);
  }

  lines.push(
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  );

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadEventIcs(
  event: Pick<
    AcademicEvent,
    'id' | 'title' | 'description' | 'dateLabel' | 'location' | 'committeeName' | 'status'
  >
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const content = buildEventIcsContent(event);
  if (!content) return false;

  const safeId = event.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'event';
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `itsu-${safeId}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Strips emails, phone-like digit sequences, URLs, and extra whitespace before publishing a review quote.
 */
export function sanitizePublicFeedbackComment(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[تم إخفاء البريد]')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/(?:\+?\d[\d\s\-]{6,}\d)/g, '[تم إخفاء الرقم]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
}

export function computeEventRatingSummary(event: Pick<
  AcademicEvent,
  'ratingSum' | 'ratingCount' | 'publicFeedbackHighlights'
>): EventRatingSummary {
  const count = Math.max(0, Math.floor(event.ratingCount ?? 0));
  const sum = Math.max(0, event.ratingSum ?? 0);
  const average = count > 0 ? Math.min(5, Math.round((sum / count) * 10) / 10) : 0;
  const highlights = Array.isArray(event.publicFeedbackHighlights)
    ? event.publicFeedbackHighlights
        .filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.rating === 'number' &&
            typeof item.comment === 'string' &&
            item.comment.trim().length >= 3
        )
        .slice(0, 3)
    : [];

  return { average, count, highlights };
}

export function buildFeedbackModerationCandidates(params: {
  rsvps: EventRsvp[];
  publishedHighlights?: EventPublicFeedbackHighlight[];
}): FeedbackModerationCandidate[] {
  const publishedIds = new Set((params.publishedHighlights ?? []).map((h) => h.id));
  return params.rsvps
    .filter((r) => typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5)
    .map((r) => {
      const sanitizedComment = sanitizePublicFeedbackComment(r.feedback);
      const id = `fb_${r.uid}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
      return {
        id,
        rating: r.rating as number,
        sanitizedComment,
        studentName: r.studentName,
        createdAt: r.updatedAt || r.createdAt || new Date().toISOString(),
        isPublished: publishedIds.has(id),
      };
    })
    .filter((item) => item.sanitizedComment.length >= 3)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
