/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: sendDirectTaskNotification، createCouncilTask، updateCouncilTask، updateTaskMilestones، acceptCouncilTask
 */
import {
  collection,
  deleteDoc,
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
import { auth, db, handleFirestoreError, OperationType } from '../../../lib/firebase';
import type {
  AcademicEvent,
  CouncilTask,
  Initiative,
  TaskCapability,
  TaskMilestone,
  TaskStatus,
} from '../../../types/itsu';
import {
  buildCleanTaskReplacementPayload,
  diagnoseTaskUpdateFailure,
  type TaskPermissionDiagnosis,
} from '../../../utils/committees/taskRuleDiagnostics';
import {
  getTaskCapabilityLabel,
  isTaskActiveStatus,
  sanitizeMilestones,
} from '../../../utils/committees/taskWorkflow';
import { recordAuditLog } from '../serviceHelpers';

function uniqueCleanList(values?: string[]): string[] {
  if (!Array.isArray(values)) return [];
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean)));
}

function makeDirectNotificationId(seed = 0): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `notif_${Date.now()}_${seed}_${rand}`;
}

export async function sendDirectTaskNotification(params: {
  targetUid: string;
  targetUserName?: string;
  linkedTaskId: string;
  title: string;
  body: string;
  authorUid: string;
  authorName: string;
  isUrgent?: boolean;
  seedIndex?: number;
}): Promise<void> {
  const targetUid = params.targetUid.trim();
  const linkedTaskId = params.linkedTaskId.trim();
  const authorUid = params.authorUid.trim();
  if (!targetUid || !linkedTaskId || !authorUid) return;

  const cleanTitle = params.title.trim().slice(0, 140);
  const cleanBody = params.body.trim().slice(0, 600);
  const cleanAuthorName = (params.authorName.trim() || 'إدارة الاتحاد').slice(0, 100);
  const cleanTargetUserName = params.targetUserName?.trim().slice(0, 120);
  if (cleanTitle.length < 3 || cleanBody.length < 5 || cleanAuthorName.length < 2) return;

  const id = makeDirectNotificationId(params.seedIndex ?? 0);
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      title: cleanTitle,
      body: cleanBody,
      category: 'تحديث مهمة',
      targetAudience: 'user_direct',
      targetUid,
      ...(cleanTargetUserName ? { targetUserName: cleanTargetUserName } : {}),
      linkedTaskId,
      actionSection: 'tasks',
      actionRefId: linkedTaskId,
      eventTone: 'info',
      authorUid,
      authorName: cleanAuthorName,
      isUrgent: Boolean(params.isUrgent),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking secondary alert: never roll back primary task mutations
  }
}

async function syncSingleActivityOrganizers(params: {
  collectionName: 'events' | 'initiatives';
  activityId: string;
  addPairs: { uid: string; name: string }[];
  removeUids: string[];
}): Promise<void> {
  const activityId = params.activityId.trim();
  if (!activityId) return;
  try {
    const actRef = doc(db, params.collectionName, activityId);
    const snap = await getDoc(actRef);
    if (!snap.exists()) return;
    const data = snap.data() as {
      directorUid?: string;
      organizerUids?: string[];
      organizerNames?: string[];
    };

    const currentUids = Array.isArray(data.organizerUids) ? [...data.organizerUids] : [];
    const currentNames = Array.isArray(data.organizerNames) ? [...data.organizerNames] : [];

    const pairMap = new Map<string, string>();
    currentUids.forEach((uid, idx) => {
      const cleanUid = uid?.trim();
      if (cleanUid) {
        pairMap.set(cleanUid, (currentNames[idx] ?? '').trim());
      }
    });

    for (const pair of params.addPairs) {
      const cleanUid = pair.uid.trim();
      if (cleanUid) {
        pairMap.set(cleanUid, pair.name.trim() || pairMap.get(cleanUid) || 'منسق مكلف');
      }
    }

    if (params.removeUids.length > 0) {
      const fieldKey = params.collectionName === 'events' ? 'linkedEventId' : 'linkedInitiativeId';
      const remainingSnap = await getDocs(
        query(collection(db, 'tasks'), where(fieldKey, '==', activityId))
      );
      const retainedByOtherActiveTasks = new Set<string>();
      for (const d of remainingSnap.docs) {
        const t = d.data() as Partial<CouncilTask>;
        if (!t.status || !isTaskActiveStatus(t.status)) continue;
        if (t.grantedCapability !== 'event_attendance_qr' && t.grantedCapability !== 'initiative_review') {
          continue;
        }
        if (t.assigneeUid?.trim()) retainedByOtherActiveTasks.add(t.assigneeUid.trim());
        for (const co of t.coAssigneeUids ?? []) {
          if (co?.trim()) retainedByOtherActiveTasks.add(co.trim());
        }
      }

      for (const uid of params.removeUids) {
        const cleanUid = uid.trim();
        if (!cleanUid) continue;
        if (data.directorUid?.trim() === cleanUid) continue;
        if (retainedByOtherActiveTasks.has(cleanUid)) continue;
        pairMap.delete(cleanUid);
      }
    }

    const nextUids = Array.from(pairMap.keys()).slice(0, 25);
    const nextNames = nextUids.map((uid) => pairMap.get(uid) || 'منسق مكلف');

    await updateDoc(actRef, {
      organizerUids: nextUids,
      organizerNames: nextNames,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Organizer sync is best-effort for leaders managing the activity
  }
}

async function syncTaskCapabilityOnLinkedActivity(params: {
  linkedEventId?: string;
  linkedInitiativeId?: string;
  grantedCapability?: TaskCapability;
  status: TaskStatus;
  assigneeUid: string;
  assigneeName: string;
  coAssigneeUids?: string[];
  coAssigneeNames?: string[];
}): Promise<void> {
  const needsCoordinatorAccess =
    isTaskActiveStatus(params.status) &&
    (params.grantedCapability === 'event_attendance_qr' ||
      params.grantedCapability === 'initiative_review');

  const pairs: { uid: string; name: string }[] = [];
  if (params.assigneeUid.trim()) {
    pairs.push({ uid: params.assigneeUid.trim(), name: params.assigneeName.trim() });
  }
  (params.coAssigneeUids ?? []).forEach((uid, idx) => {
    if (uid?.trim()) {
      pairs.push({
        uid: uid.trim(),
        name: (params.coAssigneeNames?.[idx] ?? '').trim() || 'مشارك مساند',
      });
    }
  });
  const allUids = pairs.map((p) => p.uid);

  if (params.linkedEventId?.trim()) {
    await syncSingleActivityOrganizers({
      collectionName: 'events',
      activityId: params.linkedEventId,
      addPairs: needsCoordinatorAccess ? pairs : [],
      removeUids: needsCoordinatorAccess ? [] : allUids,
    });
  }
  if (params.linkedInitiativeId?.trim()) {
    await syncSingleActivityOrganizers({
      collectionName: 'initiatives',
      activityId: params.linkedInitiativeId,
      addPairs: needsCoordinatorAccess ? pairs : [],
      removeUids: needsCoordinatorAccess ? [] : allUids,
    });
  }
}

export async function createCouncilTask(params: {
  title: string;
  description?: string;
  committeeId: string;
  committeeName: string;
  assigneeUid: string;
  assigneeName: string;
  coAssigneeUids?: string[];
  coAssigneeNames?: string[];
  grantedCapability?: TaskCapability;
  dueDate: string;
  priority: CouncilTask['priority'];
  termLabel?: string;
  milestones?: TaskMilestone[];
  taskForceId?: string;
  taskForceName?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  linkedInitiativeId?: string;
  linkedInitiativeTitle?: string;
  createdByUid: string;
  creatorName?: string;
  skipAutoNotify?: boolean;
}): Promise<string> {
  const id = `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanTerm = params.termLabel?.trim();
  const cleanMilestones = Array.isArray(params.milestones)
    ? sanitizeMilestones(params.milestones)
    : [];
  const cleanTaskForceId = params.taskForceId?.trim();
  const cleanTaskForceName = params.taskForceName?.trim();
  const cleanLinkedEventId = params.linkedEventId?.trim();
  const cleanLinkedEventTitle = params.linkedEventTitle?.trim();
  const cleanLinkedInitId = params.linkedInitiativeId?.trim();
  const cleanLinkedInitTitle = params.linkedInitiativeTitle?.trim();

  const coPairs: { uid: string; name: string }[] = [];
  const seenCo = new Set<string>([params.assigneeUid.trim()]);
  (params.coAssigneeUids ?? []).forEach((uid, idx) => {
    const cleanUid = uid?.trim();
    if (!cleanUid || seenCo.has(cleanUid)) return;
    seenCo.add(cleanUid);
    coPairs.push({
      uid: cleanUid,
      name: (params.coAssigneeNames?.[idx] ?? '').trim() || 'عضو مساند',
    });
  });
  const cleanCoUids = coPairs.map((p) => p.uid).slice(0, 15);
  const cleanCoNames = coPairs.map((p) => p.name).slice(0, 15);
  const cleanCapability: TaskCapability = params.grantedCapability ?? 'none';

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'tasks', id), {
      id,
      title: params.title.trim(),
      description: (params.description ?? '').trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      assigneeUid: params.assigneeUid.trim(),
      assigneeName: params.assigneeName.trim(),
      ...(cleanCoUids.length > 0
        ? { coAssigneeUids: cleanCoUids, coAssigneeNames: cleanCoNames }
        : {}),
      ...(cleanCapability !== 'none' ? { grantedCapability: cleanCapability } : {}),
      dueDate: params.dueDate.trim(),
      status: 'pending',
      priority: params.priority,
      ...(cleanMilestones.length > 0 ? { milestones: cleanMilestones } : {}),
      ...(cleanTaskForceId ? { taskForceId: cleanTaskForceId } : {}),
      ...(cleanTaskForceName ? { taskForceName: cleanTaskForceName } : {}),
      ...(cleanLinkedEventId ? { linkedEventId: cleanLinkedEventId } : {}),
      ...(cleanLinkedEventTitle ? { linkedEventTitle: cleanLinkedEventTitle } : {}),
      ...(cleanLinkedInitId ? { linkedInitiativeId: cleanLinkedInitId } : {}),
      ...(cleanLinkedInitTitle ? { linkedInitiativeTitle: cleanLinkedInitTitle } : {}),
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      createdByUid: params.createdByUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (!params.skipAutoNotify) {
      const capSuffix =
        cleanCapability !== 'none'
          ? ` · مع تخويل مؤقت: ${getTaskCapabilityLabel(cleanCapability)}`
          : '';
      const authorLabel = (params.creatorName?.trim() || 'قيادة اللجنة').slice(0, 100);
      const recipients = [
        { uid: params.assigneeUid.trim(), name: params.assigneeName.trim() },
        ...coPairs,
      ].filter((r) => r.uid && r.uid !== params.createdByUid);

      recipients.slice(0, 16).forEach((recipient, idx) => {
        const notifId = makeDirectNotificationId(idx);
        const cleanTitle = `تكليف بمهمة جديدة: ${params.title.trim()}`.slice(0, 140);
        const cleanBody =
          `كلّفك ${authorLabel} ضمن ${params.committeeName} بموعد تسليم ${params.dueDate.trim()}${capSuffix}.`.slice(
            0,
            600
          );
        const cleanTargetUserName = recipient.name.trim().slice(0, 120);
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          title: cleanTitle,
          body: cleanBody,
          category: 'تحديث مهمة',
          targetAudience: 'user_direct',
          targetUid: recipient.uid,
          ...(cleanTargetUserName ? { targetUserName: cleanTargetUserName } : {}),
          linkedTaskId: id,
          actionSection: 'tasks',
          actionRefId: id,
          eventTone: params.priority === 'high' ? 'warning' : 'info',
          authorUid: params.createdByUid,
          authorName: authorLabel,
          isUrgent: params.priority === 'high',
          createdAt: serverTimestamp(),
        });
      });
    }

    await batch.commit();

    await syncTaskCapabilityOnLinkedActivity({
      linkedEventId: cleanLinkedEventId,
      linkedInitiativeId: cleanLinkedInitId,
      grantedCapability: cleanCapability,
      status: 'pending',
      assigneeUid: params.assigneeUid,
      assigneeName: params.assigneeName,
      coAssigneeUids: cleanCoUids,
      coAssigneeNames: cleanCoNames,
    });

    return id;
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
  coAssigneeUids?: string[];
  coAssigneeNames?: string[];
  grantedCapability?: TaskCapability;
  dueDate: string;
  priority: CouncilTask['priority'];
  termLabel?: string;
  milestones?: TaskMilestone[];
  taskForceId?: string;
  taskForceName?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  linkedInitiativeId?: string;
  linkedInitiativeTitle?: string;
  status: TaskStatus;
}): Promise<void> {
  const cleanTerm = params.termLabel?.trim();
  const cleanMilestones = Array.isArray(params.milestones)
    ? sanitizeMilestones(params.milestones)
    : undefined;
  const coPairs: { uid: string; name: string }[] = [];
  const seenCo = new Set<string>([params.assigneeUid.trim()]);
  (params.coAssigneeUids ?? []).forEach((uid, idx) => {
    const cleanUid = uid?.trim();
    if (!cleanUid || seenCo.has(cleanUid)) return;
    seenCo.add(cleanUid);
    coPairs.push({
      uid: cleanUid,
      name: (params.coAssigneeNames?.[idx] ?? '').trim() || 'عضو مساند',
    });
  });
  const cleanCoUids = coPairs.map((p) => p.uid).slice(0, 15);
  const cleanCoNames = coPairs.map((p) => p.name).slice(0, 15);
  const cleanCapability: TaskCapability = params.grantedCapability ?? 'none';

  try {
    await updateDoc(doc(db, 'tasks', params.id), {
      title: params.title.trim(),
      description: (params.description ?? '').trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      assigneeUid: params.assigneeUid.trim(),
      assigneeName: params.assigneeName.trim(),
      coAssigneeUids: cleanCoUids,
      coAssigneeNames: cleanCoNames,
      grantedCapability: cleanCapability,
      dueDate: params.dueDate.trim(),
      priority: params.priority,
      ...(cleanMilestones !== undefined ? { milestones: cleanMilestones } : {}),
      taskForceId: (params.taskForceId ?? '').trim(),
      taskForceName: (params.taskForceName ?? '').trim(),
      linkedEventId: (params.linkedEventId ?? '').trim(),
      linkedEventTitle: (params.linkedEventTitle ?? '').trim(),
      linkedInitiativeId: (params.linkedInitiativeId ?? '').trim(),
      linkedInitiativeTitle: (params.linkedInitiativeTitle ?? '').trim(),
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: params.status,
      ...(params.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });

    await syncTaskCapabilityOnLinkedActivity({
      linkedEventId: params.linkedEventId,
      linkedInitiativeId: params.linkedInitiativeId,
      grantedCapability: cleanCapability,
      status: params.status,
      assigneeUid: params.assigneeUid,
      assigneeName: params.assigneeName,
      coAssigneeUids: cleanCoUids,
      coAssigneeNames: cleanCoNames,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.id}`);
  }
}

export async function updateTaskMilestones(
  taskId: string,
  milestones: TaskMilestone[]
): Promise<void> {
  const cleanMilestones = sanitizeMilestones(milestones);
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      milestones: cleanMilestones,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function acceptCouncilTask(params: {
  task: CouncilTask;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'tasks', params.task.id), {
      status: 'in_progress',
      acceptedAt: nowIso,
      updatedAt: serverTimestamp(),
    });

    if (params.task.createdByUid && params.task.createdByUid !== params.actorUid) {
      await sendDirectTaskNotification({
        targetUid: params.task.createdByUid,
        linkedTaskId: params.task.id,
        title: `بدء تنفيذ مهمة: ${params.task.title}`,
        body: `استلم ${params.actorName} المهمة وبدأ العمل عليها فعلياً ضمن ${params.task.committeeName}.`,
        authorUid: params.actorUid,
        authorName: params.actorName,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.task.id}`);
  }
}

export async function submitCouncilTaskForReview(params: {
  task: CouncilTask;
  actorUid: string;
  actorName: string;
  deliverableUrl: string;
  deliverableNote: string;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  const cleanUrl = params.deliverableUrl.trim().slice(0, 400);
  const cleanNote = params.deliverableNote.trim().slice(0, 500);
  try {
    await updateDoc(doc(db, 'tasks', params.task.id), {
      status: 'submitted_review',
      deliverableUrl: cleanUrl,
      deliverableNote: cleanNote,
      submittedForReviewAt: nowIso,
      deliverableSubmittedByUid: params.actorUid,
      updatedAt: serverTimestamp(),
    });

    if (params.task.createdByUid && params.task.createdByUid !== params.actorUid) {
      await sendDirectTaskNotification({
        targetUid: params.task.createdByUid,
        linkedTaskId: params.task.id,
        title: `مهمة جاهزة للمراجعة والاعتماد: ${params.task.title}`,
        body: `سلّم ${params.actorName} مخرجات المهمة للمراجعة النهائية${cleanNote ? `: ${cleanNote.slice(0, 120)}` : '.'}`,
        authorUid: params.actorUid,
        authorName: params.actorName,
        isUrgent: true,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.task.id}`);
  }
}

export async function approveCompletedTask(params: {
  task: CouncilTask;
  leaderUid: string;
  leaderName: string;
  deliverableUrl?: string;
  deliverableNote?: string;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {
    status: 'completed',
    approvedByUid: params.leaderUid,
    approvedAt: nowIso,
    completedAt: nowIso,
    updatedAt: serverTimestamp(),
  };
  if (params.deliverableUrl !== undefined) {
    patch.deliverableUrl = params.deliverableUrl.trim().slice(0, 400);
  }
  if (params.deliverableNote !== undefined) {
    patch.deliverableNote = params.deliverableNote.trim().slice(0, 500);
  }

  try {
    await updateDoc(doc(db, 'tasks', params.task.id), patch);

    await syncTaskCapabilityOnLinkedActivity({
      linkedEventId: params.task.linkedEventId,
      linkedInitiativeId: params.task.linkedInitiativeId,
      grantedCapability: params.task.grantedCapability,
      status: 'completed',
      assigneeUid: params.task.assigneeUid,
      assigneeName: params.task.assigneeName,
      coAssigneeUids: params.task.coAssigneeUids,
      coAssigneeNames: params.task.coAssigneeNames,
    });

    const participantUids = uniqueCleanList([
      params.task.assigneeUid,
      ...(params.task.coAssigneeUids ?? []),
    ]).filter((uid) => uid !== params.leaderUid);

    await Promise.all(
      participantUids.map((uid, idx) =>
        sendDirectTaskNotification({
          targetUid: uid,
          linkedTaskId: params.task.id,
          title: `تم اعتماد إنجاز المهمة: ${params.task.title}`,
          body: `اعتمد ${params.leaderName} إنجاز المهمة وأُدرجت في سجل إنجازك الموثق.`,
          authorUid: params.leaderUid,
          authorName: params.leaderName,
          seedIndex: idx,
        })
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.task.id}`);
  }
}

export async function reopenCouncilTaskWithReason(params: {
  taskId: string;
  reopenReason: string;
  reopenedByUid: string;
  reopenedByName?: string;
  nextStatus?: 'in_progress' | 'pending';
  task?: CouncilTask;
}): Promise<void> {
  const reason = params.reopenReason.trim().slice(0, 400);
  if (reason.length < 4) {
    throw new Error('يرجى كتابة سبب واضح لإعادة فتح المهمة (4 أحرف على الأقل).');
  }
  const nextStatus = params.nextStatus ?? 'in_progress';
  try {
    await updateDoc(doc(db, 'tasks', params.taskId), {
      status: nextStatus,
      reopenReason: reason,
      reopenedAt: new Date().toISOString(),
      reopenedByUid: params.reopenedByUid,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: 'إعادة فتح مهمة',
      actorUid: params.reopenedByUid,
      targetLabel: params.task?.title || params.taskId,
      details: reason,
    });

    if (params.task) {
      await syncTaskCapabilityOnLinkedActivity({
        linkedEventId: params.task.linkedEventId,
        linkedInitiativeId: params.task.linkedInitiativeId,
        grantedCapability: params.task.grantedCapability,
        status: nextStatus,
        assigneeUid: params.task.assigneeUid,
        assigneeName: params.task.assigneeName,
        coAssigneeUids: params.task.coAssigneeUids,
        coAssigneeNames: params.task.coAssigneeNames,
      });

      const participantUids = uniqueCleanList([
        params.task.assigneeUid,
        ...(params.task.coAssigneeUids ?? []),
      ]).filter((uid) => uid !== params.reopenedByUid);

      const authorLabel = params.reopenedByName?.trim() || 'إدارة اللجنة';
      await Promise.all(
        participantUids.map((uid, idx) =>
          sendDirectTaskNotification({
            targetUid: uid,
            linkedTaskId: params.taskId,
            title: `إعادة فتح مهمة للمراجعة: ${params.task!.title}`,
            body: `أعاد ${authorLabel} فتح المهمة لاستكمال الملاحظة التالية: ${reason}`,
            authorUid: params.reopenedByUid,
            authorName: authorLabel,
            isUrgent: true,
            seedIndex: idx,
          })
        )
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.taskId}`);
  }
}

export async function cancelCouncilTask(taskId: string, task?: CouncilTask): Promise<void> {
  try {
    let resolvedTask = task;
    if (!resolvedTask) {
      try {
        const snap = await getDoc(doc(db, 'tasks', taskId));
        if (snap.exists()) {
          resolvedTask = snap.data() as CouncilTask;
        }
      } catch {
        // Ignore optional read
      }
    }
    await updateDoc(doc(db, 'tasks', taskId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });

    if (resolvedTask) {
      await syncTaskCapabilityOnLinkedActivity({
        linkedEventId: resolvedTask.linkedEventId,
        linkedInitiativeId: resolvedTask.linkedInitiativeId,
        grantedCapability: resolvedTask.grantedCapability,
        status: 'cancelled',
        assigneeUid: resolvedTask.assigneeUid,
        assigneeName: resolvedTask.assigneeName,
        coAssigneeUids: resolvedTask.coAssigneeUids,
        coAssigneeNames: resolvedTask.coAssigneeNames,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function deleteCouncilTask(taskId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
  }
}

export async function updateCouncilTaskStatus(
  taskId: string,
  status: TaskStatus,
  task?: CouncilTask
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      status,
      ...(status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });

    if (task) {
      await syncTaskCapabilityOnLinkedActivity({
        linkedEventId: task.linkedEventId,
        linkedInitiativeId: task.linkedInitiativeId,
        grantedCapability: task.grantedCapability,
        status,
        assigneeUid: task.assigneeUid,
        assigneeName: task.assigneeName,
        coAssigneeUids: task.coAssigneeUids,
        coAssigneeNames: task.coAssigneeNames,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function updateTaskDeliverable(params: {
  taskId: string;
  status: TaskStatus;
  deliverableUrl: string;
  deliverableNote: string;
  submittedByUid?: string;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'tasks', params.taskId), {
      status: params.status,
      deliverableUrl: params.deliverableUrl.trim().slice(0, 400),
      deliverableNote: params.deliverableNote.trim().slice(0, 500),
      ...(params.status === 'submitted_review'
        ? {
            submittedForReviewAt: nowIso,
            ...(params.submittedByUid ? { deliverableSubmittedByUid: params.submittedByUid } : {}),
          }
        : {}),
      ...(params.status === 'completed' ? { completedAt: nowIso } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.taskId}`);
  }
}

export interface TeamTaskDistributionItemInput {
  title: string;
  description?: string;
  assigneeUid: string;
  assigneeName: string;
  coAssigneeUids?: string[];
  coAssigneeNames?: string[];
  grantedCapability: TaskCapability;
  dueDate: string;
  priority: CouncilTask['priority'];
}

export async function createActivityTeamTasks(params: {
  activityType: 'event' | 'initiative';
  activityId: string;
  activityTitle: string;
  committeeId: string;
  committeeName: string;
  termLabel?: string;
  creatorUid: string;
  creatorName: string;
  items: TeamTaskDistributionItemInput[];
}): Promise<string[]> {
  if (params.items.length === 0) return [];
  const createdIds: string[] = [];

  for (let i = 0; i < params.items.length; i += 1) {
    const item = params.items[i];
    const id = await createCouncilTask({
      title: item.title,
      description: item.description,
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      assigneeUid: item.assigneeUid,
      assigneeName: item.assigneeName,
      coAssigneeUids: item.coAssigneeUids,
      coAssigneeNames: item.coAssigneeNames,
      grantedCapability: item.grantedCapability,
      dueDate: item.dueDate,
      priority: item.priority,
      termLabel: params.termLabel,
      linkedEventId: params.activityType === 'event' ? params.activityId : undefined,
      linkedEventTitle: params.activityType === 'event' ? params.activityTitle : undefined,
      linkedInitiativeId: params.activityType === 'initiative' ? params.activityId : undefined,
      linkedInitiativeTitle: params.activityType === 'initiative' ? params.activityTitle : undefined,
      createdByUid: params.creatorUid,
      creatorName: params.creatorName,
    });
    createdIds.push(id);
  }

  try {
    const colName = params.activityType === 'event' ? 'events' : 'initiatives';
    const actRef = doc(db, colName, params.activityId);
    const actSnap = await getDoc(actRef);
    if (actSnap.exists()) {
      const actData = actSnap.data() as Pick<AcademicEvent | Initiative, 'organizerUids' | 'organizerNames'>;
      const orgMap = new Map<string, string>();
      (actData.organizerUids ?? []).forEach((uid, idx) => {
        if (uid?.trim()) orgMap.set(uid.trim(), (actData.organizerNames?.[idx] ?? '').trim());
      });
      for (const item of params.items) {
        if (item.grantedCapability === 'event_attendance_qr' || item.grantedCapability === 'initiative_review') {
          if (item.assigneeUid.trim()) orgMap.set(item.assigneeUid.trim(), item.assigneeName.trim());
          (item.coAssigneeUids ?? []).forEach((coUid, idx) => {
            if (coUid?.trim()) {
              orgMap.set(coUid.trim(), (item.coAssigneeNames?.[idx] ?? '').trim() || 'عضو مساند');
            }
          });
        }
      }
      const nextUids = Array.from(orgMap.keys()).slice(0, 25);
      const nextNames = nextUids.map((uid) => orgMap.get(uid) || 'منسق');
      await updateDoc(actRef, {
        organizerUids: nextUids,
        organizerNames: nextNames,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking activity organizer merge
  }

  await recordAuditLog({
    action: params.activityType === 'event' ? 'توزيع فريق عمل فعالية' : 'توزيع فريق عمل مبادرة',
    actorUid: params.creatorUid,
    actorName: params.creatorName,
    targetLabel: params.activityTitle,
    details: `عدد المهام المسندة: ${createdIds.length}`,
  });

  return createdIds;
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

export async function diagnoseTaskPermissionIssue(
  taskId: string,
  actorUid: string
): Promise<TaskPermissionDiagnosis> {
  let rawTaskDoc: Record<string, unknown> | null = null;
  let roleDoc: Record<string, unknown> | null = null;

  try {
    const taskSnap = await getDoc(doc(db, 'tasks', taskId));
    rawTaskDoc = taskSnap.exists() ? (taskSnap.data() as Record<string, unknown>) : null;
  } catch {
    rawTaskDoc = null;
  }

  try {
    const roleSnap = await getDoc(doc(db, 'roles', actorUid));
    roleDoc = roleSnap.exists() ? (roleSnap.data() as Record<string, unknown>) : null;
  } catch {
    roleDoc = null;
  }

  const diagnosis = diagnoseTaskUpdateFailure({
    taskId,
    rawTaskDoc,
    roleDoc,
    actorUid,
    actorEmail: auth.currentUser?.email ?? null,
    actorEmailVerified: auth.currentUser?.emailVerified,
  });
  console.warn(
    'Task Update Diagnosis:',
    JSON.stringify({
      taskId,
      isSchemaMismatch: diagnosis.isSchemaMismatch,
      hasHandoffLock: diagnosis.hasHandoffLock,
      extraKeys: diagnosis.extraKeys,
      missingKeys: diagnosis.missingKeys,
      existingStatus: rawTaskDoc?.status ?? null,
      existingCommitteeId: rawTaskDoc?.committeeId ?? null,
      assigneeMatches: rawTaskDoc ? rawTaskDoc.assigneeUid === actorUid : null,
      hasRoleDoc: roleDoc !== null,
      roleValue: roleDoc?.role ?? null,
      reasons: diagnosis.reasons,
    })
  );
  return diagnosis;
}

export async function repairLegacyTaskDocument(
  taskId: string,
  actorUid: string
): Promise<void> {
  const ref = doc(db, 'tasks', taskId);
  let rawTaskDoc: Record<string, unknown>;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('لم يتم العثور على المهمة لإصلاحها.');
    }
    rawTaskDoc = snap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `tasks/${taskId}`);
  }

  // Validate and build the clean replacement payload strictly BEFORE deleting the legacy record.
  const cleanPayload = buildCleanTaskReplacementPayload(rawTaskDoc, taskId, actorUid);

  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
  }

  try {
    await setDoc(ref, {
      ...cleanPayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: 'إصلاح وإعادة بناء سجل مهمة قديم',
      actorUid,
      targetLabel: typeof cleanPayload.title === 'string' ? cleanPayload.title : taskId,
      details: `tasks/${taskId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${taskId}`);
  }
}

