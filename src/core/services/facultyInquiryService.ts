/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: submitFacultyInquiry، lookupFacultyInquiryTracker، subscribeFacultyInquiries، updateFacultyInquiryStatus
 */
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  FacultyInquiry,
  FacultyInquiryCategory,
  FacultyInquiryStatus,
  FacultyInquiryTrack,
  FacultyInquiryTracker,
} from '../../types/itsu';
import {
  getFacultyInquiryCategoriesForScope,
  type FacultyInquiryReviewerScope,
} from '../../utils/communications/facultyInquiry';
import {
  generateSupportReceiptCode,
  isValidSupportReceiptCode,
} from '../../utils/communications/supportSecurity';
import { toIsoString } from './firebaseUtils';

function makeInquiryId(track: FacultyInquiryTrack): string {
  const prefix = track === 'faculty' ? 'fac' : 'inq';
  const rand = Math.random().toString(36).slice(2, 6).replace(/[^a-z0-9]/g, 'x') || 'a1';
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function submitFacultyInquiry(params: {
  track: FacultyInquiryTrack;
  category: FacultyInquiryCategory;
  subject: string;
  details: string;
  requesterName: string;
  department?: string;
  requesterEmail?: string;
  requesterPhone?: string;
  preferredDate?: string;
  locationNote?: string;
  submitterUid?: string | null;
}): Promise<{ id: string; receiptCode: string; trackerKey: string }> {
  const id = makeInquiryId(params.track);
  const receiptCode = generateSupportReceiptCode(8);
  const trackerKey = `${id}__${receiptCode}`;

  const cleanSubject = params.subject.trim();
  const payload: Record<string, unknown> = {
    id,
    track: params.track,
    category: params.category,
    subject: cleanSubject,
    details: params.details.trim(),
    requesterName: params.requesterName.trim(),
    trackerKey,
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.department?.trim()) payload.department = params.department.trim();
  if (params.requesterEmail?.trim()) payload.requesterEmail = params.requesterEmail.trim();
  if (params.requesterPhone?.trim()) payload.requesterPhone = params.requesterPhone.trim();
  if (params.preferredDate?.trim()) payload.preferredDate = params.preferredDate.trim();
  if (params.locationNote?.trim()) payload.locationNote = params.locationNote.trim();
  if (params.submitterUid) payload.submitterUid = params.submitterUid;

  try {
    await setDoc(doc(db, 'faculty_inquiries', id), payload);
    await setDoc(doc(db, 'faculty_inquiry_trackers', trackerKey), {
      id: trackerKey,
      inquiryId: id,
      track: params.track,
      category: params.category,
      subject: cleanSubject,
      status: 'new',
      updatedAt: serverTimestamp(),
    });
    return { id, receiptCode, trackerKey };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `faculty_inquiries/${id}`);
  }
}

export async function lookupFacultyInquiryTracker(
  inquiryId: string,
  receiptCode: string
): Promise<FacultyInquiryTracker | null> {
  const cleanId = inquiryId.trim();
  const cleanCode = receiptCode.trim().toUpperCase();
  if (!cleanId || !isValidSupportReceiptCode(cleanCode)) {
    return null;
  }
  const trackerKey = `${cleanId}__${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'faculty_inquiry_trackers', trackerKey));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return {
      ...(raw as FacultyInquiryTracker),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `faculty_inquiry_trackers/${trackerKey}`);
  }
}

export function subscribeFacultyInquiries(params: {
  uid: string | null;
  scope: FacultyInquiryReviewerScope;
  onItems: (items: FacultyInquiry[]) => void;
}): Unsubscribe {
  if (!params.uid) {
    params.onItems([]);
    return () => undefined;
  }

  const q =
    params.scope === 'all'
      ? query(collection(db, 'faculty_inquiries'), orderBy('createdAt', 'desc'), limit(100))
      : params.scope === 'academic' || params.scope === 'activities'
        ? query(
            collection(db, 'faculty_inquiries'),
            where('category', 'in', getFacultyInquiryCategoriesForScope(params.scope)),
            limit(100)
          )
        : query(
            collection(db, 'faculty_inquiries'),
            where('submitterUid', '==', params.uid),
            limit(40)
          );

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as FacultyInquiry),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      params.onItems(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'faculty_inquiries')
  );
}

export async function updateFacultyInquiryStatus(params: {
  inquiry: FacultyInquiry;
  status: FacultyInquiryStatus;
  responseNote?: string;
  handledByUid: string;
}): Promise<void> {
  const note = params.responseNote?.trim();
  const inquiryUpdates: Record<string, unknown> = {
    status: params.status,
    handledByUid: params.handledByUid,
    updatedAt: serverTimestamp(),
  };
  const trackerUpdates: Record<string, unknown> = {
    status: params.status,
    updatedAt: serverTimestamp(),
  };
  if (note) {
    inquiryUpdates.responseNote = note.slice(0, 800);
    trackerUpdates.responseNote = note.slice(0, 800);
  }

  try {
    await updateDoc(doc(db, 'faculty_inquiries', params.inquiry.id), inquiryUpdates);
    await updateDoc(doc(db, 'faculty_inquiry_trackers', params.inquiry.trackerKey), trackerUpdates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `faculty_inquiries/${params.inquiry.id}`);
  }
}
