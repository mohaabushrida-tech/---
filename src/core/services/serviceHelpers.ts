/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: REVOKED_ACCOUNT_ERROR_CODE، recordAuditLog، syncMemberDirectoryEntry، backfillMemberDirectory، deleteDocIfExists
 */
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { SEED_UNION_SETTINGS } from '../../data/seedData';
import { auth, db } from '../../lib/firebase';
import type {
  DepartmentName,
  MembershipStatus,
  RoleAssignment,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { isBootstrappedAdminEmail } from '../../utils/rbac/rbac';
import { buildSanitizedUnionSettingsPayload } from '../../utils/portal/unionSettings';

export const REVOKED_ACCOUNT_ERROR_CODE = 'ACCOUNT_REVOKED_BY_ADMIN';

export async function recordAuditLog(params: {
  action: string;
  actorUid?: string | null;
  actorName?: string | null;
  targetLabel: string;
  details?: string;
}): Promise<void> {
  const actorUid = params.actorUid || auth.currentUser?.uid;
  if (!actorUid) return;
  const actorName =
    (params.actorName?.trim() || auth.currentUser?.displayName?.trim() || 'مسؤول الاتحاد').slice(
      0,
      120
    );
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      id,
      action: params.action.trim().slice(0, 100),
      actorUid,
      actorName,
      targetLabel: params.targetLabel.trim().slice(0, 160),
      ...(params.details?.trim() ? { details: params.details.trim().slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit trail so primary governance operations never fail
  }
}

export async function syncMemberDirectoryEntry(params: {
  uid: string;
  fullName: string;
  department: DepartmentName;
  committeeInterest?: string;
  role: UserRole;
  membershipStatus: MembershipStatus;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'member_directory', params.uid), {
      uid: params.uid,
      fullName: params.fullName.trim().slice(0, 120),
      department: params.department.trim().slice(0, 80),
      committeeInterest: (params.committeeInterest ?? '').trim().slice(0, 80),
      role: params.role,
      membershipStatus: params.membershipStatus,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking directory mirror sync
  }
}

export async function backfillMemberDirectory(
  users: UserProfile[],
  roles: RoleAssignment[]
): Promise<number> {
  const roleMap = new Map(roles.map((r) => [r.uid, r.role]));
  const activeUsers = users.filter((u) => u.membershipStatus === 'active');
  let synced = 0;
  for (const u of activeUsers) {
    await syncMemberDirectoryEntry({
      uid: u.uid,
      fullName: u.fullName,
      department: u.department,
      committeeInterest: u.committeeInterest,
      role: roleMap.get(u.uid) ?? 'student',
      membershipStatus: u.membershipStatus,
    });
    synced += 1;
  }
  return synced;
}

export async function deleteDocIfExists(path: string): Promise<boolean> {
  const segments = path.split('/');
  const ref = doc(db, segments[0], ...segments.slice(1));
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return false;
  }
  await deleteDoc(ref);
  return true;
}

export async function writeUnionSettingsNormalized(params: {
  actorUid: string;
  actorEmail?: string | null;
  patch: Parameters<typeof buildSanitizedUnionSettingsPayload>[0]['patch'];
  scopedFields: Record<string, unknown>;
  allowSuperAdminHeal?: boolean;
}): Promise<void> {
  const settingsRef = doc(db, 'union_settings', 'general');
  const snap = await getDoc(settingsRef);

  if (!snap.exists()) {
    const cleanPayload = buildSanitizedUnionSettingsPayload({
      existing: SEED_UNION_SETTINGS,
      patch: params.patch,
      actorUid: params.actorUid,
    });
    await setDoc(settingsRef, {
      ...cleanPayload,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  const rawData = snap.data() as Record<string, unknown>;
  const isBootstrappedOrForced =
    Boolean(params.allowSuperAdminHeal) || isBootstrappedAdminEmail(params.actorEmail);
  let isSuperAdminActor = isBootstrappedOrForced;
  if (!isSuperAdminActor) {
    const roleSnap = await getDoc(doc(db, 'roles', params.actorUid)).catch(() => null);
    isSuperAdminActor = Boolean(roleSnap?.exists() && roleSnap.data()?.role === 'super_admin');
  }

  if (isSuperAdminActor) {
    const repaired = buildSanitizedUnionSettingsPayload({
      existing: rawData,
      patch: params.patch,
      actorUid: params.actorUid,
    });
    await setDoc(settingsRef, {
      ...repaired,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  await updateDoc(settingsRef, {
    ...params.scopedFields,
    updatedByUid: params.actorUid,
    updatedAt: serverTimestamp(),
  });
}
