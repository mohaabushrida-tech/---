/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * أبرز الصادرات: CERT_DRAFT_STORAGE_KEY، SIGNAGE_DRAFT_STORAGE_KEY، CertificateStyleVariant، CertificateIssueMode، SignageStylePresetId
 */
import type { Committee, Initiative, InitiativeApplication, UserRole } from '../../types/itsu';
import { hasMinRole } from '../rbac/rbacDefinitions';

export const CERT_DRAFT_STORAGE_KEY = 'itsu:media_cert_draft:v1';
export const SIGNAGE_DRAFT_STORAGE_KEY = 'itsu:signage_draft:v1';

const MAX_TEXT_LENGTH = 400;
const MAX_BATCH_LENGTH = 12000;
const MAX_MEDIA_URL_LENGTH = 200_000;

export type CertificateStyleVariant = 'classic' | 'modern' | 'minimal';
export type CertificateIssueMode = 'single' | 'batch';
export type SignageStylePresetId = 'navy_formal' | 'academic_light' | 'tech_gradient';

export interface CertificateDraftState {
  certRecipient: string;
  certRole: string;
  certEvent: string;
  certPresidentName: string;
  certCommitteeHead: string;
  certCommitteeName: string;
  certDate: string;
  certStyle: CertificateStyleVariant;
  certMode: CertificateIssueMode;
  batchRecipientsText: string;
  certQrPayload: string;
  updatedAt: string;
}

export interface SignageDraftState {
  designStyle: SignageStylePresetId;
  sponsorLogoUrl: string;
  backdropPhotoUrl: string;
  backdropOpacity: number;
  updatedAt: string;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function cleanString(value: unknown, maxLen = MAX_TEXT_LENGTH): string {
  if (typeof value !== 'string') return '';
  return value.slice(0, maxLen);
}

function isCertStyle(value: unknown): value is CertificateStyleVariant {
  return value === 'classic' || value === 'modern' || value === 'minimal';
}

function isCertMode(value: unknown): value is CertificateIssueMode {
  return value === 'single' || value === 'batch';
}

function isSignageStyle(value: unknown): value is SignageStylePresetId {
  return value === 'navy_formal' || value === 'academic_light' || value === 'tech_gradient';
}

function sanitizeMediaUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_MEDIA_URL_LENGTH) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

export function loadCertificateDraft(storage?: StorageLike | null): CertificateDraftState | null {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return null;
  try {
    const raw = store.getItem(CERT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    return {
      certRecipient: cleanString(parsed.certRecipient),
      certRole: cleanString(parsed.certRole),
      certEvent: cleanString(parsed.certEvent),
      certPresidentName: cleanString(parsed.certPresidentName),
      certCommitteeHead: cleanString(parsed.certCommitteeHead),
      certCommitteeName: cleanString(parsed.certCommitteeName),
      certDate: cleanString(parsed.certDate),
      certStyle: isCertStyle(parsed.certStyle) ? parsed.certStyle : 'classic',
      certMode: isCertMode(parsed.certMode) ? parsed.certMode : 'single',
      batchRecipientsText: cleanString(parsed.batchRecipientsText, MAX_BATCH_LENGTH),
      certQrPayload: cleanString(parsed.certQrPayload, 500),
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCertificateDraft(
  draft: Omit<CertificateDraftState, 'updatedAt'>,
  storage?: StorageLike | null
): boolean {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return false;
  try {
    const payload: CertificateDraftState = {
      certRecipient: cleanString(draft.certRecipient),
      certRole: cleanString(draft.certRole),
      certEvent: cleanString(draft.certEvent),
      certPresidentName: cleanString(draft.certPresidentName),
      certCommitteeHead: cleanString(draft.certCommitteeHead),
      certCommitteeName: cleanString(draft.certCommitteeName),
      certDate: cleanString(draft.certDate),
      certStyle: isCertStyle(draft.certStyle) ? draft.certStyle : 'classic',
      certMode: isCertMode(draft.certMode) ? draft.certMode : 'single',
      batchRecipientsText: cleanString(draft.batchRecipientsText, MAX_BATCH_LENGTH),
      certQrPayload: cleanString(draft.certQrPayload, 500),
      updatedAt: new Date().toISOString(),
    };
    store.setItem(CERT_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearCertificateDraft(storage?: StorageLike | null): void {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return;
  try {
    store.removeItem(CERT_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted environments
  }
}

export function loadSignageDraft(storage?: StorageLike | null): SignageDraftState | null {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return null;
  try {
    const raw = store.getItem(SIGNAGE_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    const rawOpacity =
      typeof parsed.backdropOpacity === 'number' && Number.isFinite(parsed.backdropOpacity)
        ? parsed.backdropOpacity
        : 62;
    const clampedOpacity = Math.max(15, Math.min(95, Math.round(rawOpacity)));

    return {
      designStyle: isSignageStyle(parsed.designStyle) ? parsed.designStyle : 'navy_formal',
      sponsorLogoUrl: sanitizeMediaUrl(parsed.sponsorLogoUrl),
      backdropPhotoUrl: sanitizeMediaUrl(parsed.backdropPhotoUrl),
      backdropOpacity: clampedOpacity,
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveSignageDraft(
  draft: Omit<SignageDraftState, 'updatedAt'>,
  storage?: StorageLike | null
): boolean {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return false;
  try {
    const clampedOpacity = Math.max(
      15,
      Math.min(95, Math.round(Number.isFinite(draft.backdropOpacity) ? draft.backdropOpacity : 62))
    );
    const payload: SignageDraftState = {
      designStyle: isSignageStyle(draft.designStyle) ? draft.designStyle : 'navy_formal',
      sponsorLogoUrl: sanitizeMediaUrl(draft.sponsorLogoUrl),
      backdropPhotoUrl: sanitizeMediaUrl(draft.backdropPhotoUrl),
      backdropOpacity: clampedOpacity,
      updatedAt: new Date().toISOString(),
    };
    store.setItem(SIGNAGE_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSignageDraft(storage?: StorageLike | null): void {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return;
  try {
    store.removeItem(SIGNAGE_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted environments
  }
}

export function canLinkCertificateToInitiative(userRole: UserRole): boolean {
  return userRole === 'super_admin' || hasMinRole(userRole, 'committee_deputy');
}

export function filterEligibleCertificateParticipants(
  applications: InitiativeApplication[],
  initiativeId: string
): InitiativeApplication[] {
  if (!initiativeId.trim()) return [];
  return applications
    .filter(
      (app) =>
        app.initiativeId === initiativeId &&
        app.status === 'active' &&
        !app.certificateCode?.trim()
    )
    .sort((a, b) => {
      const attA = a.attended ? 1 : 0;
      const attB = b.attended ? 1 : 0;
      if (attA !== attB) return attB - attA;
      return a.applicantName.localeCompare(b.applicantName, 'ar');
    });
}

export function buildCertificatePrefillFromParticipant(
  initiative: Pick<Initiative, 'title' | 'committeeId'>,
  application: Pick<InitiativeApplication, 'applicantName'>,
  committees: Pick<Committee, 'id' | 'name' | 'isActive'>[]
): { recipientName: string; eventTitle: string; committeeName: string } {
  const matchedCommittee = committees.find(
    (c) => c.id === initiative.committeeId && c.isActive !== false
  );
  return {
    recipientName: application.applicantName.trim(),
    eventTitle: initiative.title.trim(),
    committeeName: matchedCommittee?.name?.trim() || 'الأمانة التنفيذية للاتحاد',
  };
}

export function buildBatchPrintWarningMessage(
  count: number,
  paperSummary: string,
  inkSaver: boolean
): string {
  const inkNote = inkSaver ? ' (بوضع توفير الحبر)' : '';
  return (
    `سيتم طباعة ${count} شهادات محلية على ${paperSummary}${inkNote}.\n\n` +
    `تنبيه مهم: الطباعة الجماعية من استوديو الإعلام لا تنشئ أرقام تحقق QR سحابية فردية لكل طالب تلقائياً. ` +
    `إذا كنت تريد شهادات قابلة للتحقق عبر البوابة وتظهر في بطاقة الطالب، استخدم «اعتماد وتوثيق الشهادة برقم تحقق QR» لكل مشارك أو اربطها من قسم المبادرات.`
  );
}
