/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: normalizeArabicText، matchesArabicSearch
 */
const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g;

/**
 * Normalizes Arabic & Latin text for forgiving search matching:
 * - Strips Arabic diacritics (tashkeel) & tatweel
 * - Normalizes أ / إ / آ / ٱ -> ا
 * - Normalizes ى -> ي and ة -> ه
 * - Normalizes Eastern Arabic digits (٠-٩) -> Western (0-9)
 * - Lowercases Latin characters and collapses extra whitespace
 */
export function normalizeArabicText(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether all search tokens in `query` appear across any of the provided fields.
 */
export function matchesArabicSearch(
  fields: Array<string | null | undefined>,
  query: string
): boolean {
  const normalizedQuery = normalizeArabicText(query);
  if (!normalizedQuery) return true;
  const combined = fields
    .map((f) => normalizeArabicText(f))
    .filter(Boolean)
    .join(' ');
  if (!combined) return false;
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  return tokens.every((token) => combined.includes(token));
}
