/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: sendUserDirectNotification
 */
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import type { DirectEventNotificationSpec } from '../../../utils/communications/notificationEvents';

function makeEventNotificationId(seed = 0): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `ntf_${Date.now()}_${seed}_${rand}`;
}

/**
 * Sends a real-time, scoped `user_direct` notification document without ever
 * rolling back or throwing on the caller's primary mutation.
 */
export async function sendUserDirectNotification(params: {
  spec: DirectEventNotificationSpec | null;
  authorUid?: string | null;
  authorName?: string | null;
  seedIndex?: number;
}): Promise<void> {
  const spec = params.spec;
  if (!spec) return;

  const targetUid = spec.targetUid.trim();
  const resolvedAuthorUid = (params.authorUid?.trim() || auth.currentUser?.uid || '').trim();
  if (!targetUid || !resolvedAuthorUid || targetUid === 'public_visitor') return;

  const cleanTitle = spec.title.trim().slice(0, 140);
  const cleanBody = spec.body.trim().slice(0, 600);
  const cleanAuthorName = (
    params.authorName?.trim() ||
    auth.currentUser?.displayName?.trim() ||
    'إدارة الاتحاد'
  ).slice(0, 100);
  const cleanTargetUserName = spec.targetUserName?.trim().slice(0, 120);

  if (cleanTitle.length < 3 || cleanBody.length < 5 || cleanAuthorName.length < 2) {
    return;
  }

  const id = makeEventNotificationId(params.seedIndex ?? 0);
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      title: cleanTitle,
      body: cleanBody,
      category: spec.category,
      targetAudience: 'user_direct',
      targetUid,
      ...(cleanTargetUserName ? { targetUserName: cleanTargetUserName } : {}),
      ...(spec.linkedTaskId ? { linkedTaskId: spec.linkedTaskId } : {}),
      ...(spec.actionSection ? { actionSection: spec.actionSection } : {}),
      ...(spec.actionSubTab ? { actionSubTab: spec.actionSubTab.slice(0, 40) } : {}),
      ...(spec.actionRefId ? { actionRefId: spec.actionRefId } : {}),
      eventTone: spec.eventTone,
      authorUid: resolvedAuthorUid,
      authorName: cleanAuthorName,
      isUrgent: Boolean(spec.isUrgent),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Secondary real-time alert: never interrupt or roll back the primary action
  }
}
