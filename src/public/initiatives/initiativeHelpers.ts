/**
 * بوابة الطلبة العامة · المبادرات والدورات التدريبية
 * أبرز الصادرات: UnifiedPassRecord، getInitiativeStatusLabel، getInitiativeStatusStyle، getApplicationStatusLabel، isPassActive
 */
import type {
  ActivitySessionAttendanceRecord,
  Initiative,
  InitiativeApplicationStatus,
  InitiativeStatus,
} from '../../types/itsu';

export interface UnifiedPassRecord {
  id: string;
  initiativeId: string;
  initiativeTitle: string;
  studentId: string;
  applicantName: string;
  status: InitiativeApplicationStatus;
  participantCardNumber: string;
  waitlistPosition?: number;
  promotedAt?: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  certificateCode?: string;
  certificateIssuedAt?: string;
  createdAt?: string;
}

export function getInitiativeStatusLabel(status: InitiativeStatus): string {
  switch (status) {
    case 'open':
      return 'التسجيل مفتوح';
    case 'registration_closed':
      return 'التسجيل مغلق';
    case 'ended':
      return 'منتهية';
  }
}

export function getInitiativeStatusStyle(status: InitiativeStatus): string {
  switch (status) {
    case 'open':
      return 'text-[#047857]';
    case 'registration_closed':
      return 'text-[#B45309]';
    case 'ended':
      return 'text-[#475569]';
  }
}

export function getApplicationStatusLabel(status: InitiativeApplicationStatus): string {
  switch (status) {
    case 'active':
      return 'مقبول';
    case 'waitlisted':
      return 'قائمة الانتظار';
    case 'rejected':
      return 'مرفوض';
    case 'ended':
      return 'منتهية';
    case 'pending':
    default:
      return 'قيد المراجعة';
  }
}

export function isPassActive(
  record: Pick<UnifiedPassRecord, 'status'> | null | undefined,
  initiative: Initiative | null | undefined
): boolean {
  if (!record || !initiative) return false;
  return record.status === 'active' && initiative.status !== 'ended';
}
