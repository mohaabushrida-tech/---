/**
 * المنطق المساعد · الصلاحيات والأمان والوصول
 * أبرز الصادرات: hasPermission، hasSupportChannelAccess، hasAnySupportUnitAccess، isPasswordProviderUser، needsEmailVerificationGate
 */
import type {
  MembershipStatus,
  PermissionKey,
  TaskStatus,
  UserRole,
} from '../../types/itsu';
import { hasMinRole } from './rbacDefinitions';

export function hasPermission(
  role: UserRole,
  grantedPermissions: PermissionKey[] | undefined,
  permission: PermissionKey
): boolean {
  if (role === 'super_admin') {
    return true;
  }
  return Array.isArray(grantedPermissions) && grantedPermissions.includes(permission);
}

export function hasSupportChannelAccess(
  role: UserRole,
  grantedPermissions: PermissionKey[] | undefined,
  channelType: 'male_affairs' | 'female_affairs'
): boolean {
  if (hasPermission(role, grantedPermissions, 'confidential_support')) {
    return true;
  }
  if (channelType === 'male_affairs') {
    return hasPermission(role, grantedPermissions, 'confidential_support_male');
  }
  return hasPermission(role, grantedPermissions, 'confidential_support_female');
}

export function hasAnySupportUnitAccess(
  role: UserRole,
  grantedPermissions: PermissionKey[] | undefined
): boolean {
  return (
    hasPermission(role, grantedPermissions, 'confidential_support') ||
    hasPermission(role, grantedPermissions, 'confidential_support_male') ||
    hasPermission(role, grantedPermissions, 'confidential_support_female')
  );
}

export function isPasswordProviderUser(providerIds?: string[] | null): boolean {
  return Array.isArray(providerIds) && providerIds.includes('password');
}

export function needsEmailVerificationGate(params: {
  isSignedIn: boolean;
  emailVerified?: boolean | null;
  providerIds?: string[] | null;
}): boolean {
  if (!params.isSignedIn) {
    return false;
  }
  if (params.emailVerified !== false) {
    return false;
  }
  if (!Array.isArray(params.providerIds) || params.providerIds.length === 0) {
    return true;
  }
  return isPasswordProviderUser(params.providerIds);
}

export function isApprovedMemberAccess(params: {
  isSignedIn: boolean;
  role: UserRole;
  membershipStatus?: MembershipStatus | null;
  emailVerified?: boolean;
}): boolean {
  if (!params.isSignedIn) {
    return false;
  }
  if (params.emailVerified === false) {
    return false;
  }
  return params.role === 'super_admin' || params.membershipStatus === 'active';
}

export type OfficialTemplateTabId =
  | 'letterhead'
  | 'decision'
  | 'minutes'
  | 'invitation'
  | 'attendance'
  | 'budget_request'
  | 'quick_doc'
  | 'archive';

export const COMMITTEE_TEMPLATE_TABS: readonly OfficialTemplateTabId[] = [
  'attendance',
  'invitation',
  'quick_doc',
];

export const EXECUTIVE_TEMPLATE_TABS: readonly OfficialTemplateTabId[] = [
  'letterhead',
  'decision',
  'minutes',
  'budget_request',
  'archive',
];

export function canAccessCommitteeTemplates(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return (
    hasMinRole(role, 'committee_deputy') ||
    hasPermission(role, grantedPermissions, 'official_docs')
  );
}

export function canPrintOfficialDocs(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'print_official_docs');
}

export function canAccessExecutiveTemplates(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'official_docs');
}

export function getVisibleOfficialTemplateTabs(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): OfficialTemplateTabId[] {
  const hasExecutive = canAccessExecutiveTemplates(role, grantedPermissions);
  const hasCommittee = canAccessCommitteeTemplates(role, grantedPermissions);
  const hasPrintArchive = canPrintOfficialDocs(role, grantedPermissions);
  if (!hasExecutive && !hasCommittee && !hasPrintArchive) {
    return [];
  }
  if (hasExecutive) {
    return [...EXECUTIVE_TEMPLATE_TABS, ...COMMITTEE_TEMPLATE_TABS];
  }
  const tabs: OfficialTemplateTabId[] = [];
  if (hasCommittee) {
    tabs.push(...COMMITTEE_TEMPLATE_TABS);
  }
  if (hasPrintArchive) {
    tabs.push('archive');
  }
  return tabs;
}

export function canAccessCommitteesAdmin(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return (
    hasMinRole(role, 'committee_deputy') ||
    hasPermission(role, grantedPermissions, 'manage_committees')
  );
}

export function getEffectiveScopedCommitteeId(
  role: UserRole,
  committeeId?: string | null
): string | null {
  if (role !== 'committee_head' && role !== 'committee_deputy') {
    return null;
  }
  const trimmed = (committeeId ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function canAccessTasks(role: UserRole): boolean {
  return hasMinRole(role, 'council_member');
}

export function canCreateTask(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canUpdateTaskStatus(params: {
  role: UserRole;
  userUid: string;
  assigneeUid: string;
  coAssigneeUids?: string[];
  currentStatus: TaskStatus;
  canManageTask?: boolean;
  userCommitteeId?: string | null;
  taskCommitteeId?: string | null;
}): boolean {
  const isLeaderRole = hasMinRole(params.role, 'committee_deputy');
  const isScopedLeader =
    params.role === 'committee_head' || params.role === 'committee_deputy';
  const hasCommitteeMismatch =
    isScopedLeader &&
    Boolean(params.userCommitteeId?.trim()) &&
    Boolean(params.taskCommitteeId?.trim()) &&
    params.userCommitteeId!.trim() !== params.taskCommitteeId!.trim();

  if (params.canManageTask === true) {
    return true;
  }
  if (params.canManageTask === undefined && isLeaderRole && !hasCommitteeMismatch) {
    return true;
  }

  const isAssigneeOrCo =
    Boolean(params.userUid) &&
    (params.userUid === params.assigneeUid ||
      (Array.isArray(params.coAssigneeUids) &&
        params.coAssigneeUids.includes(params.userUid)));
  if (isAssigneeOrCo) {
    return (
      params.currentStatus !== 'completed' &&
      params.currentStatus !== 'cancelled'
    );
  }
  return false;
}

export function canPublishEvent(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canManageInitiatives(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canToggleMembershipRegistration(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canBroadcastNotification(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function canApproveMembership(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'membership_approvals');
}

export function canPrintOfficialCards(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return hasPermission(role, grantedPermissions, 'print_official_cards');
}

export function canAssignMemberCommittee(
  role: UserRole,
  grantedPermissions?: PermissionKey[]
): boolean {
  return (
    hasPermission(role, grantedPermissions, 'membership_approvals') ||
    hasPermission(role, grantedPermissions, 'manage_committees')
  );
}

export function canAssignRoles(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canMarkOfficialAnswer(role: UserRole): boolean {
  return hasMinRole(role, 'council_member');
}
