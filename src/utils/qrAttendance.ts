import type {
  CardVerification,
  EventRsvp,
  InitiativeApplication,
} from '../types/itsu';
import { isSessionAttended } from './activityGovernance';
import { extractCardCodeFromQrPayload } from './cardVerification';
import { normalizeStudentId } from './rbac';

export type AttendanceQrPayload =
  | {
      kind: 'initiative_pass';
      cardNumber: string;
      initiativeId?: string;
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
    parsed.kind === 'identifier' ? parsed.value : parsed.cardNumber.toUpperCase();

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
