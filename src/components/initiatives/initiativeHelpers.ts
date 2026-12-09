import type {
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

export function isPassActive(
  record: Pick<UnifiedPassRecord, 'status'> | null | undefined,
  initiative: Initiative | null | undefined
): boolean {
  if (!record || !initiative) return false;
  return record.status === 'active' && initiative.status !== 'ended';
}
