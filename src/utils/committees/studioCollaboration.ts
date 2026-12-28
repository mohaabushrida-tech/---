/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: CommitteeRequestSummary، summarizeCommitteeRequests، filterAndSortCommitteeRequests، QuickRequestAction، getQuickRequestActions
 */
import type {
  CommitteeRequest,
  CommitteeRequestPriority,
  CommitteeRequestStatus,
  StudioId,
} from '../../types/itsu';

export interface CommitteeRequestSummary {
  total: number;
  newCount: number;
  activeCount: number;
  completedCount: number;
}

export function summarizeCommitteeRequests(
  items: Pick<CommitteeRequest, 'status'>[]
): CommitteeRequestSummary {
  let newCount = 0;
  let activeCount = 0;
  let completedCount = 0;
  for (const item of items) {
    if (item.status === 'new') newCount += 1;
    else if (item.status === 'in_progress' || item.status === 'in_review') activeCount += 1;
    else if (item.status === 'completed') completedCount += 1;
  }
  return {
    total: items.length,
    newCount,
    activeCount,
    completedCount,
  };
}

const PRIORITY_WEIGHT: Record<CommitteeRequestPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
};

const STATUS_WEIGHT: Record<CommitteeRequestStatus, number> = {
  new: 0,
  in_progress: 1,
  in_review: 1,
  completed: 2,
  rejected: 3,
};

export function filterAndSortCommitteeRequests(
  items: CommitteeRequest[],
  options: {
    statusFilter?: 'all' | 'open' | CommitteeRequestStatus;
    priorityFilter?: 'all' | CommitteeRequestPriority;
  } = {}
): CommitteeRequest[] {
  const { statusFilter = 'all', priorityFilter = 'all' } = options;
  return items
    .filter((item) => {
      if (statusFilter === 'open') {
        if (item.status === 'completed' || item.status === 'rejected') return false;
      } else if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) {
        return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => {
      const statusDiff = STATUS_WEIGHT[a.status] - STATUS_WEIGHT[b.status];
      if (statusDiff !== 0) return statusDiff;
      const priorityDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export interface QuickRequestAction {
  status: CommitteeRequestStatus;
  label: string;
  tone: 'start' | 'done' | 'reject' | 'reopen';
}

export function getQuickRequestActions(status: CommitteeRequestStatus): QuickRequestAction[] {
  if (status === 'new') {
    return [
      { status: 'in_progress', label: 'بدأت فيه', tone: 'start' },
      { status: 'completed', label: 'تم التسليم', tone: 'done' },
      { status: 'rejected', label: 'رفض / اعتذار', tone: 'reject' },
    ];
  }
  if (status === 'in_progress' || status === 'in_review') {
    return [
      { status: 'completed', label: 'تم التسليم', tone: 'done' },
      { status: 'rejected', label: 'رفض / اعتذار', tone: 'reject' },
    ];
  }
  return [{ status: 'in_progress', label: 'إعادة فتح', tone: 'reopen' }];
}

export function validateQuickCommitteeRequest(input: {
  title: string;
  details?: string;
  attachmentUrl?: string;
}): {
  valid: boolean;
  error?: string;
  cleanTitle: string;
  cleanDetails: string;
  cleanAttachmentUrl?: string;
} {
  const cleanTitle = input.title.trim().slice(0, 140);
  if (cleanTitle.length < 3) {
    return {
      valid: false,
      error: 'اكتب المطلوب باختصار واضح (3 أحرف على الأقل).',
      cleanTitle,
      cleanDetails: '',
    };
  }
  const rawDetails = (input.details ?? '').trim().slice(0, 1200);
  // Small-team fast path: if extra details are left blank, mirror title cleanly
  const cleanDetails = rawDetails.length >= 3 ? rawDetails : cleanTitle;
  const trimmedUrl = (input.attachmentUrl ?? '').trim();
  if (trimmedUrl && !/^https:\/\/[^\s]+$/i.test(trimmedUrl)) {
    return {
      valid: false,
      error: 'يجب أن يبدأ رابط المرفق بـ https://',
      cleanTitle,
      cleanDetails,
    };
  }
  return {
    valid: true,
    cleanTitle,
    cleanDetails,
    ...(trimmedUrl ? { cleanAttachmentUrl: trimmedUrl } : {}),
  };
}

export function getSimpleRequestStatusLabel(status: CommitteeRequestStatus): string {
  switch (status) {
    case 'new':
      return 'جديد';
    case 'in_progress':
      return 'شغالين عليه';
    case 'in_review':
      return 'قيد المراجعة';
    case 'completed':
      return 'تم';
    case 'rejected':
      return 'مرفوض';
  }
}

export function getStudioEmptyStateHint(studioId: StudioId): string {
  switch (studioId) {
    case 'technical':
      return 'أضف أول مشروع أو جهاز، أو استخدم مولّد QR لمشاركة روابط الفعاليات بسرعة.';
    case 'academic':
      return 'أضف أول ملخص أو نموذج امتحان، وسيظهر للطلبة بعد اعتماده مباشرة.';
    case 'activities':
      return 'ابدأ بحجز قاعة أو تسجيل مناوبة لفعالية قادمة لتفادي أي تعارض.';
    case 'pr':
      return 'سجّل أول جهة أو متحدث محتمل لمتابعة التواصل والمواعيد في مكان واحد.';
    case 'media':
      return 'استقبل طلبات التصميم هنا أو جهّز أول شهادة وقالب رسمي للاتحاد.';
    case 'presidency':
      return 'تُعرض هنا القرارات وطلبات الاعتماد الموجّهة للمكتب التنفيذي.';
  }
}
