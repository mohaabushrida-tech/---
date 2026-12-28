/**
 * المنطق المساعد · أساسيات النظام والتحقق والأخطاء
 * أبرز الصادرات: lazyWithRetry
 */
import { lazy, type ComponentType } from 'react';
import { isDynamicImportError, triggerBrowserModuleReload } from './moduleRecovery';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  retries = 2
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        }
      }
    }
    if (isDynamicImportError(lastError) && triggerBrowserModuleReload()) {
      return new Promise<{ default: T }>(() => {
        // Hold Suspense fallback briefly while browser reloads the updated module graph
      });
    }
    throw lastError;
  });
}
