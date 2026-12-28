/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: verifyInitiativePassDirect، lookupInitiativePassByCardNumber، createInitiative، updateInitiative، updateInitiativeSessions
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { toIsoString } from './firebaseUtils';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  ActivitySession,
  ActivitySessionAttendanceRecord,
  DepartmentName,
  Initiative,
  InitiativeApplication,
  InitiativeApplicationStatus,
  InitiativeFormField,
  InitiativePass,
  InitiativeStatus,
} from '../../types/itsu';
import {
  extractAcademicYearFromTerm,
  generateInitiativeCardNumber,
} from '../../utils/management/metrics';
import { normalizeStudentId } from '../../utils/rbac/rbac';

export async function verifyInitiativePassDirect(
  initiativeId: string,
  studentId: string
): Promise<InitiativePass | null> {
  const normSid = normalizeStudentId(studentId);
  if (!initiativeId || !normSid) return null;
  const passId = `${initiativeId}__${normSid}`;
  try {
    const snap = await getDoc(doc(db, 'initiative_passes', passId));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return {
      ...(raw as InitiativePass),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `initiative_passes/${passId}`);
  }
}

export async function lookupInitiativePassByCardNumber(
  cardNumber: string,
  initiativeId?: string
): Promise<InitiativePass | null> {
  const normalized = cardNumber.trim().toUpperCase();
  if (!normalized || normalized.length < 4) return null;
  try {
    const q = initiativeId
      ? query(
          collection(db, 'initiative_passes'),
          where('participantCardNumber', '==', normalized),
          where('initiativeId', '==', initiativeId),
          limit(1)
        )
      : query(
          collection(db, 'initiative_passes'),
          where('participantCardNumber', '==', normalized),
          limit(1)
        );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const raw = snap.docs[0].data();
    return {
      ...(raw as InitiativePass),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch {
    return null;
  }
}

function sanitizeSessionsList(sessions?: ActivitySession[]): ActivitySession[] {
  if (!Array.isArray(sessions)) return [];
  return sessions
    .map((s) => ({
      id: (s.id || `sess_${Date.now()}`).trim(),
      title: (s.title || '').trim().slice(0, 120),
      ...(s.dateLabel?.trim() ? { dateLabel: s.dateLabel.trim().slice(0, 80) } : {}),
      createdAt: s.createdAt || new Date().toISOString(),
    }))
    .filter((s) => s.id.length > 0 && s.title.length > 0)
    .slice(0, 40);
}

export async function createInitiative(params: {
  title: string;
  category: Initiative['category'];
  description: string;
  committeeId: string;
  committeeName: string;
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  formFields: InitiativeFormField[];
  sessions?: ActivitySession[];
  directorUid?: string;
  directorName?: string;
  organizerUids?: string[];
  organizerNames?: string[];
  taskForceId?: string;
  taskForceName?: string;
  authorUid: string;
}): Promise<void> {
  const id = `ini_${Date.now()}`;
  const cleanTerm = params.termLabel?.trim();
  const cleanSessions = sanitizeSessionsList(params.sessions);
  const cleanDirectorUid = params.directorUid?.trim();
  const cleanDirectorName = params.directorName?.trim();
  const cleanOrgUids = Array.isArray(params.organizerUids)
    ? Array.from(new Set(params.organizerUids.map((u) => u.trim()).filter(Boolean)))
    : [];
  const cleanOrgNames = Array.isArray(params.organizerNames)
    ? Array.from(new Set(params.organizerNames.map((n) => n.trim()).filter(Boolean)))
    : [];
  const cleanTfId = params.taskForceId?.trim();
  const cleanTfName = params.taskForceName?.trim();
  try {
    await setDoc(doc(db, 'initiatives', id), {
      id,
      title: params.title.trim(),
      category: params.category,
      description: params.description.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      dateLabel: params.dateLabel.trim(),
      location: params.location.trim(),
      capacity: params.capacity,
      acceptedCount: 0,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: 'open',
      formFields: params.formFields,
      ...(cleanSessions.length > 0 ? { sessions: cleanSessions } : {}),
      ...(cleanDirectorUid ? { directorUid: cleanDirectorUid } : {}),
      ...(cleanDirectorName ? { directorName: cleanDirectorName } : {}),
      ...(cleanOrgUids.length > 0 ? { organizerUids: cleanOrgUids } : {}),
      ...(cleanOrgNames.length > 0 ? { organizerNames: cleanOrgNames } : {}),
      ...(cleanTfId ? { taskForceId: cleanTfId } : {}),
      ...(cleanTfName ? { taskForceName: cleanTfName } : {}),
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `initiatives/${id}`);
  }
}

export async function updateInitiative(params: {
  id: string;
  title: string;
  category: Initiative['category'];
  description: string;
  committeeId: string;
  committeeName: string;
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  status: InitiativeStatus;
  formFields: InitiativeFormField[];
  sessions?: ActivitySession[];
  directorUid?: string;
  directorName?: string;
  organizerUids?: string[];
  organizerNames?: string[];
  taskForceId?: string;
  taskForceName?: string;
}): Promise<void> {
  const cleanTerm = params.termLabel?.trim();
  const cleanSessions =
    params.sessions !== undefined ? sanitizeSessionsList(params.sessions) : undefined;
  const cleanOrgUids =
    params.organizerUids !== undefined
      ? Array.from(new Set(params.organizerUids.map((u) => u.trim()).filter(Boolean)))
      : undefined;
  const cleanOrgNames =
    params.organizerNames !== undefined
      ? Array.from(new Set(params.organizerNames.map((n) => n.trim()).filter(Boolean)))
      : undefined;
  try {
    await updateDoc(doc(db, 'initiatives', params.id), {
      title: params.title.trim(),
      category: params.category,
      description: params.description.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      dateLabel: params.dateLabel.trim(),
      location: params.location.trim(),
      capacity: params.capacity,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: params.status,
      formFields: params.formFields,
      ...(cleanSessions !== undefined ? { sessions: cleanSessions } : {}),
      ...(params.directorUid !== undefined
        ? {
            directorUid: params.directorUid.trim(),
            directorName: (params.directorName ?? '').trim(),
          }
        : {}),
      ...(cleanOrgUids !== undefined ? { organizerUids: cleanOrgUids } : {}),
      ...(cleanOrgNames !== undefined ? { organizerNames: cleanOrgNames } : {}),
      ...(params.taskForceId !== undefined
        ? {
            taskForceId: params.taskForceId.trim(),
            taskForceName: (params.taskForceName ?? '').trim(),
          }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiatives/${params.id}`);
  }
}

export async function updateInitiativeSessions(
  initiativeId: string,
  sessions: ActivitySession[]
): Promise<void> {
  try {
    await updateDoc(doc(db, 'initiatives', initiativeId), {
      sessions: sanitizeSessionsList(sessions),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiatives/${initiativeId}`);
  }
}

export async function deleteInitiative(initiativeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'initiatives', initiativeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `initiatives/${initiativeId}`);
  }
}

export async function updateInitiativeStatus(
  initiativeId: string,
  status: InitiativeStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'initiatives', initiativeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiatives/${initiativeId}`);
  }
}

export async function submitAcademicInitiativeApplication(params: {
  initiative: Initiative;
  applicantUid: string | null;
  applicantName: string;
  phone: string;
  applicantEmail?: string;
  studentId: string;
  department?: DepartmentName;
  responses: Record<string, string>;
}): Promise<InitiativePass> {
  const normStudentId = normalizeStudentId(params.studentId);
  const id = `${params.initiative.id}__${normStudentId}`;
  const cleanName = params.applicantName.trim().replace(/\s+/g, ' ');
  const cleanPhone = params.phone.trim();
  const cleanEmail = params.applicantEmail?.trim();
  const cleanDept = params.department?.trim();

  const passRef = doc(db, 'initiative_passes', id);
  const appRef = doc(db, 'initiative_applications', id);
  const initRef = doc(db, 'initiatives', params.initiative.id);

  try {
    const result = await runTransaction(db, async (tx) => {
      const [passSnap, initSnap] = await Promise.all([
        tx.get(passRef),
        tx.get(initRef),
      ]);
      if (passSnap.exists()) {
        throw new Error('تم تسجيل رقم القيد هذا مسبقاً في هذه المبادرة؛ يمكنك متابعة حالتك عبر الدخول بالرقم الأكاديمي.');
      }

      const initData = initSnap.exists() ? (initSnap.data() as Initiative) : params.initiative;
      const liveAccepted = typeof initData.acceptedCount === 'number' ? initData.acceptedCount : 0;
      const isFull = initData.capacity > 0 && liveAccepted >= initData.capacity;
      const nextStatus: InitiativeApplicationStatus = isFull ? 'waitlisted' : 'pending';
      const nextWaitlistPosition = isFull
        ? (typeof initData.waitlistCount === 'number' ? initData.waitlistCount : 0) + 1
        : undefined;

      tx.set(appRef, {
        id,
        initiativeId: params.initiative.id,
        initiativeTitle: params.initiative.title,
        applicantUid: params.applicantUid || 'academic_guest',
        applicantName: cleanName,
        phone: cleanPhone,
        ...(cleanEmail ? { applicantEmail: cleanEmail } : {}),
        studentId: normStudentId,
        ...(cleanDept ? { department: cleanDept } : {}),
        responses: params.responses,
        status: nextStatus,
        ...(nextWaitlistPosition !== undefined ? { waitlistPosition: nextWaitlistPosition } : {}),
        participantCardNumber: 'PENDING-INI',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.set(passRef, {
        id,
        initiativeId: params.initiative.id,
        initiativeTitle: params.initiative.title,
        studentId: normStudentId,
        applicantName: cleanName,
        ...(cleanDept ? { department: cleanDept } : {}),
        status: nextStatus,
        ...(nextWaitlistPosition !== undefined ? { waitlistPosition: nextWaitlistPosition } : {}),
        participantCardNumber: 'PENDING-INI',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (isFull && initSnap.exists() && nextWaitlistPosition !== undefined) {
        tx.update(initRef, {
          waitlistCount: nextWaitlistPosition,
          updatedAt: serverTimestamp(),
        });
      }

      const nowIso = new Date().toISOString();
      return {
        id,
        initiativeId: params.initiative.id,
        initiativeTitle: params.initiative.title,
        studentId: normStudentId,
        applicantName: cleanName,
        ...(cleanDept ? { department: cleanDept } : {}),
        status: nextStatus,
        ...(nextWaitlistPosition !== undefined ? { waitlistPosition: nextWaitlistPosition } : {}),
        participantCardNumber: 'PENDING-INI',
        createdAt: nowIso,
        updatedAt: nowIso,
      } satisfies InitiativePass;
    });
    return result;
  } catch (error) {
    if (error instanceof Error && error.message.includes('تم تسجيل رقم القيد هذا مسبقاً')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `initiative_applications/${id}`);
  }
}

export async function lookupPassesByAcademicId(
  studentId: string,
  initiatives: Initiative[]
): Promise<InitiativePass[]> {
  const normSid = normalizeStudentId(studentId);
  if (!normSid || initiatives.length === 0) return [];
  const results = await Promise.all(
    initiatives.map(async (ini) => {
      try {
        const snap = await getDoc(doc(db, 'initiative_passes', `${ini.id}__${normSid}`));
        if (!snap.exists()) return null;
        const raw = snap.data();
        return {
          ...(raw as InitiativePass),
          createdAt: toIsoString(raw.createdAt),
          updatedAt: toIsoString(raw.updatedAt),
        };
      } catch {
        return null;
      }
    })
  );
  return results.filter((p): p is InitiativePass => Boolean(p));
}

export async function reviewInitiativeApplication(params: {
  application: InitiativeApplication;
  status: InitiativeApplicationStatus;
  fallbackActiveCount?: number;
  activeTermLabel?: string;
}): Promise<void> {
  const appRef = doc(db, 'initiative_applications', params.application.id);
  const passRef = doc(db, 'initiative_passes', params.application.id);
  const initRef = doc(db, 'initiatives', params.application.initiativeId);

  try {
    await runTransaction(db, async (tx) => {
      const [appSnap, passSnap, initSnap] = await Promise.all([
        tx.get(appRef),
        tx.get(passRef),
        tx.get(initRef),
      ]);

      const currentApp = appSnap.exists()
        ? (appSnap.data() as InitiativeApplication)
        : params.application;
      const prevStatus = currentApp.status;

      const initTermLabel = initSnap.exists()
        ? (initSnap.data() as Initiative).termLabel
        : undefined;
      const cardYear = extractAcademicYearFromTerm(params.activeTermLabel || initTermLabel);

      const hasIssuedPass =
        Boolean(currentApp.participantCardNumber) &&
        currentApp.participantCardNumber !== 'PENDING-INI';
      const nextCardNumber =
        params.status === 'active'
          ? hasIssuedPass
            ? currentApp.participantCardNumber
            : generateInitiativeCardNumber(
                currentApp.studentId,
                currentApp.initiativeId,
                cardYear
              )
          : currentApp.participantCardNumber || 'PENDING-INI';

      const promotedFromWaitlist =
        prevStatus === 'waitlisted' && params.status === 'active';
      const promotedAtIso = promotedFromWaitlist ? new Date().toISOString() : undefined;

      if (initSnap.exists()) {
        const initData = initSnap.data() as Initiative;
        const baseAccepted =
          typeof initData.acceptedCount === 'number'
            ? initData.acceptedCount
            : (params.fallbackActiveCount ?? 0);
        const baseWaitlist =
          typeof initData.waitlistCount === 'number' ? initData.waitlistCount : 0;

        let nextAccepted = baseAccepted;
        if (prevStatus !== 'active' && params.status === 'active') {
          if (initData.capacity > 0 && baseAccepted >= initData.capacity) {
            throw new Error('عذراً، اكتملت المقاعد المعتمدة لهذه المبادرة.');
          }
          nextAccepted = baseAccepted + 1;
        } else if (prevStatus === 'active' && params.status !== 'active') {
          nextAccepted = Math.max(0, baseAccepted - 1);
        }

        let nextWaitlist = baseWaitlist;
        if (prevStatus === 'waitlisted' && params.status !== 'waitlisted') {
          nextWaitlist = Math.max(0, baseWaitlist - 1);
        } else if (prevStatus !== 'waitlisted' && params.status === 'waitlisted') {
          nextWaitlist = baseWaitlist + 1;
        }

        const initPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (nextAccepted !== initData.acceptedCount) {
          initPatch.acceptedCount = nextAccepted;
        }
        if (nextWaitlist !== baseWaitlist) {
          initPatch.waitlistCount = nextWaitlist;
        }
        if (Object.keys(initPatch).length > 1) {
          tx.update(initRef, initPatch);
        }
      }

      const appPatch: Record<string, unknown> = {
        status: params.status,
        participantCardNumber: nextCardNumber,
        updatedAt: serverTimestamp(),
      };
      if (promotedAtIso) {
        appPatch.promotedAt = promotedAtIso;
      }
      tx.update(appRef, appPatch);

      if (passSnap.exists()) {
        tx.update(passRef, appPatch);
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('اكتملت المقاعد')) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `initiative_applications/${params.application.id}`
    );
  }
}

export async function toggleInitiativeAttendance(
  applicationId: string,
  attended: boolean
): Promise<void> {
  const appRef = doc(db, 'initiative_applications', applicationId);
  const passRef = doc(db, 'initiative_passes', applicationId);
  try {
    const batch = writeBatch(db);
    batch.update(appRef, {
      attended,
      updatedAt: serverTimestamp(),
    });
    const passSnap = await getDoc(passRef);
    if (passSnap.exists()) {
      batch.update(passRef, {
        attended,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiative_applications/${applicationId}`);
  }
}

export async function markInitiativeSessionAttendance(params: {
  applicationId: string;
  sessionId: string;
  attended: boolean;
  markedByUid: string;
  currentAttendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
}): Promise<Record<string, ActivitySessionAttendanceRecord>> {
  const appRef = doc(db, 'initiative_applications', params.applicationId);
  const passRef = doc(db, 'initiative_passes', params.applicationId);
  const nextMap: Record<string, ActivitySessionAttendanceRecord> = {
    ...(params.currentAttendanceBySession ?? {}),
    [params.sessionId]: {
      attended: params.attended,
      markedAt: new Date().toISOString(),
      markedByUid: params.markedByUid,
    },
  };
  const anyAttended = Object.values(nextMap).some((entry) => entry?.attended === true);

  try {
    const batch = writeBatch(db);
    batch.update(appRef, {
      attendanceBySession: nextMap,
      attended: anyAttended,
      updatedAt: serverTimestamp(),
    });
    const passSnap = await getDoc(passRef);
    if (passSnap.exists()) {
      batch.update(passRef, {
        attendanceBySession: nextMap,
        attended: anyAttended,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return nextMap;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `initiative_applications/${params.applicationId}`
    );
  }
}

export async function deleteInitiativeApplication(params: {
  applicationId: string;
  initiativeId: string;
  status: InitiativeApplicationStatus;
}): Promise<void> {
  const appRef = doc(db, 'initiative_applications', params.applicationId);
  const passRef = doc(db, 'initiative_passes', params.applicationId);
  const initRef = doc(db, 'initiatives', params.initiativeId);
  try {
    await runTransaction(db, async (tx) => {
      const [appSnap, passSnap, initSnap] = await Promise.all([
        tx.get(appRef),
        tx.get(passRef),
        tx.get(initRef),
      ]);
      const actualStatus = appSnap.exists()
        ? (appSnap.data() as InitiativeApplication).status
        : params.status;
      if (appSnap.exists()) {
        tx.delete(appRef);
      }
      if (passSnap.exists()) {
        tx.delete(passRef);
      }
      if (actualStatus === 'active' && initSnap.exists()) {
        const initData = initSnap.data() as Initiative;
        if (typeof initData.acceptedCount === 'number' && initData.acceptedCount > 0) {
          tx.update(initRef, {
            acceptedCount: initData.acceptedCount - 1,
            updatedAt: serverTimestamp(),
          });
        }
      } else if (actualStatus === 'waitlisted' && initSnap.exists()) {
        const initData = initSnap.data() as Initiative;
        if (typeof initData.waitlistCount === 'number' && initData.waitlistCount > 0) {
          tx.update(initRef, {
            waitlistCount: initData.waitlistCount - 1,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `initiative_applications/${params.applicationId}`);
  }
}

export async function linkCertificateToInitiativeParticipant(params: {
  applicationId: string;
  certificateCode: string;
  certificateIssuedAt?: string;
}): Promise<{ certificateCode: string; certificateIssuedAt: string }> {
  const cleanCode = params.certificateCode.trim().toUpperCase();
  if (!/^ITSU-CERT-[A-Z0-9\-]{4,32}$/.test(cleanCode)) {
    throw new Error('صيغة رمز الشهادة غير صحيحة؛ يجب أن تبدأ بـ ITSU-CERT- مثل ITSU-CERT-2026-ABC12.');
  }
  const issuedAt = params.certificateIssuedAt?.trim() || new Date().toISOString();
  const appRef = doc(db, 'initiative_applications', params.applicationId);
  const passRef = doc(db, 'initiative_passes', params.applicationId);

  try {
    const batch = writeBatch(db);
    batch.update(appRef, {
      certificateCode: cleanCode,
      certificateIssuedAt: issuedAt,
      updatedAt: serverTimestamp(),
    });
    const passSnap = await getDoc(passRef);
    if (passSnap.exists()) {
      batch.update(passRef, {
        certificateCode: cleanCode,
        certificateIssuedAt: issuedAt,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { certificateCode: cleanCode, certificateIssuedAt: issuedAt };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiative_applications/${params.applicationId}`);
  }
}
