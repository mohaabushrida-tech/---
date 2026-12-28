/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * أبرز الصادرات: loadTemplateDraft، saveTemplateDraft، clearTemplateDraft، hasSavedTemplateDraft
 */
const DRAFT_PREFIX = 'itsu_template_draft_v1_';

export function loadTemplateDraft<T extends Record<string, unknown>>(
  templateKey: string,
  defaults: T
): T {
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(`${DRAFT_PREFIX}${templateKey}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<T> | null;
    if (!parsed || typeof parsed !== 'object') return defaults;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function saveTemplateDraft<T>(templateKey: string, data: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(`${DRAFT_PREFIX}${templateKey}`, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearTemplateDraft(templateKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.removeItem(`${DRAFT_PREFIX}${templateKey}`);
    return true;
  } catch {
    return false;
  }
}

export function hasSavedTemplateDraft(templateKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${DRAFT_PREFIX}${templateKey}`) !== null;
  } catch {
    return false;
  }
}
