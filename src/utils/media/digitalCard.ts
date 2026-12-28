/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * أبرز الصادرات: DigitalCardStatusVariant، DigitalCardStatusPresentation، resolveDigitalCardStatus، formatDigitalCardDepartmentLine، hasRealIssuedCardNumber
 */
import type { MembershipStatus } from '../../types/itsu';

export type DigitalCardStatusVariant =
  | 'active'
  | 'pending'
  | 'rejected'
  | 'suspended'
  | 'draft';

export interface DigitalCardStatusPresentation {
  variant: DigitalCardStatusVariant;
  shortLabel: string;
  headlineLabel: string;
  deliverySummary: string;
  accentHex: string;
  textHex: string;
}

export function resolveDigitalCardStatus(params: {
  membershipStatus?: MembershipStatus;
  isApprovedMember?: boolean;
  cardDelivered?: boolean;
}): DigitalCardStatusPresentation {
  const { membershipStatus, isApprovedMember, cardDelivered } = params;

  if (membershipStatus === 'rejected') {
    return {
      variant: 'rejected',
      shortLabel: 'مرفوضة',
      headlineLabel: 'طلب العضوية مرفوض',
      deliverySummary: 'غير مؤهلة للطباعة',
      accentHex: '#EF4444',
      textHex: '#FCA5A5',
    };
  }

  if (membershipStatus === 'suspended') {
    return {
      variant: 'suspended',
      shortLabel: 'موقوفة',
      headlineLabel: 'عضوية موقوفة مؤقتاً',
      deliverySummary: 'موقوفة من الإدارة',
      accentHex: '#F97316',
      textHex: '#FDBA74',
    };
  }

  if (membershipStatus === 'pending') {
    return {
      variant: 'pending',
      shortLabel: 'قيد المراجعة',
      headlineLabel: 'بانتظار اعتماد اللجنة',
      deliverySummary: 'يُصدر التسلسل عند الاعتماد',
      accentHex: '#F59E0B',
      textHex: '#FDE68A',
    };
  }

  if (isApprovedMember || membershipStatus === 'active') {
    return {
      variant: 'active',
      shortLabel: 'معتمدة وسارية',
      headlineLabel: 'بطاقة عضوية إلكترونية معتمدة',
      deliverySummary: cardDelivered
        ? 'تم تسليم النسخة الرسمية يداً بيد'
        : 'مفعّلة رقمياً · بانتظار التسليم الميداني',
      accentHex: '#10B981',
      textHex: '#6EE7B7',
    };
  }

  return {
    variant: 'draft',
    shortLabel: 'معاينة أولية',
    headlineLabel: 'معاينة فورية قبل التقديم',
    deliverySummary: 'تتحدّث بياناتها فورياً مع الاستمارة',
    accentHex: '#38BDF8',
    textHex: '#BAE6FD',
  };
}

export function formatDigitalCardDepartmentLine(params: {
  department: string;
  committeeInterest?: string;
  semester?: string;
}): string {
  const cleanDept = params.department.trim() || 'تقنية المعلومات';
  const parts = [`قسم ${cleanDept}`];
  const cleanCommittee = params.committeeInterest?.trim();
  const cleanSemester = params.semester?.trim();

  if (cleanCommittee) {
    parts.push(cleanCommittee);
  }
  if (cleanSemester) {
    parts.push(cleanSemester);
  }
  return parts.join(' · ');
}

export function hasRealIssuedCardNumber(cardNumber?: string): boolean {
  const normalized = (cardNumber ?? '').trim().toUpperCase();
  return Boolean(normalized) && normalized !== 'PENDING' && normalized !== 'PENDING-0000';
}
