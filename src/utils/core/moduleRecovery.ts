/**
 * المنطق المساعد · أساسيات النظام والتحقق والأخطاء
 * أبرز الصادرات: StorageLike، isDynamicImportError، attemptSingleReloadForModuleError، triggerBrowserModuleReload
 */
const MODULE_RELOAD_STORAGE_KEY = 'itsu_module_recovery_ts_v1';
const RELOAD_COOLDOWN_MS = 15_000;

const DYNAMIC_IMPORT_ERROR_PATTERN =
  /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|Loading CSS chunk|Outdated Optimize Dep|error loading dynamically imported module/i;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function isDynamicImportError(error: unknown): boolean {
  if (!error) return false;
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof (error as { message?: unknown }).message === 'string'
          ? String((error as { message: string }).message)
          : '';
  return DYNAMIC_IMPORT_ERROR_PATTERN.test(message);
}

/**
 * Triggers a single automatic page reload when a stale chunk / dynamic module fetch fails
 * (e.g. after a dev server restart or new build deploy), rate-limited to once per 15 seconds
 * to prevent infinite reload loops.
 */
export function attemptSingleReloadForModuleError(params: {
  storage: StorageLike | null | undefined;
  nowMs?: number;
  reloadFn: () => void;
}): boolean {
  const now = params.nowMs ?? Date.now();
  try {
    if (params.storage) {
      const rawPrev = params.storage.getItem(MODULE_RELOAD_STORAGE_KEY);
      const prevMs = rawPrev ? Number(rawPrev) : 0;
      if (Number.isFinite(prevMs) && prevMs > 0 && now - prevMs < RELOAD_COOLDOWN_MS) {
        return false;
      }
      params.storage.setItem(MODULE_RELOAD_STORAGE_KEY, String(now));
    }
  } catch {
    return false;
  }
  params.reloadFn();
  return true;
}

export function triggerBrowserModuleReload(): boolean {
  if (typeof window === 'undefined') return false;
  let storage: StorageLike | null = null;
  try {
    storage = window.sessionStorage;
  } catch {
    return false;
  }
  return attemptSingleReloadForModuleError({
    storage,
    reloadFn: () => window.location.reload(),
  });
}
