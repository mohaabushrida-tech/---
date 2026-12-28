/**
 * المنطق المساعد · الصلاحيات والأمان والوصول
 * أبرز الصادرات: RateLimitConfig، SlidingWindowRateLimiter، sanitizeLogValue، normalizeClientIp، buildContentSecurityPolicy
 */
export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  maxTrackedKeys?: number;
}

export class SlidingWindowRateLimiter {
  private readonly store = new Map<string, number[]>();
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly maxTrackedKeys: number;

  constructor(config: RateLimitConfig) {
    this.windowMs = Math.max(1000, config.windowMs);
    this.maxRequests = Math.max(1, config.maxRequests);
    this.maxTrackedKeys = Math.max(50, config.maxTrackedKeys ?? 500);
  }

  allow(key: string, now = Date.now()): boolean {
    const cleanKey = key.trim().slice(0, 120) || 'unknown';
    const windowStart = now - this.windowMs;
    const recent = (this.store.get(cleanKey) ?? []).filter((ts) => ts > windowStart);

    if (recent.length >= this.maxRequests) {
      this.store.set(cleanKey, recent);
      return false;
    }

    recent.push(now);
    this.store.set(cleanKey, recent);

    if (this.store.size > this.maxTrackedKeys) {
      for (const [entryKey, timestamps] of this.store.entries()) {
        if (timestamps.every((ts) => ts <= windowStart)) {
          this.store.delete(entryKey);
        }
      }
    }

    return true;
  }

  get trackedKeyCount(): number {
    return this.store.size;
  }
}

export function sanitizeLogValue(value: unknown, maxLength = 280): string {
  const raw = value instanceof Error ? value.message : String(value ?? '');
  // Strip C0/C1 control characters and newlines to prevent log injection / terminal escape forging
  return raw
    .replace(/[\u0000-\u001F\u007F-\u009F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, Math.max(1, maxLength));
}

export function normalizeClientIp(
  reqIp?: string | null,
  remoteAddress?: string | null
): string {
  const candidate = (reqIp || remoteAddress || 'unknown').trim();
  const stripped = candidate.startsWith('::ffff:') ? candidate.slice(7) : candidate;
  return stripped.replace(/[\u0000-\u001F\u007F-\u009F\s]+/g, '').slice(0, 64) || 'unknown';
}

export function buildContentSecurityPolicy(isDev: boolean): string {
  const directives = [
    "default-src 'self'",
    isDev
      ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.google.com https://www.gstatic.com"
      : "script-src 'self' https://apis.google.com https://www.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://firebasestorage.googleapis.com https://lh3.googleusercontent.com https://www.gstatic.com",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.cloudfunctions.net https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebasestorage.googleapis.com https://firebaseappcheck.googleapis.com https://www.google.com https://api.resend.com",
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ];
  return directives.join('; ');
}
