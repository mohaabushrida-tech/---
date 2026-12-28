/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: uploadMediaPhoto، updateMediaPhotoVisibility، deleteMediaPhoto، createNewsPost، updateNewsPost
 */
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../lib/firebase';
import type {
  CertificateVerification,
  MediaPhoto,
  NewsPost,
  NotificationItem,
} from '../../../types/itsu';
import { extractCardCodeFromQrPayload } from '../../../utils/media/cardVerification';
import { extractAcademicYearFromTerm } from '../../../utils/management/metrics';
import { toIsoString } from '../firebaseUtils';
import { recordAuditLog } from '../serviceHelpers';

export async function uploadMediaPhoto(params: {
  title: string;
  projectTag: string;
  caption: string;
  imageDataUrl: string;
  isFeaturedPublic: boolean;
  uploadedByUid: string;
  uploaderName: string;
  grantingTaskId?: string;
}): Promise<void> {
  const id = `med_${Date.now()}`;
  const cleanGrantingTaskId = params.grantingTaskId?.trim();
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
      ...(cleanGrantingTaskId ? { grantingTaskId: cleanGrantingTaskId } : {}),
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

function sanitizeNewsGalleryUrls(
  imageDataUrl?: string,
  imageGalleryUrls?: string[]
): string[] {
  const candidates = [
    ...(Array.isArray(imageGalleryUrls) ? imageGalleryUrls : []),
    ...(imageDataUrl ? [imageDataUrl] : []),
  ]
    .map((url) => url.trim())
    .filter((url) => url.length > 0);
  return Array.from(new Set(candidates)).slice(0, 4);
}

export async function createNewsPost(params: {
  title: string;
  summary: string;
  body: string;
  category: NewsPost['category'];
  publicationStatus?: NewsPost['publicationStatus'];
  publishAt?: string;
  committeeId: string;
  committeeName: string;
  imageDataUrl?: string;
  imageGalleryUrls?: string[];
  isPinned: boolean;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
}): Promise<void> {
  const id = `news_${Date.now()}`;
  const gallery = sanitizeNewsGalleryUrls(params.imageDataUrl, params.imageGalleryUrls);
  const cleanImage = gallery[0] ?? '';
  const status: NonNullable<NewsPost['publicationStatus']> =
    params.publicationStatus ?? 'published';
  const cleanPublishAt = status === 'scheduled' ? params.publishAt?.trim() ?? '' : '';
  const publishAtMs = cleanPublishAt ? Date.parse(cleanPublishAt) : NaN;
  try {
    await setDoc(doc(db, 'news_posts', id), {
      id,
      title: params.title.trim(),
      summary: params.summary.trim(),
      body: params.body.trim(),
      category: params.category,
      publicationStatus: status,
      ...(cleanPublishAt && Number.isFinite(publishAtMs)
        ? {
            publishAt: new Date(publishAtMs).toISOString(),
            publishAtTs: Timestamp.fromMillis(publishAtMs),
          }
        : {}),
      committeeId: params.committeeId.trim() || 'presidency',
      committeeName: params.committeeName.trim(),
      ...(cleanImage ? { imageDataUrl: cleanImage } : {}),
      ...(gallery.length > 0 ? { imageGalleryUrls: gallery } : {}),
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
  publicationStatus?: NewsPost['publicationStatus'];
  publishAt?: string;
  committeeId: string;
  committeeName: string;
  imageDataUrl?: string;
  imageGalleryUrls?: string[];
  isPinned: boolean;
}): Promise<void> {
  const gallery = sanitizeNewsGalleryUrls(params.imageDataUrl, params.imageGalleryUrls);
  const cleanImage = gallery[0] ?? '';
  const status: NonNullable<NewsPost['publicationStatus']> =
    params.publicationStatus ?? 'published';
  const cleanPublishAt = status === 'scheduled' ? params.publishAt?.trim() ?? '' : '';
  const publishAtMs = cleanPublishAt ? Date.parse(cleanPublishAt) : NaN;
  try {
    await updateDoc(doc(db, 'news_posts', params.id), {
      title: params.title.trim(),
      summary: params.summary.trim(),
      body: params.body.trim(),
      category: params.category,
      publicationStatus: status,
      publishAt: cleanPublishAt && Number.isFinite(publishAtMs)
        ? new Date(publishAtMs).toISOString()
        : '',
      publishAtTs:
        cleanPublishAt && Number.isFinite(publishAtMs)
          ? Timestamp.fromMillis(publishAtMs)
          : deleteField(),
      committeeId: params.committeeId.trim() || 'presidency',
      committeeName: params.committeeName.trim(),
      imageDataUrl: cleanImage,
      imageGalleryUrls: gallery,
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

export async function createNotificationBroadcast(params: {
  title: string;
  body: string;
  category: NotificationItem['category'];
  targetAudience: NotificationItem['targetAudience'];
  initiativeId?: string;
  initiativeTitle?: string;
  committeeId?: string;
  committeeName?: string;
  eventId?: string;
  eventTitle?: string;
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
      ...(params.targetAudience === 'committee_members' && params.committeeId
        ? {
            committeeId: params.committeeId,
            ...(params.committeeName ? { committeeName: params.committeeName } : {}),
          }
        : {}),
      ...(params.targetAudience === 'event_attendees' && params.eventId
        ? {
            eventId: params.eventId,
            ...(params.eventTitle ? { eventTitle: params.eventTitle } : {}),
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

export function generateCertificateSerialCode(activeTermLabel?: string): string {
  const year = extractAcademicYearFromTerm(activeTermLabel);
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const suffix = String(Date.now()).slice(-3);
  return `ITSU-CERT-${year}-${rand}${suffix}`;
}

export async function issueCertificateVerification(params: {
  certCode?: string;
  recipientName: string;
  eventTitle: string;
  roleSummary: string;
  committeeName: string;
  issuedDateLabel: string;
  activeTermLabel?: string;
  issuedByUid: string;
  issuedByName: string;
  grantingTaskId?: string;
}): Promise<CertificateVerification> {
  const certCode =
    params.certCode?.trim().toUpperCase() ||
    generateCertificateSerialCode(params.activeTermLabel);
  const issuedYear = extractAcademicYearFromTerm(params.activeTermLabel);
  const cleanTaskId = params.grantingTaskId?.trim();
  const nowIso = new Date().toISOString();

  try {
    await setDoc(doc(db, 'certificate_verifications', certCode), {
      certCode,
      recipientName: params.recipientName.trim().slice(0, 120),
      eventTitle: params.eventTitle.trim().slice(0, 160),
      roleSummary: params.roleSummary.trim().slice(0, 140),
      committeeName: params.committeeName.trim().slice(0, 100),
      issuedDateLabel: params.issuedDateLabel.trim().slice(0, 60),
      issuedYear,
      status: 'active',
      issuedByUid: params.issuedByUid,
      issuedByName: params.issuedByName.trim().slice(0, 100),
      ...(cleanTaskId ? { grantingTaskId: cleanTaskId } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await recordAuditLog({
      action: 'اعتماد وتوثيق شهادة رسمية',
      actorUid: params.issuedByUid,
      actorName: params.issuedByName,
      targetLabel: `${certCode} — ${params.recipientName.trim()}`,
      details: params.eventTitle.trim(),
    });

    return {
      certCode,
      recipientName: params.recipientName.trim(),
      eventTitle: params.eventTitle.trim(),
      roleSummary: params.roleSummary.trim(),
      committeeName: params.committeeName.trim(),
      issuedDateLabel: params.issuedDateLabel.trim(),
      issuedYear,
      status: 'active',
      issuedByUid: params.issuedByUid,
      issuedByName: params.issuedByName.trim(),
      ...(cleanTaskId ? { grantingTaskId: cleanTaskId } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `certificate_verifications/${certCode}`);
  }
}

export async function verifyCertificateCode(
  rawCode: string
): Promise<CertificateVerification | null> {
  const normalized = extractCardCodeFromQrPayload(rawCode);
  if (!normalized || !/^ITSU-CERT-[A-Z0-9\-]{4,32}$/.test(normalized)) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'certificate_verifications', normalized));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return {
      ...(raw as CertificateVerification),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `certificate_verifications/${normalized}`);
  }
}

export async function fetchRecentCertificates(
  limitCount = 40
): Promise<CertificateVerification[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'certificate_verifications'),
        orderBy('createdAt', 'desc'),
        limit(Math.max(10, limitCount))
      )
    );
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        ...(raw as CertificateVerification),
        createdAt: toIsoString(raw.createdAt),
        updatedAt: toIsoString(raw.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'certificate_verifications');
  }
}

export async function updateCertificateVerificationStatus(
  certCode: string,
  status: CertificateVerification['status'],
  actorUid?: string
): Promise<void> {
  const cleanCode = certCode.trim().toUpperCase();
  try {
    await updateDoc(doc(db, 'certificate_verifications', cleanCode), {
      status,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: status === 'revoked' ? 'إلغاء اعتماد شهادة رسمية' : 'إعادة تفعيل شهادة رسمية',
      actorUid,
      targetLabel: cleanCode,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `certificate_verifications/${cleanCode}`);
  }
}
