/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: ColorMode، COLOR_MODE_STORAGE_KEY، normalizeColorMode، toggleColorMode، resolveInitialColorMode
 */
export type ColorMode = 'light' | 'dark';

export const COLOR_MODE_STORAGE_KEY = 'itsu_color_mode';

export function normalizeColorMode(value: unknown): ColorMode {
  return value === 'dark' ? 'dark' : 'light';
}

export function toggleColorMode(current: ColorMode): ColorMode {
  return current === 'dark' ? 'light' : 'dark';
}

export function resolveInitialColorMode(
  storage?: Pick<Storage, 'getItem'> | null
): ColorMode {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return 'light';
  try {
    return normalizeColorMode(targetStorage.getItem(COLOR_MODE_STORAGE_KEY));
  } catch {
    return 'light';
  }
}

export function persistColorMode(
  mode: ColorMode,
  storage?: Pick<Storage, 'setItem'> | null
): ColorMode {
  const normalized = normalizeColorMode(mode);
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (targetStorage) {
    try {
      targetStorage.setItem(COLOR_MODE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }
  return normalized;
}

export function applyColorModeToDocument(
  mode: ColorMode,
  doc?: Document | null
): ColorMode {
  const normalized = normalizeColorMode(mode);
  const targetDoc = doc !== undefined ? doc : typeof document !== 'undefined' ? document : null;
  if (!targetDoc) return normalized;

  const root = targetDoc.documentElement;
  if (normalized === 'dark') {
    root.classList.add('dark');
    root.dataset.colorMode = 'dark';
  } else {
    root.classList.remove('dark');
    root.dataset.colorMode = 'light';
  }

  const themeMeta = targetDoc.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', normalized === 'dark' ? '#07111F' : '#0F172A');
  }

  return normalized;
}
