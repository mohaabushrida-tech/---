/**
 * المنطق المساعد · الإشعارات والتواصل والدعم
 * أبرز الصادرات: DirectEventNotificationSpec، NotificationFilterTab، AdminInboxItem، buildMembershipDecisionAlert، buildProfileChangeDecisionAlert
 */
import type {
  CommitteeRequest,
  CouncilTask,
  LostCardRequest,
  MembershipStatus,
  NavSection,
  NotificationCategory,
  NotificationEventTone,
  NotificationItem,
  PermissionKey,
  ProfileChangeRequest,
  SupportTicket,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import {
  canApproveMembership,
  canPrintOfficialCards,
  getRoleLabel,
  getRoleLevel,
  hasSupportChannelAccess,
} from '../rbac/rbacPermissions';
import { parseSupportSubject } from './supportFormatting';

export interface DirectEventNotificationSpec {
  targetUid: string;
  targetUserName?: string;
  title: string;
  body: string;
  category: NotificationCategory;
  eventTone: NotificationEventTone;
  actionSection?: NavSection;
  actionSubTab?: string;
  actionRefId?: string;
  linkedTaskId?: string;
  isUrgent?: boolean;
}

export type NotificationFilterTab =
  | 'all'
  | 'unread'
  | 'personal'
  | 'tasks'
  | 'committee'
  | 'general'
  | 'admin_inbox';

export interface AdminInboxItem {
  id: string;
  kind:
    | 'pending_memberships'
    | 'open_support'
    | 'lost_cards'
    | 'profile_changes'
    | 'undelivered_cards'
    | 'review_tasks'
    | 'overdue_tasks'
    | 'committee_requests';
  title: string;
  description: string;
  count: number;
  tone: NotificationEventTone;
  actionLabel: string;
  actionSection: NavSection;
  actionSubTab?: string;
  latestAt: string;
}

export function buildMembershipDecisionAlert(params: {
  targetUid: string;
  holderName: string;
  status: MembershipStatus;
  cardNumber?: string;
  committeeInterest?: string;
  rejectionReason?: string;
}): DirectEventNotificationSpec | null {
  const name = params.holderName.trim() || 'الطالب';
  if (params.status === 'active') {
    const cardSuffix = params.cardNumber ? ` · رقم العضوية: ${params.cardNumber}` : '';
    const committeeSuffix = params.committeeInterest?.trim()
      ? ` ضمن «${params.committeeInterest.trim()}»`
      : '';
    return {
      targetUid: params.targetUid,
      targetUserName: name,
      title: 'تم قبول طلب عضويتك وتفعيل بطاقتك',
      body: `مبارك ${name}، تم اعتماد عضويتك${committeeSuffix}${cardSuffix}. يمكنك الآن استعراض بطاقتك الإلكترونية ورفع صورتك الشخصية.`,
      category: 'قرار عضوية',
      eventTone: 'positive',
      actionSection: 'membership',
      isUrgent: false,
    };
  }
  if (params.status === 'rejected') {
    const reason = params.rejectionReason?.trim();
    return {
      targetUid: params.targetUid,
      targetUserName: name,
      title: 'تم رفض طلب العضوية',
      body: reason
        ? `نأسف، لم يُعتمد طلب العضوية للسبب التالي: ${reason}. يمكنك تصحيح بياناتك وإعادة التقديم.`
        : 'نأسف، لم يُعتمد طلب العضوية. يمكنك مراجعة بياناتك وإعادة التقديم أو التواصل عبر الدعم.',
      category: 'قرار عضوية',
      eventTone: 'danger',
      actionSection: 'membership',
      isUrgent: true,
    };
  }
  if (params.status === 'suspended') {
    const reason = params.rejectionReason?.trim();
    return {
      targetUid: params.targetUid,
      targetUserName: name,
      title: 'تم إيقاف عضويتك مؤقتاً',
      body: reason
        ? `تم إيقاف حالة العضوية مؤقتاً: ${reason}. يرجى التواصل مع مكتب الاتحاد للاستفسار.`
        : 'تم إيقاف حالة العضوية مؤقتاً من قبل الإدارة. يرجى التواصل عبر بوابة الشكاوى والدعم.',
      category: 'قرار عضوية',
      eventTone: 'danger',
      actionSection: 'membership',
      isUrgent: true,
    };
  }
  return null;
}

export function buildProfileChangeDecisionAlert(params: {
  applicantUid: string;
  applicantName?: string;
  approve: boolean;
  reviewNote?: string;
}): DirectEventNotificationSpec {
  const note = params.reviewNote?.trim();
  if (params.approve) {
    return {
      targetUid: params.applicantUid,
      targetUserName: params.applicantName,
      title: 'تمت الموافقة على تعديل بياناتك',
      body: note
        ? `تم اعتماد وتحديث بيانات عضويتك بنجاح. ملاحظة الإدارة: ${note}`
        : 'تم اعتماد وتحديث بيانات عضويتك وبطاقتك الرقمية بنجاح.',
      category: 'قرار عضوية',
      eventTone: 'positive',
      actionSection: 'membership',
    };
  }
  return {
    targetUid: params.applicantUid,
    targetUserName: params.applicantName,
    title: 'تم رفض طلب تعديل البيانات',
    body: note
      ? `لم تتم الموافقة على طلب تعديل البيانات: ${note}`
      : 'لم تتم الموافقة على طلب تعديل البيانات المرسل. يمكنك مراجعة القسم أو إرسال طلب جديد.',
    category: 'قرار عضوية',
    eventTone: 'warning',
    actionSection: 'membership',
  };
}

export function buildCardEventAlert(params: {
  targetUid: string;
  holderName?: string;
  event: 'issued_replacement' | 'delivered' | 'rejected_replacement';
  cardNumber?: string;
  reviewNote?: string;
}): DirectEventNotificationSpec {
  const note = params.reviewNote?.trim();
  if (params.event === 'issued_replacement') {
    const numberPart = params.cardNumber ? ` برقم ${params.cardNumber}` : '';
    return {
      targetUid: params.targetUid,
      targetUserName: params.holderName,
      title: 'تم إصدار بطاقة عضوية بديلة جديدة',
      body: `أُصدرت بطاقتك البديلة${numberPart} وأُلغي الرمز السابق.${note ? ` ملاحظة: ${note}` : ''} يمكنك مراجعة البطاقة الإلكترونية أو استلام النسخة البلاستيكية من مكتب الاتحاد.`,
      category: 'بطاقة عضوية',
      eventTone: 'positive',
      actionSection: 'membership',
      isUrgent: false,
    };
  }
  if (params.event === 'delivered') {
    const numberPart = params.cardNumber ? ` (${params.cardNumber})` : '';
    return {
      targetUid: params.targetUid,
      targetUserName: params.holderName,
      title: 'تم توثيق تسليم بطاقتك الرسمية',
      body: `تم تسجيل استلامك لبطاقة العضوية البلاستيكية الرسمية${numberPart} يداً بيد من مكتب الاتحاد.`,
      category: 'بطاقة عضوية',
      eventTone: 'positive',
      actionSection: 'membership',
    };
  }
  return {
    targetUid: params.targetUid,
    targetUserName: params.holderName,
    title: 'تم رفض طلب البطاقة البديلة',
    body: note
      ? `لم يُعتمد طلب إصدار بطاقة بديلة: ${note}`
      : 'لم يُعتمد طلب إصدار البطاقة البديلة. يرجى مراجعة مكتب الاتحاد أو إرسال استفسار.',
    category: 'بطاقة عضوية',
    eventTone: 'danger',
    actionSection: 'membership',
    isUrgent: true,
  };
}

export function buildSupportEventAlert(params: {
  submitterUid: string;
  ticketId: string;
  subject: string;
  event: 'in_review' | 'resolved' | 'officer_reply';
  note?: string;
}): DirectEventNotificationSpec | null {
  const uid = params.submitterUid.trim();
  if (!uid || uid === 'public_visitor') return null;

  const cleanSubject = parseSupportSubject(params.subject).cleanSubject.slice(0, 80) || 'شكواك';
  const note = params.note?.trim();

  if (params.event === 'in_review') {
    return {
      targetUid: uid,
      title: `تم قبول الشكوى ووضعها قيد المراجعة`,
      body: `باشرت الجهة المختصة مراجعة بلاغك «${cleanSubject}».${note ? ` ملاحظة: ${note}` : ''}`,
      category: 'شكوى ودعم',
      eventTone: 'info',
      actionSection: 'support',
      actionRefId: params.ticketId,
    };
  }
  if (params.event === 'resolved') {
    return {
      targetUid: uid,
      title: 'تمت معالجة وإغلاق شكواك',
      body: `تم اعتماد معالجة بلاغك «${cleanSubject}».${note ? ` الخلاصة: ${note}` : ''}`,
      category: 'شكوى ودعم',
      eventTone: 'positive',
      actionSection: 'support',
      actionRefId: params.ticketId,
    };
  }
  return {
    targetUid: uid,
    title: 'رد جديد على بلاغك السري',
    body: note
      ? `وصل رد من الجهة المختصة على «${cleanSubject}»: ${note.slice(0, 220)}`
      : `وصل رد جديد على بلاغك «${cleanSubject}». اضغط لعرض المحادثة.`,
    category: 'شكوى ودعم',
    eventTone: 'info',
    actionSection: 'support',
    actionRefId: params.ticketId,
    isUrgent: true,
  };
}

export type RoleChangeDirection = 'promoted' | 'demoted' | 'permissions_updated';

export function resolveRoleChangeDirection(
  previousRole: UserRole,
  nextRole: UserRole
): RoleChangeDirection {
  const prevLevel = getRoleLevel(previousRole);
  const nextLevel = getRoleLevel(nextRole);
  if (nextLevel > prevLevel) return 'promoted';
  if (nextLevel < prevLevel) return 'demoted';
  return 'permissions_updated';
}

export function buildRoleChangeAlert(params: {
  targetUid: string;
  targetName?: string;
  previousRole: UserRole;
  nextRole: UserRole;
  permissionsCount: number;
  committeeName?: string;
}): DirectEventNotificationSpec {
  const direction = resolveRoleChangeDirection(params.previousRole, params.nextRole);
  const prevLabel = getRoleLabel(params.previousRole);
  const nextLabel = getRoleLabel(params.nextRole);
  const committeePart = params.committeeName?.trim()
    ? ` ضمن «${params.committeeName.trim()}»`
    : '';
  const permPart =
    params.permissionsCount > 0
      ? ` مع ${params.permissionsCount} صلاحية إضافية.`
      : '.';

  if (direction === 'promoted') {
    return {
      targetUid: params.targetUid,
      targetUserName: params.targetName,
      title: `تمت ترقيتك إلى ${nextLabel}`,
      body: `تم رفع رتبتك الإدارية من «${prevLabel}» إلى «${nextLabel}»${committeePart}${permPart}`,
      category: 'الرتبة والصلاحيات',
      eventTone: 'positive',
      actionSection: 'overview',
      isUrgent: true,
    };
  }
  if (direction === 'demoted') {
    return {
      targetUid: params.targetUid,
      targetUserName: params.targetName,
      title: `تم تعديل رتبتك إلى ${nextLabel}`,
      body: `تم تخفيض رتبتك الإدارية من «${prevLabel}» إلى «${nextLabel}»${committeePart}${permPart}`,
      category: 'الرتبة والصلاحيات',
      eventTone: 'warning',
      actionSection: 'overview',
      isUrgent: true,
    };
  }
  return {
    targetUid: params.targetUid,
    targetUserName: params.targetName,
    title: 'تم تحديث صلاحيات حسابك',
    body: `تم تحديث الصلاحيات الخاصة بدور «${nextLabel}»${committeePart}${permPart}`,
    category: 'الرتبة والصلاحيات',
    eventTone: 'info',
    actionSection: 'overview',
  };
}

export function buildCommitteeAssignmentAlert(params: {
  targetUid: string;
  targetName?: string;
  committeeName: string;
  previousCommitteeName?: string;
}): DirectEventNotificationSpec {
  const next = params.committeeName.trim();
  const prev = params.previousCommitteeName?.trim();

  if (!next) {
    return {
      targetUid: params.targetUid,
      targetUserName: params.targetName,
      title: 'تم إلغاء تكليفك من اللجنة',
      body: prev
        ? `تم إنهاء تنسيبك الحالي في «${prev}» من قبل إدارة الاتحاد.`
        : 'تم تحديث حالة التنسيب للجنة ليصبح غير مكلّف حالياً.',
      category: 'تكليف ولجان',
      eventTone: 'warning',
      actionSection: 'membership',
    };
  }

  return {
    targetUid: params.targetUid,
    targetUserName: params.targetName,
    title: prev && prev !== next ? `تم نقلك إلى ${next}` : `تم تكليفك في ${next}`,
    body:
      prev && prev !== next
        ? `تم تحديث لجنة نشاطك من «${prev}» إلى «${next}». يمكنك متابعة مهام لجنتك الآن من فريق لجنتي.`
        : `أصبحت الآن ضمن فريق «${next}». يمكنك متابعة الأعضاء والتنبيهات والمهام من فريق لجنتي.`,
    category: 'تكليف ولجان',
    eventTone: 'positive',
    actionSection: 'committee_hub',
    isUrgent: true,
  };
}

export function buildAdminInboxSummary(params: {
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  allUsers: readonly UserProfile[];
  supportTickets: readonly SupportTicket[];
  lostCardRequests: readonly LostCardRequest[];
  profileChangeRequests: readonly ProfileChangeRequest[];
  tasks: readonly CouncilTask[];
  committeeRequests?: readonly CommitteeRequest[];
  committeeRequestActionSection?: NavSection;
  nowMs?: number;
}): AdminInboxItem[] {
  const items: AdminInboxItem[] = [];
  const nowIso = new Date(params.nowMs ?? Date.now()).toISOString();
  const todayKey = nowIso.slice(0, 10);

  const canApprove = canApproveMembership(params.userRole, params.grantedPermissions);
  const canCards = canPrintOfficialCards(params.userRole, params.grantedPermissions);

  const latestOf = (dates: (string | undefined)[]): string => {
    let latest = '';
    for (const d of dates) {
      if (d && d > latest) latest = d;
    }
    return latest || nowIso;
  };

  if (canApprove) {
    const pendingUsers = params.allUsers.filter((u) => u.membershipStatus === 'pending');
    if (pendingUsers.length > 0) {
      items.push({
        id: 'admin-inbox:pending-memberships',
        kind: 'pending_memberships',
        title: `${pendingUsers.length} طلب عضوية بانتظار المراجعة`,
        description: 'مراجعة بيانات الطلبة وقبولهم أو رفضهم لإصدار البطاقات الرقمية.',
        count: pendingUsers.length,
        tone: 'warning',
        actionLabel: 'مراجعة الطلبات',
        actionSection: 'dashboard',
        actionSubTab: 'memberships',
        latestAt: latestOf(pendingUsers.map((u) => u.updatedAt || u.createdAt)),
      });
    }

    const pendingChanges = params.profileChangeRequests.filter((r) => r.status === 'pending');
    if (pendingChanges.length > 0) {
      items.push({
        id: 'admin-inbox:profile-changes',
        kind: 'profile_changes',
        title: `${pendingChanges.length} طلب تعديل بيانات معلق`,
        description: 'طلبات تصحيح الاسم أو رقم القيد أو القسم بانتظار الاعتماد.',
        count: pendingChanges.length,
        tone: 'info',
        actionLabel: 'مراجعة التعديلات',
        actionSection: 'dashboard',
        actionSubTab: 'memberships',
        latestAt: latestOf(pendingChanges.map((r) => r.updatedAt || r.createdAt)),
      });
    }
  }

  const accessibleOpenTickets = params.supportTickets.filter(
    (t) =>
      t.status !== 'resolved' &&
      hasSupportChannelAccess(params.userRole, params.grantedPermissions, t.channelType)
  );
  if (accessibleOpenTickets.length > 0) {
    const openCount = accessibleOpenTickets.filter((t) => t.status === 'open').length;
    items.push({
      id: 'admin-inbox:open-support',
      kind: 'open_support',
      title:
        openCount > 0
          ? `${openCount} شكوى جديدة (${accessibleOpenTickets.length} مفتوحة)`
          : `${accessibleOpenTickets.length} شكوى قيد المراجعة`,
      description: 'بلاغات ضمن نطاق صلاحيتك تحتاج مراجعة أو رداً رسمياً.',
      count: accessibleOpenTickets.length,
      tone: openCount > 0 ? 'danger' : 'warning',
      actionLabel: 'فتح الشكاوى',
      actionSection: 'support',
      latestAt: latestOf(accessibleOpenTickets.map((t) => t.updatedAt || t.createdAt)),
    });
  }

  if (canCards) {
    const pendingLost = params.lostCardRequests.filter((r) => r.status === 'pending');
    if (pendingLost.length > 0) {
      items.push({
        id: 'admin-inbox:lost-cards',
        kind: 'lost_cards',
        title: `${pendingLost.length} طلب بدل فاقد للبطاقة`,
        description: 'طلبات إلغاء بطاقات مفقودة وإصدار رموز بديلة جديدة.',
        count: pendingLost.length,
        tone: 'warning',
        actionLabel: 'معالجة البدل',
        actionSection: 'dashboard',
        actionSubTab: 'cards_print',
        latestAt: latestOf(pendingLost.map((r) => r.updatedAt || r.createdAt)),
      });
    }

    const undeliveredCards = params.allUsers.filter(
      (u) => u.membershipStatus === 'active' && !u.cardDelivered && Boolean(u.photoDataUrl)
    );
    if (undeliveredCards.length > 0) {
      items.push({
        id: 'admin-inbox:undelivered-cards',
        kind: 'undelivered_cards',
        title: `${undeliveredCards.length} بطاقة جاهزة للطباعة أو التسليم`,
        description: 'أعضاء معتمدون أرفعوا صورهم ولم يُسجّل تسليم بطاقاتهم يداً بيد بعد.',
        count: undeliveredCards.length,
        tone: 'info',
        actionLabel: 'طباعة وتسليم',
        actionSection: 'dashboard',
        actionSubTab: 'cards_print',
        latestAt: latestOf(undeliveredCards.map((u) => u.updatedAt || u.createdAt)),
      });
    }
  }

  if (
    params.userRole === 'super_admin' ||
    params.userRole === 'executive' ||
    params.userRole === 'committee_head' ||
    params.userRole === 'committee_deputy'
  ) {
    const reviewTasks = params.tasks.filter((t) => t.status === 'submitted_review');
    if (reviewTasks.length > 0) {
      items.push({
        id: 'admin-inbox:review-tasks',
        kind: 'review_tasks',
        title: `${reviewTasks.length} مهمة بانتظار اعتمادك`,
        description: 'مهام سلّمها المكلفون وتحتاج مراجعة أو اعتماد الإنجاز.',
        count: reviewTasks.length,
        tone: 'info',
        actionLabel: 'مراجعة المهام',
        actionSection: 'tasks',
        latestAt: latestOf(reviewTasks.map((t) => t.submittedForReviewAt || t.updatedAt)),
      });
    }

    const overdueTasks = params.tasks.filter(
      (t) =>
        (t.status === 'pending' || t.status === 'in_progress') &&
        Boolean(t.dueDate) &&
        t.dueDate < todayKey
    );
    if (overdueTasks.length > 0) {
      items.push({
        id: 'admin-inbox:overdue-tasks',
        kind: 'overdue_tasks',
        title: `${overdueTasks.length} مهمة متأخرة عن الموعد`,
        description: 'مهام جارية تجاوزت تاريخ التسليم المحدد.',
        count: overdueTasks.length,
        tone: 'danger',
        actionLabel: 'متابعة المتأخرة',
        actionSection: 'tasks',
        latestAt: latestOf(overdueTasks.map((t) => t.updatedAt || t.createdAt)),
      });
    }
  }

  const pendingCrossRequests = (params.committeeRequests ?? []).filter(
    (r) => r.status === 'new' || r.status === 'in_progress'
  );
  if (pendingCrossRequests.length > 0) {
    const urgentCrossCount = pendingCrossRequests.filter((r) => r.priority === 'urgent').length;
    const newestUrgent = pendingCrossRequests.find((r) => r.priority === 'urgent') ?? pendingCrossRequests[0];
    const targetSection: NavSection =
      params.committeeRequestActionSection ??
      (newestUrgent.toCommitteeId === 'media'
        ? 'media_studio'
        : newestUrgent.toCommitteeId === 'technical'
          ? 'studio_tech'
          : newestUrgent.toCommitteeId === 'academic'
            ? 'studio_academic'
            : newestUrgent.toCommitteeId === 'activities'
              ? 'studio_activities'
              : newestUrgent.toCommitteeId === 'pr'
                ? 'studio_pr'
                : 'tasks');
    items.push({
      id: 'admin-inbox:committee-requests',
      kind: 'committee_requests',
      title:
        urgentCrossCount > 0
          ? `${pendingCrossRequests.length} طلب تعاون بين اللجان (${urgentCrossCount} عاجل)`
          : `${pendingCrossRequests.length} طلب تعاون بين اللجان بانتظار المتابعة`,
      description: 'طلبات مساندة وتصميم وتنسيق واردة بين اللجان والاستوديوهات.',
      count: pendingCrossRequests.length,
      tone: urgentCrossCount > 0 ? 'danger' : 'warning',
      actionLabel: 'فتح الطلبات',
      actionSection: targetSection,
      latestAt: latestOf(pendingCrossRequests.map((r) => r.updatedAt || r.createdAt)),
    });
  }

  return items;
}

export function buildAdminIncomingNotificationItems(
  inboxItems: readonly AdminInboxItem[],
  actorUid: string
): NotificationItem[] {
  return inboxItems.map((item) => ({
    id: item.id,
    title: item.title,
    body: item.description,
    category:
      item.kind === 'open_support'
        ? 'شكوى ودعم'
        : item.kind === 'lost_cards' || item.kind === 'undelivered_cards'
          ? 'بطاقة عضوية'
          : item.kind === 'review_tasks' ||
              item.kind === 'overdue_tasks' ||
              item.kind === 'committee_requests'
            ? 'تحديث مهمة'
            : 'قرار عضوية',
    targetAudience: 'user_direct',
    targetUid: actorUid,
    authorUid: 'admin_live_queue',
    authorName: 'وارد الإدارة المباشر',
    isUrgent: item.tone === 'danger',
    eventTone: item.tone,
    actionSection: item.actionSection,
    actionSubTab: item.actionSubTab,
    isLiveAdminAlert: true,
    createdAt: item.latestAt,
  }));
}

export function formatRelativeArabicTime(isoString: string | undefined, nowMs = Date.now()): string {
  if (!isoString?.trim()) return '';
  const ts = Date.parse(isoString);
  if (!Number.isFinite(ts)) return isoString.slice(0, 10);

  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return diffMin === 1 ? 'منذ دقيقة' : diffMin === 2 ? 'منذ دقيقتين' : `منذ ${diffMin} د`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return diffHour === 1 ? 'منذ ساعة' : diffHour === 2 ? 'منذ ساعتين' : `منذ ${diffHour} س`;
  }
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'أمس';
  if (diffDay < 7) return `منذ ${diffDay} أيام`;
  return isoString.slice(0, 10);
}

export function getNotificationScopeLabel(item: NotificationItem): string {
  if (item.isLiveAdminAlert) return 'إجراء معلق';
  switch (item.targetAudience) {
    case 'user_direct':
      return 'لك فقط';
    case 'committee_members':
      return item.committeeName ? `للجنة ${item.committeeName}` : 'للجنتك';
    case 'event_attendees':
      return item.eventTitle ? `لمسجلي: ${item.eventTitle}` : 'لمسجلي الفعالية';
    case 'initiative_participants':
      return item.initiativeTitle ? `لمشاركي: ${item.initiativeTitle}` : 'لمشاركي المبادرة';
    case 'council_only':
      return 'لأعضاء المجلس';
    case 'members_only':
      return 'لأعضاء الاتحاد';
    case 'all_students':
    default:
      return 'للجميع';
  }
}

export function isTaskNotificationItem(item: NotificationItem): boolean {
  if (item.isLiveAdminAlert) return false;
  return Boolean(
    item.linkedTaskId ||
      item.actionSection === 'tasks' ||
      item.category === 'تحديث مهمة'
  );
}

export function isCommitteeNotificationItem(item: NotificationItem): boolean {
  if (item.isLiveAdminAlert) return false;
  return (
    item.targetAudience === 'committee_members' ||
    item.category === 'تكليف ولجان' ||
    item.actionSection === 'committee_hub'
  );
}

export function isPersonalNotificationItem(item: NotificationItem): boolean {
  if (item.isLiveAdminAlert) return false;
  return item.targetAudience === 'user_direct';
}

export function isGeneralNotificationItem(item: NotificationItem): boolean {
  if (item.isLiveAdminAlert) return false;
  return (
    item.targetAudience === 'all_students' ||
    item.targetAudience === 'members_only' ||
    item.targetAudience === 'council_only' ||
    item.targetAudience === 'event_attendees' ||
    item.targetAudience === 'initiative_participants'
  );
}

export function filterNotificationsByTab(
  items: readonly NotificationItem[],
  readIds: readonly string[],
  tab: NotificationFilterTab
): NotificationItem[] {
  const readSet = new Set(readIds);
  switch (tab) {
    case 'unread':
      return items.filter((n) => n.isLiveAdminAlert || !readSet.has(n.id));
    case 'admin_inbox':
      return items.filter((n) => Boolean(n.isLiveAdminAlert));
    case 'personal':
      return items.filter(isPersonalNotificationItem);
    case 'tasks':
      return items.filter(isTaskNotificationItem);
    case 'committee':
      return items.filter(isCommitteeNotificationItem);
    case 'general':
      return items.filter(isGeneralNotificationItem);
    case 'all':
    default:
      return [...items];
  }
}

export function getNotificationActionLabel(item: NotificationItem): string | null {
  if (item.isLiveAdminAlert) {
    if (item.actionSubTab === 'memberships') return 'مراجعة العضويات';
    if (item.actionSubTab === 'cards_print') return 'إدارة البطاقات';
    if (item.actionSection === 'support') return 'فتح الشكاوى';
    if (item.actionSection === 'tasks') return 'مراجعة المهام';
    return 'فتح القسم';
  }
  if (item.linkedTaskId || item.actionSection === 'tasks') return 'فتح المهمة';
  if (item.actionSection === 'membership') {
    return item.category === 'بطاقة عضوية' ? 'عرض بطاقتي' : 'عرض العضوية';
  }
  if (item.actionSection === 'support') return 'فتح الشكوى';
  if (item.actionSection === 'committee_hub') return 'فريق لجنتي';
  if (item.actionSection === 'dashboard') return 'فتح لوحة التحكم';
  return null;
}
