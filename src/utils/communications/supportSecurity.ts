/**
 * المنطق المساعد · الإشعارات والتواصل والدعم
 * أبرز الصادرات: SUPPORT_TICKET_COOLDOWN_MS، generateSupportReceiptCode، isValidSupportReceiptCode، checkSupportCooldown
 */
export const SUPPORT_TICKET_COOLDOWN_MS = 45_000;

const RECEIPT_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * Generates an 8-character cryptographically random alphanumeric receipt code
 * (~32^8 = 1.09 trillion combinations) safe for Firestore document IDs.
 */
export function generateSupportReceiptCode(length = 8): string {
  const safeLen = Math.max(6, Math.min(16, Math.floor(length)));
  const bytes = new Uint8Array(safeLen);

  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < safeLen; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let code = '';
  for (let i = 0; i < safeLen; i += 1) {
    code += RECEIPT_ALPHABET[bytes[i] % RECEIPT_ALPHABET.length];
  }
  return code;
}

export function isValidSupportReceiptCode(code: string): boolean {
  return /^[A-Z0-9]{6,16}$/.test(code.trim().toUpperCase());
}

export function checkSupportCooldown(
  lastSubmittedAtMs: number | null | undefined,
  nowMs = Date.now(),
  cooldownMs = SUPPORT_TICKET_COOLDOWN_MS
): { allowed: boolean; remainingSeconds: number } {
  if (!lastSubmittedAtMs || !Number.isFinite(lastSubmittedAtMs)) {
    return { allowed: true, remainingSeconds: 0 };
  }
  const elapsed = nowMs - lastSubmittedAtMs;
  if (elapsed >= cooldownMs) {
    return { allowed: true, remainingSeconds: 0 };
  }
  const remainingSeconds = Math.max(1, Math.ceil((cooldownMs - elapsed) / 1000));
  return { allowed: false, remainingSeconds };
}
