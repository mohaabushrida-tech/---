/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: VisualStyle، VISUAL_STYLE_STORAGE_KEY، VISUAL_STYLE_PROMPT_SEEN_KEY، resolveInitialVisualStyle، persistVisualStyle، shouldShowVisualStylePrompt، applyVisualStyleToDocument
 */
export type VisualStyle = 'classic' | 'honor_glass';

export const VISUAL_STYLE_STORAGE_KEY = 'itsu_visual_style';
export const VISUAL_STYLE_PROMPT_SEEN_KEY = 'itsu_visual_style_prompt_seen';

export function normalizeVisualStyle(value: unknown): VisualStyle {
  return value === 'honor_glass' ? 'honor_glass' : 'classic';
}

export function resolveInitialVisualStyle(
  storage?: Pick<Storage, 'getItem'> | null
): VisualStyle {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return 'classic';
  try {
    return normalizeVisualStyle(targetStorage.getItem(VISUAL_STYLE_STORAGE_KEY));
  } catch {
    return 'classic';
  }
}

export function persistVisualStyle(
  style: VisualStyle,
  storage?: Pick<Storage, 'setItem'> | null
): VisualStyle {
  const normalized = normalizeVisualStyle(style);
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (targetStorage) {
    try {
      targetStorage.setItem(VISUAL_STYLE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }
  return normalized;
}

export function readVisualStylePromptSeen(
  storage?: Pick<Storage, 'getItem'> | null
): boolean {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return true;
  try {
    return targetStorage.getItem(VISUAL_STYLE_PROMPT_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

export function markVisualStylePromptSeen(
  storage?: Pick<Storage, 'setItem'> | null
): void {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return;
  try {
    targetStorage.setItem(VISUAL_STYLE_PROMPT_SEEN_KEY, '1');
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export interface VisualStylePromptGateParams {
  hasSeenPrompt: boolean;
  hasVerifyDeepLink: boolean;
  isShowingWelcomeIntro: boolean;
}

export function shouldShowVisualStylePrompt(
  params: VisualStylePromptGateParams
): boolean {
  if (params.hasSeenPrompt) return false;
  if (params.hasVerifyDeepLink) return false;
  if (params.isShowingWelcomeIntro) return false;
  return true;
}

export function applyVisualStyleToDocument(
  style: VisualStyle,
  doc?: Document | null
): VisualStyle {
  const normalized = normalizeVisualStyle(style);
  const targetDoc =
    doc !== undefined ? doc : typeof document !== 'undefined' ? document : null;
  if (!targetDoc) return normalized;

  targetDoc.documentElement.dataset.visualStyle = normalized;
  return normalized;
}
