/**
 * المنطق المساعد · الإشعارات والتواصل والدعم
 * أبرز الصادرات: SUPPORT_SLA_TARGET_HOURS، SupportSlaLevel، SupportSlaAssessment، OfficerSupportQueueSummary، buildSupportTimeline
 */
import type { SupportTicket } from '../../types/itsu';
import type { JourneyTimelineStep } from '../management/membershipJourney';
import { parseSupportSubject, type SupportCategory, type SupportUrgency } from './supportFormatting';

export const SUPPORT_SLA_TARGET_HOURS: Record<SupportUrgency, number> = {
  مستعجل: 24,
  عادي: 72,
};

export type SupportSlaLevel = 'resolved' | 'on_track' | 'due_soon' | 'overdue';

export interface SupportSlaAssessment {
  targetHours: number;
  elapsedHours: number;
  elapsedLabel: string;
  level: SupportSlaLevel;
  summaryLabel: string;
}

export interface OfficerSupportQueueSummary {
  activeCount: number;
  openCount: number;
  inReviewCount: number;
  urgentActiveCount: number;
  overdueCount: number;
  resolvedCount: number;
}

export function buildSupportTimeline(
  status: SupportTicket['status'],
  options?: {
    hasMessages?: boolean;
    hasResolutionNote?: boolean;
  }
): JourneyTimelineStep[] {
  const hasMessages = Boolean(options?.hasMessages);
  const hasResolutionNote = Boolean(options?.hasResolutionNote);

  if (status === 'open') {
    return [
      {
        id: 'received',
        stepNumber: 1,
        title: 'استلام البلاغ',
        description: 'سُجّل البلاغ وأُرسل للقناة المختصة بسرية تامة.',
        state: 'done',
      },
      {
        id: 'review',
        stepNumber: 2,
        title: 'مراجعة الوحدة المختصة',
        description: hasMessages
          ? 'توجد مراسلات جارية؛ البلاغ بانتظار بدء المعالجة الرسمية.'
          : 'بانتظار اطلاع المشرف المختص وبدء المراجعة.',
        state: 'current',
      },
      {
        id: 'resolved',
        stepNumber: 3,
        title: 'المعالجة والإغلاق',
        description: 'سيظهر هنا رد الوحدة النهائي عند إغلاق البلاغ.',
        state: 'upcoming',
      },
    ];
  }

  if (status === 'in_review') {
    return [
      {
        id: 'received',
        stepNumber: 1,
        title: 'استلام البلاغ',
        description: 'تم استلام البلاغ وحفظه في القناة المعزولة.',
        state: 'done',
      },
      {
        id: 'review',
        stepNumber: 2,
        title: 'قيد المراجعة والتواصل',
        description: hasMessages
          ? 'جاري التنسيق والمتابعة عبر سجل المراسلات السرية.'
          : 'باشرت الوحدة المختصة دراسة البلاغ والتحقق منه.',
        state: 'current',
      },
      {
        id: 'resolved',
        stepNumber: 3,
        title: 'المعالجة والإغلاق',
        description: 'تُغلق التذكرة فور استكمال المعالجة واعتماد الرد.',
        state: 'upcoming',
      },
    ];
  }

  return [
    {
      id: 'received',
      stepNumber: 1,
      title: 'استلام البلاغ',
      description: 'تم تسجيل البلاغ بسرية تامة.',
      state: 'done',
    },
    {
      id: 'review',
      stepNumber: 2,
      title: 'مراجعة الوحدة المختصة',
      description: 'اكتملت المراجعة والتواصل مع الجهات المعنية.',
      state: 'done',
    },
    {
      id: 'resolved',
      stepNumber: 3,
      title: 'تمت المعالجة والإغلاق',
      description: hasResolutionNote
        ? 'اعتُمد الحل النهائي وأُرفق رد الوحدة أدناه.'
        : 'تمت معالجة البلاغ وإغلاقه رسمياً.',
      state: 'done',
    },
  ];
}

export function formatElapsedArabic(hours: number): string {
  const safeHours = Math.max(0, hours);
  if (safeHours < 1) {
    return 'أقل من ساعة';
  }
  const roundedHours = Math.floor(safeHours);
  if (roundedHours < 24) {
    if (roundedHours === 1) return 'ساعة واحدة';
    if (roundedHours === 2) return 'ساعتين';
    return `${roundedHours} س`;
  }
  const days = Math.floor(roundedHours / 24);
  const remHours = roundedHours % 24;
  const dayLabel = days === 1 ? 'يوم واحد' : days === 2 ? 'يومين' : `${days} أيام`;
  return remHours >= 6 ? `${dayLabel} و${remHours} س` : dayLabel;
}

export function evaluateSupportResponseSla(params: {
  status: SupportTicket['status'];
  urgency: SupportUrgency;
  createdAt: string;
  updatedAt?: string;
  nowMs?: number;
}): SupportSlaAssessment {
  const targetHours = SUPPORT_SLA_TARGET_HOURS[params.urgency] ?? 72;
  const createdMs = Date.parse(params.createdAt);
  const nowMs = params.nowMs ?? Date.now();
  const updatedMs = params.updatedAt ? Date.parse(params.updatedAt) : NaN;

  if (!Number.isFinite(createdMs)) {
    return {
      targetHours,
      elapsedHours: 0,
      elapsedLabel: 'غير متوفر',
      level: params.status === 'resolved' ? 'resolved' : 'on_track',
      summaryLabel: params.status === 'resolved' ? 'مغلق' : `الهدف: ${targetHours} س`,
    };
  }

  if (params.status === 'resolved') {
    const endMs = Number.isFinite(updatedMs) && updatedMs >= createdMs ? updatedMs : createdMs;
    const elapsedHours = (endMs - createdMs) / 3_600_000;
    const elapsedLabel = formatElapsedArabic(elapsedHours);
    return {
      targetHours,
      elapsedHours,
      elapsedLabel,
      level: 'resolved',
      summaryLabel: `أُنجز خلال ${elapsedLabel}`,
    };
  }

  const elapsedHours = Math.max(0, (nowMs - createdMs) / 3_600_000);
  const elapsedLabel = formatElapsedArabic(elapsedHours);
  const ratio = elapsedHours / targetHours;

  if (ratio >= 1) {
    return {
      targetHours,
      elapsedHours,
      elapsedLabel,
      level: 'overdue',
      summaryLabel: `تجاوز مهلة الاستجابة (${elapsedLabel} / ${targetHours} س)`,
    };
  }
  if (ratio >= 0.7) {
    return {
      targetHours,
      elapsedHours,
      elapsedLabel,
      level: 'due_soon',
      summaryLabel: `قريب من المهلة (${elapsedLabel} / ${targetHours} س)`,
    };
  }
  return {
    targetHours,
    elapsedHours,
    elapsedLabel,
    level: 'on_track',
    summaryLabel: `منذ ${elapsedLabel} · المهلة ${targetHours} س`,
  };
}

export function summarizeOfficerSupportQueue(
  tickets: readonly SupportTicket[],
  nowMs = Date.now()
): OfficerSupportQueueSummary {
  let openCount = 0;
  let inReviewCount = 0;
  let urgentActiveCount = 0;
  let overdueCount = 0;
  let resolvedCount = 0;

  for (const ticket of tickets) {
    if (ticket.status === 'resolved') {
      resolvedCount += 1;
      continue;
    }
    if (ticket.status === 'open') openCount += 1;
    if (ticket.status === 'in_review') inReviewCount += 1;
    const parsed = parseSupportSubject(ticket.subject);
    if (parsed.urgency === 'مستعجل') {
      urgentActiveCount += 1;
    }
    const sla = evaluateSupportResponseSla({
      status: ticket.status,
      urgency: parsed.urgency,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      nowMs,
    });
    if (sla.level === 'overdue') {
      overdueCount += 1;
    }
  }

  return {
    activeCount: openCount + inReviewCount,
    openCount,
    inReviewCount,
    urgentActiveCount,
    overdueCount,
    resolvedCount,
  };
}

export function sortOfficerTickets(
  tickets: readonly SupportTicket[],
  mode: 'newest' | 'priority'
): SupportTicket[] {
  const copy = [...tickets];
  if (mode === 'newest') {
    return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const statusWeight = (status: SupportTicket['status']) =>
    status === 'open' ? 0 : status === 'in_review' ? 1 : 2;

  return copy.sort((a, b) => {
    const sw = statusWeight(a.status) - statusWeight(b.status);
    if (sw !== 0) return sw;
    if (a.status === 'resolved') {
      return b.updatedAt.localeCompare(a.updatedAt);
    }
    const ua = parseSupportSubject(a.subject).urgency === 'مستعجل' ? 0 : 1;
    const ub = parseSupportSubject(b.subject).urgency === 'مستعجل' ? 0 : 1;
    if (ua !== ub) return ua - ub;
    // Oldest waiting active ticket first
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function formatSupportReceiptText(receipt: {
  id: string;
  receiptCode: string;
  subject: string;
  channelType: SupportTicket['channelType'];
  category?: SupportCategory;
  urgency?: SupportUrgency;
  createdAt?: string;
}): string {
  const channelLabel =
    receipt.channelType === 'female_affairs' ? 'وحدة شؤون الطالبات' : 'وحدة شؤون الطلاب';
  const lines = [
    'إيصال متابعة بلاغ سري — اتحاد طلبة كلية تقنية المعلومات (ITSU)',
    '--------------------------------------------------',
    `رقم المرجع: ${receipt.id}`,
    `المفتاح السري للمتابعة (8 خانات): ${receipt.receiptCode}`,
    `الموضوع: ${receipt.subject}`,
    `القناة المختصة: ${channelLabel}`,
  ];
  if (receipt.category) lines.push(`التصنيف: ${receipt.category}`);
  if (receipt.urgency) lines.push(`الأولوية: ${receipt.urgency}`);
  if (receipt.createdAt) lines.push(`تاريخ التسجيل: ${receipt.createdAt}`);
  lines.push('--------------------------------------------------');
  lines.push('احتفظ برقم المرجع والمفتاح السري معاً؛ لا يمكن استعادتهما لاحقاً.');
  return lines.join('\n');
}
