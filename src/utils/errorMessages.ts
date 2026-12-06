interface ParsedFirestoreError {
  error?: string;
  operationType?: string;
  path?: string | null;
}

function mapKnownFirebaseMessage(raw: string, path?: string | null): string | null {
  const normalized = raw.toLowerCase();
  if (
    normalized.includes('missing or insufficient permissions') ||
    normalized.includes('permission-denied') ||
    normalized.includes('permission_denied')
  ) {
    if (path === 'union_settings/general') {
      return 'تعذر اعتماد التعديلات بسبب رفض الصلاحيات من قاعدة البيانات؛ يرجى تحديث الصفحة والتأكد من الدخول بحساب رئيس الاتحاد أو فريق الإعلام.';
    }
    return 'تعذر إتمام العملية لعدم توفر الصلاحيات الكافية في قاعدة البيانات؛ يرجى تحديث الصفحة والتحقق من صلاحيات حسابك.';
  }

  if (normalized.includes('quota exceeded') || normalized.includes('free daily')) {
    return 'تم تجاوز الحصة اليومية المجانية لقاعدة البيانات؛ يرجى المحاولة لاحقاً بعد إعادة ضبط الحصة.';
  }

  if (
    normalized.includes('client is offline') ||
    normalized.includes('unavailable') ||
    normalized.includes('network-request-failed') ||
    normalized.includes('failed to get document because the client is offline')
  ) {
    return 'تعذر الاتصال بقاعدة البيانات؛ يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.';
  }

  if (normalized.includes('unauthenticated') || normalized.includes('requires-recent-login')) {
    return 'انتهت صلاحية جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.';
  }

  return null;
}

/**
 * Converts structured FirestoreErrorInfo JSON errors (from handleFirestoreError)
 * or raw Firebase SDK errors into clean, readable Arabic messages for UI alerts/toasts,
 * preventing raw JSON payloads from ever leaking into user-facing banners.
 */
export function formatFirestoreUiError(error: unknown, fallback: string): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as ParsedFirestoreError;
      const inner = typeof parsed.error === 'string' ? parsed.error : trimmed;
      return mapKnownFirebaseMessage(inner, parsed.path) ?? fallback;
    } catch {
      return mapKnownFirebaseMessage(trimmed) ?? fallback;
    }
  }

  const mapped = mapKnownFirebaseMessage(trimmed);
  if (mapped) return mapped;

  if (
    trimmed.includes('"authInfo"') ||
    trimmed.includes('"operationType"') ||
    trimmed.includes('Firestore Error:')
  ) {
    return fallback;
  }

  return trimmed;
}
