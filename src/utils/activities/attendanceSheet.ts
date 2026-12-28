/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: AttendanceSheetRow، DEFAULT_SAMPLE_ATTENDANCE_ROWS، ResolvedAttendanceCandidate، AttendanceCardResolutionResult، resolveAttendanceCandidateFromCardData
 */
import type {
  ActivitySession,
  ActivitySessionAttendanceRecord,
  CardVerification,
  InitiativeApplication,
  InitiativePass,
  MemberDirectoryEntry,
  RoleAssignment,
  UserProfile,
} from '../../types/itsu';
import { computeParticipantAttendanceStats, isSessionAttended } from './activityGovernance';
import { extractCardCodeFromQrPayload } from '../media/cardVerification';
import { parseAttendanceQrPayload } from './qrAttendance';
import { getRoleLabel, normalizeStudentId } from '../rbac/rbac';

export interface AttendanceSheetRow {
  id: string;
  name: string;
  academicId: string;
  unit: string;
  status: string;
  cardCode?: string;
  scannedAt?: string;
}

export const DEFAULT_SAMPLE_ATTENDANCE_ROWS: AttendanceSheetRow[] = [
  {
    id: 'att-sample-1',
    name: 'طارق مفتاح الغرياني',
    academicId: '20231048',
    unit: 'سنة ثالثة',
    status: 'حاضر',
  },
  {
    id: 'att-sample-2',
    name: 'سالمة علي الزوي',
    academicId: '20240219',
    unit: 'سنة ثانية',
    status: 'حاضر',
  },
  {
    id: 'att-sample-3',
    name: 'أحمد بشير السنوسي',
    academicId: '20220981',
    unit: 'سنة رابعة',
    status: 'حاضر',
  },
  {
    id: 'att-sample-4',
    name: 'هدى فرج المهدي',
    academicId: '20231170',
    unit: 'سنة ثالثة',
    status: 'حاضر',
  },
];

export interface ResolvedAttendanceCandidate {
  name: string;
  academicId: string;
  unit: string;
  status: string;
  cardCode?: string;
}

export type AttendanceCardResolutionResult =
  | {
      ok: true;
      candidate: ResolvedAttendanceCandidate;
      source: 'card_verification' | 'initiative_pass' | 'member_directory';
    }
  | {
      ok: false;
      reason: 'invalid' | 'card_inactive' | 'not_found';
      message: string;
    };

function formatUserUnit(
  user?: Pick<UserProfile, 'department' | 'semester' | 'committeeInterest'> | null,
  role?: RoleAssignment | null,
  fallbackTitle?: string
): string {
  const parts: string[] = [];
  if (user?.committeeInterest?.trim()) {
    parts.push(user.committeeInterest.trim());
  } else if (role) {
    parts.push(getRoleLabel(role.role));
  } else if (fallbackTitle?.trim()) {
    parts.push(fallbackTitle.trim());
  }
  if (user?.department?.trim()) {
    parts.push(user.department.trim());
  }
  if (parts.length === 0 && user?.semester?.trim()) {
    parts.push(user.semester.trim());
  }
  return parts.join(' · ') || 'عضو اتحاد';
}

function membershipStatusArabic(status: string): string {
  switch (status) {
    case 'suspended':
      return 'موقوفة';
    case 'revoked':
      return 'ملغاة';
    case 'rejected':
      return 'مرفوضة';
    case 'pending':
      return 'قيد المراجعة';
    default:
      return status;
  }
}

export function resolveAttendanceCandidateFromCardData(params: {
  rawPayload: string;
  cardVerification?: CardVerification | null;
  initiativePass?: InitiativePass | null;
  allUsers?: UserProfile[];
  allRoles?: RoleAssignment[];
  memberDirectory?: MemberDirectoryEntry[];
  initiativeApplications?: InitiativeApplication[];
}): AttendanceCardResolutionResult {
  const parsed = parseAttendanceQrPayload(params.rawPayload);
  if (!parsed) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'تعذر قراءة الرمز؛ وجّه الكاميرا نحو رمز QR أو أدخل رقم البطاقة أو القيد.',
    };
  }

  const users = params.allUsers ?? [];
  const roles = params.allRoles ?? [];
  const directory = params.memberDirectory ?? [];
  const iniApps = params.initiativeApplications ?? [];

  // 1. Initiative Participant Pass QR: ITSU-INI:<card>:<initiativeId>
  if (parsed.kind === 'initiative_pass') {
    const matchedPass =
      params.initiativePass ??
      iniApps.find(
        (app) =>
          app.participantCardNumber.trim().toUpperCase() === parsed.cardNumber &&
          (!parsed.initiativeId || app.initiativeId === parsed.initiativeId)
      ) ??
      null;

    if (matchedPass) {
      if (matchedPass.status !== 'active') {
        return {
          ok: false,
          reason: 'card_inactive',
          message: `بطاقة المشارك «${matchedPass.applicantName}» غير معتمدة حالياً (${membershipStatusArabic(
            matchedPass.status
          )}).`,
        };
      }
      const userBySid = users.find(
        (u) => normalizeStudentId(u.studentId) === normalizeStudentId(matchedPass.studentId)
      );
      const dept = matchedPass.department || userBySid?.department || 'مشارك مبادرة';
      return {
        ok: true,
        source: 'initiative_pass',
        candidate: {
          name: matchedPass.applicantName,
          academicId: matchedPass.studentId,
          unit: dept,
          status: 'حاضر (مبادرة)',
          cardCode: matchedPass.participantCardNumber,
        },
      };
    }

    return {
      ok: false,
      reason: 'not_found',
      message: `لم يُعثر على بطاقة مشارك مطابقة للرمز (${(parsed as any).cardNumber || (parsed as any).raw || 'QR'}).`,
    };
  }

  // 2. Official Card Verification Record (card_verifications/{cardNumber})
  const extractedCode = extractCardCodeFromQrPayload(params.rawPayload);
  if (params.cardVerification) {
    const cv = params.cardVerification;
    if (cv.status !== 'active') {
      return {
        ok: false,
        reason: 'card_inactive',
        message: `البطاقة باسم «${cv.holderName}» (${cv.cardNumber}) غير مفعّلة حالياً (${membershipStatusArabic(
          cv.status
        )}).`,
      };
    }

    const matchedUser =
      users.find((u) => u.uid === cv.uid) ??
      users.find((u) => u.cardNumber.trim().toUpperCase() === cv.cardNumber.trim().toUpperCase()) ??
      null;
    const matchedRole = roles.find((r) => r.uid === cv.uid) ?? null;
    const matchedDir = directory.find((d) => d.uid === cv.uid) ?? null;

    const unitParts = [
      matchedUser?.committeeInterest?.trim() ||
        matchedDir?.committeeInterest?.trim() ||
        cv.roleTitle?.trim(),
      matchedUser?.department?.trim() || matchedDir?.department?.trim() || cv.department?.trim(),
    ].filter(Boolean);

    return {
      ok: true,
      source: 'card_verification',
      candidate: {
        name: cv.holderName || matchedUser?.fullName || 'عضو معتمد',
        academicId: matchedUser?.studentId?.trim() || cv.cardNumber,
        unit:
          unitParts.join(' · ') ||
          formatUserUnit(matchedUser, matchedRole, cv.roleTitle),
        status: 'حاضر',
        cardCode: cv.cardNumber,
      },
    };
  }

  // 3. Local User / Directory Match by Card Number or Academic Student ID
  const normalizedTarget =
    parsed.kind === 'member_card'
      ? parsed.cardNumber.trim().toUpperCase()
      : parsed.kind === 'event_pass'
        ? normalizeStudentId(parsed.studentId || parsed.passId)
        : normalizeStudentId(parsed.value);

  if (!normalizedTarget || normalizedTarget.length < 3) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'الرمز المقروء قصير جداً أو غير مكتمل.',
    };
  }

  const matchedUser =
    users.find((u) => u.cardNumber.trim().toUpperCase() === normalizedTarget) ??
    users.find(
      (u) =>
        Boolean(extractedCode) &&
        u.cardNumber.trim().toUpperCase() === extractedCode.trim().toUpperCase()
    ) ??
    users.find((u) => normalizeStudentId(u.studentId) === normalizeStudentId(normalizedTarget)) ??
    null;

  if (matchedUser) {
    if (matchedUser.membershipStatus !== 'active') {
      return {
        ok: false,
        reason: 'card_inactive',
        message: `حساب «${matchedUser.fullName}» غير مفعّل حالياً (${membershipStatusArabic(
          matchedUser.membershipStatus
        )}).`,
      };
    }
    const matchedRole = roles.find((r) => r.uid === matchedUser.uid) ?? null;
    return {
      ok: true,
      source: 'member_directory',
      candidate: {
        name: matchedUser.fullName,
        academicId: matchedUser.studentId || matchedUser.cardNumber,
        unit: formatUserUnit(matchedUser, matchedRole),
        status: 'حاضر',
        cardCode: matchedUser.cardNumber,
      },
    };
  }

  // Fallback check against active initiative applications by student ID or pass code
  const matchedIniApp =
    iniApps.find(
      (app) =>
        app.status === 'active' &&
        (app.participantCardNumber.trim().toUpperCase() === normalizedTarget ||
          normalizeStudentId(app.studentId) === normalizeStudentId(normalizedTarget))
    ) ?? null;

  if (matchedIniApp) {
    return {
      ok: true,
      source: 'initiative_pass',
      candidate: {
        name: matchedIniApp.applicantName,
        academicId: matchedIniApp.studentId,
        unit: matchedIniApp.department || matchedIniApp.initiativeTitle,
        status: 'حاضر (مبادرة)',
        cardCode: matchedIniApp.participantCardNumber,
      },
    };
  }

  return {
    ok: false,
    reason: 'not_found',
    message: `لم يُعثر على بطاقة سارية مطابقة للرمز (${extractedCode || normalizedTarget}).`,
  };
}

export interface AppendAttendanceRowOutcome {
  rows: AttendanceSheetRow[];
  added: boolean;
  duplicate: boolean;
  replacedSampleRows: boolean;
  row: AttendanceSheetRow;
  rowNumber: number;
}

export function appendScannedAttendanceRow(params: {
  currentRows: AttendanceSheetRow[];
  isSampleList: boolean;
  candidate: ResolvedAttendanceCandidate;
  nowTimeLabel?: string;
  rowId?: string;
}): AppendAttendanceRowOutcome {
  const baseRows = params.isSampleList ? [] : params.currentRows;
  const normCandidateCode = params.candidate.cardCode?.trim().toUpperCase() || '';
  const normCandidateSid = normalizeStudentId(params.candidate.academicId);

  const existingIndex = baseRows.findIndex((row) => {
    const rowCode = row.cardCode?.trim().toUpperCase() || '';
    const rowSid = normalizeStudentId(row.academicId);
    if (normCandidateCode && rowCode && normCandidateCode === rowCode) {
      return true;
    }
    if (normCandidateSid.length >= 4 && rowSid.length >= 4 && normCandidateSid === rowSid) {
      return true;
    }
    return false;
  });

  if (existingIndex >= 0) {
    return {
      rows: baseRows,
      added: false,
      duplicate: true,
      replacedSampleRows: false,
      row: baseRows[existingIndex],
      rowNumber: existingIndex + 1,
    };
  }

  const newRow: AttendanceSheetRow = {
    id: params.rowId || `att-${Date.now()}-${baseRows.length + 1}`,
    name: params.candidate.name,
    academicId: params.candidate.academicId,
    unit: params.candidate.unit,
    status: params.candidate.status,
    ...(normCandidateCode ? { cardCode: normCandidateCode } : {}),
    ...(params.nowTimeLabel ? { scannedAt: params.nowTimeLabel } : {}),
  };

  const nextRows = [...baseRows, newRow];
  return {
    rows: nextRows,
    added: true,
    duplicate: false,
    replacedSampleRows: params.isSampleList,
    row: newRow,
    rowNumber: nextRows.length,
  };
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function formatAttendanceSheetCsv(
  rows: AttendanceSheetRow[],
  meta?: { title?: string; refNumber?: string; dateLabel?: string; supervisor?: string }
): string {
  const lines: string[] = [];
  if (meta?.title || meta?.refNumber) {
    lines.push(
      [
        escapeCsvCell(meta?.title ?? 'كشف حضور رسمي'),
        escapeCsvCell(meta?.refNumber ?? ''),
        escapeCsvCell(meta?.dateLabel ?? ''),
        escapeCsvCell(meta?.supervisor ?? ''),
      ].join(',')
    );
  }
  lines.push(
    ['#', 'الاسم الكامل', 'الرقم الجامعي', 'الصفة / اللجنة', 'الحالة', 'رمز البطاقة', 'وقت المسح']
      .map(escapeCsvCell)
      .join(',')
  );
  rows.forEach((row, index) => {
    lines.push(
      [
        String(index + 1),
        row.name,
        row.academicId,
        row.unit,
        row.status,
        row.cardCode ?? '',
        row.scannedAt ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });
  return `\uFEFF${lines.join('\r\n')}`;
}

export interface MultiSessionAttendanceParticipant {
  name: string;
  academicId?: string;
  cardCode?: string;
  contact?: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
}

export function formatActivityMultiSessionCsv(params: {
  title: string;
  subtitle?: string;
  committeeName?: string;
  dateLabel?: string;
  sessions: ActivitySession[];
  participants: MultiSessionAttendanceParticipant[];
}): string {
  const validSessions = params.sessions.filter((s) => Boolean(s?.id && s?.title?.trim()));
  const lines: string[] = [
    [
      escapeCsvCell(params.title),
      escapeCsvCell(params.subtitle ?? ''),
      escapeCsvCell(params.committeeName ?? ''),
      escapeCsvCell(params.dateLabel ?? ''),
    ].join(','),
  ];

  const headers = [
    '#',
    'الاسم الكامل',
    'الرقم الجامعي',
    'البطاقة / التواصل',
    ...(validSessions.length > 0
      ? validSessions.map((s) => (s.dateLabel ? `${s.title} (${s.dateLabel})` : s.title))
      : ['الحضور']),
    'إجمالي الحضور',
    'نسبة الالتزام',
  ];
  lines.push(headers.map(escapeCsvCell).join(','));

  params.participants.forEach((p, idx) => {
    const stats = computeParticipantAttendanceStats(
      { attended: p.attended, attendanceBySession: p.attendanceBySession },
      validSessions
    );
    const sessionCols =
      validSessions.length > 0
        ? validSessions.map((s) =>
            isSessionAttended(
              { attended: p.attended, attendanceBySession: p.attendanceBySession },
              s.id
            )
              ? 'حاضر'
              : 'غائب'
          )
        : [stats.overallAttended ? 'حاضر' : 'غائب'];

    lines.push(
      [
        String(idx + 1),
        p.name,
        p.academicId ?? '—',
        p.cardCode || p.contact || '—',
        ...sessionCols,
        `${stats.attendedSessionsCount} / ${stats.totalSessionsCount}`,
        `${stats.ratePercent}%`,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  return `\uFEFF${lines.join('\r\n')}`;
}

