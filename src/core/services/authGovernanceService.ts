/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: purgeLegacyDemoSeedData، ensureInitialSeedForAdmin، ensureUserRoleDoc، resendUserVerificationEmail، refreshCurrentAuthUser
 */
import {
  createUserWithEmailAndPassword,
  deleteUser,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { toIsoString } from './firebaseUtils';
import { sendUserDirectNotification } from './domain/directNotificationHelper';
import { buildRoleChangeAlert } from '../../utils/communications/notificationEvents';
import {
  LEGACY_DEMO_SEED_IDS,
  SEED_COMMITTEES,
  SEED_UNION_SETTINGS,
} from '../../data/seedData';
import { auth, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  DepartmentName,
  MembershipStatus,
  PermissionKey,
  RoleAssignment,
  SafetyValveGovernance,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError, mapFirebaseAuthErrorCode } from '../../utils/core/errorMessages';
import {
  extractAcademicYearFromTerm,
  generateMembershipCardNumber,
  resolveIssuedYearLabel,
} from '../../utils/management/metrics';
import {
  evaluateSafetyValveVoteQuorum,
  getRoleLabel,
  isBootstrappedAdminEmail,
  normalizeStudentId,
  normalizeUsername,
  resolveEffectiveUserRole,
  shouldAutoPromoteBootstrappedAdmin,
  type SafetyValveElector,
} from '../../utils/rbac/rbac';
import {
  buildSanitizedUnionSettingsPayload,
  hasLegacyOrInvalidUnionSettingsFields,
} from '../../utils/portal/unionSettings';
import {
  deleteDocIfExists,
  recordAuditLog,
  REVOKED_ACCOUNT_ERROR_CODE,
  syncMemberDirectoryEntry,
  writeUnionSettingsNormalized,
} from './serviceHelpers';

export async function purgeLegacyDemoSeedData(uid: string): Promise<number> {
  let deletedCount = 0;

  const collectionsToClean: [string, string[]][] = [
    ['events', LEGACY_DEMO_SEED_IDS.events],
    ['tasks', LEGACY_DEMO_SEED_IDS.tasks],
    ['media_gallery', LEGACY_DEMO_SEED_IDS.media_gallery],
    ['archive_docs', LEGACY_DEMO_SEED_IDS.archive_docs],
    ['notifications', LEGACY_DEMO_SEED_IDS.notifications],
    ['task_forces', LEGACY_DEMO_SEED_IDS.task_forces],
    ['council_profiles', LEGACY_DEMO_SEED_IDS.council_profiles],
    ['initiatives', LEGACY_DEMO_SEED_IDS.initiatives],
    ['card_verifications', LEGACY_DEMO_SEED_IDS.card_verifications],
  ];

  for (const [col, ids] of collectionsToClean) {
    for (const id of ids) {
      try {
        if (await deleteDocIfExists(`${col}/${id}`)) {
          deletedCount += 1;
        }
      } catch {
        // Ignore absent or protected items safely
      }
    }
  }

  await writeUnionSettingsNormalized({
    actorUid: uid,
    actorEmail: auth.currentUser?.email,
    allowSuperAdminHeal: true,
    patch: { demoDataPurged: true },
    scopedFields: { demoDataPurged: true },
  });

  return deletedCount;
}

export async function ensureInitialSeedForAdmin(uid: string, email?: string | null): Promise<void> {
  if (!isBootstrappedAdminEmail(email)) {
    return;
  }
  let currentStep = 'committees';
  try {
    const existingCommittees = await getDocs(collection(db, 'committees'));
    if (existingCommittees.empty) {
      const batch = writeBatch(db);
      for (const c of SEED_COMMITTEES) {
        batch.set(doc(db, 'committees', c.id), c);
      }
      await batch.commit();
    }

    currentStep = 'union_settings/general';
    const settingsRef = doc(db, 'union_settings', 'general');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      const cleanPayload = buildSanitizedUnionSettingsPayload({
        existing: SEED_UNION_SETTINGS,
        patch: { demoDataPurged: true },
        actorUid: uid,
      });
      await setDoc(settingsRef, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      const rawData = settingsSnap.data() as Record<string, unknown>;
      const needsHeal =
        hasLegacyOrInvalidUnionSettingsFields(rawData) ||
        !Array.isArray(rawData.departments) ||
        rawData.departments.length === 0;
      if (needsHeal) {
        const repaired = buildSanitizedUnionSettingsPayload({
          existing: rawData,
          patch: { demoDataPurged: rawData.demoDataPurged === true },
          actorUid: uid,
        });
        await setDoc(settingsRef, {
          ...repaired,
          updatedAt: serverTimestamp(),
        });
      }
      if (rawData.demoDataPurged !== true) {
        await purgeLegacyDemoSeedData(uid);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, currentStep);
  }
}

export async function ensureUserRoleDoc(
  uid: string,
  email?: string | null,
  displayName?: string | null
): Promise<RoleAssignment> {
  const roleRef = doc(db, 'roles', uid);
  const revokedRef = doc(db, 'revoked_accounts', uid);
  const cleanName = displayName?.trim();
  try {
    const revokedSnap = await getDoc(revokedRef).catch(() => null);
    if (revokedSnap?.exists() && !isBootstrappedAdminEmail(email)) {
      throw new Error(REVOKED_ACCOUNT_ERROR_CODE);
    }

    const snap = await getDoc(roleRef);
    if (snap.exists()) {
      const data = snap.data() as RoleAssignment;
      if (shouldAutoPromoteBootstrappedAdmin(data, email)) {
        await setDoc(roleRef, {
          uid,
          role: 'super_admin',
          ...(cleanName ? { displayName: cleanName } : data.displayName ? { displayName: data.displayName } : {}),
          ...(data.committeeId ? { committeeId: data.committeeId } : {}),
          grantedPermissions: data.grantedPermissions ?? [],
          assignedBy: uid,
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          ...data,
          role: 'super_admin',
          ...(cleanName ? { displayName: cleanName } : {}),
          lastActiveAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...data,
        role: resolveEffectiveUserRole(data, email),
        ...(data.lastActiveAt ? { lastActiveAt: toIsoString(data.lastActiveAt) } : {}),
        updatedAt: toIsoString(data.updatedAt),
      };
    }
    const defaultRole: UserRole = isBootstrappedAdminEmail(email) ? 'super_admin' : 'student';
    await setDoc(roleRef, {
      uid,
      role: defaultRole,
      ...(cleanName ? { displayName: cleanName } : {}),
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      role: defaultRole,
      ...(cleanName ? { displayName: cleanName } : {}),
      grantedPermissions: [],
      lastActiveAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && error.message === REVOKED_ACCOUNT_ERROR_CODE) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `roles/${uid}`);
  }
}

export async function resendUserVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يجب تسجيل الدخول أولاً لإرسال رابط تأكيد البريد الإلكتروني.');
  }
  await sendEmailVerification(user);
}

export async function refreshCurrentAuthUser(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  await reload(user);
  return Boolean(auth.currentUser?.emailVerified);
}

export async function touchUserActivity(
  uid: string,
  displayName?: string | null
): Promise<void> {
  const cleanName = displayName?.trim();
  try {
    await updateDoc(doc(db, 'roles', uid), {
      ...(cleanName ? { displayName: cleanName } : {}),
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking activity heartbeat
  }
}

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const mapped = mapFirebaseAuthErrorCode(code);
  if (mapped) return mapped;
  return formatFirestoreUiError(error, 'تعذر إتمام عملية المصادقة؛ يرجى المحاولة مرة أخرى.');
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const normalized = normalizeUsername(username);
  if (!normalized) return false;
  const snap = await getDoc(doc(db, 'username_lookup', normalized));
  return !snap.exists();
}

export async function resolveEmailByUsername(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  const normalized = normalizeUsername(trimmed);
  const snap = await getDoc(doc(db, 'username_lookup', normalized));
  if (!snap.exists()) {
    throw new Error('اسم المستخدم غير مسجل في النظام.');
  }
  const data = snap.data() as { email?: string };
  if (!data.email) {
    throw new Error('تعذر العثور على البريد المرتبط باسم المستخدم.');
  }
  return data.email;
}

export async function signInWithUsernameOrEmail(
  identifier: string,
  password: string
): Promise<void> {
  try {
    const email = await resolveEmailByUsername(identifier);
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    if (error instanceof Error && error.message.includes('اسم المستخدم')) {
      throw error;
    }
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function sendPasswordResetForIdentifier(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    throw new Error('يرجى إدخال اسم المستخدم أو البريد الإلكتروني.');
  }
  if (trimmed.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    throw new Error('صيغة البريد الإلكتروني غير صالحة؛ يرجى كتابة بريد صحيح.');
  }
  try {
    const email = await resolveEmailByUsername(trimmed);
    await sendPasswordResetEmail(auth, email);
    return email;
  } catch (error) {
    if (error instanceof Error && error.message.includes('اسم المستخدم')) {
      throw error;
    }
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function isStudentIdAvailable(studentId: string, currentUid?: string): Promise<boolean> {
  const normSid = normalizeStudentId(studentId);
  if (!normSid || normSid.length < 4 || normSid.length > 24 || !/^[A-Za-z0-9_\-]+$/.test(normSid)) {
    return false;
  }
  const snap = await getDoc(doc(db, 'student_id_lookup', normSid));
  if (!snap.exists()) return true;
  const data = snap.data() as { uid?: string };
  return Boolean(currentUid && data.uid === currentUid);
}

export async function registerMemberWithCredentials(params: {
  fullName: string;
  email: string;
  username: string;
  password: string;
  studentId: string;
  phone?: string;
  department: UserProfile['department'];
  semester: string;
  committeeInterest?: string;
  activeTermLabel?: string;
}): Promise<void> {
  const normalizedUsername = normalizeUsername(params.username);
  const normalizedEmail = params.email.trim().toLowerCase();
  const normStudentId = normalizeStudentId(params.studentId);

  let available = false;
  try {
    available = await isUsernameAvailable(normalizedUsername);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `username_lookup/${normalizedUsername}`);
  }
  if (!available) {
    throw new Error('اسم المستخدم مستخدم بالفعل؛ يرجى اختيار اسم مستخدم آخر.');
  }

  let sidAvailable = false;
  try {
    sidAvailable = await isStudentIdAvailable(normStudentId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `student_id_lookup/${normStudentId}`);
  }
  if (!sidAvailable) {
    throw new Error('رقم القيد الجامعي مسجل لحساب آخر بالفعل.');
  }

  let createdCredUser: Awaited<ReturnType<typeof createUserWithEmailAndPassword>>['user'] | null = null;
  let uid = '';
  let tokenEmail = normalizedEmail;
  try {
    const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, params.password);
    createdCredUser = cred.user;
    uid = cred.user.uid;
    tokenEmail = cred.user.email ?? normalizedEmail;
    await updateProfile(cred.user, { displayName: params.fullName.trim() }).catch(() => {});
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }

  const isAdminUser =
    isBootstrappedAdminEmail(tokenEmail) && Boolean(createdCredUser?.emailVerified);
  const status: MembershipStatus = isAdminUser ? 'active' : 'pending';
  const cardYear = extractAcademicYearFromTerm(params.activeTermLabel);
  const initialCardNumber = isAdminUser
    ? generateMembershipCardNumber(normStudentId, cardYear)
    : 'PENDING-0000';
  const issuedYearLabel = resolveIssuedYearLabel(params.activeTermLabel);
  const cleanCommitteeInterest = (params.committeeInterest ?? '').trim().slice(0, 80);

  try {
    const batch = writeBatch(db);
    const roleRef = doc(db, 'roles', uid);
    const existingRole = await getDoc(roleRef);
    if (!existingRole.exists()) {
      batch.set(roleRef, {
        uid,
        role: isAdminUser ? 'super_admin' : 'student',
        displayName: params.fullName.trim(),
        lastActiveAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'username_lookup', normalizedUsername), {
      username: normalizedUsername,
      email: tokenEmail,
      uid,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'student_id_lookup', normStudentId), {
      studentId: normStudentId,
      uid,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid), {
      uid,
      fullName: params.fullName.trim(),
      email: tokenEmail,
      username: normalizedUsername,
      studentId: normStudentId,
      phone: (params.phone ?? '').trim(),
      department: params.department,
      semester: params.semester.trim(),
      committeeInterest: cleanCommitteeInterest,
      membershipStatus: status,
      cardNumber: initialCardNumber,
      cardRevision: 0,
      cardDelivered: false,
      readNotificationIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (isAdminUser) {
      batch.set(doc(db, 'card_verifications', initialCardNumber), {
        cardNumber: initialCardNumber,
        uid,
        holderName: params.fullName.trim(),
        department: params.department,
        roleTitle: 'رئيس الاتحاد / المشرف العام',
        status: 'active',
        issuedYear: issuedYearLabel,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'member_directory', uid), {
        uid,
        fullName: params.fullName.trim().slice(0, 120),
        department: params.department.trim().slice(0, 80),
        committeeInterest: cleanCommitteeInterest,
        role: 'super_admin',
        membershipStatus: 'active',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    if (createdCredUser && !createdCredUser.emailVerified) {
      await sendEmailVerification(createdCredUser).catch(() => {});
    }
  } catch (error) {
    if (createdCredUser) {
      await deleteUser(createdCredUser).catch(() => {});
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function assignUserRoleAndPermissions(params: {
  targetUid: string;
  targetName?: string;
  targetDepartment?: DepartmentName;
  targetCommitteeInterest?: string;
  targetCommitteeName?: string;
  targetMembershipStatus?: MembershipStatus;
  role: UserRole;
  grantedPermissions: PermissionKey[];
  committeeId?: string;
  assignedByUid: string;
  handoffToUid?: string;
}): Promise<void> {
  try {
    let resolvedHandoffToUid = params.handoffToUid;
    const currentSnap = await getDoc(doc(db, 'roles', params.targetUid));
    const previousRole: UserRole = currentSnap.exists()
      ? (currentSnap.data() as RoleAssignment).role
      : 'student';
    if (params.role !== 'super_admin' && previousRole === 'super_admin') {
      const superAdminsSnap = await getDocs(
        query(collection(db, 'roles'), where('role', '==', 'super_admin'))
      );
      const otherSuperAdmin = superAdminsSnap.docs.find((d) => d.id !== params.targetUid);
      if (!otherSuperAdmin) {
        throw new Error(
          'لا يمكن تغيير منصب «رئيس الاتحاد» أو التنازل عنه إلا بعد منح صفة «رئيس الاتحاد / المشرف العام» لحساب آخر أولاً.'
        );
      }
      resolvedHandoffToUid = otherSuperAdmin.id;
    }

    const existingRoleData = currentSnap.exists()
      ? (currentSnap.data() as RoleAssignment)
      : null;

    await setDoc(doc(db, 'roles', params.targetUid), {
      uid: params.targetUid,
      role: params.role,
      ...(existingRoleData?.displayName
        ? { displayName: existingRoleData.displayName }
        : params.targetName
          ? { displayName: params.targetName.trim() }
          : {}),
      ...(existingRoleData?.lastActiveAt
        ? { lastActiveAt: existingRoleData.lastActiveAt }
        : {}),
      grantedPermissions: params.grantedPermissions,
      ...(params.committeeId?.trim() ? { committeeId: params.committeeId.trim() } : {}),
      assignedBy: params.assignedByUid,
      ...(resolvedHandoffToUid ? { handoffToUid: resolvedHandoffToUid } : {}),
      updatedAt: serverTimestamp(),
    });

    if (params.targetName && params.targetDepartment) {
      await syncMemberDirectoryEntry({
        uid: params.targetUid,
        fullName: params.targetName,
        department: params.targetDepartment,
        committeeInterest: params.targetCommitteeInterest,
        role: params.role,
        membershipStatus: params.targetMembershipStatus ?? 'active',
      });
    }

    await recordAuditLog({
      action: `تحديث الدور الإداري (${getRoleLabel(params.role)})`,
      actorUid: params.assignedByUid,
      targetLabel: params.targetName || params.targetUid,
      details: `صلاحيات: ${params.grantedPermissions.length}${params.committeeId ? ` | اللجنة: ${params.committeeId}` : ''}`,
    });

    await sendUserDirectNotification({
      spec: buildRoleChangeAlert({
        targetUid: params.targetUid,
        targetName: params.targetName,
        previousRole,
        nextRole: params.role,
        permissionsCount: params.grantedPermissions.length,
        committeeName: params.targetCommitteeName ?? params.targetCommitteeInterest,
      }),
      authorUid: params.assignedByUid,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('رئيس الاتحاد')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `roles/${params.targetUid}`);
  }
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateRandomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function saveSafetyValveGuardians(params: {
  primaryPresidentUid: string;
  selectedGuardianUids: string[];
  updatedByUid: string;
}): Promise<void> {
  const ref = doc(db, 'union_governance', 'safety_valve');
  try {
    const snap = await getDoc(ref);
    const prev = snap.exists() ? (snap.data() as Partial<SafetyValveGovernance>) : {};
    await setDoc(ref, {
      id: 'safety_valve',
      primaryPresidentUid: params.primaryPresidentUid,
      selectedGuardianUids: Array.from(new Set(params.selectedGuardianUids.filter(Boolean))).slice(0, 3),
      ...(prev.emergencySalt ? { emergencySalt: prev.emergencySalt } : {}),
      ...(prev.isRecoveryConfigured !== undefined ? { isRecoveryConfigured: prev.isRecoveryConfigured } : {}),
      ...(prev.activeVote !== undefined ? { activeVote: prev.activeVote } : {}),
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: 'تحديث حراس صمام الأمان الدستوري',
      actorUid: params.updatedByUid,
      targetLabel: `عدد الحراس: ${Math.min(3, new Set(params.selectedGuardianUids.filter(Boolean)).size)}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_governance/safety_valve');
  }
}

export async function setEmergencyRecoveryKey(params: {
  passphrase: string;
  primaryPresidentUid: string;
  updatedByUid: string;
}): Promise<void> {
  const secret = params.passphrase.trim();
  if (secret.length < 12 || secret.length > 128) {
    throw new Error('عبارة الاسترداد السرية يجب أن تكون بين 12 و128 خانة.');
  }
  const salt = generateRandomSalt();
  const hashHex = await sha256Hex(`${secret}:${salt}`);

  try {
    const valveRef = doc(db, 'union_governance', 'safety_valve');
    const valveSnap = await getDoc(valveRef);
    const prev = valveSnap.exists() ? (valveSnap.data() as Partial<SafetyValveGovernance>) : {};

    const batch = writeBatch(db);
    batch.set(doc(db, 'union_governance', 'emergency_key'), {
      id: 'emergency_key',
      salt,
      hashHex,
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
    batch.set(valveRef, {
      id: 'safety_valve',
      primaryPresidentUid: prev.primaryPresidentUid ?? params.primaryPresidentUid,
      selectedGuardianUids: prev.selectedGuardianUids ?? [],
      emergencySalt: salt,
      isRecoveryConfigured: true,
      ...(prev.activeVote !== undefined ? { activeVote: prev.activeVote } : {}),
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await recordAuditLog({
      action: 'تحديث مفتاح الاسترداد السري للرئيس',
      actorUid: params.updatedByUid,
      targetLabel: 'union_governance/emergency_key',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_governance/emergency_key');
  }
}

export async function castSafetyValveVote(params: {
  voterUid: string;
  proposedPresidentUid: string;
  proposedPresidentName: string;
  electors: SafetyValveElector[];
  currentGovernance: SafetyValveGovernance | null;
  primaryPresidentUid: string;
}): Promise<{ promoted: boolean; currentVotes: number; requiredVotes: number }> {
  const prevVote = params.currentGovernance?.activeVote;
  const sameCandidate = prevVote?.proposedPresidentUid === params.proposedPresidentUid;
  const nextVotes: Record<string, string> = {
    ...(sameCandidate ? prevVote?.votes ?? {} : {}),
    [params.voterUid]: params.proposedPresidentUid,
  };

  const quorum = evaluateSafetyValveVoteQuorum({
    electors: params.electors,
    votes: nextVotes,
    proposedPresidentUid: params.proposedPresidentUid,
  });

  const nextActiveVote = {
    proposedPresidentUid: params.proposedPresidentUid,
    proposedPresidentName: params.proposedPresidentName,
    openedByUid: sameCandidate && prevVote?.openedByUid ? prevVote.openedByUid : params.voterUid,
    openedAt: sameCandidate && prevVote?.openedAt ? prevVote.openedAt : new Date().toISOString(),
    votes: nextVotes,
  };

  try {
    const batch = writeBatch(db);
    const valveRef = doc(db, 'union_governance', 'safety_valve');
    if (params.currentGovernance) {
      batch.update(valveRef, {
        activeVote: nextActiveVote,
        updatedByUid: params.voterUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(valveRef, {
        id: 'safety_valve',
        primaryPresidentUid: params.primaryPresidentUid,
        selectedGuardianUids: [],
        activeVote: nextActiveVote,
        updatedByUid: params.voterUid,
        updatedAt: serverTimestamp(),
      });
    }

    if (quorum.reached) {
      batch.update(doc(db, 'roles', params.proposedPresidentUid), {
        role: 'super_admin',
        assignedBy: params.voterUid,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    await recordAuditLog({
      action: quorum.reached ? 'تنصيب رئيس بالتصويت الدستوري (صمام الأمان)' : 'تصويت في صمام الأمان',
      actorUid: params.voterUid,
      targetLabel: params.proposedPresidentName,
      details: `الأصوات: ${quorum.currentVotes}/${quorum.requiredVotes}`,
    });
    return {
      promoted: quorum.reached,
      currentVotes: quorum.currentVotes,
      requiredVotes: quorum.requiredVotes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_governance/safety_valve');
  }
}

export async function claimPresidentWithSecretKey(params: {
  uid: string;
  displayName?: string | null;
  passphrase: string;
}): Promise<void> {
  const secret = params.passphrase.trim();
  if (secret.length < 6) {
    throw new Error('يرجى إدخال رمز الاسترداد السري كاملاً.');
  }
  const roleRef = doc(db, 'roles', params.uid);
  const roleSnap = await getDoc(roleRef);
  const cleanName = params.displayName?.trim();

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'emergency_claims', params.uid), {
      uid: params.uid,
      secretAttempt: secret,
      createdAt: serverTimestamp(),
    });
    if (roleSnap.exists()) {
      const existing = roleSnap.data() as RoleAssignment;
      batch.update(roleRef, {
        role: 'super_admin',
        assignedBy: params.uid,
        ...(cleanName && !existing.displayName ? { displayName: cleanName } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(roleRef, {
        uid: params.uid,
        role: 'super_admin',
        ...(cleanName ? { displayName: cleanName } : {}),
        assignedBy: params.uid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await recordAuditLog({
      action: 'استرداد رئاسة الاتحاد بمفتاح الطوارئ',
      actorUid: params.uid,
      actorName: cleanName,
      targetLabel: cleanName || params.uid,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (msg.toLowerCase().includes('permission')) {
      throw new Error('الرمز السري للاسترداد غير صحيح أو لم يتم ضبط رمز طوارئ مسبقاً.');
    }
    handleFirestoreError(error, OperationType.WRITE, `emergency_claims/${params.uid}`);
  }
}

export async function deleteUserAccount(params: {
  targetUid: string;
  targetRole: UserRole;
  assignedByUid: string;
  handoffToUid?: string;
  cardNumber?: string;
  username?: string;
  studentId?: string;
}): Promise<void> {
  try {
    if (params.targetRole === 'super_admin') {
      if (!params.handoffToUid || params.handoffToUid === params.targetUid) {
        throw new Error(
          'لا يمكن حذف حساب «رئيس الاتحاد» الوحيد إلا بعد منح صفة «رئيس الاتحاد / المشرف العام» لحساب آخر أولاً.'
        );
      }
      await setDoc(doc(db, 'roles', params.targetUid), {
        uid: params.targetUid,
        role: 'student',
        grantedPermissions: [],
        assignedBy: params.assignedByUid,
        handoffToUid: params.handoffToUid,
        updatedAt: serverTimestamp(),
      });
    }

    const batch = writeBatch(db);
    let opCount = 0;
    const queuedPaths = new Set<string>();
    const queueDelete = (colName: string, docId: string) => {
      const key = `${colName}/${docId}`;
      if (queuedPaths.has(key)) return;
      queuedPaths.add(key);
      batch.delete(doc(db, colName, docId));
      opCount += 1;
    };

    const userRef = doc(db, 'users', params.targetUid);
    const userSnap = await getDoc(userRef);
    const resolvedStudentId =
      params.studentId ||
      (userSnap.exists() ? (userSnap.data() as UserProfile).studentId : undefined);
    const resolvedName =
      userSnap.exists() ? (userSnap.data() as UserProfile).fullName : params.targetUid;

    if (userSnap.exists()) {
      queueDelete('users', params.targetUid);
    }

    const roleRef = doc(db, 'roles', params.targetUid);
    if ((await getDoc(roleRef)).exists()) {
      queueDelete('roles', params.targetUid);
    }

    const dirRef = doc(db, 'member_directory', params.targetUid);
    if ((await getDoc(dirRef)).exists()) {
      queueDelete('member_directory', params.targetUid);
    }

    if (resolvedStudentId) {
      const normSid = normalizeStudentId(resolvedStudentId);
      if (normSid) {
        const sidRef = doc(db, 'student_id_lookup', normSid);
        const sidSnap = await getDoc(sidRef);
        if (sidSnap.exists() && (sidSnap.data() as { uid?: string }).uid === params.targetUid) {
          queueDelete('student_id_lookup', normSid);
        }
      }
    }

    if (params.username) {
      const normalized = normalizeUsername(params.username);
      if (normalized) {
        const unameRef = doc(db, 'username_lookup', normalized);
        if ((await getDoc(unameRef)).exists()) {
          queueDelete('username_lookup', normalized);
        }
      }
    }

    const unameSnap = await getDocs(
      query(collection(db, 'username_lookup'), where('uid', '==', params.targetUid))
    );
    unameSnap.docs.forEach((d) => queueDelete('username_lookup', d.id));

    if (
      params.cardNumber &&
      params.cardNumber !== 'PENDING-0000' &&
      params.cardNumber !== 'PENDING-APPROVAL'
    ) {
      const cardRef = doc(db, 'card_verifications', params.cardNumber);
      if ((await getDoc(cardRef)).exists()) {
        queueDelete('card_verifications', params.cardNumber);
      }
    }

    const cardsSnap = await getDocs(
      query(collection(db, 'card_verifications'), where('uid', '==', params.targetUid))
    );
    cardsSnap.docs.forEach((d) => queueDelete('card_verifications', d.id));

    const pcrSnap = await getDocs(
      query(collection(db, 'profile_change_requests'), where('applicantUid', '==', params.targetUid))
    );
    pcrSnap.docs.forEach((d) => queueDelete('profile_change_requests', d.id));

    const lcrSnap = await getDocs(
      query(collection(db, 'lost_card_requests'), where('applicantUid', '==', params.targetUid))
    );
    lcrSnap.docs.forEach((d) => queueDelete('lost_card_requests', d.id));

    const appSnap = await getDocs(
      query(collection(db, 'initiative_applications'), where('applicantUid', '==', params.targetUid))
    );
    appSnap.docs.forEach((d) => queueDelete('initiative_applications', d.id));

    batch.set(doc(db, 'revoked_accounts', params.targetUid), {
      uid: params.targetUid,
      revokedByUid: params.assignedByUid,
      revokedAt: serverTimestamp(),
    });
    opCount += 1;

    if (opCount > 0) {
      await batch.commit();
    }

    await recordAuditLog({
      action: 'حذف حساب عضو/طالب نهائياً',
      actorUid: params.assignedByUid,
      targetLabel: resolvedName,
      details: resolvedStudentId ? `رقم القيد: ${resolvedStudentId}` : undefined,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('رئيس الاتحاد')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, `users/${params.targetUid}`);
  }
}
