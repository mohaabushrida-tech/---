/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: fetchIncomingCommitteeRequests، fetchPendingCommitteeRequestsForExecutive، fetchOutgoingCommitteeRequests، createCommitteeRequest، updateCommitteeRequestStatus
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../lib/firebase';
import type {
  CommitteeRequest,
  CommitteeRequestPriority,
  CommitteeRequestStatus,
  CommitteeRequestType,
  CommitteeResourceStatus,
  PrPartnerPriority,
  PrPartnerSector,
  PrPartnerStatus,
  PrRecord,
  PrRecordType,
  StudioId,
  StudioRecord,
  StudioRecordType,
} from '../../../types/itsu';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function mapCommitteeRequestDoc(id: string, data: Record<string, unknown>): CommitteeRequest {
  return {
    id,
    fromCommitteeId: String(data.fromCommitteeId ?? ''),
    fromCommitteeName: String(data.fromCommitteeName ?? ''),
    toCommitteeId: (data.toCommitteeId as StudioId) ?? 'media',
    requestType: (data.requestType as CommitteeRequestType) ?? 'design_request',
    title: String(data.title ?? ''),
    details: String(data.details ?? ''),
    priority: (data.priority as CommitteeRequestPriority) ?? 'normal',
    status: (data.status as CommitteeRequestStatus) ?? 'new',
    ...(typeof data.dueDate === 'string' && data.dueDate ? { dueDate: data.dueDate } : {}),
    ...(typeof data.linkedEventId === 'string' && data.linkedEventId
      ? { linkedEventId: data.linkedEventId }
      : {}),
    ...(typeof data.linkedEventTitle === 'string' && data.linkedEventTitle
      ? { linkedEventTitle: data.linkedEventTitle }
      : {}),
    ...(typeof data.attachmentUrl === 'string' && data.attachmentUrl
      ? { attachmentUrl: data.attachmentUrl }
      : {}),
    ...(typeof data.responseNote === 'string' && data.responseNote
      ? { responseNote: data.responseNote }
      : {}),
    authorUid: String(data.authorUid ?? ''),
    authorName: String(data.authorName ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapStudioRecordDoc(id: string, data: Record<string, unknown>): StudioRecord {
  return {
    id,
    studioId: (data.studioId as StudioRecord['studioId']) ?? 'technical',
    recordType: (data.recordType as StudioRecordType) ?? 'dev_resource',
    title: String(data.title ?? ''),
    status: String(data.status ?? 'active'),
    ...(typeof data.category === 'string' && data.category ? { category: data.category } : {}),
    ...(typeof data.subtitle === 'string' && data.subtitle ? { subtitle: data.subtitle } : {}),
    ...(typeof data.eventDate === 'string' && data.eventDate ? { eventDate: data.eventDate } : {}),
    ...(typeof data.startTime === 'string' && data.startTime ? { startTime: data.startTime } : {}),
    ...(typeof data.endTime === 'string' && data.endTime ? { endTime: data.endTime } : {}),
    ...(typeof data.hallName === 'string' && data.hallName ? { hallName: data.hallName } : {}),
    ...(typeof data.amount === 'number' && Number.isFinite(data.amount) ? { amount: data.amount } : {}),
    ...(typeof data.secondaryAmount === 'number' && Number.isFinite(data.secondaryAmount)
      ? { secondaryAmount: data.secondaryAmount }
      : {}),
    ...(typeof data.linkUrl === 'string' && data.linkUrl ? { linkUrl: data.linkUrl } : {}),
    ...(typeof data.contactName === 'string' && data.contactName
      ? { contactName: data.contactName }
      : {}),
    ...(typeof data.linkedEventId === 'string' && data.linkedEventId
      ? { linkedEventId: data.linkedEventId }
      : {}),
    ...(typeof data.details === 'string' && data.details ? { details: data.details } : {}),
    ...(Array.isArray(data.tags) ? { tags: data.tags.filter((t): t is string => typeof t === 'string') } : {}),
    ...(typeof data.voteCount === 'number' && Number.isFinite(data.voteCount)
      ? { voteCount: data.voteCount }
      : {}),
    authorUid: String(data.authorUid ?? ''),
    authorName: String(data.authorName ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapPrRecordDoc(id: string, data: Record<string, unknown>): PrRecord {
  return {
    id,
    committeeId: 'pr',
    recordType: (data.recordType as PrRecordType) ?? 'pr_commitment',
    title: String(data.title ?? ''),
    status: String(data.status ?? 'active'),
    ...(typeof data.partnerId === 'string' && data.partnerId ? { partnerId: data.partnerId } : {}),
    ...(typeof data.orgName === 'string' && data.orgName ? { orgName: data.orgName } : {}),
    ...(typeof data.contactName === 'string' && data.contactName
      ? { contactName: data.contactName }
      : {}),
    ...(typeof data.contactInfo === 'string' && data.contactInfo
      ? { contactInfo: data.contactInfo }
      : {}),
    ...(typeof data.refNumber === 'string' && data.refNumber ? { refNumber: data.refNumber } : {}),
    ...(data.direction === 'incoming' || data.direction === 'outgoing'
      ? { direction: data.direction }
      : {}),
    ...(typeof data.recordDate === 'string' && data.recordDate
      ? { recordDate: data.recordDate }
      : {}),
    ...(typeof data.expiryDate === 'string' && data.expiryDate
      ? { expiryDate: data.expiryDate }
      : {}),
    ...(typeof data.linkUrl === 'string' && data.linkUrl ? { linkUrl: data.linkUrl } : {}),
    ...(typeof data.rating === 'number' && Number.isFinite(data.rating) ? { rating: data.rating } : {}),
    ...(typeof data.details === 'string' && data.details ? { details: data.details } : {}),
    authorUid: String(data.authorUid ?? ''),
    authorName: String(data.authorName ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

// =========================================================
// Cross-Committee Requests (Inbox & Approval Bus)
// =========================================================

export async function fetchIncomingCommitteeRequests(
  toCommitteeId: StudioId
): Promise<CommitteeRequest[]> {
  const path = 'committee_requests';
  try {
    const q = query(
      collection(db, path),
      where('toCommitteeId', '==', toCommitteeId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeRequestDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function fetchPendingCommitteeRequestsForExecutive(): Promise<CommitteeRequest[]> {
  const path = 'committee_requests';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['new', 'in_progress']),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeRequestDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function fetchOutgoingCommitteeRequests(
  authorUid: string
): Promise<CommitteeRequest[]> {
  const cleanUid = authorUid.trim();
  if (!cleanUid) return [];
  const path = 'committee_requests';
  try {
    const q = query(
      collection(db, path),
      where('authorUid', '==', cleanUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeRequestDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function createCommitteeRequest(input: {
  fromCommitteeId: string;
  fromCommitteeName: string;
  toCommitteeId: StudioId;
  requestType: CommitteeRequestType;
  title: string;
  details: string;
  priority: CommitteeRequestPriority;
  dueDate?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  attachmentUrl?: string;
  authorUid: string;
  authorName: string;
}): Promise<string> {
  const path = 'committee_requests';
  try {
    const docRef = await addDoc(collection(db, path), {
      fromCommitteeId: input.fromCommitteeId.trim(),
      fromCommitteeName: input.fromCommitteeName.trim(),
      toCommitteeId: input.toCommitteeId,
      requestType: input.requestType,
      title: input.title.trim(),
      details: input.details.trim(),
      priority: input.priority,
      status: 'new',
      ...(input.dueDate?.trim() ? { dueDate: input.dueDate.trim() } : {}),
      ...(input.linkedEventId?.trim() ? { linkedEventId: input.linkedEventId.trim() } : {}),
      ...(input.linkedEventTitle?.trim() ? { linkedEventTitle: input.linkedEventTitle.trim() } : {}),
      ...(input.attachmentUrl?.trim() ? { attachmentUrl: input.attachmentUrl.trim() } : {}),
      authorUid: input.authorUid,
      authorName: input.authorName.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updateCommitteeRequestStatus(
  requestId: string,
  status: CommitteeRequestStatus,
  responseNote?: string
): Promise<void> {
  const path = `committee_requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'committee_requests', requestId), {
      status,
      ...(typeof responseNote === 'string' ? { responseNote: responseNote.trim().slice(0, 400) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCommitteeRequest(requestId: string): Promise<void> {
  const path = `committee_requests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'committee_requests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================
// General Structured Studio Records (Tech, Academic, Activities, Presidency)
// =========================================================

export async function fetchStudioRecords(
  studioId: Exclude<StudioId, 'pr' | 'media'>,
  recordType?: StudioRecordType
): Promise<StudioRecord[]> {
  const path = 'studio_records';
  try {
    const constraints = recordType
      ? [where('studioId', '==', studioId), where('recordType', '==', recordType), limit(150)]
      : [where('studioId', '==', studioId), limit(200)];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapStudioRecordDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function createStudioRecord(input: {
  studioId: Exclude<StudioId, 'pr' | 'media'>;
  recordType: StudioRecordType;
  title: string;
  status?: string;
  category?: string;
  subtitle?: string;
  eventDate?: string;
  startTime?: string;
  endTime?: string;
  hallName?: string;
  amount?: number;
  secondaryAmount?: number;
  linkUrl?: string;
  contactName?: string;
  linkedEventId?: string;
  details?: string;
  tags?: string[];
  voteCount?: number;
  authorUid: string;
  authorName: string;
}): Promise<string> {
  const path = 'studio_records';
  try {
    const cleanTags = input.tags?.map((t) => t.trim()).filter(Boolean).slice(0, 8);
    const docRef = await addDoc(collection(db, path), {
      studioId: input.studioId,
      recordType: input.recordType,
      title: input.title.trim(),
      status: (input.status ?? 'active').trim(),
      ...(input.category?.trim() ? { category: input.category.trim() } : {}),
      ...(input.subtitle?.trim() ? { subtitle: input.subtitle.trim() } : {}),
      ...(input.eventDate?.trim() ? { eventDate: input.eventDate.trim() } : {}),
      ...(input.startTime?.trim() ? { startTime: input.startTime.trim() } : {}),
      ...(input.endTime?.trim() ? { endTime: input.endTime.trim() } : {}),
      ...(input.hallName?.trim() ? { hallName: input.hallName.trim() } : {}),
      ...(typeof input.amount === 'number' && Number.isFinite(input.amount)
        ? { amount: input.amount }
        : {}),
      ...(typeof input.secondaryAmount === 'number' && Number.isFinite(input.secondaryAmount)
        ? { secondaryAmount: input.secondaryAmount }
        : {}),
      ...(input.linkUrl?.trim() ? { linkUrl: input.linkUrl.trim() } : {}),
      ...(input.contactName?.trim() ? { contactName: input.contactName.trim() } : {}),
      ...(input.linkedEventId?.trim() ? { linkedEventId: input.linkedEventId.trim() } : {}),
      ...(input.details?.trim() ? { details: input.details.trim() } : {}),
      ...(cleanTags && cleanTags.length > 0 ? { tags: cleanTags } : {}),
      ...(typeof input.voteCount === 'number' && Number.isFinite(input.voteCount)
        ? { voteCount: input.voteCount }
        : {}),
      authorUid: input.authorUid,
      authorName: input.authorName.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updateStudioRecord(
  recordId: string,
  updates: Partial<{
    status: string;
    details: string;
    amount: number;
    secondaryAmount: number;
    subtitle: string;
  }>
): Promise<void> {
  const path = `studio_records/${recordId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (typeof updates.status === 'string') clean.status = updates.status.trim();
    if (typeof updates.details === 'string') clean.details = updates.details.trim();
    if (typeof updates.amount === 'number' && Number.isFinite(updates.amount)) clean.amount = updates.amount;
    if (typeof updates.secondaryAmount === 'number' && Number.isFinite(updates.secondaryAmount)) {
      clean.secondaryAmount = updates.secondaryAmount;
    }
    if (typeof updates.subtitle === 'string') clean.subtitle = updates.subtitle.trim();
    await updateDoc(doc(db, 'studio_records', recordId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upvoteStudioRecord(recordId: string): Promise<void> {
  const path = `studio_records/${recordId}`;
  try {
    await updateDoc(doc(db, 'studio_records', recordId), {
      voteCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudioRecord(recordId: string): Promise<void> {
  const path = `studio_records/${recordId}`;
  try {
    await deleteDoc(doc(db, 'studio_records', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================
// Extended Academic Review Helper (committee_resources)
// =========================================================

export async function reviewCommitteeResource(
  itemId: string,
  status: CommitteeResourceStatus,
  reviewNote?: string
): Promise<void> {
  const path = `committee_resources/${itemId}`;
  try {
    await updateDoc(doc(db, 'committee_resources', itemId), {
      status,
      ...(typeof reviewNote === 'string' && reviewNote.trim()
        ? { reviewNote: reviewNote.trim().slice(0, 400) }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Strictly Isolated PR Records & Extended Partner Metadata
// =========================================================

export async function updatePrPartnerDetails(
  partnerId: string,
  updates: Partial<{
    status: PrPartnerStatus;
    sector: PrPartnerSector;
    priority: PrPartnerPriority;
    nextFollowUpDate: string;
    agreementSummary: string;
    rating: number;
    notes: string;
  }>
): Promise<void> {
  const path = `pr_partners/${partnerId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.status) clean.status = updates.status;
    if (updates.sector) clean.sector = updates.sector;
    if (updates.priority) clean.priority = updates.priority;
    if (typeof updates.nextFollowUpDate === 'string') {
      clean.nextFollowUpDate = updates.nextFollowUpDate.trim();
    }
    if (typeof updates.agreementSummary === 'string') {
      clean.agreementSummary = updates.agreementSummary.trim().slice(0, 500);
    }
    if (typeof updates.rating === 'number' && updates.rating >= 1 && updates.rating <= 5) {
      clean.rating = Math.round(updates.rating);
    }
    if (typeof updates.notes === 'string') clean.notes = updates.notes.trim().slice(0, 400);
    await updateDoc(doc(db, 'pr_partners', partnerId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPrRecords(recordType?: PrRecordType): Promise<PrRecord[]> {
  const path = 'pr_records';
  try {
    const constraints = recordType
      ? [where('recordType', '==', recordType), limit(150)]
      : [limit(200)];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPrRecordDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function createPrRecord(input: {
  recordType: PrRecordType;
  title: string;
  status?: string;
  partnerId?: string;
  orgName?: string;
  contactName?: string;
  contactInfo?: string;
  refNumber?: string;
  direction?: 'outgoing' | 'incoming';
  recordDate?: string;
  expiryDate?: string;
  linkUrl?: string;
  rating?: number;
  details?: string;
  authorUid: string;
  authorName: string;
}): Promise<string> {
  const path = 'pr_records';
  try {
    const docRef = await addDoc(collection(db, path), {
      committeeId: 'pr',
      recordType: input.recordType,
      title: input.title.trim(),
      status: (input.status ?? 'active').trim(),
      ...(input.partnerId?.trim() ? { partnerId: input.partnerId.trim() } : {}),
      ...(input.orgName?.trim() ? { orgName: input.orgName.trim() } : {}),
      ...(input.contactName?.trim() ? { contactName: input.contactName.trim() } : {}),
      ...(input.contactInfo?.trim() ? { contactInfo: input.contactInfo.trim() } : {}),
      ...(input.refNumber?.trim() ? { refNumber: input.refNumber.trim() } : {}),
      ...(input.direction ? { direction: input.direction } : {}),
      ...(input.recordDate?.trim() ? { recordDate: input.recordDate.trim() } : {}),
      ...(input.expiryDate?.trim() ? { expiryDate: input.expiryDate.trim() } : {}),
      ...(input.linkUrl?.trim() ? { linkUrl: input.linkUrl.trim() } : {}),
      ...(typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5
        ? { rating: Math.round(input.rating) }
        : {}),
      ...(input.details?.trim() ? { details: input.details.trim() } : {}),
      authorUid: input.authorUid,
      authorName: input.authorName.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updatePrRecordStatus(
  recordId: string,
  status: string,
  details?: string
): Promise<void> {
  const path = `pr_records/${recordId}`;
  try {
    await updateDoc(doc(db, 'pr_records', recordId), {
      status: status.trim(),
      ...(typeof details === 'string' ? { details: details.trim().slice(0, 800) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePrRecord(recordId: string): Promise<void> {
  const path = `pr_records/${recordId}`;
  try {
    await deleteDoc(doc(db, 'pr_records', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
