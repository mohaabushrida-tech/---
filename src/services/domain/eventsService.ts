import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  AcademicEvent,
  ActivitySession,
  ActivitySessionAttendanceRecord,
  DepartmentName,
  EventGuestPass,
  EventRsvp,
} from '../../types/itsu';
import { normalizeStudentId } from '../../utils/rbac';
import { toIsoString } from '../firebaseUtils';

function sanitizeEventSessions(sessions?: ActivitySession[]): ActivitySession[] {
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

export async function createAcademicEvent(params: {
  title: string;
  description: string;
  committeeId: string;
  committeeName: string;
  category: AcademicEvent['category'];
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  sessions?: ActivitySession[];
  directorUid?: string;
  directorName?: string;
  organizerUids?: string[];
  organizerNames?: string[];
  taskForceId?: string;
  taskForceName?: string;
  authorUid: string;
}): Promise<void> {
  const id = `evt_${Date.now()}`;
  const cleanTerm = params.termLabel?.trim();
  const cleanSessions = sanitizeEventSessions(params.sessions);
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
    await setDoc(doc(db, 'events', id), {
      id,
      title: params.title,
      description: params.description,
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      category: params.category,
      dateLabel: params.dateLabel,
      location: params.location,
      capacity: params.capacity,
      attendeesCount: 0,
      ratingSum: 0,
      ratingCount: 0,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      ...(cleanSessions.length > 0 ? { sessions: cleanSessions } : {}),
      ...(cleanDirectorUid ? { directorUid: cleanDirectorUid } : {}),
      ...(cleanDirectorName ? { directorName: cleanDirectorName } : {}),
      ...(cleanOrgUids.length > 0 ? { organizerUids: cleanOrgUids } : {}),
      ...(cleanOrgNames.length > 0 ? { organizerNames: cleanOrgNames } : {}),
      ...(cleanTfId ? { taskForceId: cleanTfId } : {}),
      ...(cleanTfName ? { taskForceName: cleanTfName } : {}),
      status: 'upcoming',
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `events/${id}`);
  }
}

export async function updateAcademicEvent(event: {
  id: string;
  title: string;
  description: string;
  committeeId: string;
  committeeName: string;
  category: AcademicEvent['category'];
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  sessions?: ActivitySession[];
  directorUid?: string;
  directorName?: string;
  organizerUids?: string[];
  organizerNames?: string[];
  taskForceId?: string;
  taskForceName?: string;
  status: AcademicEvent['status'];
}): Promise<void> {
  const cleanTerm = event.termLabel?.trim();
  const cleanSessions =
    event.sessions !== undefined ? sanitizeEventSessions(event.sessions) : undefined;
  const cleanOrgUids =
    event.organizerUids !== undefined
      ? Array.from(new Set(event.organizerUids.map((u) => u.trim()).filter(Boolean)))
      : undefined;
  const cleanOrgNames =
    event.organizerNames !== undefined
      ? Array.from(new Set(event.organizerNames.map((n) => n.trim()).filter(Boolean)))
      : undefined;
  try {
    await updateDoc(doc(db, 'events', event.id), {
      title: event.title.trim(),
      description: event.description.trim(),
      committeeId: event.committeeId,
      committeeName: event.committeeName,
      category: event.category,
      dateLabel: event.dateLabel.trim(),
      location: event.location.trim(),
      capacity: event.capacity,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      ...(cleanSessions !== undefined ? { sessions: cleanSessions } : {}),
      ...(event.directorUid !== undefined
        ? {
            directorUid: event.directorUid.trim(),
            directorName: (event.directorName ?? '').trim(),
          }
        : {}),
      ...(cleanOrgUids !== undefined ? { organizerUids: cleanOrgUids } : {}),
      ...(cleanOrgNames !== undefined ? { organizerNames: cleanOrgNames } : {}),
      ...(event.taskForceId !== undefined
        ? {
            taskForceId: event.taskForceId.trim(),
            taskForceName: (event.taskForceName ?? '').trim(),
          }
        : {}),
      status: event.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${event.id}`);
  }
}

export async function updateEventSessions(
  eventId: string,
  sessions: ActivitySession[]
): Promise<void> {
  try {
    await updateDoc(doc(db, 'events', eventId), {
      sessions: sanitizeEventSessions(sessions),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
  }
}

export async function updateAcademicEventStatus(
  eventId: string,
  status: AcademicEvent['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'events', eventId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
  }
}

export async function deleteAcademicEvent(eventId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `events/${eventId}`);
  }
}

export async function fetchUserEventRsvpIds(
  uid: string,
  eventIds: string[]
): Promise<string[]> {
  if (!uid || eventIds.length === 0) return [];
  const matched: string[] = [];
  for (let i = 0; i < eventIds.length; i += 30) {
    const chunk = eventIds.slice(i, i + 30);
    const results = await Promise.all(
      chunk.map(async (eventId) => {
        try {
          const snap = await getDoc(doc(db, `events/${eventId}/rsvps`, uid));
          return snap.exists() ? eventId : null;
        } catch {
          return null;
        }
      })
    );
    for (const id of results) {
      if (id) matched.push(id);
    }
  }
  return matched;
}

export async function fetchAllEventRsvpsForMetrics(
  eventIds: string[]
): Promise<EventRsvp[]> {
  if (eventIds.length === 0) return [];
  const allRsvps: EventRsvp[] = [];
  for (let i = 0; i < eventIds.length; i += 30) {
    const chunk = eventIds.slice(i, i + 30);
    const nested = await Promise.all(
      chunk.map(async (eventId) => {
        try {
          const snap = await getDocs(collection(db, `events/${eventId}/rsvps`));
          return snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as EventRsvp),
              createdAt: toIsoString(raw.createdAt),
              updatedAt: toIsoString(raw.updatedAt),
            };
          });
        } catch {
          return [];
        }
      })
    );
    allRsvps.push(...nested.flat());
  }
  return allRsvps;
}

export async function fetchEventRsvpsForAttendance(eventId: string): Promise<EventRsvp[]> {
  try {
    const snap = await getDocs(collection(db, `events/${eventId}/rsvps`));
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        ...(raw as EventRsvp),
        createdAt: toIsoString(raw.createdAt),
        updatedAt: toIsoString(raw.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `events/${eventId}/rsvps`);
  }
}

export async function toggleEventAttendance(
  eventId: string,
  uid: string,
  attended: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, `events/${eventId}/rsvps`, uid), {
      attended,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}/rsvps/${uid}`);
  }
}

export async function markEventSessionAttendance(params: {
  eventId: string;
  rsvpUid: string;
  sessionId: string;
  attended: boolean;
  markedByUid: string;
  currentAttendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
}): Promise<Record<string, ActivitySessionAttendanceRecord>> {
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
    await updateDoc(doc(db, `events/${params.eventId}/rsvps`, params.rsvpUid), {
      attendanceBySession: nextMap,
      attended: anyAttended,
      updatedAt: serverTimestamp(),
    });
    return nextMap;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `events/${params.eventId}/rsvps/${params.rsvpUid}`
    );
  }
}

export async function cancelEventRsvp(eventId: string, uid: string): Promise<void> {
  const rsvpRef = doc(db, `events/${eventId}/rsvps`, uid);
  const eventRef = doc(db, 'events', eventId);
  try {
    await runTransaction(db, async (tx) => {
      const [rsvpSnap, eventSnap] = await Promise.all([tx.get(rsvpRef), tx.get(eventRef)]);
      if (!rsvpSnap.exists()) return;
      const rsvpData = rsvpSnap.data() as Partial<EventRsvp>;
      tx.delete(rsvpRef);
      if (eventSnap.exists()) {
        const eventData = eventSnap.data() as Partial<AcademicEvent>;
        const prevAttendees = eventData.attendeesCount ?? 0;
        const prevSum = eventData.ratingSum ?? 0;
        const prevCount = eventData.ratingCount ?? 0;
        const prevRating = rsvpData.rating ?? 0;
        tx.update(eventRef, {
          attendeesCount: Math.max(0, prevAttendees - 1),
          ...(prevRating > 0
            ? {
                ratingSum: Math.max(0, prevSum - prevRating),
                ratingCount: Math.max(0, prevCount - 1),
              }
            : {}),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `events/${eventId}/rsvps/${uid}`);
  }
}

export async function submitEventRsvpOrRating(params: {
  eventId: string;
  uid: string;
  studentName: string;
  currentAttendeesCount: number;
  rating?: number;
  feedback?: string;
}): Promise<void> {
  const rsvpRef = doc(db, `events/${params.eventId}/rsvps`, params.uid);
  const eventRef = doc(db, 'events', params.eventId);
  try {
    await runTransaction(db, async (tx) => {
      const [rsvpSnap, eventSnap] = await Promise.all([tx.get(rsvpRef), tx.get(eventRef)]);
      if (!eventSnap.exists()) {
        throw new Error('تعذر العثور على الفعالية المطلوبة.');
      }
      const eventData = eventSnap.data() as Partial<AcademicEvent>;
      const liveAttendees = eventData.attendeesCount ?? params.currentAttendeesCount;
      const prevSum = eventData.ratingSum ?? 0;
      const prevCount = eventData.ratingCount ?? 0;

      if (!rsvpSnap.exists()) {
        const liveCapacity = eventData.capacity;
        if (typeof liveCapacity === 'number' && liveCapacity > 0 && liveAttendees >= liveCapacity) {
          throw new Error('عذراً، اكتملت المقاعد المتاحة لهذه الفعالية.');
        }

        tx.set(rsvpRef, {
          uid: params.uid,
          studentName: params.studentName,
          ...(params.rating ? { rating: params.rating } : {}),
          ...(params.feedback ? { feedback: params.feedback } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.update(eventRef, {
          attendeesCount: liveAttendees + 1,
          ...(params.rating
            ? { ratingSum: prevSum + params.rating, ratingCount: prevCount + 1 }
            : {}),
          updatedAt: serverTimestamp(),
        });
      } else if (params.rating) {
        const prevRating = (rsvpSnap.data() as Partial<EventRsvp>).rating ?? 0;
        tx.update(rsvpRef, {
          rating: params.rating,
          feedback: params.feedback ?? '',
          updatedAt: serverTimestamp(),
        });
        tx.update(eventRef, {
          ratingSum: Math.max(0, prevSum - prevRating + params.rating),
          ratingCount: prevCount + (prevRating > 0 ? 0 : 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('اكتملت المقاعد') || error.message.includes('تعذر العثور'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `events/${params.eventId}/rsvps/${params.uid}`);
  }
}

export function generateEventGuestPassCode(studentId: string): string {
  const digits = normalizeStudentId(studentId).replace(/[^A-Z0-9]/g, '').slice(-4) || '0000';
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `EVT-${digits}-${rand}`;
}

export async function lookupEventGuestPass(
  eventId: string,
  studentId: string
): Promise<EventGuestPass | null> {
  const normSid = normalizeStudentId(studentId);
  if (!eventId || !normSid) return null;
  const passId = `${eventId}__${normSid}`;
  try {
    const snap = await getDoc(doc(db, 'event_passes', passId));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return {
      ...(raw as EventGuestPass),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `event_passes/${passId}`);
  }
}

export async function registerEventGuestPass(params: {
  event: AcademicEvent;
  studentId: string;
  studentName: string;
  department: DepartmentName;
}): Promise<{ pass: EventGuestPass; alreadyExisted: boolean }> {
  const normSid = normalizeStudentId(params.studentId);
  const cleanName = params.studentName.trim();
  const cleanDept = params.department.trim();
  if (normSid.length < 4) {
    throw new Error('رقم القيد الجامعي يجب أن لا يقل عن 4 خانات.');
  }
  if (cleanName.length < 4) {
    throw new Error('يرجى كتابة الاسم الكامل بشكل صحيح.');
  }
  if (params.event.status === 'completed') {
    throw new Error('هذه الفعالية منتهية ولا يقبل التسجيل فيها.');
  }

  const passId = `${params.event.id}__${normSid}`;
  try {
    const existingSnap = await getDoc(doc(db, 'event_passes', passId));
    if (existingSnap.exists()) {
      const raw = existingSnap.data();
      return {
        pass: {
          ...(raw as EventGuestPass),
          createdAt: toIsoString(raw.createdAt),
          updatedAt: toIsoString(raw.updatedAt),
        },
        alreadyExisted: true,
      };
    }

    const passCode = generateEventGuestPassCode(normSid);
    await setDoc(doc(db, 'event_passes', passId), {
      id: passId,
      eventId: params.event.id,
      eventTitle: params.event.title.trim().slice(0, 140),
      studentId: normSid,
      studentName: cleanName.slice(0, 120),
      department: cleanDept.slice(0, 80),
      passCode,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const createdSnap = await getDoc(doc(db, 'event_passes', passId));
    const createdRaw = createdSnap.exists() ? createdSnap.data() : null;
    const nowIso = new Date().toISOString();
    return {
      pass: createdRaw
        ? {
            ...(createdRaw as EventGuestPass),
            createdAt: toIsoString(createdRaw.createdAt),
            updatedAt: toIsoString(createdRaw.updatedAt),
          }
        : {
            id: passId,
            eventId: params.event.id,
            eventTitle: params.event.title.trim(),
            studentId: normSid,
            studentName: cleanName,
            department: cleanDept,
            passCode,
            status: 'active',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
      alreadyExisted: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `event_passes/${passId}`);
  }
}

export async function fetchEventGuestPassesForAttendance(
  eventId: string
): Promise<EventGuestPass[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'event_passes'), where('eventId', '==', eventId))
    );
    return snap.docs
      .map((d) => {
        const raw = d.data();
        return {
          ...(raw as EventGuestPass),
          createdAt: toIsoString(raw.createdAt),
          updatedAt: toIsoString(raw.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `event_passes:${eventId}`);
  }
}

export async function toggleEventGuestPassAttendance(
  passId: string,
  attended: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'event_passes', passId), {
      attended,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `event_passes/${passId}`);
  }
}

export async function markEventGuestPassSessionAttendance(params: {
  passId: string;
  sessionId: string;
  attended: boolean;
  markedByUid: string;
  currentAttendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
}): Promise<Record<string, ActivitySessionAttendanceRecord>> {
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
    await updateDoc(doc(db, 'event_passes', params.passId), {
      attendanceBySession: nextMap,
      attended: anyAttended,
      updatedAt: serverTimestamp(),
    });
    return nextMap;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `event_passes/${params.passId}`);
  }
}
