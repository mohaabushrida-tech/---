/**
 * المنطق المساعد · أساسيات النظام والتحقق والأخطاء
 * أبرز الصادرات: mapFirebaseAuthErrorCode، formatFirestoreUiError
 */
interface ParsedFirestoreError {
  error?: string;
  operationType?: string;
  path?: string | null;
}

const AUTH_ERROR_CODE_MESSAGES: Record<string, string> = {
  'auth/operation-not-allowed':
    'تسجيل الدخول بالبريد الإلكتروني وكلمة المرور غير مفعّل حالياً. يمكنك الدخول بحساب Google ريثما يتم تفعيله.',
  'auth/email-already-in-use':
    'هذا البريد الإلكتروني مسجل مسبقاً؛ يمكنك تسجيل الدخول به أو استعادة الرمز السري.',
  'auth/invalid-credential':
    'بيانات الدخول غير صحيحة؛ تأكد من اسم المستخدم أو البريد الإلكتروني والرمز السري.',
  'auth/invalid-login-credentials':
    'بيانات الدخول غير صحيحة؛ تأكد من اسم المستخدم أو البريد الإلكتروني والرمز السري.',
  'auth/wrong-password':
    'بيانات الدخول غير صحيحة؛ تأكد من اسم المستخدم أو البريد الإلكتروني والرمز السري.',
  'auth/user-not-found':
    'بيانات الدخول غير صحيحة؛ تأكد من اسم المستخدم أو البريد الإلكتروني والرمز السري.',
  'auth/weak-password':
    'الرمز السري ضعيف جداً؛ يرجى اختيار رمز مكوّن من 6 خانات على الأقل.',
  'auth/invalid-email':
    'صيغة البريد الإلكتروني غير صالحة؛ يرجى كتابة بريد صحيح.',
  'auth/missing-email':
    'يرجى إدخال البريد الإلكتروني أولاً.',
  'auth/missing-password':
    'يرجى إدخال الرمز السري.',
  'auth/too-many-requests':
    'تم إيقاف المحاولات مؤقتاً بسبب كثرة الطلبات؛ يرجى الانتظار دقيقة ثم المحاولة مجدداً.',
  'auth/user-disabled':
    'تم تعطيل هذا الحساب من قبل إدارة البوابة؛ يرجى التواصل مع إدارة الاتحاد أو عبر الشكاوى.',
  'auth/network-request-failed':
    'تعذر الاتصال بالخادم؛ يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.',
  'auth/popup-closed-by-user':
    'تم إغلاق نافذة تسجيل الدخول بـ Google قبل إتمام العملية.',
  'auth/cancelled-popup-request':
    'تم إلغاء طلب تسجيل الدخول السابق؛ يرجى المحاولة مرة أخرى.',
  'auth/popup-blocked':
    'قام المتصفح بحظر نافذة تسجيل الدخول؛ يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً.',
  'auth/account-exists-with-different-credential':
    'هذا البريد مرتبط بطريقة دخول أخرى (مثل Google). استخدم الطريقة الأصلية لتسجيل الدخول.',
  'auth/requires-recent-login':
    'انتهت صلاحية التحقق الأمني لهذه العملية؛ يرجى إعادة تسجيل الدخول ثم المحاولة مجدداً.',
  'auth/expired-action-code':
    'انتهت صلاحية هذا الرابط؛ يرجى طلب رابط تفعيل أو استعادة جديد.',
  'auth/invalid-action-code':
    'الرابط المستخدم غير صالح أو تم استخدامه مسبقاً؛ يرجى طلب رابط جديد.',
  'auth/internal-error':
    'حدث خطأ مؤقت في خدمة المصادقة؛ يرجى إعادة المحاولة بعد لحظات.',
};

export function mapFirebaseAuthErrorCode(code: string): string | null {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return null;
  return AUTH_ERROR_CODE_MESSAGES[normalized] ?? null;
}

function extractAuthCodeFromText(text: string): string | null {
  const match = text.match(/\b(auth\/[a-z0-9-]+)\b/i);
  return match ? match[1].toLowerCase() : null;
}

function mapKnownFirebaseMessage(raw: string, path?: string | null): string | null {
  const embeddedAuthCode = extractAuthCodeFromText(raw);
  if (embeddedAuthCode) {
    const mappedAuth = mapFirebaseAuthErrorCode(embeddedAuthCode);
    if (mappedAuth) return mappedAuth;
  }

  const normalized = raw.toLowerCase();
  if (
    normalized.includes('missing or insufficient permissions') ||
    normalized.includes('permission-denied') ||
    normalized.includes('permission_denied')
  ) {
    if (path === 'union_settings/general') {
      return 'تعذر اعتماد التعديلات بسبب رفض الصلاحيات من قاعدة البيانات؛ يرجى تحديث الصفحة والتأكد من الدخول بحساب رئيس الاتحاد أو فريق الإعلام.';
    }
    if (path?.startsWith('tasks/')) {
      return 'تعذر تحديث المهمة بسبب رفض الصلاحيات: تأكد من أن حسابك هو المكلف بها أو من إدارة اللجنة المالكة أو المكتب التنفيذي (دون تسليم صلاحية الرئاسة لحساب آخر)، وأدخل سبب إعادة الفتح إذا كانت مكتملة أو ملغاة. حدّث الصفحة وأعد المحاولة، وإن استمرت المشكلة مع مهمة تجريبية قديمة فأعد تهيئة البيانات التجريبية.';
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
 * preventing raw JSON payloads or Firebase error codes from ever leaking into user-facing banners.
 */
export function formatFirestoreUiError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code ?? '');
    const mappedByCode = mapFirebaseAuthErrorCode(code);
    if (mappedByCode) return mappedByCode;
  }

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
    trimmed.includes('Firestore Error:') ||
    /^firebase:\s*error\s*\(/i.test(trimmed)
  ) {
    return fallback;
  }

  return trimmed;
}

export function isPermissionDeniedError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code ?? '').toLowerCase();
    if (code.includes('permission-denied') || code.includes('permission_denied')) {
      return true;
    }
  }
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  const normalized = raw.toLowerCase();
  return (
    normalized.includes('missing or insufficient permissions') ||
    normalized.includes('permission-denied') ||
    normalized.includes('permission_denied')
  );
}

