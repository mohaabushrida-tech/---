/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: normalizeAcademicId، parseRegistrarRoster، RosterMatchEvaluation، evaluateUsersAgainstRoster
 */
import type { UserProfile } from '../../types/itsu';

const DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function normalizeAcademicId(raw: string): string {
  const converted = raw
    .trim()
    .replace(/[٠-٩۰-۹]/g, (ch) => DIGIT_MAP[ch] ?? ch)
    .toUpperCase();
  return converted.replace(/[^A-Z0-9\-]/g, '');
}

/**
 * Extracts normalized student academic IDs from CSV/TSV/txt registrar exports or pasted lists.
 * Multi-column CSV headers or Arabic student names are automatically ignored by requiring
 * 4-24 ASCII alphanumeric/hyphen tokens containing at least 3 numeric digits.
 */
export function parseRegistrarRoster(rawText: string, maxIds = 2500): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  const rawTokens = rawText.split(/[\n\r,،;\t|]+/);

  for (const rawToken of rawTokens) {
    const cleaned = rawToken.trim().replace(/^["']+|["']+$/g, '');
    if (!cleaned) continue;
    // Also check whitespace-separated tokens inside single columns when needed
    const candidates = cleaned.includes(' ') ? cleaned.split(/\s+/) : [cleaned];
    for (const part of candidates) {
      const normalized = normalizeAcademicId(part);
      if (normalized.length < 4 || normalized.length > 24) continue;
      const digitCount = (normalized.match(/\d/g) ?? []).length;
      if (digitCount < 3) continue;
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      result.push(normalized);
      if (result.length >= maxIds) return result;
    }
  }

  return result;
}

export interface RosterMatchEvaluation {
  matchedUids: Set<string>;
  matchedPendingUids: string[];
  unmatchedPendingCount: number;
  matchedTotalCount: number;
}

export function evaluateUsersAgainstRoster(
  users: ReadonlyArray<Pick<UserProfile, 'uid' | 'studentId' | 'membershipStatus'>>,
  rosterIds: ReadonlySet<string>
): RosterMatchEvaluation {
  const matchedUids = new Set<string>();
  const matchedPendingUids: string[] = [];
  let unmatchedPendingCount = 0;

  for (const user of users) {
    const normalizedId = normalizeAcademicId(user.studentId ?? '');
    const isMatched = normalizedId.length >= 4 && rosterIds.has(normalizedId);
    if (isMatched) {
      matchedUids.add(user.uid);
      if (user.membershipStatus === 'pending') {
        matchedPendingUids.push(user.uid);
      }
    } else if (user.membershipStatus === 'pending') {
      unmatchedPendingCount += 1;
    }
  }

  return {
    matchedUids,
    matchedPendingUids,
    unmatchedPendingCount,
    matchedTotalCount: matchedUids.size,
  };
}
