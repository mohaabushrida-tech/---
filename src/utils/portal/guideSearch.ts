/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: GuideSearchItemKind، GuideTabTarget، GuideSearchResult، SearchUnionGuideInput، looksLikeVerificationCode
 */
import type {
  CardVerification,
  CertificateVerification,
  Committee,
  NavSection,
} from '../../types/itsu';
import { matchesArabicSearch, normalizeArabicText } from './arabicSearch';
import {
  extractCardCodeFromQrPayload,
  isCertificateVerificationCode,
  isValidCardCodeFormat,
} from '../media/cardVerification';

export type GuideSearchItemKind =
  | 'service'
  | 'department'
  | 'faq'
  | 'roadmap'
  | 'committee'
  | 'bylaw';

export type GuideTabTarget = 'services' | 'departments' | 'faq_charter';

export interface GuideSearchResult {
  id: string;
  kind: GuideSearchItemKind;
  kindLabel: string;
  title: string;
  snippet: string;
  targetTab: GuideTabTarget;
  anchorId?: string;
  targetSection?: NavSection;
}

export interface SearchUnionGuideInput {
  query: string;
  services: Array<{
    id: string;
    title: string;
    summary: string;
    targetSection: NavSection;
  }>;
  departments: Array<{
    id: string;
    name: string;
    englishName: string;
    summary: string;
    coreFocus: string[];
    careerTracks: string[];
    unionSupport: string;
  }>;
  faqs: Array<{ question: string; answer: string }>;
  roadmapSteps: Array<{ step: string | number; title: string; description: string }>;
  committees: Pick<Committee, 'id' | 'name' | 'englishName' | 'description'>[];
  bylaws: Array<{ title: string; details: string }>;
}

const KIND_LABELS: Record<GuideSearchItemKind, string> = {
  service: 'خدمة طلابية',
  department: 'قسم علمي',
  faq: 'سؤال شائع',
  roadmap: 'مسار التطوع',
  committee: 'لجنة تطوعية',
  bylaw: 'لائحة وميثاق',
};

export function looksLikeVerificationCode(raw: string): boolean {
  const code = extractCardCodeFromQrPayload(raw);
  if (!code) return false;
  return /^(ITSU|ID)-\w+/i.test(code) && isValidCardCodeFormat(code);
}

/**
 * Unified forgiving Arabic/Latin search across the entire public Union Guide:
 * services, 4 college departments, FAQ, volunteer roadmap, committees (public fields only), and bylaws.
 */
export function searchUnionGuide(input: SearchUnionGuideInput): GuideSearchResult[] {
  const normalizedQuery = normalizeArabicText(input.query);
  if (!normalizedQuery) return [];

  const titleMatches: GuideSearchResult[] = [];
  const bodyMatches: GuideSearchResult[] = [];

  const pushMatch = (item: GuideSearchResult, titleText: string) => {
    if (matchesArabicSearch([titleText], input.query)) {
      titleMatches.push(item);
    } else {
      bodyMatches.push(item);
    }
  };

  for (const s of input.services) {
    if (matchesArabicSearch([s.title, s.summary], input.query)) {
      pushMatch(
        {
          id: `service:${s.id}`,
          kind: 'service',
          kindLabel: KIND_LABELS.service,
          title: s.title,
          snippet: s.summary,
          targetTab: 'services',
          targetSection: s.targetSection,
        },
        s.title
      );
    }
  }

  for (const d of input.departments) {
    if (
      matchesArabicSearch(
        [d.name, d.englishName, d.summary, ...d.coreFocus, ...d.careerTracks, d.unionSupport],
        input.query
      )
    ) {
      pushMatch(
        {
          id: `dept:${d.id}`,
          kind: 'department',
          kindLabel: KIND_LABELS.department,
          title: d.name,
          snippet: d.summary,
          targetTab: 'departments',
        },
        `${d.name} ${d.englishName}`
      );
    }
  }

  for (let i = 0; i < input.faqs.length; i += 1) {
    const f = input.faqs[i];
    if (matchesArabicSearch([f.question, f.answer], input.query)) {
      pushMatch(
        {
          id: `faq:${i}`,
          kind: 'faq',
          kindLabel: KIND_LABELS.faq,
          title: f.question,
          snippet: f.answer,
          targetTab: 'faq_charter',
          anchorId: 'guide-faq',
        },
        f.question
      );
    }
  }

  for (const r of input.roadmapSteps) {
    if (matchesArabicSearch([r.title, r.description, String(r.step)], input.query)) {
      pushMatch(
        {
          id: `roadmap:${r.step}`,
          kind: 'roadmap',
          kindLabel: KIND_LABELS.roadmap,
          title: `${r.step}. ${r.title}`,
          snippet: r.description,
          targetTab: 'faq_charter',
          anchorId: 'guide-roadmap',
        },
        r.title
      );
    }
  }

  // Privacy invariant: strictly index public committee name, English name, and description ONLY.
  for (const c of input.committees) {
    if (matchesArabicSearch([c.name, c.englishName, c.description], input.query)) {
      pushMatch(
        {
          id: `committee:${c.id}`,
          kind: 'committee',
          kindLabel: KIND_LABELS.committee,
          title: c.name,
          snippet: c.description,
          targetTab: 'faq_charter',
          anchorId: 'guide-committees',
        },
        `${c.name} ${c.englishName}`
      );
    }
  }

  for (let i = 0; i < input.bylaws.length; i += 1) {
    const b = input.bylaws[i];
    if (matchesArabicSearch([b.title, b.details], input.query)) {
      pushMatch(
        {
          id: `bylaw:${i}`,
          kind: 'bylaw',
          kindLabel: KIND_LABELS.bylaw,
          title: b.title,
          snippet: b.details,
          targetTab: 'faq_charter',
          anchorId: 'guide-bylaws',
        },
        b.title
      );
    }
  }

  return [...titleMatches, ...bodyMatches];
}

export type VerificationDocKind = 'card' | 'certificate' | 'unknown';

export function detectVerificationInputKind(raw: string): {
  normalizedCode: string;
  kind: VerificationDocKind;
  hintLabel: string;
} {
  const normalizedCode = extractCardCodeFromQrPayload(raw);
  if (!normalizedCode) {
    return { normalizedCode: '', kind: 'unknown', hintLabel: '' };
  }
  if (isCertificateVerificationCode(normalizedCode)) {
    return {
      normalizedCode,
      kind: 'certificate',
      hintLabel: 'سيُفحص كـ شهادة رسمية معتمدة',
    };
  }
  if (isValidCardCodeFormat(normalizedCode)) {
    return {
      normalizedCode,
      kind: 'card',
      hintLabel: 'سيُفحص كـ بطاقة عضوية رقمية',
    };
  }
  return {
    normalizedCode,
    kind: 'unknown',
    hintLabel: 'صيغة الرمز غير مكتملة',
  };
}

export interface UnifiedVerificationVerdict {
  state: 'active' | 'suspended' | 'revoked' | 'not_found';
  docKind: 'card' | 'certificate';
  docKindLabel: string;
  statusHeadline: string;
  statusDetail: string;
  code: string;
  fields: Array<{ label: string; value: string; mono?: boolean }>;
}

export function buildUnifiedVerificationVerdict(params: {
  docKind: 'card' | 'certificate';
  queriedCode: string;
  card?: CardVerification | null;
  cert?: CertificateVerification | null;
}): UnifiedVerificationVerdict {
  const { docKind, queriedCode, card, cert } = params;

  if (docKind === 'certificate') {
    if (!cert) {
      return {
        state: 'not_found',
        docKind: 'certificate',
        docKindLabel: 'شهادة رسمية',
        statusHeadline: 'غير موجودة في السجلات الرسمية',
        statusDetail:
          'لم يُعثر على شهادة مطابقة لهذا الرقم التسلسلي. تحقق من كتابة الرمز كاملاً أو تواصل مع لجنة الإعلام والتوثيق بالاتحاد.',
        code: queriedCode,
        fields: [],
      };
    }

    const isActive = cert.status === 'active';
    return {
      state: isActive ? 'active' : 'revoked',
      docKind: 'certificate',
      docKindLabel: 'شهادة رسمية معتمدة',
      statusHeadline: isActive ? 'سارية ومعتمدة' : 'ملغاة / غير معتمدة حالياً',
      statusDetail: isActive
        ? 'تم التحقق من صحة هذه الشهادة وتوثيقها رسمياً في سجلات اتحاد طلبة كلية تقنية المعلومات.'
        : 'تم إلغاء اعتماد هذه الشهادة رسمياً ولا يُعتد بها لأغراض التحقق الحالي.',
      code: cert.certCode,
      fields: [
        { label: 'اسم المستفيد', value: cert.recipientName },
        { label: 'الفعالية / البرنامج', value: cert.eventTitle },
        { label: 'صفة المشاركة / الإنجاز', value: cert.roleSummary },
        { label: 'الجهة المصدرة', value: cert.committeeName },
        { label: 'تاريخ الإصدار', value: cert.issuedDateLabel, mono: true },
        { label: 'توثيق المسؤول', value: `${cert.issuedByName} (${cert.issuedYear})` },
      ],
    };
  }

  if (!card) {
    return {
      state: 'not_found',
      docKind: 'card',
      docKindLabel: 'بطاقة عضوية',
      statusHeadline: 'غير موجودة في السجلات الرسمية',
      statusDetail:
        'لم يُعثر على بطاقة عضوية مطابقة لهذا الرقم. تأكد من إدخال الرمز كاملاً بدون فراغات أو إعادة مسح رمز QR.',
      code: queriedCode,
      fields: [],
    };
  }

  if (card.status === 'active') {
    return {
      state: 'active',
      docKind: 'card',
      docKindLabel: 'بطاقة عضوية رسمية',
      statusHeadline: 'سارية ومعتمدة',
      statusDetail:
        'هذه البطاقة سارية المفعول وصادرة رسمياً عن اتحاد طلبة كلية تقنية المعلومات.',
      code: card.cardNumber,
      fields: [
        { label: 'حامل البطاقة', value: card.holderName },
        { label: 'الصفة / اللجنة', value: card.roleTitle },
        { label: 'القسم العلمي', value: card.department },
        { label: 'عام الإصدار', value: card.issuedYear, mono: true },
      ],
    };
  }

  if (card.status === 'suspended') {
    return {
      state: 'suspended',
      docKind: 'card',
      docKindLabel: 'بطاقة عضوية رسمية',
      statusHeadline: 'موقوفة مؤقتاً',
      statusDetail:
        'تم إيقاف صلاحية هذه البطاقة مؤقتاً من إدارة الاتحاد ولا تُعد سارية حالياً.',
      code: card.cardNumber,
      fields: [
        { label: 'حامل البطاقة', value: card.holderName },
        { label: 'الصفة / اللجنة', value: card.roleTitle },
        { label: 'القسم العلمي', value: card.department },
        { label: 'عام الإصدار', value: card.issuedYear, mono: true },
      ],
    };
  }

  return {
    state: 'revoked',
    docKind: 'card',
    docKindLabel: 'بطاقة عضوية رسمية',
    statusHeadline: 'ملغاة / غير مفعّلة',
    statusDetail:
      'تم إلغاء هذه البطاقة رسمياً (أو استبدالها ببطاقة جديدة) ولا يُعتد بها حالياً.',
    code: card.cardNumber,
    fields: [
      { label: 'حامل البطاقة', value: card.holderName },
      { label: 'الصفة / اللجنة', value: card.roleTitle },
      { label: 'القسم العلمي', value: card.department },
      { label: 'عام الإصدار', value: card.issuedYear, mono: true },
    ],
  };
}
