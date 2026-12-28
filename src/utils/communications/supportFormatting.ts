/**
 * المنطق المساعد · الإشعارات والتواصل والدعم
 * أبرز الصادرات: SUPPORT_CATEGORIES، SupportCategory، SUPPORT_URGENCY_LEVELS، SupportUrgency، formatSupportSubject
 */
export const SUPPORT_CATEGORIES = [
  { id: 'أكاديمي', label: 'أكاديمي' },
  { id: 'معامل ومرافق', label: 'معامل ومرافق' },
  { id: 'إداري', label: 'إداري' },
  { id: 'مقترح تطويري', label: 'مقترح تطويري' },
  { id: 'شكوى خاصة', label: 'شكوى خاصة' },
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number]['id'];

export const SUPPORT_URGENCY_LEVELS = [
  { id: 'عادي', label: 'عادي' },
  { id: 'مستعجل', label: 'مستعجل' },
] as const;

export type SupportUrgency = (typeof SUPPORT_URGENCY_LEVELS)[number]['id'];

const SUBJECT_PREFIX_RE = /^\[([^·\]]+?)(?:\s*·\s*([^\]]+))?\]\s*(.+)$/;
const CATEGORY_SET = new Set<string>(SUPPORT_CATEGORIES.map((c) => c.id));
const URGENCY_SET = new Set<string>(SUPPORT_URGENCY_LEVELS.map((u) => u.id));

/**
 * Formats category and urgency into the existing `subject` schema field (max 160 chars)
 * so firestore.rules .keys().hasOnly([...]) passes cleanly without breaking persisted tickets.
 */
export function formatSupportSubject(params: {
  rawSubject: string;
  category?: SupportCategory | string;
  urgency?: SupportUrgency | string;
}): string {
  const cleanSubject = params.rawSubject.replace(/\s+/g, ' ').trim();
  const cat = params.category && CATEGORY_SET.has(params.category) ? params.category : '';
  const urg = params.urgency && URGENCY_SET.has(params.urgency) ? params.urgency : '';

  const tags = [cat, urg === 'مستعجل' ? urg : ''].filter(Boolean);
  if (tags.length === 0) {
    return cleanSubject.slice(0, 160);
  }
  const prefix = `[${tags.join(' · ')}] `;
  const maxBodyLen = Math.max(10, 160 - prefix.length);
  return `${prefix}${cleanSubject.slice(0, maxBodyLen)}`.trim();
}

export interface ParsedSupportSubject {
  category: SupportCategory | null;
  urgency: SupportUrgency;
  cleanSubject: string;
}

export function parseSupportSubject(subject: string): ParsedSupportSubject {
  const trimmed = subject.trim();
  const match = trimmed.match(SUBJECT_PREFIX_RE);
  if (!match) {
    return {
      category: null,
      urgency: 'عادي',
      cleanSubject: trimmed,
    };
  }
  const firstToken = (match[1] ?? '').trim();
  const secondToken = (match[2] ?? '').trim();
  const body = (match[3] ?? '').trim();

  let category: SupportCategory | null = null;
  let urgency: SupportUrgency = 'عادي';

  for (const token of [firstToken, secondToken]) {
    if (!token) continue;
    if (CATEGORY_SET.has(token)) {
      category = token as SupportCategory;
    } else if (URGENCY_SET.has(token)) {
      urgency = token as SupportUrgency;
    }
  }

  return {
    category,
    urgency,
    cleanSubject: body || trimmed,
  };
}
