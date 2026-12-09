import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { toIsoString } from './firebaseUtils';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AcademicEvent,
  ArchiveDocument,
  BrandIdentityConfig,
  BudgetEntry,
  Committee,
  CouncilTask,
  EventRsvp,
  HomeCustomizationConfig,
  MediaPhoto,
  NewsPost,
  NotificationItem,
  PublicMetricsConfig,
  TaskForce,
  TaskStatus,
} from '../types/itsu';
import {
  sanitizeBrandIdentityConfig,
  sanitizeHomeCustomizationConfig,
} from '../utils/homeConfig';
import { sanitizePublicMetricsConfig } from '../utils/unionSettings';
import { recordAuditLog, writeUnionSettingsNormalized } from './serviceHelpers';

export async function createCommittee(params: {
  name: string;
  englishName: string;
  description: string;
  headName: string;
  plannedGoal: number;
  order: number;
}): Promise<void> {
  const id = `comm_${Date.now()}`;
  try {
    await setDoc(doc(db, 'committees', id), {
      id,
      name: params.name.trim(),
      englishName: params.englishName.trim(),
      description: params.description.trim(),
      headName: params.headName.trim(),
      plannedGoal: params.plannedGoal,
      order: params.order,
      isActive: true,
    });
    await recordAuditLog({
      action: 'إنشاء لجنة جديدة',
      targetLabel: params.name.trim(),
      details: `المنسق: ${params.headName.trim()}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `committees/${id}`);
  }
}

export async function updateCommittee(committee: Committee): Promise<void> {
  try {
    await setDoc(doc(db, 'committees', committee.id), {
      id: committee.id,
      name: committee.name.trim(),
      englishName: committee.englishName.trim(),
      description: committee.description.trim(),
      headName: committee.headName.trim(),
      plannedGoal: committee.plannedGoal,
      order: committee.order,
      isActive: committee.isActive,
    });
    await recordAuditLog({
      action: 'تحديث بيانات لجنة',
      targetLabel: committee.name.trim(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `committees/${committee.id}`);
  }
}

export async function deleteCommittee(committeeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'committees', committeeId));
    await recordAuditLog({
      action: 'حذف لجنة',
      targetLabel: committeeId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `committees/${committeeId}`);
  }
}

export async function createTaskForce(params: {
  title: string;
  coordinatorName: string;
  committeeId: string;
  committeeName: string;
  membersSummary: string;
}): Promise<void> {
  const id = `tf_${Date.now()}`;
  try {
    await setDoc(doc(db, 'task_forces', id), {
      id,
      title: params.title.trim(),
      coordinatorName: params.coordinatorName.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      membersSummary: params.membersSummary.trim(),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `task_forces/${id}`);
  }
}

export async function updateTaskForceStatus(
  tf: TaskForce,
  status: TaskForce['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'task_forces', tf.id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `task_forces/${tf.id}`);
  }
}

export async function deleteTaskForce(forceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'task_forces', forceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `task_forces/${forceId}`);
  }
}

export async function uploadMediaPhoto(params: {
  title: string;
  projectTag: string;
  caption: string;
  imageDataUrl: string;
  isFeaturedPublic: boolean;
  uploadedByUid: string;
  uploaderName: string;
}): Promise<void> {
  const id = `med_${Date.now()}`;
  try {
    await setDoc(doc(db, 'media_gallery', id), {
      id,
      title: params.title.trim(),
      projectTag: params.projectTag.trim(),
      caption: params.caption.trim(),
      imageDataUrl: params.imageDataUrl,
      isFeaturedPublic: params.isFeaturedPublic,
      uploadedByUid: params.uploadedByUid,
      uploaderName: params.uploaderName.trim(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media_gallery/${id}`);
  }
}

export async function updateMediaPhotoVisibility(
  photo: MediaPhoto,
  isFeaturedPublic: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'media_gallery', photo.id), {
      isFeaturedPublic,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `media_gallery/${photo.id}`);
  }
}

export async function deleteMediaPhoto(photoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media_gallery', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media_gallery/${photoId}`);
  }
}

export async function createNewsPost(params: {
  title: string;
  summary: string;
  body: string;
  category: NewsPost['category'];
  committeeId: string;
  committeeName: string;
  imageDataUrl?: string;
  isPinned: boolean;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
}): Promise<void> {
  const id = `news_${Date.now()}`;
  const cleanImage = params.imageDataUrl?.trim() ?? '';
  try {
    await setDoc(doc(db, 'news_posts', id), {
      id,
      title: params.title.trim(),
      summary: params.summary.trim(),
      body: params.body.trim(),
      category: params.category,
      committeeId: params.committeeId.trim() || 'presidency',
      committeeName: params.committeeName.trim(),
      ...(cleanImage ? { imageDataUrl: cleanImage } : {}),
      isPinned: params.isPinned,
      authorUid: params.authorUid,
      authorName: params.authorName.trim(),
      authorRoleLabel: params.authorRoleLabel.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `news_posts/${id}`);
  }
}

export async function updateNewsPost(params: {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: NewsPost['category'];
  committeeId: string;
  committeeName: string;
  imageDataUrl?: string;
  isPinned: boolean;
}): Promise<void> {
  const cleanImage = params.imageDataUrl?.trim() ?? '';
  try {
    await updateDoc(doc(db, 'news_posts', params.id), {
      title: params.title.trim(),
      summary: params.summary.trim(),
      body: params.body.trim(),
      category: params.category,
      committeeId: params.committeeId.trim() || 'presidency',
      committeeName: params.committeeName.trim(),
      imageDataUrl: cleanImage,
      isPinned: params.isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `news_posts/${params.id}`);
  }
}

export async function deleteNewsPost(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'news_posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `news_posts/${postId}`);
  }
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
  authorUid: string;
}): Promise<void> {
  const id = `evt_${Date.now()}`;
  const cleanTerm = params.termLabel?.trim();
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
  status: AcademicEvent['status'];
}): Promise<void> {
  const cleanTerm = event.termLabel?.trim();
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
      status: event.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${event.id}`);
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
  const boundedIds = eventIds.slice(0, 30);
  const results = await Promise.all(
    boundedIds.map(async (eventId) => {
      try {
        const snap = await getDoc(doc(db, `events/${eventId}/rsvps`, uid));
        return snap.exists() ? eventId : null;
      } catch {
        return null;
      }
    })
  );
  return results.filter((id): id is string => Boolean(id));
}

export async function fetchAllEventRsvpsForMetrics(
  eventIds: string[]
): Promise<EventRsvp[]> {
  if (eventIds.length === 0) return [];
  const boundedIds = eventIds.slice(0, 30);
  const nested = await Promise.all(
    boundedIds.map(async (eventId) => {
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
  return nested.flat();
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

export async function createNotificationBroadcast(params: {
  title: string;
  body: string;
  category: NotificationItem['category'];
  targetAudience: NotificationItem['targetAudience'];
  initiativeId?: string;
  initiativeTitle?: string;
  authorUid: string;
  authorName: string;
  isUrgent: boolean;
}): Promise<void> {
  const id = `notif_${Date.now()}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      title: params.title,
      body: params.body,
      category: params.category,
      targetAudience: params.targetAudience,
      ...(params.targetAudience === 'initiative_participants' && params.initiativeId
        ? {
            initiativeId: params.initiativeId,
            ...(params.initiativeTitle ? { initiativeTitle: params.initiativeTitle } : {}),
          }
        : {}),
      authorUid: params.authorUid,
      authorName: params.authorName,
      isUrgent: params.isUrgent,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function updateMembershipRegistrationStatus(params: {
  isOpen: boolean;
  closedReason?: string;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const closedReason = (params.closedReason ?? '').trim().slice(0, 300);
  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: {
        membershipRegistrationOpen: params.isOpen,
        membershipClosedReason: closedReason,
      },
      scopedFields: {
        membershipRegistrationOpen: params.isOpen,
        membershipClosedReason: closedReason,
      },
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_settings/general');
  }
}

export async function updateUnionDepartments(params: {
  departments: string[];
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleaned = params.departments
    .map((d) => d.trim())
    .filter((d) => d.length >= 2 && d.length <= 80)
    .slice(0, 30);
  if (cleaned.length === 0) {
    throw new Error('يجب أن تحتوي الكلية على قسم علمي واحد على الأقل.');
  }
  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: { departments: cleaned },
      scopedFields: { departments: cleaned },
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_settings/general');
  }
}

export async function updateUnionTermSettings(params: {
  activeTermLabel: string;
  availableTerms: string[];
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanActive = params.activeTermLabel.trim().slice(0, 40);
  const cleanTerms = Array.from(
    new Set(
      [cleanActive, ...params.availableTerms]
        .map((t) => t.trim().slice(0, 40))
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 20);
  if (!cleanActive || cleanTerms.length === 0) {
    throw new Error('يرجى إدخال اسم فصل دراسي صالح.');
  }
  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: {
        activeTermLabel: cleanActive,
        availableTerms: cleanTerms,
      },
      scopedFields: {
        activeTermLabel: cleanActive,
        availableTerms: cleanTerms,
      },
    });
    await recordAuditLog({
      action: 'تحديث الفصل الدراسي النشط',
      actorUid,
      targetLabel: cleanActive,
      details: `الفصول المتاحة: ${cleanTerms.join('، ')}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}

export async function updateUnionPublicMetricsConfig(params: {
  config: PublicMetricsConfig;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanConfig = sanitizePublicMetricsConfig(params.config);

  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: { publicMetricsConfig: cleanConfig },
      scopedFields: { publicMetricsConfig: cleanConfig },
    });
    await recordAuditLog({
      action: 'تحديث إعدادات عرض المؤشرات العامة',
      actorUid,
      targetLabel: cleanConfig.mode,
      details: cleanConfig.headline ?? undefined,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}

export async function createCouncilTask(params: {
  title: string;
  description?: string;
  committeeId: string;
  committeeName: string;
  assigneeUid: string;
  assigneeName: string;
  dueDate: string;
  priority: CouncilTask['priority'];
  termLabel?: string;
  createdByUid: string;
}): Promise<void> {
  const id = `task_${Date.now()}`;
  const cleanTerm = params.termLabel?.trim();
  try {
    await setDoc(doc(db, 'tasks', id), {
      id,
      title: params.title,
      description: params.description ?? '',
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      assigneeUid: params.assigneeUid,
      assigneeName: params.assigneeName,
      dueDate: params.dueDate,
      status: 'pending',
      priority: params.priority,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      createdByUid: params.createdByUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${id}`);
  }
}

export async function updateCouncilTask(params: {
  id: string;
  title: string;
  description?: string;
  committeeId: string;
  committeeName: string;
  assigneeUid: string;
  assigneeName: string;
  dueDate: string;
  priority: CouncilTask['priority'];
  termLabel?: string;
  status: TaskStatus;
}): Promise<void> {
  const cleanTerm = params.termLabel?.trim();
  try {
    await updateDoc(doc(db, 'tasks', params.id), {
      title: params.title.trim(),
      description: (params.description ?? '').trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      assigneeUid: params.assigneeUid,
      assigneeName: params.assigneeName,
      dueDate: params.dueDate.trim(),
      priority: params.priority,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: params.status,
      ...(params.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.id}`);
  }
}

export async function deleteCouncilTask(taskId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
  }
}

export async function updateCouncilTaskStatus(taskId: string, status: TaskStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      status,
      ...(status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function updateTaskDeliverable(params: {
  taskId: string;
  status: TaskStatus;
  deliverableUrl: string;
  deliverableNote: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'tasks', params.taskId), {
      status: params.status,
      deliverableUrl: params.deliverableUrl.trim().slice(0, 400),
      deliverableNote: params.deliverableNote.trim().slice(0, 500),
      ...(params.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.taskId}`);
  }
}

export async function addTaskComment(params: {
  taskId: string;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
  body: string;
}): Promise<void> {
  const id = `tc_${Date.now()}`;
  try {
    await setDoc(doc(db, `tasks/${params.taskId}/comments`, id), {
      id,
      taskId: params.taskId,
      authorUid: params.authorUid,
      authorName: params.authorName.trim().slice(0, 100),
      authorRoleLabel: params.authorRoleLabel.trim().slice(0, 60),
      body: params.body.trim().slice(0, 800),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${params.taskId}/comments/${id}`);
  }
}

export async function createBudgetEntry(params: {
  type: BudgetEntry['type'];
  committeeId: string;
  committeeName: string;
  title: string;
  amount: number;
  dateLabel: string;
  refNumber?: string;
  authorUid: string;
  authorName?: string;
}): Promise<void> {
  const id = `bdg_${Date.now()}`;
  try {
    await setDoc(doc(db, 'budget_entries', id), {
      id,
      type: params.type,
      committeeId: params.committeeId,
      committeeName: params.committeeName.trim().slice(0, 100),
      title: params.title.trim().slice(0, 160),
      amount: Number(params.amount),
      dateLabel: params.dateLabel.trim().slice(0, 40),
      ...(params.refNumber?.trim() ? { refNumber: params.refNumber.trim().slice(0, 40) } : {}),
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: params.type === 'allocation' ? 'إضافة مخصص مالي للجنة' : 'تسجيل مصروف لجنة',
      actorUid: params.authorUid,
      actorName: params.authorName,
      targetLabel: `${params.committeeName} — ${params.title}`,
      details: `القيمة: ${Number(params.amount)} د.ل`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `budget_entries/${id}`);
  }
}

export async function deleteBudgetEntry(
  entryId: string,
  targetLabel?: string,
  actorUid?: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'budget_entries', entryId));
    if (targetLabel) {
      await recordAuditLog({
        action: 'حذف قيد مالي',
        actorUid,
        targetLabel,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `budget_entries/${entryId}`);
  }
}

export async function upsertCouncilProfile(params: {
  id?: string;
  name: string;
  roleTitle: string;
  committeeId: string;
  committeeName: string;
  specialization: string;
  bio: string;
  officeHours: string;
  tasksCompleted: number;
}): Promise<void> {
  const id = params.id?.trim() || `cp_${Date.now()}`;
  try {
    await setDoc(doc(db, 'council_profiles', id), {
      id,
      name: params.name.trim(),
      roleTitle: params.roleTitle.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName.trim(),
      specialization: params.specialization.trim(),
      bio: params.bio.trim(),
      officeHours: params.officeHours.trim(),
      tasksCompleted: Math.max(0, Number(params.tasksCompleted) || 0),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `council_profiles/${id}`);
  }
}

export async function deleteCouncilProfile(profileId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'council_profiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `council_profiles/${profileId}`);
  }
}

export async function createArchiveDocument(params: {
  refNumber: string;
  title: string;
  docType: ArchiveDocument['docType'];
  dateLabel: string;
  summary: string;
  committeeName: string;
  authorUid: string;
}): Promise<void> {
  const id = `arch_${Date.now()}`;
  try {
    await setDoc(doc(db, 'archive_docs', id), {
      id,
      refNumber: params.refNumber,
      title: params.title,
      docType: params.docType,
      dateLabel: params.dateLabel,
      summary: params.summary,
      committeeName: params.committeeName,
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `archive_docs/${id}`);
  }
}

export async function updateUnionBrandIdentity(params: {
  brandIdentity: BrandIdentityConfig;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanBrand = sanitizeBrandIdentityConfig(params.brandIdentity);

  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: { brandIdentity: cleanBrand },
      scopedFields: { brandIdentity: cleanBrand },
    });
    await recordAuditLog({
      action: 'اعتماد وتحديث الهوية البصرية والمؤسسية للاتحاد',
      actorUid,
      targetLabel: `${cleanBrand.unionName} (${cleanBrand.unionCode})`,
      details: `${cleanBrand.neutralColorHex} / ${cleanBrand.primaryColorHex} / ${cleanBrand.secondaryColorHex}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}

export async function updateHomeCustomizationSettings(params: {
  homeConfig: HomeCustomizationConfig;
  brandIdentity?: BrandIdentityConfig;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanHome = sanitizeHomeCustomizationConfig(params.homeConfig);
  const cleanBrand = params.brandIdentity
    ? sanitizeBrandIdentityConfig(params.brandIdentity)
    : undefined;

  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: {
        homeConfig: cleanHome,
        ...(cleanBrand ? { brandIdentity: cleanBrand } : {}),
      },
      scopedFields: {
        homeConfig: cleanHome,
        ...(cleanBrand ? { brandIdentity: cleanBrand } : {}),
      },
    });
    await recordAuditLog({
      action: 'تحديث وتخصيص الواجهة الرئيسية والألوان',
      actorUid,
      targetLabel: cleanHome.themePresetId ?? 'custom',
      details: cleanHome.heroTitle || cleanBrand?.unionName || 'الواجهة الرئيسية',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}
