/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: createBudgetEntry، deleteBudgetEntry، upsertCouncilProfile، deleteCouncilProfile، createArchiveDocument
 */
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../lib/firebase';
import type {
  ArchiveDocument,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilProfile,
  CouncilTask,
  AcademicEvent,
  Initiative,
  NewsPost,
  UnionSettings,
  UserProfile,
} from '../../../types/itsu';
import { recordAuditLog } from '../serviceHelpers';

export async function createBudgetEntry(params: {
  type: BudgetEntry['type'];
  committeeId: string;
  committeeName: string;
  title: string;
  amount: number;
  dateLabel: string;
  refNumber?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  receiptUrl?: string;
  approvedByName?: string;
  authorUid: string;
  authorName?: string;
}): Promise<void> {
  const id = `bdg_${Date.now()}`;
  const cleanLinkedEventId = params.linkedEventId?.trim();
  const cleanLinkedEventTitle = params.linkedEventTitle?.trim();
  const cleanReceiptUrl = params.receiptUrl?.trim();
  const cleanApprovedByName = params.approvedByName?.trim();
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
      ...(cleanLinkedEventId ? { linkedEventId: cleanLinkedEventId.slice(0, 128) } : {}),
      ...(cleanLinkedEventTitle
        ? { linkedEventTitle: cleanLinkedEventTitle.slice(0, 160) }
        : {}),
      ...(cleanReceiptUrl ? { receiptUrl: cleanReceiptUrl.slice(0, 1024) } : {}),
      ...(cleanApprovedByName ? { approvedByName: cleanApprovedByName.slice(0, 100) } : {}),
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: params.type === 'allocation' ? 'إضافة مخصص مالي للجنة' : 'تسجيل مصروف لجنة',
      actorUid: params.authorUid,
      actorName: params.authorName,
      targetLabel: `${params.committeeName} — ${params.title}`,
      details: `القيمة: ${Number(params.amount)} د.ل${cleanLinkedEventTitle ? ` | ${cleanLinkedEventTitle}` : ''}`,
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

export function buildPortalBackupPayload(params: {
  exportedByUid: string;
  unionSettings: UnionSettings;
  committees: Committee[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  tasks: CouncilTask[];
  newsPosts: NewsPost[];
  budgetEntries: BudgetEntry[];
  auditLogs: AuditLogEntry[];
  users: UserProfile[];
}): string {
  const payload = {
    schemaVersion: '1.0',
    portal: 'ITSU — اتحاد طلبة كلية تقنية المعلومات',
    exportedAt: new Date().toISOString(),
    exportedByUid: params.exportedByUid,
    counts: {
      committees: params.committees.length,
      events: params.events.length,
      initiatives: params.initiatives.length,
      tasks: params.tasks.length,
      newsPosts: params.newsPosts.length,
      budgetEntries: params.budgetEntries.length,
      auditLogs: params.auditLogs.length,
      users: params.users.length,
    },
    unionSettings: params.unionSettings,
    committees: params.committees,
    events: params.events,
    initiatives: params.initiatives,
    tasks: params.tasks,
    newsPosts: params.newsPosts,
    budgetEntries: params.budgetEntries,
    auditLogs: params.auditLogs,
    users: params.users.map(({ photoDataUrl: _omitted, ...rest }) => rest),
  };
  return JSON.stringify(payload, null, 2);
}
