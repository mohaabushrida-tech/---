/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: upsertStudentMembership، resubmitRejectedMembership، verifyMembershipCard، verifyMembershipCardsBatch، MembershipEmailDispatchResult
 */
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { toIsoString } from './firebaseUtils';
import { auth, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  CardVerification,
  DepartmentName,
  EmailNotificationDeliveryStatus,
  LostCardRequest,
  MembershipStatus,
  ProfileChangeRequest,
  ReplacementPhotoChoice,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import {
  extractAcademicYearFromTerm,
  generateMembershipCardNumber,
  generateReplacementCardNumber,
  resolveIssuedYearLabel,
} from '../../utils/management/metrics';
import { buildMembershipStatusEmailPayload } from '../../utils/communications/emailNotifications';
import { mergeReadNotificationIds } from '../../utils/communications/notifications';
import {
  buildCardEventAlert,
  buildCommitteeAssignmentAlert,
  buildMembershipDecisionAlert,
  buildProfileChangeDecisionAlert,
} from '../../utils/communications/notificationEvents';
import {
  extractCardCodeFromQrPayload,
  isValidCardCodeFormat,
  parseBulkCardCodes,
  type BulkCardVerificationItem,
} from '../../utils/media/cardVerification';
import {
  getRoleLabel,
  normalizeStudentId,
  normalizeUsername,
} from '../../utils/rbac/rbac';
import { isStudentIdAvailable, isUsernameAvailable } from './authGovernanceService';
import { sendUserDirectNotification } from './domain/directNotificationHelper';
import { recordAuditLog, syncMemberDirectoryEntry } from './serviceHelpers';

export async function upsertStudentMembership(params: {
  uid: string;
  email: string;
  username?: string;
  fullName: string;
  studentId: string;
  phone?: string;
  department: UserProfile['department'];
  semester: string;
  committeeInterest?: string;
  cardNumber: string;
  activeTermLabel?: string;
  isNew: boolean;
  isAdminUser: boolean;
}): Promise<void> {
  const userPath = `users/${params.uid}`;
  const cardPath = `card_verifications/${params.cardNumber}`;
  const normalizedUsername = params.username ? normalizeUsername(params.username) : '';
  const normStudentId = normalizeStudentId(params.studentId);
  const cleanCommitteeInterest = (params.committeeInterest ?? '').trim().slice(0, 80);

  try {
    if (params.isNew) {
      if (normalizedUsername) {
        const available = await isUsernameAvailable(normalizedUsername);
        if (!available) {
          throw new Error('اسم المستخدم مستخدم بالفعل؛ يرجى اختيار اسم مستخدم آخر.');
        }
        await setDoc(doc(db, 'username_lookup', normalizedUsername), {
          username: normalizedUsername,
          email: params.email.trim().toLowerCase(),
          uid: params.uid,
          createdAt: serverTimestamp(),
        });
      }

      const sidAvailable = await isStudentIdAvailable(normStudentId, params.uid);
      if (!sidAvailable) {
        throw new Error('رقم القيد الجامعي مسجل لحساب آخر بالفعل.');
      }
      await setDoc(doc(db, 'student_id_lookup', normStudentId), {
        studentId: normStudentId,
        uid: params.uid,
        createdAt: serverTimestamp(),
      });

      const status: MembershipStatus = params.isAdminUser ? 'active' : 'pending';
      const initialCardNumber = params.isAdminUser ? params.cardNumber : 'PENDING-0000';
      await setDoc(doc(db, 'users', params.uid), {
        uid: params.uid,
        fullName: params.fullName,
        email: params.email,
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        studentId: normStudentId,
        phone: params.phone ?? '',
        department: params.department,
        semester: params.semester,
        committeeInterest: cleanCommitteeInterest,
        membershipStatus: status,
        cardNumber: initialCardNumber,
        cardRevision: 0,
        cardDelivered: false,
        readNotificationIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (params.isAdminUser) {
        await setDoc(doc(db, 'card_verifications', initialCardNumber), {
          cardNumber: initialCardNumber,
          uid: params.uid,
          holderName: params.fullName,
          department: params.department,
          roleTitle: 'رئيس الاتحاد / المشرف العام',
          status: 'active',
          issuedYear: resolveIssuedYearLabel(params.activeTermLabel),
          updatedAt: serverTimestamp(),
        });
        await syncMemberDirectoryEntry({
          uid: params.uid,
          fullName: params.fullName,
          department: params.department,
          committeeInterest: cleanCommitteeInterest,
          role: 'super_admin',
          membershipStatus: 'active',
        });
      }
    } else {
      await updateDoc(doc(db, 'users', params.uid), {
        fullName: params.fullName,
        phone: params.phone ?? '',
        department: params.department,
        semester: params.semester,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('اسم المستخدم') || error.message.includes('رقم القيد'))
    ) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      params.isNew && params.isAdminUser ? `${userPath}|${cardPath}` : userPath
    );
  }
}

export async function resubmitRejectedMembership(params: {
  uid: string;
  fullName: string;
  studentId: string;
  phone?: string;
  department: UserProfile['department'];
  semester: string;
  committeeInterest?: string;
}): Promise<void> {
  const normSid = normalizeStudentId(params.studentId);
  try {
    const sidAvailable = await isStudentIdAvailable(normSid, params.uid);
    if (!sidAvailable) {
      throw new Error('رقم القيد الجامعي مسجل لحساب آخر بالفعل.');
    }
    await updateDoc(doc(db, 'users', params.uid), {
      fullName: params.fullName.trim(),
      studentId: normSid,
      phone: (params.phone ?? '').trim(),
      department: params.department,
      semester: params.semester.trim(),
      committeeInterest: (params.committeeInterest ?? '').trim().slice(0, 80),
      membershipStatus: 'pending',
      rejectionReason: '',
      cardNumber: 'PENDING-0000',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('رقم القيد')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.uid}`);
  }
}

export async function verifyMembershipCard(cardNumber: string): Promise<CardVerification | null> {
  const normalized = extractCardCodeFromQrPayload(cardNumber);
  if (!normalized || !isValidCardCodeFormat(normalized)) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'card_verifications', normalized));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return { ...(raw as CardVerification), updatedAt: toIsoString(raw.updatedAt) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `card_verifications/${normalized}`);
  }
}

export async function verifyMembershipCardsBatch(
  rawText: string
): Promise<BulkCardVerificationItem[]> {
  const codes = parseBulkCardCodes(rawText, 100);
  if (codes.length === 0) return [];

  const results: BulkCardVerificationItem[] = [];
  const CHUNK_SIZE = 15;

  for (let i = 0; i < codes.length; i += CHUNK_SIZE) {
    const slice = codes.slice(i, i + CHUNK_SIZE);
    const chunkOutcomes = await Promise.all(
      slice.map(async (code): Promise<BulkCardVerificationItem> => {
        if (!isValidCardCodeFormat(code)) {
          return {
            rawInput: code,
            normalizedCode: code,
            outcome: 'invalid_format',
            verification: null,
          };
        }
        try {
          const snap = await getDoc(doc(db, 'card_verifications', code));
          if (!snap.exists()) {
            return {
              rawInput: code,
              normalizedCode: code,
              outcome: 'not_found',
              verification: null,
            };
          }
          const raw = snap.data();
          const verification: CardVerification = {
            ...(raw as CardVerification),
            updatedAt: toIsoString(raw.updatedAt),
          };
          const outcome =
            verification.status === 'active'
              ? 'active'
              : verification.status === 'suspended'
                ? 'suspended'
                : 'revoked';
          return {
            rawInput: code,
            normalizedCode: code,
            outcome,
            verification,
          };
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `card_verifications/${code}`);
          return {
            rawInput: code,
            normalizedCode: code,
            outcome: 'not_found',
            verification: null,
          };
        }
      })
    );
    results.push(...chunkOutcomes);
  }

  return results;
}

export interface MembershipEmailDispatchResult {
  deliveryStatus: EmailNotificationDeliveryStatus;
  provider: string;
  errorMessage?: string;
}

export async function updateMembershipApproval(params: {
  targetUid: string;
  studentId: string;
  cardNumber: string;
  holderName: string;
  department: string;
  committeeInterest?: string;
  targetRole?: UserRole;
  roleTitle: string;
  status: MembershipStatus;
  rejectionReason?: string;
  recipientEmail?: string;
  triggeredByUid?: string;
  activeTermLabel?: string;
}): Promise<{ emailResult?: MembershipEmailDispatchResult }> {
  let finalCardNumber = params.cardNumber || 'PENDING-0000';
  let finalCommitteeInterest: string | undefined;
  const cardYear = extractAcademicYearFromTerm(params.activeTermLabel);
  const issuedYearLabel = resolveIssuedYearLabel(params.activeTermLabel);
  try {
    const hasIssuedCard =
      Boolean(params.cardNumber) &&
      params.cardNumber !== 'PENDING-0000' &&
      params.cardNumber !== 'PENDING-APPROVAL';
    finalCardNumber =
      params.status === 'active' && !hasIssuedCard
        ? generateMembershipCardNumber(params.studentId, cardYear)
        : params.cardNumber || 'PENDING-0000';

    finalCommitteeInterest = params.committeeInterest?.trim();
    await updateDoc(doc(db, 'users', params.targetUid), {
      membershipStatus: params.status,
      ...(params.status === 'active'
        ? {
            cardNumber: finalCardNumber,
            rejectionReason: '',
            ...(finalCommitteeInterest !== undefined
              ? { committeeInterest: finalCommitteeInterest.slice(0, 80) }
              : {}),
          }
        : params.status === 'rejected'
          ? { rejectionReason: (params.rejectionReason ?? '').trim() }
          : {}),
      updatedAt: serverTimestamp(),
    });

    if (params.status === 'active' || hasIssuedCard) {
      const cardRef = doc(db, 'card_verifications', finalCardNumber);
      const cardSnap = await getDoc(cardRef);
      if (cardSnap.exists()) {
        await updateDoc(cardRef, {
          status: params.status,
          updatedAt: serverTimestamp(),
        });
      } else if (params.status === 'active') {
        await setDoc(cardRef, {
          cardNumber: finalCardNumber,
          uid: params.targetUid,
          holderName: params.holderName,
          department: params.department,
          roleTitle: params.roleTitle,
          status: 'active',
          issuedYear: issuedYearLabel,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await syncMemberDirectoryEntry({
      uid: params.targetUid,
      fullName: params.holderName,
      department: params.department,
      committeeInterest: finalCommitteeInterest ?? params.committeeInterest,
      role: params.targetRole ?? 'student',
      membershipStatus: params.status,
    });

    await recordAuditLog({
      action: `تحديث حالة طلب عضوية (${params.status})`,
      actorUid: params.triggeredByUid,
      targetLabel: `${params.holderName} (${params.studentId})`,
      details:
        params.status === 'active'
          ? `البطاقة: ${finalCardNumber}${finalCommitteeInterest ? ` | اللجنة: ${finalCommitteeInterest}` : ''}`
          : params.rejectionReason?.trim() || undefined,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUid}`);
  }

  await sendUserDirectNotification({
    spec: buildMembershipDecisionAlert({
      targetUid: params.targetUid,
      holderName: params.holderName,
      status: params.status,
      cardNumber: params.status === 'active' ? finalCardNumber : undefined,
      committeeInterest: finalCommitteeInterest ?? params.committeeInterest,
      rejectionReason: params.rejectionReason,
    }),
    authorUid: params.triggeredByUid,
  });

  if (
    (params.status === 'active' || params.status === 'rejected') &&
    params.recipientEmail?.trim() &&
    params.triggeredByUid
  ) {
    const cleanEmail = params.recipientEmail.trim();
    const decision = params.status;
    const payload = buildMembershipStatusEmailPayload({
      recipientEmail: cleanEmail,
      recipientName: params.holderName,
      studentId: params.studentId,
      status: decision,
      cardNumber: decision === 'active' ? finalCardNumber : undefined,
      rejectionReason: decision === 'rejected' ? params.rejectionReason?.trim() : undefined,
    });
    const emailNotifId = `email_${Date.now()}_${params.targetUid.slice(0, 6)}`;
    const emailDocRef = doc(db, 'email_notifications', emailNotifId);

    try {
      await setDoc(emailDocRef, {
        id: emailNotifId,
        recipientUid: params.targetUid,
        recipientEmail: cleanEmail,
        recipientName: params.holderName.trim(),
        studentId: params.studentId.trim(),
        membershipStatus: decision,
        ...(decision === 'active' ? { cardNumber: finalCardNumber } : {}),
        ...(decision === 'rejected' && params.rejectionReason?.trim()
          ? { rejectionReason: params.rejectionReason.trim().slice(0, 400) }
          : {}),
        subject: payload.subject.slice(0, 200),
        deliveryStatus: 'pending',
        triggeredByUid: params.triggeredByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Continue attempting API dispatch even if audit log creation failed
    }

    let emailResult: MembershipEmailDispatchResult = {
      deliveryStatus: 'failed',
      provider: 'api',
      errorMessage: 'تعذر الاتصال بخادم إرسال البريد.',
    };

    try {
      const idToken = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/notifications/membership-status-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({
          recipientEmail: cleanEmail,
          recipientName: params.holderName,
          studentId: params.studentId,
          status: decision,
          cardNumber: decision === 'active' ? finalCardNumber : undefined,
          rejectionReason: decision === 'rejected' ? params.rejectionReason?.trim() : undefined,
        }),
      });
      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        deliveryStatus?: EmailNotificationDeliveryStatus;
        provider?: string;
        error?: string;
        errorMessage?: string;
      } | null;

      if (response.ok && json?.ok && json.deliveryStatus) {
        emailResult = {
          deliveryStatus: json.deliveryStatus,
          provider: json.provider ?? 'none',
          ...(json.errorMessage ? { errorMessage: json.errorMessage.slice(0, 280) } : {}),
        };
      } else {
        emailResult = {
          deliveryStatus: 'failed',
          provider: json?.provider ?? 'api',
          errorMessage: (json?.error || `HTTP ${response.status}`).slice(0, 280),
        };
      }
    } catch (err) {
      emailResult = {
        deliveryStatus: 'failed',
        provider: 'api',
        errorMessage: (err instanceof Error ? err.message : 'Network error').slice(0, 280),
      };
    }

    try {
      await updateDoc(emailDocRef, {
        deliveryStatus: emailResult.deliveryStatus,
        deliveryProvider: emailResult.provider.slice(0, 40),
        ...(emailResult.errorMessage ? { errorMessage: emailResult.errorMessage.slice(0, 280) } : {}),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking audit status update
    }

    return { emailResult };
  }

  return {};
}

export async function markNotificationsRead(
  uid: string,
  notificationIds: string[],
  existingReadIds: readonly string[] = []
): Promise<void> {
  try {
    const mergedIds = mergeReadNotificationIds(existingReadIds, notificationIds);
    await updateDoc(doc(db, 'users', uid), {
      readNotificationIds: mergedIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function uploadMemberPersonalPhoto(uid: string, photoDataUrl: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoDataUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateMemberPhotoByOfficial(
  uid: string,
  photoDataUrl: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoDataUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function submitProfileChangeRequest(params: {
  applicantUid: string;
  applicantName: string;
  currentCardNumber: string;
  proposedFullName: string;
  proposedStudentId: string;
  proposedDepartment: DepartmentName;
  proposedSemester: string;
  proposedPhone: string;
  reason: string;
}): Promise<void> {
  const id = `pcr_${Date.now()}`;
  try {
    await setDoc(doc(db, 'profile_change_requests', id), {
      id,
      applicantUid: params.applicantUid,
      applicantName: params.applicantName.trim(),
      currentCardNumber: params.currentCardNumber,
      proposedFullName: params.proposedFullName.trim(),
      proposedStudentId: params.proposedStudentId.trim(),
      proposedDepartment: params.proposedDepartment,
      proposedSemester: params.proposedSemester.trim(),
      proposedPhone: params.proposedPhone.trim(),
      reason: params.reason.trim(),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `profile_change_requests/${id}`);
  }
}

export async function reviewProfileChangeRequest(params: {
  request: ProfileChangeRequest;
  approve: boolean;
  reviewerUid: string;
  reviewNote?: string;
}): Promise<void> {
  const reqRef = doc(db, 'profile_change_requests', params.request.id);
  try {
    await updateDoc(reqRef, {
      status: params.approve ? 'approved' : 'rejected',
      reviewerUid: params.reviewerUid,
      ...(params.reviewNote?.trim() ? { reviewNote: params.reviewNote.trim() } : {}),
      updatedAt: serverTimestamp(),
    });

    if (params.approve) {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (params.request.proposedFullName) updates.fullName = params.request.proposedFullName;
      if (params.request.proposedStudentId) updates.studentId = params.request.proposedStudentId;
      if (params.request.proposedDepartment) updates.department = params.request.proposedDepartment;
      if (params.request.proposedSemester) updates.semester = params.request.proposedSemester;
      if (params.request.proposedPhone !== undefined) updates.phone = params.request.proposedPhone;

      await updateDoc(doc(db, 'users', params.request.applicantUid), updates);

      if (
        params.request.currentCardNumber &&
        params.request.currentCardNumber !== 'PENDING-0000'
      ) {
        const cardRef = doc(db, 'card_verifications', params.request.currentCardNumber);
        const cardSnap = await getDoc(cardRef);
        if (cardSnap.exists()) {
          await updateDoc(cardRef, {
            ...(params.request.proposedFullName
              ? { holderName: params.request.proposedFullName }
              : {}),
            ...(params.request.proposedDepartment
              ? { department: params.request.proposedDepartment }
              : {}),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    await sendUserDirectNotification({
      spec: buildProfileChangeDecisionAlert({
        applicantUid: params.request.applicantUid,
        applicantName: params.request.applicantName,
        approve: params.approve,
        reviewNote: params.reviewNote,
      }),
      authorUid: params.reviewerUid,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `profile_change_requests/${params.request.id}`
    );
  }
}

export async function submitLostCardRequest(params: {
  applicantUid: string;
  applicantName: string;
  studentId: string;
  department: DepartmentName;
  oldCardNumber: string;
  reason: string;
  photoChoice: ReplacementPhotoChoice;
  newPhotoDataUrl?: string;
}): Promise<void> {
  const id = `lcr_${Date.now()}`;
  try {
    await setDoc(doc(db, 'lost_card_requests', id), {
      id,
      applicantUid: params.applicantUid,
      applicantName: params.applicantName.trim(),
      studentId: params.studentId.trim(),
      department: params.department,
      oldCardNumber: params.oldCardNumber,
      reason: params.reason.trim(),
      photoChoice: params.photoChoice,
      ...(params.photoChoice === 'new_photo' && params.newPhotoDataUrl
        ? { newPhotoDataUrl: params.newPhotoDataUrl }
        : {}),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `lost_card_requests/${id}`);
  }
}

export async function issueReplacementCard(params: {
  request: LostCardRequest;
  user: UserProfile;
  userRole: UserRole;
  reviewerUid: string;
  reviewNote?: string;
  activeTermLabel?: string;
}): Promise<string> {
  const nextRevision = (params.user.cardRevision ?? 0) + 1;
  const cardYear = extractAcademicYearFromTerm(params.activeTermLabel);
  const issuedYearLabel = resolveIssuedYearLabel(params.activeTermLabel);
  const newCardNumber = generateReplacementCardNumber(params.user.studentId, nextRevision, cardYear);
  const roleTitle = getRoleLabel(params.userRole);

  try {
    if (
      params.request.oldCardNumber &&
      params.request.oldCardNumber !== 'PENDING-0000' &&
      params.request.oldCardNumber !== 'PENDING-APPROVAL'
    ) {
      const oldCardRef = doc(db, 'card_verifications', params.request.oldCardNumber);
      const oldSnap = await getDoc(oldCardRef);
      if (oldSnap.exists()) {
        await updateDoc(oldCardRef, {
          status: 'revoked',
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(oldCardRef, {
          cardNumber: params.request.oldCardNumber,
          uid: params.user.uid,
          holderName: params.user.fullName,
          department: params.user.department,
          roleTitle,
          status: 'revoked',
          issuedYear: issuedYearLabel,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await setDoc(doc(db, 'card_verifications', newCardNumber), {
      cardNumber: newCardNumber,
      uid: params.user.uid,
      holderName: params.user.fullName,
      department: params.user.department,
      roleTitle,
      status: 'active',
      issuedYear: issuedYearLabel,
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'users', params.user.uid), {
      cardNumber: newCardNumber,
      cardRevision: nextRevision,
      cardDelivered: false,
      cardDeliveredAt: '',
      ...(params.request.photoChoice === 'new_photo' && params.request.newPhotoDataUrl
        ? { photoDataUrl: params.request.newPhotoDataUrl }
        : {}),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'lost_card_requests', params.request.id), {
      status: 'issued',
      newCardNumber,
      reviewerUid: params.reviewerUid,
      ...(params.reviewNote?.trim() ? { reviewNote: params.reviewNote.trim() } : {}),
      updatedAt: serverTimestamp(),
    });

    await sendUserDirectNotification({
      spec: buildCardEventAlert({
        targetUid: params.user.uid,
        holderName: params.user.fullName,
        event: 'issued_replacement',
        cardNumber: newCardNumber,
        reviewNote: params.reviewNote,
      }),
      authorUid: params.reviewerUid,
    });

    return newCardNumber;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `lost_card_requests/${params.request.id}`);
  }
}

export async function rejectLostCardRequest(params: {
  requestId: string;
  reviewerUid: string;
  reviewNote?: string;
  applicantUid?: string;
  holderName?: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'lost_card_requests', params.requestId), {
      status: 'rejected',
      reviewerUid: params.reviewerUid,
      ...(params.reviewNote?.trim() ? { reviewNote: params.reviewNote.trim() } : {}),
      updatedAt: serverTimestamp(),
    });

    if (params.applicantUid) {
      await sendUserDirectNotification({
        spec: buildCardEventAlert({
          targetUid: params.applicantUid,
          holderName: params.holderName,
          event: 'rejected_replacement',
          reviewNote: params.reviewNote,
        }),
        authorUid: params.reviewerUid,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `lost_card_requests/${params.requestId}`);
  }
}

export async function markOfficialCardDelivered(params: {
  user: UserProfile;
  lostCardRequests: LostCardRequest[];
  reviewerUid: string;
}): Promise<void> {
  const deliveredAt = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'users', params.user.uid), {
      cardDelivered: true,
      cardDeliveredAt: deliveredAt,
      updatedAt: serverTimestamp(),
    });

    const issuedLostReqs = params.lostCardRequests.filter(
      (r) => r.applicantUid === params.user.uid && r.status === 'issued'
    );
    for (const req of issuedLostReqs) {
      await updateDoc(doc(db, 'lost_card_requests', req.id), {
        status: 'delivered',
        reviewerUid: params.reviewerUid,
        updatedAt: serverTimestamp(),
      });
    }

    await sendUserDirectNotification({
      spec: buildCardEventAlert({
        targetUid: params.user.uid,
        holderName: params.user.fullName,
        event: 'delivered',
        cardNumber: params.user.cardNumber,
      }),
      authorUid: params.reviewerUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.user.uid}`);
  }
}

export async function assignMemberCommittee(params: {
  targetUid: string;
  committeeName: string;
  previousCommitteeName?: string;
  user?: Pick<UserProfile, 'fullName' | 'department' | 'membershipStatus' | 'committeeInterest'>;
  role?: UserRole;
  actorUid?: string;
}): Promise<void> {
  const cleanCommittee = params.committeeName.trim();
  const prevCommittee = params.previousCommitteeName ?? params.user?.committeeInterest;
  try {
    await updateDoc(doc(db, 'users', params.targetUid), {
      committeeInterest: cleanCommittee,
      updatedAt: serverTimestamp(),
    });
    if (params.user) {
      await syncMemberDirectoryEntry({
        uid: params.targetUid,
        fullName: params.user.fullName,
        department: params.user.department,
        committeeInterest: cleanCommittee,
        role: params.role ?? 'student',
        membershipStatus: params.user.membershipStatus,
      });
    }
    await recordAuditLog({
      action: 'تعيين لجنة للعضو',
      actorUid: params.actorUid,
      targetLabel: params.user?.fullName || params.targetUid,
      details: cleanCommittee || 'إلغاء التنسيب للجنة',
    });

    await sendUserDirectNotification({
      spec: buildCommitteeAssignmentAlert({
        targetUid: params.targetUid,
        targetName: params.user?.fullName,
        committeeName: cleanCommittee,
        previousCommitteeName: prevCommittee,
      }),
      authorUid: params.actorUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUid}`);
  }
}
