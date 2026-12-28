/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: createCommittee، updateCommittee، updateCommitteeMemberToolAccess، deleteCommittee، createTaskForce
 */
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../lib/firebase';
import type { Committee, TaskForce } from '../../../types/itsu';
import { recordAuditLog } from '../serviceHelpers';

export async function createCommittee(params: {
  name: string;
  englishName: string;
  description: string;
  headUid?: string;
  headName: string;
  deputyHeadUid?: string;
  deputyHeadName?: string;
  plannedGoal: number;
  order: number;
}): Promise<void> {
  const id = `comm_${Date.now()}`;
  const cleanHeadUid = params.headUid?.trim();
  const cleanDeputyUid = params.deputyHeadUid?.trim();
  const cleanDeputyName = params.deputyHeadName?.trim();
  try {
    await setDoc(doc(db, 'committees', id), {
      id,
      name: params.name.trim(),
      englishName: params.englishName.trim(),
      description: params.description.trim(),
      ...(cleanHeadUid ? { headUid: cleanHeadUid } : {}),
      headName: params.headName.trim(),
      ...(cleanDeputyUid ? { deputyHeadUid: cleanDeputyUid } : {}),
      ...(cleanDeputyName ? { deputyHeadName: cleanDeputyName } : {}),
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
  const cleanHeadUid = committee.headUid?.trim();
  const cleanDeputyUid = committee.deputyHeadUid?.trim();
  const cleanDeputyName = committee.deputyHeadName?.trim();
  try {
    await setDoc(doc(db, 'committees', committee.id), {
      id: committee.id,
      name: committee.name.trim(),
      englishName: committee.englishName.trim(),
      description: committee.description.trim(),
      ...(cleanHeadUid ? { headUid: cleanHeadUid } : {}),
      headName: committee.headName.trim(),
      ...(cleanDeputyUid ? { deputyHeadUid: cleanDeputyUid } : {}),
      ...(cleanDeputyName ? { deputyHeadName: cleanDeputyName } : {}),
      plannedGoal: committee.plannedGoal,
      order: committee.order,
      isActive: committee.isActive,
      ...(committee.memberToolAccess ? { memberToolAccess: committee.memberToolAccess } : {}),
    });
    await recordAuditLog({
      action: 'تحديث بيانات لجنة',
      targetLabel: committee.name.trim(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `committees/${committee.id}`);
  }
}

export async function updateCommitteeMemberToolAccess(params: {
  committeeId: string;
  committeeName: string;
  memberToolAccess: Record<string, string[]>;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'committees', params.committeeId), {
      memberToolAccess: params.memberToolAccess,
    });
    await recordAuditLog({
      action: 'تحديث صلاحيات أدوات اللجنة',
      targetLabel: params.committeeName.trim(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `committees/${params.committeeId}`);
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
  coordinatorUid?: string;
  coordinatorName: string;
  committeeId: string;
  committeeName: string;
  memberUids?: string[];
  memberNames?: string[];
  membersSummary: string;
  linkedInitiativeId?: string;
  linkedInitiativeTitle?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
}): Promise<void> {
  const id = `tf_${Date.now()}`;
  const cleanCoordUid = params.coordinatorUid?.trim();
  const cleanMemberUids = Array.isArray(params.memberUids)
    ? Array.from(new Set(params.memberUids.map((u) => u.trim()).filter(Boolean)))
    : [];
  const cleanMemberNames = Array.isArray(params.memberNames)
    ? Array.from(new Set(params.memberNames.map((n) => n.trim()).filter(Boolean)))
    : [];
  const cleanInitId = params.linkedInitiativeId?.trim();
  const cleanInitTitle = params.linkedInitiativeTitle?.trim();
  const cleanEventId = params.linkedEventId?.trim();
  const cleanEventTitle = params.linkedEventTitle?.trim();

  try {
    await setDoc(doc(db, 'task_forces', id), {
      id,
      title: params.title.trim(),
      ...(cleanCoordUid ? { coordinatorUid: cleanCoordUid } : {}),
      coordinatorName: params.coordinatorName.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      ...(cleanMemberUids.length > 0 ? { memberUids: cleanMemberUids } : {}),
      ...(cleanMemberNames.length > 0 ? { memberNames: cleanMemberNames } : {}),
      membersSummary: params.membersSummary.trim(),
      ...(cleanInitId ? { linkedInitiativeId: cleanInitId } : {}),
      ...(cleanInitTitle ? { linkedInitiativeTitle: cleanInitTitle } : {}),
      ...(cleanEventId ? { linkedEventId: cleanEventId } : {}),
      ...(cleanEventTitle ? { linkedEventTitle: cleanEventTitle } : {}),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `task_forces/${id}`);
  }
}

export async function updateTaskForceDetails(
  forceId: string,
  patch: {
    title?: string;
    coordinatorUid?: string;
    coordinatorName?: string;
    memberUids?: string[];
    memberNames?: string[];
    membersSummary?: string;
    linkedInitiativeId?: string;
    linkedInitiativeTitle?: string;
    linkedEventId?: string;
    linkedEventTitle?: string;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.title !== undefined) payload.title = patch.title.trim();
  if (patch.coordinatorUid !== undefined) payload.coordinatorUid = patch.coordinatorUid.trim();
  if (patch.coordinatorName !== undefined) payload.coordinatorName = patch.coordinatorName.trim();
  if (patch.memberUids !== undefined) {
    payload.memberUids = Array.from(new Set(patch.memberUids.map((u) => u.trim()).filter(Boolean)));
  }
  if (patch.memberNames !== undefined) {
    payload.memberNames = Array.from(new Set(patch.memberNames.map((n) => n.trim()).filter(Boolean)));
  }
  if (patch.membersSummary !== undefined) payload.membersSummary = patch.membersSummary.trim();
  if (patch.linkedInitiativeId !== undefined) {
    payload.linkedInitiativeId = patch.linkedInitiativeId.trim();
    payload.linkedInitiativeTitle = (patch.linkedInitiativeTitle ?? '').trim();
  }
  if (patch.linkedEventId !== undefined) {
    payload.linkedEventId = patch.linkedEventId.trim();
    payload.linkedEventTitle = (patch.linkedEventTitle ?? '').trim();
  }
  try {
    await updateDoc(doc(db, 'task_forces', forceId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `task_forces/${forceId}`);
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
