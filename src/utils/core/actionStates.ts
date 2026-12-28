/**
 * المنطق المساعد · أساسيات النظام والتحقق والأخطاء
 * أبرز الصادرات: SupportTicketAvailableActions، getSupportTicketAvailableActions، MembershipRowActions، getMembershipRowActions، InitiativeApplicationActions
 */
import type {
  AcademicEvent,
  InitiativeApplicationStatus,
  MembershipStatus,
  SupportTicket,
} from '../../types/itsu';

export interface SupportTicketAvailableActions {
  showInReviewButton: boolean;
  showResolveButton: boolean;
  showResolutionInput: boolean;
  isClosed: boolean;
}

export function getSupportTicketAvailableActions(
  status: SupportTicket['status']
): SupportTicketAvailableActions {
  if (status === 'resolved') {
    return {
      showInReviewButton: false,
      showResolveButton: false,
      showResolutionInput: false,
      isClosed: true,
    };
  }
  if (status === 'in_review') {
    return {
      showInReviewButton: false,
      showResolveButton: true,
      showResolutionInput: true,
      isClosed: false,
    };
  }
  return {
    showInReviewButton: true,
    showResolveButton: true,
    showResolutionInput: true,
    isClosed: false,
  };
}

export interface MembershipRowActions {
  showApprove: boolean;
  showReject: boolean;
  showReactivate: boolean;
  showSuspend: boolean;
  showRejectionInput: boolean;
  showDelete: boolean;
}

export function getMembershipRowActions(
  status: MembershipStatus,
  opts: {
    isSuperAdmin: boolean;
    isSelf: boolean;
    targetIsSuperAdmin: boolean;
    canDelete: boolean;
  }
): MembershipRowActions {
  const showDelete = opts.isSuperAdmin && opts.canDelete;

  switch (status) {
    case 'pending':
      return {
        showApprove: true,
        showReject: true,
        showReactivate: false,
        showSuspend: false,
        showRejectionInput: true,
        showDelete,
      };
    case 'active':
      return {
        showApprove: false,
        showReject: false,
        showReactivate: false,
        showSuspend: !opts.isSelf && !opts.targetIsSuperAdmin,
        showRejectionInput: false,
        showDelete,
      };
    case 'rejected':
      return {
        showApprove: false,
        showReject: false,
        showReactivate: false,
        showSuspend: false,
        showRejectionInput: false,
        showDelete,
      };
    case 'suspended':
      return {
        showApprove: false,
        showReject: false,
        showReactivate: true,
        showSuspend: false,
        showRejectionInput: false,
        showDelete,
      };
  }
}

export interface InitiativeApplicationActions {
  showApprove: boolean;
  showReject: boolean;
  showAttendanceToggle: boolean;
  showDelete: boolean;
}

export function getInitiativeApplicationActions(
  status: InitiativeApplicationStatus,
  opts: {
    initiativeEnded: boolean;
    canDeleteInitiative: boolean;
  }
): InitiativeApplicationActions {
  const showDelete = opts.canDeleteInitiative || status !== 'active';

  if (opts.initiativeEnded || status === 'ended') {
    return {
      showApprove: false,
      showReject: false,
      showAttendanceToggle: false,
      showDelete,
    };
  }

  switch (status) {
    case 'pending':
    case 'waitlisted':
      return {
        showApprove: true,
        showReject: true,
        showAttendanceToggle: false,
        showDelete,
      };
    case 'active':
      return {
        showApprove: false,
        showReject: false,
        showAttendanceToggle: true,
        showDelete,
      };
    case 'rejected':
      return {
        showApprove: false,
        showReject: false,
        showAttendanceToggle: false,
        showDelete,
      };
  }
}

export type EventQuickStatus = AcademicEvent['status'];

export function getEventStatusTransitionOptions(
  currentStatus: EventQuickStatus
): EventQuickStatus[] {
  if (currentStatus === 'upcoming') {
    return ['ongoing', 'completed'];
  }
  if (currentStatus === 'ongoing') {
    return ['upcoming', 'completed'];
  }
  return [];
}
