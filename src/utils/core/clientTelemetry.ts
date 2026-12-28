/**
 * المنطق المساعد · أساسيات النظام والتحقق والأخطاء
 * أبرز الصادرات: TelemetrySource، ClientTelemetryOptions، resetClientTelemetryCooldownForTests، buildClientErrorPayload، reportClientError
 */
import { clientErrorTelemetrySchema } from './schemas';

export type TelemetrySource = 'firestore' | 'react' | 'window';

export interface ClientTelemetryOptions {
  operationType?: string;
  path?: string;
  getIdToken?: () => Promise<string | null | undefined>;
}

const TELEMETRY_COOLDOWN_MS = 5000;
let lastTelemetrySentAt = 0;

export function resetClientTelemetryCooldownForTests(): void {
  lastTelemetrySentAt = 0;
}

export function buildClientErrorPayload(
  source: TelemetrySource,
  error: unknown,
  options?: Pick<ClientTelemetryOptions, 'operationType' | 'path'>
) {
  const rawMessage =
    error instanceof Error
      ? error.message || error.name
      : typeof error === 'string'
        ? error
        : 'Unknown client error';

  const sanitizedMessage = rawMessage
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 240);

  const candidate = {
    source,
    ...(options?.operationType ? { operationType: options.operationType.slice(0, 24) } : {}),
    ...(options?.path ? { path: options.path.slice(0, 180) } : {}),
    message: sanitizedMessage || 'Unexpected error',
  };

  const parsed = clientErrorTelemetrySchema.safeParse(candidate);
  return parsed.success
    ? parsed.data
    : {
        source,
        message: 'Unexpected client error',
      };
}

export async function reportClientError(
  source: TelemetrySource,
  error: unknown,
  options?: ClientTelemetryOptions
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return false;
  }
  const now = Date.now();
  if (now - lastTelemetrySentAt < TELEMETRY_COOLDOWN_MS) {
    return false;
  }
  lastTelemetrySentAt = now;

  try {
    const payload = buildClientErrorPayload(source, error, options);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };

    if (options?.getIdToken) {
      try {
        const token = await options.getIdToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // Ignore token errors during auth state transitions
      }
    }

    const res = await fetch('/api/logs/client-error', {
      method: 'POST',
      headers,
      keepalive: true,
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function registerGlobalErrorListeners(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const onWindowError = (event: ErrorEvent) => {
    const message = event.error ?? event.message ?? 'Uncaught window error';
    void reportClientError('window', message, {
      path: event.filename ? `${event.filename}:${event.lineno}` : window.location.pathname,
    });
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    void reportClientError('window', event.reason ?? 'Unhandled promise rejection', {
      path: window.location.pathname,
    });
  };

  window.addEventListener('error', onWindowError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    window.removeEventListener('error', onWindowError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
  };
}
