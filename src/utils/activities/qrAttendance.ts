/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: AttendanceQrPayload، buildEventPassQrPayload، parseAttendanceQrPayload، InitiativeAttendanceMatchResult، findMatchingInitiativeApplication
 */
import type {
  CardVerification,
  EventGuestPass,
  EventRsvp,
  InitiativeApplication,
} from '../../types/itsu';
import { isSessionAttended } from './activityGovernance';
import { extractCardCodeFromQrPayload } from '../media/cardVerification';
import { normalizeStudentId } from '../rbac/rbac';

export type AttendanceQrPayload =
  | {
      kind: 'initiative_pass';
      cardNumber: string;
      initiativeId?: string;
      raw: string;
    }
  | {
      kind: 'event_pass';
      passId: string;
      studentId?: string;
      raw: string;
    }
  | {
      kind: 'member_card';
      cardNumber: string;
      raw: string;
    }
  | {
      kind: 'identifier';
      value: string;
      raw: string;
    };

export function buildEventPassQrPayload(passId: string, studentId: string): string {
  return `ITSU-EVT:${passId.trim()}:${normalizeStudentId(studentId)}`;
}

export function parseAttendanceQrPayload(raw: string): AttendanceQrPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Format: ITSU-INI:<participantCardNumber>:<initiativeId>
  if (/^ITSU-INI:/i.test(trimmed)) {
    const parts = trimmed.split(':').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return {
        kind: 'initiative_pass',
        cardNumber: parts[1].toUpperCase(),
        initiativeId: parts[2] || undefined,
        raw: trimmed,
      };
    }
  }

  // Format: ITSU-EVT:<passId>:<studentId>
  if (/^ITSU-EVT:/i.test(trimmed)) {
    const parts = trimmed.split(':').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return {
        kind: 'event_pass',
        passId: parts[1],
        studentId: parts[2] ? normalizeStudentId(parts[2]) : undefined,
        raw: trimmed,
      };
    }
  }

  const extracted = extractCardCodeFromQrPayload(trimmed);
  if (extracted && /^(ITSU|ID)-/i.test(extracted)) {
    return {
      kind: 'member_card',
      cardNumber: extracted,
      raw: trimmed,
    };
  }

  if (extracted && extracted !== trimmed.toUpperCase()) {
    return {
      kind: 'member_card',
      cardNumber: extracted,
      raw: trimmed,
    };
  }

  return {
    kind: 'identifier',
    value: normalizeStudentId(trimmed),
    raw: trimmed,
  };
}

export type InitiativeAttendanceMatchResult =
  | { status: 'matched'; application: InitiativeApplication }
  | { status: 'already_attended'; application: InitiativeApplication }
  | { status: 'wrong_initiative'; application: InitiativeApplication }
  | { status: 'not_active'; application: InitiativeApplication }
  | { status: 'not_found' }
  | { status: 'invalid' };

export function findMatchingInitiativeApplication(params: {
  rawPayload: string;
  applications: InitiativeApplication[];
  selectedInitiativeId?: string;
  sessionId?: string;
}): InitiativeAttendanceMatchResult {
  const parsed = parseAttendanceQrPayload(params.rawPayload);
  if (!parsed) return { status: 'invalid' };

  const targetInitiativeId =
    params.selectedInitiativeId && params.selectedInitiativeId !== 'all'
      ? params.selectedInitiativeId
      : parsed.kind === 'initiative_pass'
        ? parsed.initiativeId
        : undefined;

  const lookupCode =
    parsed.kind === 'identifier'
      ? parsed.value
      : parsed.kind === 'event_pass'
        ? (parsed.studentId || parsed.passId)
        : parsed.cardNumber.toUpperCase();

  if (!lookupCode || lookupCode.length < 3) {
    return { status: 'invalid' };
  }

  const matchesApplication = (app: InitiativeApplication) =>
    app.participantCardNumber.trim().toUpperCase() === lookupCode ||
    normalizeStudentId(app.studentId) === lookupCode ||
    app.applicantUid.trim().toUpperCase() === lookupCode;

  const matchingApps = params.applications.filter(matchesApplication);
  if (matchingApps.length === 0) {
    return { status: 'not_found' };
  }

  const exactScoped = targetInitiativeId
    ? matchingApps.find((app) => app.initiativeId === targetInitiativeId)
    : matchingApps.find((app) => app.status === 'active') ?? matchingApps[0];

  if (!exactScoped) {
    return { status: 'wrong_initiative', application: matchingApps[0] };
  }

  if (exactScoped.status !== 'active') {
    return { status: 'not_active', application: exactScoped };
  }

  if (isSessionAttended(exactScoped, params.sessionId)) {
    return { status: 'already_attended', application: exactScoped };
  }

  return { status: 'matched', application: exactScoped };
}

export type EventAttendanceMatchResult =
  | { status: 'matched'; rsvp: EventRsvp; holderLabel: string }
  | { status: 'already_attended'; rsvp: EventRsvp; holderLabel: string }
  | { status: 'card_inactive'; holderName: string; cardStatus: string }
  | { status: 'not_registered'; holderName?: string }
  | { status: 'invalid' };

export function findMatchingEventRsvp(params: {
  rawPayload: string;
  rsvps: EventRsvp[];
  cardVerification?: CardVerification | null;
  sessionId?: string;
}): EventAttendanceMatchResult {
  const parsed = parseAttendanceQrPayload(params.rawPayload);
  if (!parsed) return { status: 'invalid' };

  if (params.cardVerification) {
    if (params.cardVerification.status !== 'active') {
      return {
        status: 'card_inactive',
        holderName: params.cardVerification.holderName,
        cardStatus: params.cardVerification.status,
      };
    }

    const byUid = params.rsvps.find((r) => r.uid === params.cardVerification?.uid);
    const byName = !byUid
      ? params.rsvps.find(
          (r) =>
            r.studentName.trim().toLowerCase() ===
            params.cardVerification?.holderName.trim().toLowerCase()
        )
      : undefined;
    const matched = byUid ?? byName;

    if (!matched) {
      return {
        status: 'not_registered',
        holderName: params.cardVerification.holderName,
      };
    }

    if (isSessionAttended(matched, params.sessionId)) {
      return {
        status: 'already_attended',
        rsvp: matched,
        holderLabel: matched.studentName,
      };
    }

    return {
      status: 'matched',
      rsvp: matched,
      holderLabel: matched.studentName,
    };
  }

  const rawTrimmed = params.rawPayload.trim();
  const directMatch = params.rsvps.find(
    (r) =>
      r.uid.trim().toLowerCase() === rawTrimmed.toLowerCase() ||
      r.studentName.trim().toLowerCase() === rawTrimmed.toLowerCase()
  );

  if (!directMatch) {
    return { status: 'not_registered' };
  }

  if (isSessionAttended(directMatch, params.sessionId)) {
    return {
      status: 'already_attended',
      rsvp: directMatch,
      holderLabel: directMatch.studentName,
    };
  }

  return {
    status: 'matched',
    rsvp: directMatch,
    holderLabel: directMatch.studentName,
  };
}

export type EventGuestPassMatchResult =
  | { status: 'matched'; pass: EventGuestPass }
  | { status: 'already_attended'; pass: EventGuestPass }
  | { status: 'not_found' }
  | { status: 'invalid' };

export function findMatchingEventGuestPass(params: {
  rawPayload: string;
  passes: EventGuestPass[];
  sessionId?: string;
}): EventGuestPassMatchResult {
  const parsed = parseAttendanceQrPayload(params.rawPayload);
  if (!parsed) return { status: 'invalid' };

  const rawTrimmed = params.rawPayload.trim();
  const normalizedInput = normalizeStudentId(rawTrimmed);

  let matched: EventGuestPass | undefined;

  if (parsed.kind === 'event_pass') {
    matched = params.passes.find(
      (p) =>
        p.id === parsed.passId ||
        (parsed.studentId && normalizeStudentId(p.studentId) === parsed.studentId)
    );
  } else {
    const codeUpper = rawTrimmed.toUpperCase();
    matched = params.passes.find(
      (p) =>
        p.passCode.trim().toUpperCase() === codeUpper ||
        normalizeStudentId(p.studentId) === normalizedInput ||
        p.id === rawTrimmed
    );
  }

  if (!matched) {
    return normalizedInput.length >= 2 || rawTrimmed.length >= 2
      ? { status: 'not_found' }
      : { status: 'invalid' };
  }

  if (isSessionAttended(matched, params.sessionId)) {
    return { status: 'already_attended', pass: matched };
  }

  return { status: 'matched', pass: matched };
}

