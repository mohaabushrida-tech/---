/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: InitiativeWaitlistEntry، ApplicantWaitlistOrder، NextInitiativeSessionInfo، CertificateEligibilityRecord، isInitiativeFull
 */
import type {
  ActivitySession,
  ActivitySessionAttendanceRecord,
  Initiative,
  InitiativeApplication,
} from '../../types/itsu';
import {
  buildSessionListWithLegacyFallback,
  computeParticipantAttendanceStats,
} from './activityGovernance';
import { escapeIcsText } from './eventEnhancements';
import { parseFlexibleActivityDate, toDateKey } from './portalCalendar';

export interface InitiativeWaitlistEntry {
  application: InitiativeApplication;
  position: number;
  createdAt: string;
}

export interface ApplicantWaitlistOrder {
  position: number | null;
  totalWaitlist: number | null;
}

export interface NextInitiativeSessionInfo {
  session: ActivitySession;
  dateKey: string | null;
  isUpcoming: boolean;
  isPast: boolean;
}

export interface CertificateEligibilityRecord {
  status: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  certificateCode?: string;
}

export function isInitiativeFull(
  initiative: Pick<Initiative, 'capacity'>,
  acceptedCount: number
): boolean {
  return initiative.capacity > 0 && acceptedCount >= initiative.capacity;
}

export function canJoinInitiativeWaitlist(
  initiative: Pick<Initiative, 'status' | 'capacity'>,
  acceptedCount: number
): boolean {
  return initiative.status === 'open' && isInitiativeFull(initiative, acceptedCount);
}

export function computeInitiativeWaitlistQueue(
  applications: InitiativeApplication[],
  initiativeId?: string
): InitiativeWaitlistEntry[] {
  const filtered = applications.filter(
    (app) =>
      app.status === 'waitlisted' && (!initiativeId || app.initiativeId === initiativeId)
  );

  filtered.sort((a, b) => {
    const timeDiff = (a.createdAt || '').localeCompare(b.createdAt || '');
    if (timeDiff !== 0) return timeDiff;
    return a.id.localeCompare(b.id);
  });

  return filtered.map((application, idx) => ({
    application,
    position: idx + 1,
    createdAt: application.createdAt || '',
  }));
}

export function resolveApplicantWaitlistOrder(params: {
  record: {
    id: string;
    initiativeId: string;
    status: string;
    waitlistPosition?: number;
  };
  initiative?: Pick<Initiative, 'waitlistCount'> | null;
  allApplications?: InitiativeApplication[];
}): ApplicantWaitlistOrder {
  const { record, initiative, allApplications } = params;
  if (record.status !== 'waitlisted') {
    return { position: null, totalWaitlist: null };
  }

  if (Array.isArray(allApplications) && allApplications.length > 0) {
    const queue = computeInitiativeWaitlistQueue(allApplications, record.initiativeId);
    const hit = queue.find((item) => item.application.id === record.id);
    if (hit) {
      return { position: hit.position, totalWaitlist: queue.length };
    }
  }

  const liveTotal =
    typeof initiative?.waitlistCount === 'number' && initiative.waitlistCount > 0
      ? Math.floor(initiative.waitlistCount)
      : null;

  if (typeof record.waitlistPosition === 'number' && record.waitlistPosition >= 1) {
    const pos = Math.floor(record.waitlistPosition);
    const clampedPos = liveTotal !== null ? Math.min(pos, liveTotal) : pos;
    return { position: clampedPos, totalWaitlist: liveTotal };
  }

  return { position: null, totalWaitlist: liveTotal };
}

export function getNextInitiativeSession(
  sessions: ActivitySession[] | undefined,
  now: Date = new Date()
): NextInitiativeSessionInfo | null {
  const valid = buildSessionListWithLegacyFallback(sessions);
  if (valid.length === 0) return null;

  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  const annotated = valid.map((session) => ({
    session,
    dateKey: parseFlexibleActivityDate(session.dateLabel),
  }));

  const upcomingDated = annotated
    .filter((item): item is { session: ActivitySession; dateKey: string } =>
      Boolean(item.dateKey && item.dateKey >= todayKey)
    )
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  if (upcomingDated.length > 0) {
    return {
      session: upcomingDated[0].session,
      dateKey: upcomingDated[0].dateKey,
      isUpcoming: true,
      isPast: false,
    };
  }

  const pastDated = annotated
    .filter((item): item is { session: ActivitySession; dateKey: string } =>
      Boolean(item.dateKey && item.dateKey < todayKey)
    )
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  if (pastDated.length > 0) {
    return {
      session: pastDated[0].session,
      dateKey: pastDated[0].dateKey,
      isUpcoming: false,
      isPast: true,
    };
  }

  return {
    session: valid[0],
    dateKey: null,
    isUpcoming: false,
    isPast: false,
  };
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

export function buildInitiativeIcsContent(
  initiative: Pick<
    Initiative,
    'id' | 'title' | 'description' | 'dateLabel' | 'location' | 'committeeName'
  >,
  session?: Pick<ActivitySession, 'id' | 'title' | 'dateLabel'> | null,
  now: Date = new Date()
): string | null {
  const rawDateLabel = session?.dateLabel?.trim() || initiative.dateLabel;
  const dateKey = parseFlexibleActivityDate(rawDateLabel);
  if (!dateKey) return null;

  const startTime = extractTimePair(rawDateLabel);
  const dtStamp = formatIcsUtcStamp(now);
  const summaryRaw = session
    ? `${initiative.title.trim()} — ${session.title.trim()}`
    : initiative.title.trim();
  const descParts = [initiative.description.trim()];
  if (initiative.committeeName?.trim()) {
    descParts.push(`اللجنة المنظمة: ${initiative.committeeName.trim()}`);
  }
  if (session?.title?.trim()) {
    descParts.push(`الجلسة: ${session.title.trim()}`);
  }

  const uidBase = session ? `${initiative.id}-${session.id}` : initiative.id;
  const safeUid = `${uidBase.replace(/[^a-zA-Z0-9_-]/g, '') || 'initiative'}@itsu.portal`;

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
      lines.push(
        `DTEND:${addDaysToDateKey(dateKey, 1)}T${String(endHour - 24).padStart(2, '0')}${String(
          startTime.minute
        ).padStart(2, '0')}00`
      );
    }
  } else {
    lines.push(`DTSTART;VALUE=DATE:${formatIcsDateCompact(dateKey)}`);
    lines.push(`DTEND;VALUE=DATE:${addDaysToDateKey(dateKey, 1)}`);
  }

  lines.push(
    `SUMMARY:${escapeIcsText(summaryRaw)}`,
    `DESCRIPTION:${escapeIcsText(descParts.filter(Boolean).join('\n'))}`,
    `LOCATION:${escapeIcsText(initiative.location.trim())}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  );

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadInitiativeIcs(
  initiative: Pick<
    Initiative,
    'id' | 'title' | 'description' | 'dateLabel' | 'location' | 'committeeName'
  >,
  session?: Pick<ActivitySession, 'id' | 'title' | 'dateLabel'> | null
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const content = buildInitiativeIcsContent(initiative, session);
  if (!content) return false;

  const baseId = session ? `${initiative.id}-${session.id}` : initiative.id;
  const safeId = baseId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 56) || 'initiative';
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

export function isAttendanceSatisfiedForCertificate(params: {
  record: CertificateEligibilityRecord | null | undefined;
  initiative?: Pick<Initiative, 'sessions'> | null;
}): boolean {
  const { record, initiative } = params;
  if (!record) return false;
  if (record.certificateCode && record.certificateCode.trim().length > 0) {
    return true;
  }
  if (record.status === 'rejected' || record.status === 'pending' || record.status === 'waitlisted') {
    return false;
  }
  const stats = computeParticipantAttendanceStats(record, initiative?.sessions);
  return stats.overallAttended;
}

export function normalizeCertificateCodeInput(raw?: string): string {
  return (raw ?? '').trim().toUpperCase();
}

export function isValidInitiativeCertificateCode(raw?: string): boolean {
  const code = normalizeCertificateCodeInput(raw);
  return /^ITSU-CERT-[A-Z0-9\-]{4,32}$/.test(code);
}
