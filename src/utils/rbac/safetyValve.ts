/**
 * المنطق المساعد · الصلاحيات والأمان والوصول
 * أبرز الصادرات: PRESIDENT_INACTIVITY_THRESHOLD_DAYS، PRESIDENT_INACTIVITY_THRESHOLD_MS، canEditPresidentAccount، getRoleEffectiveLastActiveMs، PresidentInactivityStatus
 */
import type {
  PermissionKey,
  RoleAssignment,
  SafetyValveGovernance,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { canAssignRoles, getRoleLevel } from './rbacPermissions';

export const PRESIDENT_INACTIVITY_THRESHOLD_DAYS = 14;
export const PRESIDENT_INACTIVITY_THRESHOLD_MS =
  PRESIDENT_INACTIVITY_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

export function canEditPresidentAccount(params: {
  actorUid: string | null;
  targetUid: string;
  targetRole: UserRole;
}): { allowed: boolean; reason?: string } {
  if (params.targetRole !== 'super_admin') {
    return { allowed: true };
  }
  if (params.actorUid && params.actorUid === params.targetUid) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'لا يمكن التعديل على حساب رئيس الاتحاد إلا من الرئيس نفسه فقط.',
  };
}

export function getRoleEffectiveLastActiveMs(
  role: Pick<RoleAssignment, 'lastActiveAt' | 'updatedAt'>
): number {
  const raw = role.lastActiveAt ?? role.updatedAt;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export interface PresidentInactivityStatus {
  hasPresident: boolean;
  primaryPresidentUid: string | null;
  lastActiveAt: string | null;
  inactiveMs: number;
  inactiveDays: number;
  isInactive14Days: boolean;
  remainingDays: number;
}

export function evaluatePresidentInactivity(
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'lastActiveAt' | 'updatedAt'>[],
  primaryPresidentUid?: string | null,
  nowMs: number = Date.now()
): PresidentInactivityStatus {
  const superAdmins = roles.filter((r) => r.role === 'super_admin');
  if (superAdmins.length === 0) {
    return {
      hasPresident: false,
      primaryPresidentUid: primaryPresidentUid ?? null,
      lastActiveAt: null,
      inactiveMs: 0,
      inactiveDays: 0,
      isInactive14Days: false,
      remainingDays: PRESIDENT_INACTIVITY_THRESHOLD_DAYS,
    };
  }

  const primary = primaryPresidentUid
    ? superAdmins.find((r) => r.uid === primaryPresidentUid)
    : superAdmins[0];
  const mostRecentPresident = superAdmins.reduce((latest, cur) =>
    getRoleEffectiveLastActiveMs(cur) > getRoleEffectiveLastActiveMs(latest) ? cur : latest
  );
  const evaluated = primary ?? mostRecentPresident;
  const effectiveMs = Math.max(
    getRoleEffectiveLastActiveMs(mostRecentPresident),
    getRoleEffectiveLastActiveMs(evaluated)
  );

  const inactiveMs = Math.max(0, nowMs - effectiveMs);
  const inactiveDays = Math.floor(inactiveMs / (24 * 60 * 60 * 1000));
  const isInactive14Days =
    effectiveMs > 0 && inactiveMs >= PRESIDENT_INACTIVITY_THRESHOLD_MS;
  const remainingDays = isInactive14Days
    ? 0
    : Math.max(
        1,
        Math.ceil((PRESIDENT_INACTIVITY_THRESHOLD_MS - inactiveMs) / (24 * 60 * 60 * 1000))
      );

  return {
    hasPresident: true,
    primaryPresidentUid: evaluated.uid,
    lastActiveAt: effectiveMs > 0 ? new Date(effectiveMs).toISOString() : null,
    inactiveMs,
    inactiveDays,
    isInactive14Days,
    remainingDays,
  };
}

export interface TopDelegateCandidate {
  uid: string;
  displayName?: string;
  role: UserRole;
  grantedPermissions: PermissionKey[];
  permissionCount: number;
}

export interface SafetyValveElector extends TopDelegateCandidate {
  source: 'selected' | 'auto_top3';
}

export interface SafetyValveVoteQuorum {
  requiredVotes: number;
  currentVotes: number;
  reached: boolean;
  electorUids: string[];
  voterUids: string[];
}

export function getTopPermissionDelegates(
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'grantedPermissions' | 'displayName'>[],
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[],
  limit: number = 3
): TopDelegateCandidate[] {
  const statusByUid = users
    ? new Map(users.map((u) => [u.uid, u.membershipStatus]))
    : null;
  const nameByUid = users
    ? new Map(users.map((u) => [u.uid, u.fullName]))
    : null;

  const candidates = roles
    .filter((r) => {
      if (r.role === 'super_admin') return false;
      const uniquePerms = Array.from(new Set(r.grantedPermissions ?? []));
      if (uniquePerms.length === 0 && getRoleLevel(r.role) < 2) return false;
      if (statusByUid) {
        const st = statusByUid.get(r.uid);
        if (st && st !== 'active') return false;
      }
      return true;
    })
    .map((r) => {
      const uniquePerms = Array.from(new Set(r.grantedPermissions ?? []));
      return {
        uid: r.uid,
        displayName: r.displayName || nameByUid?.get(r.uid),
        role: r.role,
        grantedPermissions: uniquePerms,
        permissionCount: uniquePerms.length,
      };
    });

  candidates.sort((a, b) => {
    if (b.permissionCount !== a.permissionCount) {
      return b.permissionCount - a.permissionCount;
    }
    const levelDiff = getRoleLevel(b.role) - getRoleLevel(a.role);
    if (levelDiff !== 0) {
      return levelDiff;
    }
    return a.uid.localeCompare(b.uid);
  });

  return candidates.slice(0, Math.max(0, limit));
}

export function getTopPermissionDelegate(
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'grantedPermissions' | 'displayName'>[],
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[]
): TopDelegateCandidate | null {
  return getTopPermissionDelegates(roles, users, 1)[0] ?? null;
}

export function resolveSafetyValveElectors(params: {
  roles: Pick<RoleAssignment, 'uid' | 'role' | 'grantedPermissions' | 'displayName'>[];
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[];
  selectedGuardianUids?: string[] | null;
}): SafetyValveElector[] {
  const statusByUid = params.users
    ? new Map(params.users.map((u) => [u.uid, u.membershipStatus]))
    : null;
  const nameByUid = params.users
    ? new Map(params.users.map((u) => [u.uid, u.fullName]))
    : null;
  const roleByUid = new Map(params.roles.map((r) => [r.uid, r]));

  const selectedList: SafetyValveElector[] = [];
  const seen = new Set<string>();
  for (const rawUid of params.selectedGuardianUids ?? []) {
    const uid = rawUid.trim();
    if (!uid || seen.has(uid)) continue;
    const roleDoc = roleByUid.get(uid);
    if (!roleDoc || roleDoc.role === 'super_admin') continue;
    if (statusByUid) {
      const st = statusByUid.get(uid);
      if (st && st !== 'active') continue;
    }
    seen.add(uid);
    const uniquePerms = Array.from(new Set(roleDoc.grantedPermissions ?? []));
    selectedList.push({
      uid,
      displayName: roleDoc.displayName || nameByUid?.get(uid),
      role: roleDoc.role,
      grantedPermissions: uniquePerms,
      permissionCount: uniquePerms.length,
      source: 'selected',
    });
    if (selectedList.length >= 3) break;
  }

  if (selectedList.length > 0) {
    return selectedList;
  }

  return getTopPermissionDelegates(params.roles, params.users, 3).map((candidate) => ({
    ...candidate,
    source: 'auto_top3',
  }));
}

export function evaluateSafetyValveVoteQuorum(params: {
  electors: Pick<SafetyValveElector, 'uid'>[];
  votes?: Record<string, string> | null;
  proposedPresidentUid?: string | null;
}): SafetyValveVoteQuorum {
  const electorUids = params.electors.map((e) => e.uid);
  const electorSet = new Set(electorUids);
  const requiredVotes = electorUids.length >= 3 ? 2 : Math.max(1, electorUids.length);
  const candidateUid = (params.proposedPresidentUid ?? '').trim();

  const voterUids: string[] = [];
  if (candidateUid && params.votes) {
    for (const [voterUid, votedForUid] of Object.entries(params.votes)) {
      if (electorSet.has(voterUid) && votedForUid === candidateUid) {
        voterUids.push(voterUid);
      }
    }
  }

  return {
    requiredVotes,
    currentVotes: voterUids.length,
    reached: Boolean(candidateUid) && electorUids.length > 0 && voterUids.length >= requiredVotes,
    electorUids,
    voterUids,
  };
}

export function canParticipateInSafetyValveVote(params: {
  actorUid: string | null;
  roles: Pick<
    RoleAssignment,
    'uid' | 'role' | 'grantedPermissions' | 'displayName' | 'lastActiveAt' | 'updatedAt'
  >[];
  users?: Pick<UserProfile, 'uid' | 'membershipStatus' | 'fullName'>[];
  governance?: Pick<
    SafetyValveGovernance,
    'primaryPresidentUid' | 'selectedGuardianUids' | 'activeVote'
  > | null;
  nowMs?: number;
}): {
  allowed: boolean;
  reason?: string;
  inactivity: PresidentInactivityStatus;
  electors: SafetyValveElector[];
  quorum: SafetyValveVoteQuorum;
} {
  const nowMs = params.nowMs ?? Date.now();
  const inactivity = evaluatePresidentInactivity(
    params.roles,
    params.governance?.primaryPresidentUid,
    nowMs
  );
  const electors = resolveSafetyValveElectors({
    roles: params.roles,
    users: params.users,
    selectedGuardianUids: params.governance?.selectedGuardianUids,
  });
  const quorum = evaluateSafetyValveVoteQuorum({
    electors,
    votes: params.governance?.activeVote?.votes,
    proposedPresidentUid: params.governance?.activeVote?.proposedPresidentUid,
  });

  if (!inactivity.hasPresident) {
    return {
      allowed: false,
      reason: 'لا يوجد حساب رئيس مسجل حالياً.',
      inactivity,
      electors,
      quorum,
    };
  }
  if (!inactivity.isInactive14Days) {
    return {
      allowed: false,
      reason: `حساب الرئيس نشط حالياً (متبقي ${inactivity.remainingDays} يوم من أصل 14 يوماً لتفعيل تصويت استمرارية الرئاسة).`,
      inactivity,
      electors,
      quorum,
    };
  }
  if (electors.length === 0) {
    return {
      allowed: false,
      reason: 'لا توجد حسابات مؤهلة ضمن قائمة مسؤولي استمرارية الرئاسة حالياً.',
      inactivity,
      electors,
      quorum,
    };
  }
  if (!params.actorUid || !electors.some((e) => e.uid === params.actorUid)) {
    return {
      allowed: false,
      reason: 'التصويت على استمرارية الرئاسة بعد أسبوعين متاح للمسؤولين الثلاثة المعتمدين فقط.',
      inactivity,
      electors,
      quorum,
    };
  }

  return {
    allowed: true,
    inactivity,
    electors,
    quorum,
  };
}

export function canDeleteUserAccount(params: {
  actorRole: UserRole;
  actorUid: string | null;
  targetUid: string;
  targetRole: UserRole;
  allRoles: { uid: string; role: UserRole }[];
}): { allowed: boolean; reason?: string; handoffToUid?: string } {
  if (params.actorRole !== 'super_admin') {
    return {
      allowed: false,
      reason: 'صلاحية حذف الحسابات متاحة لرئيس الاتحاد فقط.',
    };
  }
  if (params.actorUid && params.actorUid === params.targetUid) {
    return {
      allowed: false,
      reason: 'لا يمكنك حذف حسابك الشخصي النشط حالياً.',
    };
  }
  if (params.targetRole === 'super_admin') {
    return {
      allowed: false,
      reason: 'لا يمكن التعديل على حساب رئيس الاتحاد أو حذفه إلا من الرئيس نفسه فقط.',
    };
  }
  return { allowed: true };
}

export function canChangeUserRole(params: {
  actorRole: UserRole;
  actorUid?: string | null;
  targetUid: string;
  currentTargetRole: UserRole;
  nextRole: UserRole;
  allRoles: { uid: string; role: UserRole }[];
}): { allowed: boolean; reason?: string; handoffToUid?: string } {
  if (!canAssignRoles(params.actorRole)) {
    return {
      allowed: false,
      reason: 'صلاحية تعديل الأدوار متاحة لرئيس الاتحاد فقط.',
    };
  }

  if (
    params.currentTargetRole === 'super_admin' &&
    params.actorUid !== undefined &&
    params.actorUid !== params.targetUid
  ) {
    return {
      allowed: false,
      reason: 'لا يمكن التعديل على حساب رئيس الاتحاد أو صلاحياته إلا من الرئيس نفسه فقط.',
    };
  }

  if (params.currentTargetRole === 'super_admin' && params.nextRole !== 'super_admin') {
    const otherSuperAdmin = params.allRoles.find(
      (r) => r.uid !== params.targetUid && r.role === 'super_admin'
    );
    if (!otherSuperAdmin) {
      return {
        allowed: false,
        reason:
          'لا يمكن تغيير منصب «رئيس الاتحاد» أو التنازل عنه إلا بعد منح صفة «رئيس الاتحاد / المشرف العام» لحساب آخر أولاً.',
      };
    }
    return {
      allowed: true,
      handoffToUid: otherSuperAdmin.uid,
    };
  }

  return { allowed: true };
}
