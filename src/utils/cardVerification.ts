import type { CardVerification, NavSection } from '../types/itsu';

export type BatchCardOutcome = 'active' | 'suspended' | 'revoked' | 'not_found' | 'invalid_format';
export type GuideSectionTab =
  | 'services'
  | 'departments'
  | 'faq_charter'
  | 'verifier'
  | 'bylaws';

export interface PortalDeepLink {
  section?: NavSection;
  guideTab?: GuideSectionTab;
  verifyCardCode?: string;
}

export interface BulkCardVerificationItem {
  rawInput: string;
  normalizedCode: string;
  outcome: BatchCardOutcome;
  verification: CardVerification | null;
}

export interface BatchVerificationSummary {
  total: number;
  active: number;
  suspended: number;
  revoked: number;
  notFound: number;
  invalid: number;
}

const viteEnv =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env?: Record<string, string | undefined> }).env
    : undefined;

const rawConfiguredPortalUrl =
  viteEnv?.VITE_PORTAL_URL?.trim() || 'https://itsu.fit.sebhau.edu.ly/';

export const OFFICIAL_PORTAL_URL = rawConfiguredPortalUrl.endsWith('/')
  ? rawConfiguredPortalUrl
  : `${rawConfiguredPortalUrl}/`;

export const OFFICIAL_PORTAL_DISPLAY = OFFICIAL_PORTAL_URL.replace(/^https?:\/\//i, '').replace(
  /\/+$/,
  ''
);

const VALID_NAV_SECTIONS: ReadonlySet<string> = new Set([
  'overview',
  'news',
  'membership',
  'initiatives',
  'events',
  'guide',
  'support',
  'tasks',
  'committees_admin',
  'media_admin',
  'media_studio',
  'official_templates',
  'dashboard',
]);

const VALID_GUIDE_TABS: ReadonlySet<string> = new Set([
  'services',
  'departments',
  'faq_charter',
  'verifier',
  'bylaws',
]);

/**
 * Returns ONLY the normalized card serial number (e.g., "ITSU-2026-0001")
 * for embedding directly inside membership and identity card QR codes
 * without wrapping it inside a website URL.
 */
export function buildCardSerialQrPayload(cardNumber: string): string {
  return cardNumber.trim().toUpperCase();
}

/**
 * Builds the canonical verification URL for sharing links on external channels
 * while keeping card QR codes purely serial-based via buildCardSerialQrPayload.
 */
export function buildCardVerificationQrUrl(cardNumber: string): string {
  const normalized = cardNumber.trim();
  if (!normalized) return '';
  return `${OFFICIAL_PORTAL_URL}?verify=${encodeURIComponent(normalized)}`;
}

/**
 * Parses URL search parameters (e.g. ?verify=ITSU-2026-0001 or ?section=guide&tab=verifier)
 * so scanning an ID card QR opens directly to card verification.
 */
export function parsePortalDeepLink(search: string): PortalDeepLink {
  const trimmed = search.trim();
  if (!trimmed) return {};
  const query = trimmed.startsWith('?') ? trimmed.slice(1) : trimmed;
  const params = new URLSearchParams(query);

  const rawCard =
    params.get('verify') ??
    params.get('code') ??
    params.get('card') ??
    params.get('id');

  if (rawCard && rawCard.trim()) {
    const extracted = extractCardCodeFromQrPayload(rawCard);
    if (extracted.length >= 4) {
      return {
        section: 'guide',
        guideTab: 'verifier',
        verifyCardCode: extracted,
      };
    }
  }

  const rawSection = params.get('section')?.trim();
  const rawTab = params.get('tab')?.trim();

  const result: PortalDeepLink = {};
  if (rawSection && VALID_NAV_SECTIONS.has(rawSection)) {
    result.section = rawSection as NavSection;
  }
  if (rawTab && VALID_GUIDE_TABS.has(rawTab)) {
    result.guideTab = rawTab as GuideSectionTab;
    if (!result.section) {
      result.section = 'guide';
    }
  }
  return result;
}

/**
 * Builds an updated relative/full URL query string for History API navigation
 * while preserving unrelated URL hash and stripping transient verify params when leaving verifier.
 */
export function buildPortalSectionUrl(
  currentHref: string,
  section: NavSection,
  guideTab?: GuideSectionTab
): string {
  try {
    const url = new URL(currentHref, 'https://portal.local/');
    url.searchParams.delete('verify');
    url.searchParams.delete('code');
    url.searchParams.delete('card');
    url.searchParams.delete('id');
    if (section === 'overview') {
      url.searchParams.delete('section');
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('section', section);
      if (section === 'guide' && guideTab) {
        url.searchParams.set('tab', guideTab);
      } else {
        url.searchParams.delete('tab');
      }
    }
    const qs = url.searchParams.toString();
    return `${url.pathname}${qs ? `?${qs}` : ''}${url.hash}`;
  } catch {
    return section === 'overview' ? './' : `?section=${encodeURIComponent(section)}`;
  }
}

/**
 * Extracts a normalized card code from direct code text, "ITSU:CODE:NAME" QR payloads,
 * or verification URLs (e.g., https://mohaabushrida-tech.github.io/---/?verify=ITSU-2026-0001).
 */
export function extractCardCodeFromQrPayload(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // URL query parameter ?code=..., ?verify=..., ?card=..., or ?id=...
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const param =
        url.searchParams.get('code') ??
        url.searchParams.get('verify') ??
        url.searchParams.get('card') ??
        url.searchParams.get('id');
      if (param) return param.trim().toUpperCase();
      const tail = url.pathname.split('/').filter(Boolean).pop();
      if (tail && /[A-Za-z0-9]/.test(tail) && /^[A-Za-z0-9\-]{4,}$/.test(tail)) {
        return tail.toUpperCase();
      }
      return '';
    } catch {
      // Fall through to plain parsing
    }
  }

  // Colon-delimited QR payload: ITSU:ITSU-2026-0001:Name or ITSU-STAFF:ID-018:Name
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2 && /^(ITSU|ITSU-STAFF|ITSU-CERT|ITSU-DOC)$/i.test(parts[0])) {
      return parts[1].toUpperCase();
    }
    const candidate = parts.find((p) => /^(ITSU|ID)-\d{2,}/i.test(p));
    if (candidate) return candidate.toUpperCase();
  }

  return trimmed.replace(/^ITSU:/i, '').trim().toUpperCase();
}

export function isValidCardCodeFormat(code: string): boolean {
  return /^[A-Z0-9\-]{4,40}$/.test(code);
}

/**
 * Splits bulk input (newlines, commas, Arabic commas, semicolons, tabs)
 * into clean deduplicated entries up to 100 items per batch.
 */
export function parseBulkCardCodes(rawText: string, maxItems = 100): string[] {
  const tokens = rawText
    .split(/[\n\r,،;\t]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const result: string[] = [];

  for (const token of tokens) {
    const extracted = extractCardCodeFromQrPayload(token);
    if (!extracted) continue;
    if (seen.has(extracted)) continue;
    seen.add(extracted);
    result.push(extracted);
    if (result.length >= maxItems) break;
  }

  return result;
}

export function summarizeBatchResults(
  items: BulkCardVerificationItem[]
): BatchVerificationSummary {
  const summary: BatchVerificationSummary = {
    total: items.length,
    active: 0,
    suspended: 0,
    revoked: 0,
    notFound: 0,
    invalid: 0,
  };

  for (const item of items) {
    if (item.outcome === 'active') summary.active += 1;
    else if (item.outcome === 'suspended') summary.suspended += 1;
    else if (item.outcome === 'revoked') summary.revoked += 1;
    else if (item.outcome === 'not_found') summary.notFound += 1;
    else summary.invalid += 1;
  }

  return summary;
}

export function formatBatchResultsCsv(items: BulkCardVerificationItem[]): string {
  const header = 'الكود,الحالة,حامل البطاقة,الصفة,القسم,السنة';
  const statusLabels: Record<BatchCardOutcome, string> = {
    active: 'سارية ومعتمدة',
    suspended: 'موقوفة مؤقتاً',
    revoked: 'ملغاة',
    not_found: 'غير موجودة',
    invalid_format: 'صيغة غير صالحة',
  };

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = items.map((item) => {
    const v = item.verification;
    return [
      escapeCsv(item.normalizedCode),
      escapeCsv(statusLabels[item.outcome]),
      escapeCsv(v?.holderName ?? '—'),
      escapeCsv(v?.roleTitle ?? '—'),
      escapeCsv(v?.department ?? '—'),
      escapeCsv(v?.issuedYear ?? '—'),
    ].join(',');
  });

  return [header, ...rows].join('\n');
}
