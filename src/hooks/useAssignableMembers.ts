/**
 * خطاطيف الواجهة المشتركة (React Hooks)
 * أبرز الصادرات: useAssignableMembers
 */
import { useMemo } from 'react';
import type { AssignableTaskMember } from '../workspace/tasks/TaskEditorModal';
import type {
  ActivityTeamCandidate,
  Committee,
  MemberDirectoryEntry,
  RoleAssignment,
  UserProfile,
  UserRole,
} from '../types/itsu';
import { getRoleLabel } from '../utils/rbac/rbac';

interface UseAssignableMembersParams {
  committees: Committee[];
  memberDirectory?: MemberDirectoryEntry[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  prioritizedCommitteeId?: string;
}

export function useAssignableMembers({
  committees,
  memberDirectory = [],
  allUsers,
  allRoles,
  prioritizedCommitteeId,
}: UseAssignableMembersParams) {
  const teamCandidates = useMemo<ActivityTeamCandidate[]>(() => {
    const map = new Map<string, string>();
    for (const u of allUsers) {
      if (u.membershipStatus === 'active') {
        map.set(u.uid, `${u.fullName} (${u.department})`);
      }
    }
    for (const d of memberDirectory) {
      if (d.membershipStatus === 'active' && !map.has(d.uid)) {
        map.set(d.uid, `${d.fullName} (${d.department})`);
      }
    }
    for (const r of allRoles) {
      if (r.displayName && !map.has(r.uid)) {
        map.set(r.uid, r.displayName);
      }
    }
    return Array.from(map.entries())
      .map(([uid, label]) => ({ uid, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'ar'));
  }, [allUsers, memberDirectory, allRoles]);

  const assignableMembers = useMemo<AssignableTaskMember[]>(() => {
    const selectedCommitteeName =
      prioritizedCommitteeId
        ? committees.find((c) => c.id === prioritizedCommitteeId)?.name ?? ''
        : '';
    const roleMap = new Map(allRoles.map((r) => [r.uid, r]));
    const list: (AssignableTaskMember & { committeeMatch: boolean })[] = [];
    const seenUids = new Set<string>();

    const pushMember = (
      uid: string,
      name: string,
      role: UserRole,
      deptOrInterest?: string,
      roleCommitteeId?: string
    ) => {
      if (!uid || seenUids.has(uid)) return;
      seenUids.add(uid);
      const resolvedCommitteeId =
        roleCommitteeId ||
        committees.find((c) => c.name === deptOrInterest)?.id ||
        undefined;
      const matchesCommittee = Boolean(
        prioritizedCommitteeId &&
          ((selectedCommitteeName && deptOrInterest === selectedCommitteeName) ||
            (resolvedCommitteeId && resolvedCommitteeId === prioritizedCommitteeId))
      );
      list.push({
        uid,
        name,
        label: `${name}${deptOrInterest ? ` (${deptOrInterest})` : ''} — ${getRoleLabel(role)}`,
        committeeId: resolvedCommitteeId,
        committeeMatch: matchesCommittee,
      });
    };

    for (const entry of memberDirectory) {
      if (entry.membershipStatus !== 'active') continue;
      const roleRec = roleMap.get(entry.uid);
      const effectiveRole = roleRec?.role ?? entry.role;
      if (prioritizedCommitteeId && effectiveRole === 'student' && !entry.committeeInterest) {
        continue;
      }
      pushMember(
        entry.uid,
        entry.fullName,
        effectiveRole,
        entry.committeeInterest || entry.department,
        roleRec?.committeeId
      );
    }

    for (const u of allUsers) {
      if (u.membershipStatus !== 'active') continue;
      const roleRec = roleMap.get(u.uid);
      const effectiveRole = roleRec?.role ?? 'student';
      if (prioritizedCommitteeId && effectiveRole === 'student' && !u.committeeInterest) {
        continue;
      }
      pushMember(
        u.uid,
        u.fullName,
        effectiveRole,
        u.committeeInterest || u.department,
        roleRec?.committeeId
      );
    }

    for (const r of allRoles) {
      if (prioritizedCommitteeId && r.role === 'student') continue;
      if (!r.displayName && !prioritizedCommitteeId) continue;
      const display = r.displayName?.trim() || `عضو (${r.uid.slice(0, 6)})`;
      pushMember(r.uid, display, r.role, undefined, r.committeeId);
    }

    if (prioritizedCommitteeId) {
      list.sort((a, b) => Number(b.committeeMatch) - Number(a.committeeMatch));
    } else {
      list.sort((a, b) => a.label.localeCompare(b.label, 'ar'));
    }

    return list.map(({ uid, name, label, committeeId }) => ({
      uid,
      name,
      label,
      ...(committeeId ? { committeeId } : {}),
    }));
  }, [allUsers, memberDirectory, allRoles, committees, prioritizedCommitteeId]);

  return {
    teamCandidates,
    assignableMembers,
  };
}
