/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: ActivityDifferenceItem، ACTIVITY_DIFFERENCE_GUIDE، ActivityTeamReference، isAssignedActivityTeamMember، canManageSpecificActivity
 */
import {
  AcademicEvent,
  ActivitySession,
  ActivitySessionAttendanceRecord,
  Initiative,
  TaskForce,
  UserRole,
} from '../../types/itsu';

export interface ActivityDifferenceItem {
  kind: 'event' | 'initiative';
  title: string;
  subtitle: string;
  whenToUse: string[];
  features: string[];
}

export const ACTIVITY_DIFFERENCE_GUIDE: ActivityDifferenceItem[] = [
  {
    kind: 'event',
    title: 'الفعالية الأكاديمية / التفاعلية',
    subtitle: 'نشاط مركز قصير المدى (ندوة، ورشة، مسابقة، يوم مفتوح)',
    whenToUse: [
      'إذا كان النشاط من جلسة واحدة أو يومين بتسجيل فوري ومباشر.',
      'عندما لا يتطلب نموذج قبول مخصص أو بطاقة مبادرة مستقلة.',
      'للملتقيات الطلابية المفتوحة والمسابقات والندوات التوعوية.',
    ],
    features: [
      'تأكيد حضور بنقرة واحدة (RSVP) للطلبة والمنتسبين.',
      'دعم جلسات فرعية عند الحاجة مع مسح QR لكل جلسة.',
      'تصدير وطباعة كشف الحضور الرسمي وإشعار المسجلين.',
    ],
  },
  {
    kind: 'initiative',
    title: 'المبادرة التطويرية / البرنامج التدريبي',
    subtitle: 'برنامج ممتد متعدد الجلسات (دورة، معسكر، سلسلة محاضرات)',
    whenToUse: [
      'إذا امتد البرنامج لعدة أيام أو محاضرات ويتطلب متابعة حضور تراكمية.',
      'عندما تحتاج إلى نموذج انضمام وتقييم/قبول طلبات المشاركين.',
      'عندما يحصل كل مشارك مقبول على بطاقة مبادرة رسمية برمز QR خاص.',
    ],
    features: [
      'إدارة دورة الحياة الكاملة: فتح/إغلاق التسجيل مؤقتاً ثم إنهاء وحفظ المبادرة نهائياً.',
      'كشف حضور متعدد الجلسات بنسبة التزام لكل مشارك.',
      'إصدار بطاقات ITSU-INI الرقمية وتعيين مدير ومنظمين ولجنة مؤقتة.',
    ],
  },
];

export interface ActivityTeamReference {
  committeeId?: string;
  directorUid?: string;
  organizerUids?: string[];
  taskForceId?: string;
}

export function isAssignedActivityTeamMember(
  uid: string | undefined,
  activity: ActivityTeamReference,
  taskForces: TaskForce[] = []
): boolean {
  if (!uid) return false;
  if (activity.directorUid && activity.directorUid === uid) return true;
  if (Array.isArray(activity.organizerUids) && activity.organizerUids.includes(uid)) return true;
  if (activity.taskForceId) {
    const linkedForce = taskForces.find((tf) => tf.id === activity.taskForceId);
    if (
      linkedForce &&
      (linkedForce.coordinatorUid === uid || linkedForce.memberUids?.includes(uid))
    ) {
      return true;
    }
  }
  return false;
}

export function canManageSpecificActivity(params: {
  uid?: string;
  role: UserRole;
  userCommitteeId?: string;
  activity: ActivityTeamReference;
  taskForces?: TaskForce[];
}): boolean {
  const { uid, role, userCommitteeId, activity, taskForces = [] } = params;
  if (role === 'super_admin' || role === 'executive') return true;
  if ((role === 'committee_head' || role === 'committee_deputy') && (!activity.committeeId || !userCommitteeId || activity.committeeId === userCommitteeId)) {
    return true;
  }
  return isAssignedActivityTeamMember(uid, activity, taskForces);
}

export function buildSessionListWithLegacyFallback(sessions?: ActivitySession[]): ActivitySession[] {
  if (!Array.isArray(sessions)) return [];
  return sessions.filter((s) => Boolean(s && s.id && s.title?.trim()));
}

export interface AttendanceRecordLike {
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
}

export function isSessionAttended(record: AttendanceRecordLike, sessionId?: string): boolean {
  if (sessionId) {
    return record.attendanceBySession?.[sessionId]?.attended === true;
  }
  if (record.attended) return true;
  if (record.attendanceBySession) {
    return Object.values(record.attendanceBySession).some((entry) => entry?.attended === true);
  }
  return false;
}

export interface ParticipantAttendanceStats {
  attendedSessionsCount: number;
  totalSessionsCount: number;
  ratePercent: number;
  overallAttended: boolean;
}

export function computeParticipantAttendanceStats(
  record: AttendanceRecordLike,
  sessions?: ActivitySession[]
): ParticipantAttendanceStats {
  const validSessions = buildSessionListWithLegacyFallback(sessions);
  if (validSessions.length === 0) {
    const singleAttended = isSessionAttended(record);
    return {
      attendedSessionsCount: singleAttended ? 1 : 0,
      totalSessionsCount: 1,
      ratePercent: singleAttended ? 100 : 0,
      overallAttended: singleAttended,
    };
  }

  let attendedSessionsCount = 0;
  for (const session of validSessions) {
    if (record.attendanceBySession?.[session.id]?.attended === true) {
      attendedSessionsCount += 1;
    }
  }

  const totalSessionsCount = validSessions.length;
  const ratePercent = Math.round((attendedSessionsCount / totalSessionsCount) * 100);
  return {
    attendedSessionsCount,
    totalSessionsCount,
    ratePercent,
    overallAttended: attendedSessionsCount > 0 || Boolean(record.attended),
  };
}

export function formatActivityTeamSummary(activity: Pick<Initiative | AcademicEvent, 'directorName' | 'organizerNames' | 'taskForceName'>): string[] {
  const parts: string[] = [];
  if (activity.directorName) {
    parts.push(`المدير: ${activity.directorName}`);
  }
  if (activity.organizerNames && activity.organizerNames.length > 0) {
    parts.push(`المنظمون: ${activity.organizerNames.length}`);
  }
  if (activity.taskForceName) {
    parts.push(`الفريق: ${activity.taskForceName}`);
  }
  return parts;
}
