/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: fetchCommitteeResources، fetchPublicAcademicResources، fetchPendingAcademicResources، fetchAcademicTriageResources، fetchMyAcademicSuggestions
 */
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../lib/firebase';
import type {
  AcademicResourceType,
  CommitteeResourceItem,
  CommitteeResourceKind,
  CommitteeResourceStatus,
  PrPartnerRecord,
  PrPartnerStatus,
} from '../../../types/itsu';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function mapCommitteeResourceDoc(
  id: string,
  data: Record<string, unknown>
): CommitteeResourceItem {
  return {
    id,
    committeeId: String(data.committeeId ?? ''),
    committeeName: String(data.committeeName ?? ''),
    kind: (data.kind as CommitteeResourceKind) ?? 'general_link',
    title: String(data.title ?? ''),
    ...(typeof data.url === 'string' && data.url.trim() ? { url: data.url.trim() } : {}),
    categoryTag: String(data.categoryTag ?? ''),
    ...(typeof data.semester === 'string' && data.semester.trim()
      ? { semester: data.semester.trim() }
      : {}),
    ...(typeof data.courseCode === 'string' && data.courseCode.trim()
      ? { courseCode: data.courseCode.trim() }
      : {}),
    ...(typeof data.instructorName === 'string' && data.instructorName.trim()
      ? { instructorName: data.instructorName.trim() }
      : {}),
    ...(typeof data.resourceType === 'string' && data.resourceType.trim()
      ? { resourceType: data.resourceType as AcademicResourceType }
      : {}),
    ...(typeof data.contributorName === 'string' && data.contributorName.trim()
      ? { contributorName: data.contributorName.trim() }
      : {}),
    ...(typeof data.isStudentSuggestion === 'boolean'
      ? { isStudentSuggestion: data.isStudentSuggestion }
      : {}),
    status: (data.status as CommitteeResourceStatus) ?? 'active',
    ...(typeof data.notes === 'string' && data.notes.trim() ? { notes: data.notes.trim() } : {}),
    ...(typeof data.reviewNote === 'string' && data.reviewNote.trim()
      ? { reviewNote: data.reviewNote.trim() }
      : {}),
    ...(typeof data.academicallyReviewed === 'boolean'
      ? { academicallyReviewed: data.academicallyReviewed }
      : {}),
    ...(typeof data.reviewedByName === 'string' && data.reviewedByName.trim()
      ? { reviewedByName: data.reviewedByName.trim() }
      : {}),
    ...(typeof data.reviewedAt === 'string' && data.reviewedAt.trim()
      ? { reviewedAt: data.reviewedAt.trim() }
      : {}),
    ...(typeof data.brokenLinkFlag === 'boolean'
      ? { brokenLinkFlag: data.brokenLinkFlag }
      : {}),
    ...(typeof data.brokenLinkNote === 'string' && data.brokenLinkNote.trim()
      ? { brokenLinkNote: data.brokenLinkNote.trim() }
      : {}),
    ...(typeof data.brokenLinkReportedAt === 'string' && data.brokenLinkReportedAt.trim()
      ? { brokenLinkReportedAt: data.brokenLinkReportedAt.trim() }
      : {}),
    ...(typeof data.brokenLinkReportedByUid === 'string' && data.brokenLinkReportedByUid.trim()
      ? { brokenLinkReportedByUid: data.brokenLinkReportedByUid.trim() }
      : {}),
    authorUid: String(data.authorUid ?? ''),
    authorName: String(data.authorName ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapPrPartnerDoc(id: string, data: Record<string, unknown>): PrPartnerRecord {
  return {
    id,
    committeeId: String(data.committeeId ?? 'pr'),
    orgName: String(data.orgName ?? ''),
    contactName: String(data.contactName ?? ''),
    contactInfo: String(data.contactInfo ?? ''),
    status: (data.status as PrPartnerStatus) ?? 'new',
    ...(typeof data.notes === 'string' && data.notes.trim() ? { notes: data.notes.trim() } : {}),
    authorUid: String(data.authorUid ?? ''),
    authorName: String(data.authorName ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

/**
 * Quota-safe one-time fetch for committee resources scoped to a specific committee.
 */
export async function fetchCommitteeResources(
  committeeId: string
): Promise<CommitteeResourceItem[]> {
  const path = 'committee_resources';
  try {
    const q = query(
      collection(db, path),
      where('committeeId', '==', committeeId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeResourceDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Public read-only fetch for PUBLISHED academic resources only (matches strict Firestore list rule).
 */
export async function fetchPublicAcademicResources(): Promise<CommitteeResourceItem[]> {
  const path = 'committee_resources';
  try {
    const q = query(
      collection(db, path),
      where('kind', '==', 'academic_resource'),
      where('status', '==', 'published'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeResourceDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Fetches pending academic resource suggestions/drafts for Academic leaders & executive+.
 */
export async function fetchPendingAcademicResources(): Promise<CommitteeResourceItem[]> {
  const path = 'committee_resources';
  try {
    const q = query(
      collection(db, path),
      where('kind', '==', 'academic_resource'),
      where('status', '==', 'planning'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeResourceDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function fetchAcademicTriageResources(): Promise<CommitteeResourceItem[]> {
  const path = 'committee_resources';
  try {
    const q = query(
      collection(db, path),
      where('kind', '==', 'academic_resource'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeResourceDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Fetches an authenticated student's own submitted academic suggestions so they can track review status.
 */
export async function fetchMyAcademicSuggestions(uid: string): Promise<CommitteeResourceItem[]> {
  const path = 'committee_resources';
  try {
    const q = query(
      collection(db, path),
      where('authorUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCommitteeResourceDoc(d.id, d.data()))
      .filter((item) => item.kind === 'academic_resource' && item.isStudentSuggestion === true)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function createCommitteeResource(input: {
  committeeId: string;
  committeeName: string;
  kind: CommitteeResourceKind;
  title: string;
  url?: string;
  categoryTag: string;
  semester?: string;
  courseCode?: string;
  instructorName?: string;
  resourceType?: AcademicResourceType;
  contributorName?: string;
  isStudentSuggestion?: boolean;
  status: CommitteeResourceStatus;
  notes?: string;
  academicallyReviewed?: boolean;
  reviewedByName?: string;
  reviewedAt?: string;
  authorUid: string;
  authorName: string;
}): Promise<string> {
  const path = 'committee_resources';
  const cleanUrl = input.url?.trim();
  const cleanNotes = input.notes?.trim();
  const cleanCourseCode = input.courseCode?.trim();
  const cleanInstructor = input.instructorName?.trim().slice(0, 100);
  const cleanContributor = input.contributorName?.trim();
  const cleanReviewer = input.reviewedByName?.trim().slice(0, 100);
  try {
    const docRef = await addDoc(collection(db, path), {
      committeeId: input.committeeId.trim(),
      committeeName: input.committeeName.trim(),
      kind: input.kind,
      title: input.title.trim(),
      ...(cleanUrl ? { url: cleanUrl } : {}),
      categoryTag: input.categoryTag.trim(),
      ...(input.semester ? { semester: input.semester } : {}),
      ...(cleanCourseCode ? { courseCode: cleanCourseCode } : {}),
      ...(cleanInstructor ? { instructorName: cleanInstructor } : {}),
      ...(input.resourceType ? { resourceType: input.resourceType } : {}),
      ...(cleanContributor ? { contributorName: cleanContributor } : {}),
      ...(typeof input.isStudentSuggestion === 'boolean'
        ? { isStudentSuggestion: input.isStudentSuggestion }
        : {}),
      status: input.status,
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      ...(typeof input.academicallyReviewed === 'boolean'
        ? { academicallyReviewed: input.academicallyReviewed }
        : {}),
      ...(input.academicallyReviewed && cleanReviewer ? { reviewedByName: cleanReviewer } : {}),
      ...(input.academicallyReviewed
        ? { reviewedAt: input.reviewedAt || new Date().toISOString() }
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

export async function updateCommitteeResourceStatus(
  itemId: string,
  status: CommitteeResourceStatus
): Promise<void> {
  const path = `committee_resources/${itemId}`;
  try {
    await updateDoc(doc(db, 'committee_resources', itemId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reviewAcademicResourceItem(
  itemId: string,
  params: {
    status: CommitteeResourceStatus;
    reviewNote?: string;
    academicallyReviewed?: boolean;
    reviewedByName: string;
  }
): Promise<void> {
  const path = `committee_resources/${itemId}`;
  const cleanNote = params.reviewNote?.trim().slice(0, 400);
  const cleanReviewer = params.reviewedByName.trim().slice(0, 100);
  try {
    await updateDoc(doc(db, 'committee_resources', itemId), {
      status: params.status,
      reviewNote: cleanNote ? cleanNote : deleteField(),
      academicallyReviewed: params.academicallyReviewed === true,
      reviewedByName: cleanReviewer,
      reviewedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reportAcademicResourceBrokenLink(
  itemId: string,
  params: { note?: string; reporterUid: string }
): Promise<void> {
  const path = `committee_resources/${itemId}`;
  const cleanNote = params.note?.trim().slice(0, 240);
  try {
    await updateDoc(doc(db, 'committee_resources', itemId), {
      brokenLinkFlag: true,
      ...(cleanNote ? { brokenLinkNote: cleanNote } : {}),
      brokenLinkReportedAt: new Date().toISOString(),
      brokenLinkReportedByUid: params.reporterUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resolveAcademicResourceBrokenLink(
  itemId: string,
  params: { newUrl: string; reviewedByName: string }
): Promise<void> {
  const path = `committee_resources/${itemId}`;
  const cleanReviewer = params.reviewedByName.trim().slice(0, 100);
  try {
    await updateDoc(doc(db, 'committee_resources', itemId), {
      url: params.newUrl.trim(),
      brokenLinkFlag: deleteField(),
      brokenLinkNote: deleteField(),
      brokenLinkReportedAt: deleteField(),
      brokenLinkReportedByUid: deleteField(),
      academicallyReviewed: true,
      reviewedByName: cleanReviewer,
      reviewedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function dismissAcademicResourceBrokenLink(
  itemId: string,
  params: { reviewedByName: string }
): Promise<void> {
  const path = `committee_resources/${itemId}`;
  const cleanReviewer = params.reviewedByName.trim().slice(0, 100);
  try {
    await updateDoc(doc(db, 'committee_resources', itemId), {
      brokenLinkFlag: deleteField(),
      brokenLinkNote: deleteField(),
      brokenLinkReportedAt: deleteField(),
      brokenLinkReportedByUid: deleteField(),
      reviewedByName: cleanReviewer,
      reviewedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCommitteeResource(itemId: string): Promise<void> {
  const path = `committee_resources/${itemId}`;
  try {
    await deleteDoc(doc(db, 'committee_resources', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Strictly isolated PR partner directory (read/write restricted in firestore.rules to PR leaders & executive+).
 */
export async function fetchPrPartners(): Promise<PrPartnerRecord[]> {
  const path = 'pr_partners';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPrPartnerDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function createPrPartner(input: {
  orgName: string;
  contactName: string;
  contactInfo: string;
  status: PrPartnerStatus;
  notes?: string;
  authorUid: string;
  authorName: string;
}): Promise<string> {
  const path = 'pr_partners';
  const cleanNotes = input.notes?.trim();
  try {
    const docRef = await addDoc(collection(db, path), {
      committeeId: 'pr',
      orgName: input.orgName.trim(),
      contactName: input.contactName.trim(),
      contactInfo: input.contactInfo.trim(),
      status: input.status,
      ...(cleanNotes ? { notes: cleanNotes } : {}),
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

export async function updatePrPartnerStatus(
  partnerId: string,
  status: PrPartnerStatus
): Promise<void> {
  const path = `pr_partners/${partnerId}`;
  try {
    await updateDoc(doc(db, 'pr_partners', partnerId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePrPartner(partnerId: string): Promise<void> {
  const path = `pr_partners/${partnerId}`;
  try {
    await deleteDoc(doc(db, 'pr_partners', partnerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
