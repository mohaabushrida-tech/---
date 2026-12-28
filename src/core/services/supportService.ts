/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: subscribeUserSupportTickets، createSupportTicket، updateSupportTicketStatus، lookupSupportTracker، subscribeSupportTicketMessages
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
import type { SupportMessage, SupportTicket, SupportTracker } from '../../types/itsu';
import { buildSupportEventAlert } from '../../utils/communications/notificationEvents';
import {
  generateSupportReceiptCode,
  isValidSupportReceiptCode,
} from '../../utils/communications/supportSecurity';
import { sendUserDirectNotification } from './domain/directNotificationHelper';
import { toIsoString } from './firebaseUtils';

export function subscribeUserSupportTickets(params: {
  uid: string;
  canManageSupport: boolean;
  supportScope?: 'all' | 'male_affairs' | 'female_affairs' | 'none';
  onSupportTickets: (items: SupportTicket[]) => void;
}): Unsubscribe {
  const scope = params.supportScope ?? (params.canManageSupport ? 'all' : 'none');
  const ticketsQuery =
    scope === 'all'
      ? query(collection(db, 'support_tickets'), orderBy('createdAt', 'desc'), limit(120))
      : scope === 'male_affairs' || scope === 'female_affairs'
        ? query(
            collection(db, 'support_tickets'),
            where('channelType', '==', scope),
            limit(120)
          )
        : query(
            collection(db, 'support_tickets'),
            where('submitterUid', '==', params.uid),
            limit(50)
          );

  return onSnapshot(
    ticketsQuery,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as SupportTicket),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      params.onSupportTickets(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'support_tickets')
  );
}

export async function createSupportTicket(params: {
  channelType: SupportTicket['channelType'];
  subject: string;
  details: string;
  reporterName?: string;
  reporterContact?: string;
  submitterUid: string;
}): Promise<{ id: string; receiptCode: string; trackerKey: string }> {
  const id = `tkt_${Date.now()}`;
  const receiptCode = generateSupportReceiptCode(8);
  const trackerKey = `${id}__${receiptCode}`;
  try {
    await setDoc(doc(db, 'support_tickets', id), {
      id,
      channelType: params.channelType,
      subject: params.subject.trim(),
      details: params.details.trim(),
      ...(params.reporterName?.trim() ? { reporterName: params.reporterName.trim() } : {}),
      ...(params.reporterContact?.trim()
        ? { reporterContact: params.reporterContact.trim() }
        : {}),
      trackerKey,
      status: 'open',
      submitterUid: params.submitterUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'support_trackers', trackerKey), {
      id: trackerKey,
      ticketId: id,
      channelType: params.channelType,
      status: 'open',
      updatedAt: serverTimestamp(),
    });

    return { id, receiptCode, trackerKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `support_tickets/${id}`);
  }
}

export async function updateSupportTicketStatus(params: {
  ticketId: string;
  status: SupportTicket['status'];
  resolutionNote?: string;
  trackerKey?: string;
}): Promise<void> {
  try {
    const cleanNote = params.resolutionNote?.trim();
    await updateDoc(doc(db, 'support_tickets', params.ticketId), {
      status: params.status,
      ...(cleanNote ? { resolutionNote: cleanNote } : {}),
      updatedAt: serverTimestamp(),
    });

    let resolvedTrackerKey = params.trackerKey;
    let ticketSubmitterUid = '';
    let ticketSubject = '';
    const snap = await getDoc(doc(db, 'support_tickets', params.ticketId));
    if (snap.exists()) {
      const data = snap.data() as Partial<SupportTicket>;
      if (!resolvedTrackerKey) resolvedTrackerKey = data.trackerKey;
      ticketSubmitterUid = data.submitterUid ?? '';
      ticketSubject = data.subject ?? '';
    }
    if (resolvedTrackerKey) {
      const trackerRef = doc(db, 'support_trackers', resolvedTrackerKey);
      const trackerSnap = await getDoc(trackerRef);
      if (trackerSnap.exists()) {
        await updateDoc(trackerRef, {
          status: params.status,
          ...(cleanNote ? { resolutionNote: cleanNote } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (
      ticketSubmitterUid &&
      ticketSubmitterUid !== 'public_visitor' &&
      (params.status === 'in_review' || params.status === 'resolved')
    ) {
      await sendUserDirectNotification({
        spec: buildSupportEventAlert({
          submitterUid: ticketSubmitterUid,
          ticketId: params.ticketId,
          subject: ticketSubject,
          event: params.status,
          note: cleanNote,
        }),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `support_tickets/${params.ticketId}`);
  }
}

export async function lookupSupportTracker(
  ticketId: string,
  receiptCode: string
): Promise<SupportTracker | null> {
  const cleanTicket = ticketId.trim();
  const cleanCode = receiptCode.trim().toUpperCase();
  if (!cleanTicket || !cleanCode) return null;
  if (!cleanTicket.includes('__') && !isValidSupportReceiptCode(cleanCode)) {
    return null;
  }
  const trackerKey = cleanTicket.includes('__') ? cleanTicket : `${cleanTicket}__${cleanCode}`;
  if (!/^[a-zA-Z0-9_\-]+$/.test(trackerKey)) return null;
  try {
    const snap = await getDoc(doc(db, 'support_trackers', trackerKey));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return {
      ...(raw as SupportTracker),
      messages: Array.isArray(raw.messages) ? (raw.messages as SupportMessage[]) : [],
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `support_trackers/${trackerKey}`);
  }
}

export function subscribeSupportTicketMessages(
  ticketId: string,
  onMessages: (items: SupportMessage[]) => void
): Unsubscribe {
  const path = `support_tickets/${ticketId}/messages`;
  return onSnapshot(
    query(collection(db, path), orderBy('createdAt', 'asc'), limit(100)),
    (snap) => {
      onMessages(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as SupportMessage),
            createdAt: toIsoString(raw.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function sendSupportMessage(params: {
  ticketId: string;
  trackerKey?: string;
  senderType: 'reporter' | 'officer';
  senderName: string;
  senderUid?: string;
  body: string;
}): Promise<SupportMessage> {
  const id = `smsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanName =
    params.senderName.trim().slice(0, 100) ||
    (params.senderType === 'officer' ? 'وحدة شؤون الطلاب' : 'صاحب البلاغ');
  const cleanBody = params.body.trim().slice(0, 1200);
  const nowIso = new Date().toISOString();

  try {
    await setDoc(doc(db, `support_tickets/${params.ticketId}/messages`, id), {
      id,
      ticketId: params.ticketId,
      senderType: params.senderType,
      senderName: cleanName,
      ...(params.senderUid ? { senderUid: params.senderUid } : {}),
      ...(params.trackerKey ? { trackerKey: params.trackerKey } : {}),
      body: cleanBody,
      createdAt: serverTimestamp(),
    });

    let resolvedTrackerKey = params.trackerKey;
    let ticketSubmitterUid = '';
    let ticketSubject = '';
    if (params.senderType === 'officer') {
      const ticketSnap = await getDoc(doc(db, 'support_tickets', params.ticketId));
      if (ticketSnap.exists()) {
        const data = ticketSnap.data() as Partial<SupportTicket>;
        if (!resolvedTrackerKey) resolvedTrackerKey = data.trackerKey;
        ticketSubmitterUid = data.submitterUid ?? '';
        ticketSubject = data.subject ?? '';
      }
    }

    if (resolvedTrackerKey) {
      const trackerRef = doc(db, 'support_trackers', resolvedTrackerKey);
      const trackerSnap = await getDoc(trackerRef);
      if (trackerSnap.exists()) {
        const trackerData = trackerSnap.data() as SupportTracker;
        const existingMsgs = Array.isArray(trackerData.messages) ? trackerData.messages : [];
        if (existingMsgs.length < 40) {
          const trackerMessage: SupportMessage = {
            id,
            ticketId: params.ticketId,
            senderType: params.senderType,
            senderName: cleanName,
            body: cleanBody,
            createdAt: nowIso,
          };
          await updateDoc(trackerRef, {
            messages: [...existingMsgs, trackerMessage],
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    if (
      params.senderType === 'officer' &&
      ticketSubmitterUid &&
      ticketSubmitterUid !== 'public_visitor'
    ) {
      await sendUserDirectNotification({
        spec: buildSupportEventAlert({
          submitterUid: ticketSubmitterUid,
          ticketId: params.ticketId,
          subject: ticketSubject,
          event: 'officer_reply',
          note: cleanBody,
        }),
        authorUid: params.senderUid,
        authorName: cleanName,
      });
    }

    return {
      id,
      ticketId: params.ticketId,
      senderType: params.senderType,
      senderName: cleanName,
      ...(params.senderUid ? { senderUid: params.senderUid } : {}),
      body: cleanBody,
      createdAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `support_tickets/${params.ticketId}/messages/${id}`
    );
  }
}
