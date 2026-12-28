/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: UNION_SETTINGS_CACHE_KEY، UnionSettingsStorageLike، loadCachedUnionSettings، saveCachedUnionSettings
 */
import type { UnionSettings } from '../../types/itsu';

export const UNION_SETTINGS_CACHE_KEY = 'itsu_union_settings_cache_v1';

export interface UnionSettingsStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getBrowserLocalStorage(): UnionSettingsStorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadCachedUnionSettings(
  storage: UnionSettingsStorageLike | null | undefined = getBrowserLocalStorage()
): UnionSettings | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(UNION_SETTINGS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UnionSettings> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.id !== 'general') {
      return null;
    }
    if (typeof parsed.membershipRegistrationOpen !== 'boolean') {
      return null;
    }
    return parsed as UnionSettings;
  } catch {
    return null;
  }
}

function buildCompactCacheFallback(settings: UnionSettings): UnionSettings {
  const hc = settings.homeConfig;
  if (!hc) return settings;
  const { heroSlides: rawSlides, heroImageUrl: rawImageUrl, ...restHomeConfig } = hc;
  const slimSlides = Array.isArray(rawSlides)
    ? rawSlides.filter(
        (slide) =>
          slide &&
          typeof slide.imageUrl === 'string' &&
          !slide.imageUrl.startsWith('data:')
      )
    : undefined;
  const safeImageUrl =
    rawImageUrl && !rawImageUrl.startsWith('data:') ? rawImageUrl : undefined;

  return {
    ...settings,
    homeConfig: {
      ...restHomeConfig,
      ...(safeImageUrl ? { heroImageUrl: safeImageUrl } : {}),
      ...(slimSlides && slimSlides.length > 0 ? { heroSlides: slimSlides } : {}),
    },
  };
}

export function saveCachedUnionSettings(
  settings: UnionSettings,
  storage: UnionSettingsStorageLike | null | undefined = getBrowserLocalStorage()
): boolean {
  if (!storage || !settings || settings.id !== 'general') return false;
  try {
    storage.setItem(UNION_SETTINGS_CACHE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    try {
      const compact = buildCompactCacheFallback(settings);
      storage.setItem(UNION_SETTINGS_CACHE_KEY, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}
