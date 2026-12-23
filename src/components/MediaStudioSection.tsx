import {
  Award,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileImage,
  Lock,
  MonitorPlay,
  Paintbrush,
  Palette,
  Printer,
  QrCode,
  ShieldCheck,
  Shirt,
  Signpost,
  Users,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { SEED_UNION_SETTINGS } from '../data/seedData';
import { SectionLoadingSkeleton } from './SectionLoadingSkeleton';
import { MediaStudioExtras } from './studios/MediaStudioExtras';
import {
  fetchRecentCertificates,
  issueCertificateVerification,
  updateCertificateVerificationStatus,
} from '../services/itsuService';
import type {
  AcademicEvent,
  CertificateVerification,
  Committee,
  Initiative,
  MediaPhoto,
  MediaStudioPrefill,
  MediaStudioTab,
  NewsPost,
  PermissionKey,
  UnionSettings,
  UserRole,
} from '../types/itsu';
import type { PortalMetricsSnapshot } from '../utils/socialCampaign';
import { parseBatchCertificateRecipients } from '../utils/batchCertificates';
import {
  buildCardVerificationQrUrl,
  OFFICIAL_PORTAL_URL,
} from '../utils/cardVerification';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { certificateIssueSchema, getFirstZodErrorMessage } from '../utils/schemas';
import {
  PRINT_FORMAT_SPECS,
  downloadCertificatePng,
  resolvePrintSettings,
  triggerDownloadBlob,
  triggerIsolatedPrint,
  type CustomPrintDimensions,
  type PrintFormatId,
} from '../utils/printSystem';
import {
  getVisibleMediaStudioTabs,
  hasPermission,
  MEDIA_STUDIO_TAB_META,
} from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { DocumentPagesStack } from './FixedDocumentSheet';
import { ItsuLogo, QrCodeSvg } from './ItsuBrand';
import { PrinterCalibrationModal } from './PrinterCalibrationModal';
import { SectionVisualBanner } from './SectionVisualBanner';
import {
  DocumentDimensionFrame,
  TemplatePrintToolbar,
  type PaperPresetState,
} from './TemplatePrintToolbar';

const ApparelShowcase = lazyWithRetry(() =>
  import('./ApparelShowcase').then((m) => ({ default: m.ApparelShowcase }))
);
const DigitalAndSignageStudio = lazyWithRetry(() =>
  import('./DigitalAndSignageStudio').then((m) => ({ default: m.DigitalAndSignageStudio }))
);
const SignageStudioSection = lazyWithRetry(() =>
  import('./SignageStudioSection').then((m) => ({ default: m.SignageStudioSection }))
);
const SocialAndSlidesStudio = lazyWithRetry(() =>
  import('./SocialAndSlidesStudio').then((m) => ({ default: m.SocialAndSlidesStudio }))
);
const MediaGalleryAdminSection = lazyWithRetry(() =>
  import('./MediaGalleryAdminSection').then((m) => ({
    default: m.MediaGalleryAdminSection,
  }))
);
const HomeCustomizerPanel = lazyWithRetry(() =>
  import('./HomeCustomizerPanel').then((m) => ({
    default: m.HomeCustomizerPanel,
  }))
);

function StudioTabFallback() {
  return (
    <SectionLoadingSkeleton
      variant="panel"
      label="جارٍ تحميل أدوات الاستوديو..."
    />
  );
}

export type { MediaStudioTab };

interface MediaStudioSectionProps {
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  hasTemporaryCertificateGrant?: boolean;
  certificateGrantTaskId?: string | null;
  activeMediaTaskId?: string | null;
  unionSettings?: UnionSettings;
  presidentName?: string;
  userName?: string | null;
  mediaPhotos?: MediaPhoto[];
  userUid?: string | null;
  committees?: Committee[];
  initialTab?: MediaStudioTab;
  prefill?: MediaStudioPrefill | null;
  onClearPrefill?: () => void;
  onRequireAuth?: () => void;
  onSelectTab?: (tab: MediaStudioTab) => void;
  newsPosts?: NewsPost[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
  metricsSnapshot?: PortalMetricsSnapshot;
  unionName?: string;
}

const STUDIO_TAB_ICONS: Record<MediaStudioTab, typeof Award> = {
  gallery: Camera,
  appearance: Paintbrush,
  certificates: Award,
  apparel: Shirt,
  signage: Signpost,
  social_slides: MonitorPlay,
  identity_kit: Palette,
};

function makeDefaultCertificatePaper(): PaperPresetState {
  const spec = PRINT_FORMAT_SPECS['a4-landscape'];
  return {
    format: 'a4-landscape',
    custom: {
      widthMm: spec.widthMm,
      heightMm: spec.heightMm,
      marginMm: spec.defaultMarginMm,
      scalePercent: 100,
    },
  };
}

export function MediaStudioSection({
  userRole,
  grantedPermissions,
  hasTemporaryCertificateGrant = false,
  certificateGrantTaskId = null,
  activeMediaTaskId = null,
  unionSettings = SEED_UNION_SETTINGS,
  presidentName = 'رئيس اتحاد الطلبة',
  userName = null,
  mediaPhotos = [],
  userUid = null,
  committees = [],
  initialTab = 'certificates',
  prefill = null,
  onClearPrefill,
  onRequireAuth = () => {},
  onSelectTab,
  newsPosts = [],
  events = [],
  initiatives = [],
  metricsSnapshot,
  unionName,
}: MediaStudioSectionProps) {
  const confirm = useConfirm();
  const hasPermanentStudioAccess =
    userRole === 'super_admin' ||
    hasPermission(userRole, grantedPermissions, 'templates') ||
    hasPermission(userRole, grantedPermissions, 'media_gallery');
  const visibleTabs = getVisibleMediaStudioTabs({
    role: userRole,
    grantedPermissions,
    hasMediaUploadTaskGrant: Boolean(activeMediaTaskId),
    hasCertificatesTaskGrant: hasTemporaryCertificateGrant,
  });
  const isTempCertificateOnly = !hasPermanentStudioAccess && hasTemporaryCertificateGrant;
  const canAccessMediaStudio = visibleTabs.length > 0;
  const isPresident = userRole === 'super_admin';

  const brandIdentity = unionSettings.brandIdentity;
  const resolvedUnionName =
    brandIdentity?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const resolvedUnionCode = brandIdentity?.unionCode?.trim() || 'ITSU';
  const resolvedInstitution =
    brandIdentity?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const resolvedUniversity =
    brandIdentity?.universityLabel?.trim() || 'جامعة سبها';

  const activeTab: MediaStudioTab = visibleTabs.includes(initialTab)
    ? initialTab
    : visibleTabs[0] ?? 'certificates';
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [studioGuideMode, setStudioGuideMode] = useState<'quick' | 'advanced'>('quick');

  const certificateRef = useRef<HTMLDivElement>(null);
  const [certPaper, setCertPaper] = useState<PaperPresetState>(makeDefaultCertificatePaper);
  const [certQrPayload, setCertQrPayload] = useState('');
  const [certRecipient, setCertRecipient] = useState('طارق الغرياني');
  const [certRole, setCertRole] = useState(
    'تقديراً لجهوده المتميزة في دعم الأنشطة الطلابية والتقنية'
  );
  const [certEvent, setCertEvent] = useState('ملتقى تقنية المعلومات الطلابي 2026');
  const [certPresidentName, setCertPresidentName] = useState('');
  const [certCommitteeHead, setCertCommitteeHead] = useState('رئيس اللجنة المختصة');
  const [certCommitteeName, setCertCommitteeName] = useState(
    () => committees.find((c) => c.isActive !== false)?.name ?? 'الأمانة التنفيذية للاتحاد'
  );
  const [certDate, setCertDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long' })
  );
  const [issuedCertCode, setIssuedCertCode] = useState<string | null>(null);
  const [issuingCert, setIssuingCert] = useState(false);
  const [recentCertificates, setRecentCertificates] = useState<CertificateVerification[]>([]);
  const [loadingCerts, setLoadingCerts] = useState(false);
  const [certMode, setCertMode] = useState<'single' | 'batch'>('single');
  const [certStyle, setCertStyle] = useState<'classic' | 'modern' | 'minimal'>('classic');
  const [batchRecipientsText, setBatchRecipientsText] = useState(
    'أحمد محمد علي | رئيس فريق التنظيم\nسارة خالد المنصوري | مسؤولة التوثيق الإعلامي\nخالد سالم إبراهيم | متطوع متميز'
  );
  const [certInkSaver, setCertInkSaver] = useState(false);
  const [certPreviewOpen, setCertPreviewOpen] = useState(false);
  const [certCalibrationOpen, setCertCalibrationOpen] = useState(false);
  const [certMobileView, setCertMobileView] = useState<'edit' | 'preview'>('edit');
  const [exportingCertPng, setExportingCertPng] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.eventTitle) setCertEvent(prefill.eventTitle);
    if (prefill.committeeName) setCertCommitteeName(prefill.committeeName);
    if (prefill.dateLabel) setCertDate(prefill.dateLabel);
    if (prefill.batchRecipientsText) {
      setBatchRecipientsText(prefill.batchRecipientsText);
      setCertMode('batch');
    } else if (prefill.mode) {
      setCertMode(prefill.mode);
    }
    if (prefill.eventTitle || prefill.batchRecipientsText) {
      setFeedback('تم تعبئة بيانات النشاط والمشاركين تلقائياً داخل قالب الشهادات.');
    }
    onClearPrefill?.();
  }, [prefill, onClearPrefill]);

  useEffect(() => {
    if (!hasPermanentStudioAccess || activeTab !== 'certificates') return;
    let cancelled = false;
    setLoadingCerts(true);
    fetchRecentCertificates(25)
      .then((rows) => {
        if (!cancelled) setRecentCertificates(rows);
      })
      .catch(() => {
        // Ignore if user lacks permanent templates list permission
      })
      .finally(() => {
        if (!cancelled) setLoadingCerts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hasPermanentStudioAccess, activeTab]);

  if (!canAccessMediaStudio) {
    return (
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center space-y-3">
        <Lock className="w-8 h-8 text-[#475569] dark:text-[#94A3B8] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          استوديو الإعلام وشهادات الشكر
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
          هذا القسم مخصص لفريق الإعلام والجهات المخوّلة بصلاحية القوالب والهوية البصرية.
        </p>
      </div>
    );
  }

  const autoCertQrPayload = issuedCertCode
    ? buildCardVerificationQrUrl(issuedCertCode)
    : `ITSU-CERT:${certDate}:${certRecipient}`;

  const handleIssueCertificateCloud = async () => {
    setErrorMsg(null);
    setFeedback(null);
    if (!userUid) {
      setErrorMsg('يرجى تسجيل الدخول لإصدار شهادة موثقة.');
      return;
    }

    const parsed = certificateIssueSchema.safeParse({
      recipientName: certRecipient,
      eventTitle: certEvent,
      roleSummary: certRole,
      committeeName: certCommitteeName,
      issuedDateLabel: certDate,
    });
    if (!parsed.success) {
      setErrorMsg(getFirstZodErrorMessage(parsed.error));
      return;
    }

    setIssuingCert(true);
    try {
      const issued = await issueCertificateVerification({
        recipientName: parsed.data.recipientName,
        eventTitle: parsed.data.eventTitle,
        roleSummary: parsed.data.roleSummary,
        committeeName: parsed.data.committeeName,
        issuedDateLabel: parsed.data.issuedDateLabel,
        activeTermLabel: unionSettings.activeTermLabel,
        issuedByUid: userUid,
        issuedByName: userName?.trim() || presidentName || 'عضو مخوّل',
        grantingTaskId: isTempCertificateOnly ? certificateGrantTaskId ?? undefined : undefined,
      });
      setIssuedCertCode(issued.certCode);
      setCertQrPayload(buildCardVerificationQrUrl(issued.certCode));
      setRecentCertificates((prev) => [issued, ...prev.filter((c) => c.certCode !== issued.certCode)]);
      setFeedback(`تم توثيق الشهادة برقم تحقق رسمي (${issued.certCode}) وربط رمز QR بالبوابة.`);
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, 'تعذر اعتماد وتوثيق الشهادة سحابياً.'));
    } finally {
      setIssuingCert(false);
    }
  };

  const handleToggleCertStatus = async (cert: CertificateVerification) => {
    if (!userUid || !hasPermanentStudioAccess) return;
    const nextStatus = cert.status === 'active' ? 'revoked' : 'active';
    try {
      await updateCertificateVerificationStatus(cert.certCode, nextStatus, userUid);
      setRecentCertificates((prev) =>
        prev.map((item) =>
          item.certCode === cert.certCode ? { ...item, status: nextStatus } : item
        )
      );
      setFeedback(
        nextStatus === 'revoked'
          ? `تم إلغاء اعتماد الشهادة (${cert.certCode}).`
          : `تمت إعادة تفعيل الشهادة (${cert.certCode}).`
      );
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, 'تعذر تحديث حالة الشهادة.'));
    }
  };

  const batchRecipients =
    certMode === 'batch' ? parseBatchCertificateRecipients(batchRecipientsText) : [];

  const handlePrintCertificate = async () => {
    setErrorMsg(null);
    if (!certificateRef.current) {
      setErrorMsg('تعذر تجهيز قالب الشهادة للطباعة حالياً.');
      return;
    }
    if (certMode === 'batch' && batchRecipients.length === 0) {
      setErrorMsg('أدخل اسم مكرم واحد على الأقل في قائمة الشهادات الجماعية قبل الطباعة.');
      return;
    }
    const resolved = resolvePrintSettings(certPaper.format, certPaper.custom);
    const countLabel =
      certMode === 'batch'
        ? `${batchRecipients.length} شهادات جماعية`
        : `شهادة «${certRecipient}»`;
    const confirmed = await confirm({
      title: `تأكيد طباعة الشهادة (${resolved.shortName})`,
      message: `سيتم طباعة ${countLabel} على ${resolved.paperName} بمقاس ${resolved.dimensionsLabel} وهامش ${resolved.marginMm} مم${certInkSaver ? ' (بوضع توفير الحبر)' : ''}.`,
      confirmLabel: `طباعة ${resolved.shortName}`,
    });
    if (!confirmed) return;
    triggerIsolatedPrint(certificateRef.current, certPaper.format, certPaper.custom, {
      inkSaver: certInkSaver,
    });
  };

  const handleDownloadCertificatePng = async () => {
    setErrorMsg(null);
    setExportingCertPng(true);
    try {
      const resolved = resolvePrintSettings(certPaper.format, certPaper.custom);
      const qrSvgEl =
        certificateRef.current?.querySelector<SVGSVGElement>('.itsu-cert-qr-wrap svg') ?? null;
      const safeFileName = `certificate-${(issuedCertCode || certRecipient || 'ITSU')
        .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '-')
        .slice(0, 48)}`;
      const ok = await downloadCertificatePng({
        filename: safeFileName,
        orientation: resolved.orientation,
        styleVariant: certStyle,
        unionName: resolvedUnionName,
        unionCode: resolvedUnionCode,
        institution: resolvedInstitution,
        university: resolvedUniversity,
        recipientName: certRecipient,
        roleReason: certRole,
        eventTitle: certEvent,
        committeeName: certCommitteeName,
        presidentName: certPresidentName,
        secondSignerTitle: certCommitteeHead,
        dateLabel: certDate,
        certCode: issuedCertCode || `CERT · ${resolvedUnionCode} · 2026`,
        qrSvgElement: qrSvgEl,
      });
      if (ok) {
        setFeedback('تم تحميل الشهادة بصيغة صورة عالية الدقة (PNG) بنجاح.');
      } else {
        setErrorMsg('تعذر إنشاء صورة الشهادة في هذا المتصفح.');
      }
    } finally {
      setExportingCertPng(false);
    }
  };

  const handleDownloadCertificateSvg = () => {
    setErrorMsg(null);
    const resolved = resolvePrintSettings(certPaper.format, certPaper.custom);
    const isPortrait = resolved.orientation === 'portrait';
    const W = isPortrait ? 1240 : 1754;
    const H = isPortrait ? 1754 : 1240;
    const escapeXml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const borderHex =
      certStyle === 'classic' ? '#0F172A' : certStyle === 'modern' ? '#0284C7' : '#334155';
    const accentHex = certStyle === 'classic' ? '#B45309' : '#0284C7';
    const svgMarkup = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" dir="rtl">
  <rect width="${W}" height="${H}" fill="#FFFFFF"/>
  <rect x="34" y="34" width="${W - 68}" height="${H - 68}" fill="none" stroke="${borderHex}" stroke-width="${certStyle === 'minimal' ? 4 : 8}" rx="12"/>
  <rect x="52" y="52" width="${W - 104}" height="${H - 104}" fill="none" stroke="${accentHex}" stroke-opacity="0.45" stroke-width="2" rx="8"/>
  <text x="${W - 100}" y="128" text-anchor="start" font-family="Cairo, sans-serif" font-size="30" font-weight="800" fill="#0F172A">${escapeXml(resolvedUnionName)}</text>
  <text x="${W - 100}" y="166" text-anchor="start" font-family="IBM Plex Sans Arabic, sans-serif" font-size="22" font-weight="600" fill="#0369A1">${escapeXml(resolvedInstitution)} · ${escapeXml(resolvedUniversity)}</text>
  <text x="100" y="128" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700" fill="#0369A1">${escapeXml(issuedCertCode || `CERT-${resolvedUnionCode}-2026`)}</text>
  <text x="100" y="164" text-anchor="end" font-family="IBM Plex Sans Arabic, sans-serif" font-size="19" fill="#475569">${escapeXml(certDate)}</text>
  <line x1="90" y1="215" x2="${W - 90}" y2="215" stroke="#CBD5E1" stroke-width="2"/>
  <text x="${W / 2}" y="${H * 0.34}" text-anchor="middle" font-family="Cairo, sans-serif" font-size="56" font-weight="800" fill="#0F172A">شهادة شكر وتقدير</text>
  <rect x="${W / 2 - 90}" y="${H * 0.365}" width="180" height="5" rx="2.5" fill="${accentHex}"/>
  <text x="${W / 2}" y="${H * 0.44}" text-anchor="middle" font-family="IBM Plex Sans Arabic, sans-serif" font-size="26" fill="#475569">يتقدم ${escapeXml(resolvedUnionName)} بخالص الشكر والتقدير إلى:</text>
  <text x="${W / 2}" y="${H * 0.54}" text-anchor="middle" font-family="Cairo, sans-serif" font-size="${certRecipient.length > 32 ? 44 : 62}" font-weight="800" fill="#0F172A">${escapeXml(certRecipient)}</text>
  <text x="${W / 2}" y="${H * 0.63}" text-anchor="middle" font-family="IBM Plex Sans Arabic, sans-serif" font-size="26" fill="#1E293B">${escapeXml(certRole)} — ${escapeXml(certEvent)}</text>
  <text x="${W / 2}" y="${H * 0.70}" text-anchor="middle" font-family="IBM Plex Sans Arabic, sans-serif" font-size="22" font-weight="700" fill="#047857">${escapeXml(certCommitteeName ? `الجهة الموصية بالإصدار: ${certCommitteeName}` : '')}</text>
  <line x1="90" y1="${H - 200}" x2="${W - 90}" y2="${H - 200}" stroke="#E2E8F0" stroke-width="2"/>
  <text x="${W - 110}" y="${H - 145}" text-anchor="start" font-family="IBM Plex Sans Arabic, sans-serif" font-size="22" font-weight="700" fill="#0F172A">رئيس اتحاد الطلبة</text>
  <text x="${W - 110}" y="${H - 112}" text-anchor="start" font-family="IBM Plex Sans Arabic, sans-serif" font-size="19" fill="#475569">${escapeXml(certPresidentName.trim())}</text>
  <text x="110" y="${H - 145}" text-anchor="end" font-family="IBM Plex Sans Arabic, sans-serif" font-size="22" font-weight="700" fill="#0F172A">${escapeXml(certCommitteeHead)}</text>
  <text x="110" y="${H - 112}" text-anchor="end" font-family="IBM Plex Sans Arabic, sans-serif" font-size="19" fill="#475569">${escapeXml(certDate)}</text>
</svg>`;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const safeFileName = `certificate-${(issuedCertCode || certRecipient || 'ITSU')
      .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '-')
      .slice(0, 48)}.svg`;
    triggerDownloadBlob(safeFileName, blob);
    setFeedback('تم تصدير الشهادة كملف فيكتور (SVG) عالي الدقة بنجاح.');
  };

  const handleStudioPrintElement = async (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string,
    custom?: CustomPrintDimensions
  ) => {
    setErrorMsg(null);
    if (!el) {
      setErrorMsg('تعذر تجهيز العنصر للطباعة حالياً.');
      return;
    }
    const resolved = resolvePrintSettings(format, custom);
    const confirmed = await confirm({
      title: `${title} (${resolved.shortName})`,
      message: `${message} · المقاس: ${resolved.dimensionsLabel} · الهامش: ${resolved.marginMm} مم`,
      confirmLabel: `طباعة ${resolved.shortName}`,
    });
    if (!confirmed) return;
    triggerIsolatedPrint(el, format, custom);
  };

  const activeMeta = MEDIA_STUDIO_TAB_META[activeTab];
  const ActiveIcon = STUDIO_TAB_ICONS[activeTab];
  const currentCategory = {
    id: activeTab,
    label:
      activeTab === 'identity_kit' && !isPresident
        ? 'الهوية البصرية والبطاقات'
        : activeMeta.label,
    description: activeMeta.description,
    Icon: ActiveIcon,
  };

  const handleSelectCertificateOrientation = (orientation: 'landscape' | 'portrait') => {
    const targetFormat: PrintFormatId =
      orientation === 'landscape' ? 'a4-landscape' : 'a4-portrait';
    const spec = PRINT_FORMAT_SPECS[targetFormat];
    setCertPaper({
      format: targetFormat,
      custom: {
        widthMm: spec.widthMm,
        heightMm: spec.heightMm,
        marginMm: spec.defaultMarginMm,
        scalePercent: certPaper.custom.scalePercent ?? 100,
        orientation,
      },
    });
  };

  return (
    <div className="space-y-5">
      <header className="itsu-surface-card border rounded-xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-lg bg-[#F5F3FF] dark:bg-[#231942] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
              <ActiveIcon className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                استوديو الإعلام والهوية البصرية · {resolvedUniversity}
              </div>
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {currentCategory.label}
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                {currentCategory.description}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="وضع عرض استوديو الإعلام"
            className="inline-flex items-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1120] p-1 shrink-0 self-start sm:self-center"
          >
            <button
              type="button"
              onClick={() => setStudioGuideMode('quick')}
              aria-pressed={studioGuideMode === 'quick'}
              className={`min-h-[34px] px-3 rounded-md text-xs font-bold transition-colors ${
                studioGuideMode === 'quick'
                  ? 'bg-[#6D28D9] text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              وضع سريع
            </button>
            <button
              type="button"
              onClick={() => setStudioGuideMode('advanced')}
              aria-pressed={studioGuideMode === 'advanced'}
              className={`min-h-[34px] px-3 rounded-md text-xs font-bold transition-colors ${
                studioGuideMode === 'advanced'
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              وضع متقدم
            </button>
          </div>
        </div>

        {studioGuideMode === 'quick' && (
          <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] text-[#475569] dark:text-[#CBD5E1]">
            <div>
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">1. اختر الأداة:</strong>{' '}
              بدّل بين المعرض، الشهادات، والهوية من القائمة الجانبية للاستوديو.
            </div>
            <div>
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">2. أدخل البيانات:</strong>{' '}
              استخدم البيانات المعبأة تلقائياً عند القادمين من الفعاليات أو عدّلها مباشرة.
            </div>
            <div>
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">3. صدّر أو اطبع:</strong>{' '}
              احفظ بصيغة PNG/SVG أو اطبع بمقاسات A4 دقيقة بضغطة واحدة.
            </div>
          </div>
        )}
      </header>

      {isTempCertificateOnly && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-xs text-[#0369A1] dark:text-[#7DD3FC] leading-relaxed font-medium"
        >
          تم فتح قوالب الشهادات مؤقتاً لك لتنفيذ مهمة إصدار شهادات الشكر والتقدير، وتُلغى هذه الصلاحية تلقائياً عند اعتماد إتمام المهمة.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between"
        >
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-medium text-[#047857] dark:text-[#34D399] flex items-center justify-between"
        >
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Category Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 itsu-panel-tinted border rounded-xl px-4 py-3">
        <div className="flex items-center gap-2.5">
          <currentCategory.Icon className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          <div>
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{currentCategory.label}</div>
            <div className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">{currentCategory.description}</div>
          </div>
        </div>
      </div>

      {/* Category 1: Appreciation Certificates A4 */}
      {activeTab === 'certificates' && (
        <div className="space-y-4">
          <div className="itsu-card-news border rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] flex items-center justify-center shrink-0">
                <QrCode className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  رمز التحقق QR للشهادة التقديرية
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                  يُدرج الرمز في أعلى الشهادة للتحقق السريع أو ربطه ببوابة الاتحاد.
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-1 lg:max-w-xl">
              <input
                type="text"
                dir="ltr"
                value={certQrPayload}
                aria-label="بيانات رمز QR للشهادة"
                onChange={(e) => setCertQrPayload(e.target.value)}
                placeholder={`أدخل نص أو رابط التوثيق (${autoCertQrPayload})`}
                className="flex-1 min-w-[200px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs font-mono-tabular text-left"
              />
              <button
                type="button"
                onClick={() => setCertQrPayload(autoCertQrPayload)}
                className="px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] whitespace-nowrap"
              >
                صناعة من بيانات الشهادة
              </button>
              <button
                type="button"
                onClick={() => setCertQrPayload(OFFICIAL_PORTAL_URL)}
                className="px-3 py-1.5 rounded-lg border border-[#047857] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#047857] dark:text-[#34D399] text-xs font-semibold hover:bg-[#D1FAE5] dark:hover:bg-[#134E4A] whitespace-nowrap"
              >
                رابط موقع الاتحاد
              </button>
              {certQrPayload.trim() && (
                <button
                  type="button"
                  onClick={() => setCertQrPayload('')}
                  className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                >
                  تفريغ
                </button>
              )}
            </div>
          </div>

          {/* Mobile Edit / Preview Switcher + Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCertMode('single')}
                aria-pressed={certMode === 'single'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  certMode === 'single'
                    ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-transparent'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span>شهادة فردية</span>
              </button>
              <button
                type="button"
                onClick={() => setCertMode('batch')}
                aria-pressed={certMode === 'batch'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  certMode === 'batch'
                    ? 'bg-[#047857] text-white border-transparent'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إصدار وطباعة جماعية ({parseBatchCertificateRecipients(batchRecipientsText).length})</span>
              </button>
            </div>

            <div className="flex lg:hidden items-center gap-1.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setCertMobileView('edit')}
                aria-pressed={certMobileView === 'edit'}
                className={`flex-1 sm:flex-initial px-3 py-2 rounded-lg text-xs font-bold border ${
                  certMobileView === 'edit'
                    ? 'bg-[#0284C7] text-white border-[#0284C7]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                تحرير البيانات
              </button>
              <button
                type="button"
                onClick={() => setCertMobileView('preview')}
                aria-pressed={certMobileView === 'preview'}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border ${
                  certMobileView === 'preview'
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>معاينة الشهادة</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className={`${certMobileView === 'preview' ? 'hidden lg:block' : 'block'} lg:col-span-4 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
                {certMode === 'batch' ? 'إصدار شهادات جماعية (دفعة واحدة)' : 'بيانات الشهادة التقديرية'}
              </h2>

              {certMode === 'single' ? (
                <div>
                  <label htmlFor="media-cert-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                    اسم المكرم / المشارك
                  </label>
                  <input
                    id="media-cert-name"
                    type="text"
                    value={certRecipient}
                    onChange={(e) => setCertRecipient(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="media-cert-batch" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      قائمة المكرمين (اسم في كل سطر أو الاسم | الصفة)
                    </label>
                    <span className="text-[11px] font-mono-tabular font-bold text-[#047857] dark:text-[#34D399]">
                      {batchRecipients.length} شهادة
                    </span>
                  </div>
                  <textarea
                    id="media-cert-batch"
                    rows={5}
                    value={batchRecipientsText}
                    onChange={(e) => setBatchRecipientsText(e.target.value)}
                    placeholder={'أحمد محمد علي | متحدث رئيسي\nسارة خالد المنصوري | مسؤولة التنظيم'}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs leading-relaxed focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    تُنشأ صفحة مستقلة مقفلة الأبعاد لكل اسم تلقائياً للطباعة أو التصدير كملف PDF واحد.
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="media-cert-role" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  {certMode === 'batch' ? 'سبب التكريم الافتراضي (للمشاركين)' : 'سبب التكريم / الصفة'}
                </label>
                <input
                  id="media-cert-role"
                  type="text"
                  value={certRole}
                  onChange={(e) => setCertRole(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="media-cert-evt" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  الفعالية أو المشروع
                </label>
                <input
                  id="media-cert-evt"
                  type="text"
                  value={certEvent}
                  onChange={(e) => setCertEvent(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="media-cert-president" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  اسم رئيس اتحاد الطلبة
                </label>
                <input
                  id="media-cert-president"
                  type="text"
                  value={certPresidentName}
                  placeholder="اختياري — اتركه فارغاً للتوقيع بالصفة الرسمية"
                  onChange={(e) => setCertPresidentName(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="media-cert-head" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  التوقيع الثاني
                </label>
                <input
                  id="media-cert-head"
                  type="text"
                  value={certCommitteeHead}
                  onChange={(e) => setCertCommitteeHead(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="media-cert-committee" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  اللجنة / الجهة المصدرة
                </label>
                {committees.length > 0 ? (
                  <select
                    id="media-cert-committee"
                    value={certCommitteeName}
                    onChange={(e) => setCertCommitteeName(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    <option value="الأمانة التنفيذية للاتحاد">الأمانة التنفيذية للاتحاد</option>
                    {committees
                      .filter((c) => c.isActive !== false)
                      .map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    id="media-cert-committee"
                    type="text"
                    value={certCommitteeName}
                    onChange={(e) => setCertCommitteeName(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                )}
              </div>
              <div>
                <label htmlFor="media-cert-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  تاريخ الإصدار
                </label>
                <input
                  id="media-cert-date"
                  type="text"
                  value={certDate}
                  onChange={(e) => setCertDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              {/* Style Selector */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  نمط تصميم الشهادة
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'classic', label: 'كلاسيكي ملكي' },
                      { id: 'modern', label: 'عصري تقني' },
                      { id: 'minimal', label: 'بسيط رسمي' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCertStyle(st.id)}
                      aria-pressed={certStyle === st.id}
                      className={`px-2 py-2 rounded-lg border text-[11px] font-bold transition-colors ${
                        certStyle === st.id
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {certMode === 'single' && (
                <button
                  type="button"
                  disabled={issuingCert}
                  onClick={() => void handleIssueCertificateCloud()}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {issuingCert
                      ? 'جارٍ تسجيل وتوثيق الشهادة...'
                      : 'اعتماد وتوثيق الشهادة برقم تحقق QR'}
                  </span>
                </button>
              )}

              {issuedCertCode && certMode === 'single' && (
                <div className="rounded-lg border border-[#A7F3D0] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2 font-bold text-[#047857] dark:text-[#34D399]">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>الشهادة موثقة سحابياً</span>
                    </span>
                    <span className="font-mono-tabular">{issuedCertCode}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const url = buildCardVerificationQrUrl(issuedCertCode);
                      void navigator.clipboard?.writeText(url);
                      setFeedback(`تم نسخ رابط التحقق العلني للشهادة (${issuedCertCode}).`);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>نسخ رابط التحقق العلني</span>
                  </button>
                </div>
              )}

              <div className="rounded-lg border border-[#BAE6FD] dark:border-[#1E496D] bg-[#F0F9FF] dark:bg-[#0C263B] p-3 space-y-2">
                <div className="text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                  اتجاه الشهادة وملء الورقة (100% من الصفحة)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectCertificateOrientation('landscape')}
                    aria-pressed={certPaper.format === 'a4-landscape'}
                    className={`px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
                      certPaper.format === 'a4-landscape'
                        ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                        : 'bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#334155] hover:border-[#0284C7]'
                    }`}
                  >
                    أفقي (A4 عرضي)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectCertificateOrientation('portrait')}
                    aria-pressed={certPaper.format === 'a4-portrait'}
                    className={`px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
                      certPaper.format === 'a4-portrait'
                        ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                        : 'bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#334155] hover:border-[#0284C7]'
                    }`}
                  >
                    عمودي (A4 طولي)
                  </button>
                </div>
              </div>

              {certMode === 'single' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={exportingCertPng}
                    onClick={() => void handleDownloadCertificatePng()}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#047857] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#047857] dark:text-[#34D399] text-xs font-bold hover:bg-[#D1FAE5] disabled:opacity-50"
                  >
                    <FileImage className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{exportingCertPng ? 'جارٍ التصدير...' : 'تنزيل صورة PNG'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCertificateSvg}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-bold hover:border-[#0284C7]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>تنزيل ملف SVG</span>
                  </button>
                </div>
              )}

              <TemplatePrintToolbar
                value={certPaper}
                defaultFormat="a4-landscape"
                compact
                showOrientationQuickSwitch
                inkSaver={certInkSaver}
                onToggleInkSaver={setCertInkSaver}
                onOpenCalibration={() => setCertCalibrationOpen(true)}
                onOpenFullPreview={() => setCertPreviewOpen(true)}
                onChange={setCertPaper}
                printButtonLabel={
                  certMode === 'batch'
                    ? `طباعة الدفعة (${batchRecipients.length})`
                    : undefined
                }
                onPrint={() => void handlePrintCertificate()}
              />
            </div>

            <div className={`${certMobileView === 'edit' ? 'hidden lg:block' : 'block'} lg:col-span-8 space-y-3`}>
              {(() => {
                const resolvedCert = resolvePrintSettings(certPaper.format, certPaper.custom);
                const isPortraitCert = resolvedCert.orientation === 'portrait';
                const sheetsToRender =
                  certMode === 'batch'
                    ? batchRecipients.length > 0
                      ? batchRecipients.map((rec, idx) => ({
                          key: rec.id,
                          name: rec.recipientName,
                          role: rec.customRole || certRole,
                          code: `CERT-${resolvedUnionCode}-${String(idx + 1).padStart(3, '0')}`,
                          qr: `ITSU-CERT:${certDate}:${rec.recipientName}`,
                        }))
                      : [
                          {
                            key: 'empty-batch',
                            name: 'أضف أسماء المكرمين في القائمة',
                            role: certRole,
                            code: `CERT · ${resolvedUnionCode} · 2026`,
                            qr: autoCertQrPayload,
                          },
                        ]
                    : [
                        {
                          key: 'single-cert',
                          name: certRecipient,
                          role: certRole,
                          code: issuedCertCode || `CERT · ${resolvedUnionCode} · 2026`,
                          qr: certQrPayload || autoCertQrPayload,
                        },
                      ];

                const renderCertificateSheets = (attachRef: boolean) => (
                  <DocumentPagesStack stackRef={attachRef ? certificateRef : undefined}>
                    {sheetsToRender.map((item) => {
                      const nameLength = item.name.trim().length;
                      const recipientSizeClass =
                        nameLength > 34
                          ? 'text-2xl mt-1'
                          : nameLength > 24
                            ? 'text-3xl mt-1'
                            : 'text-4xl mt-1';
                      const outerFrameClass =
                        certStyle === 'classic'
                          ? 'border-4 border-double border-[#0F172A]'
                          : certStyle === 'modern'
                            ? 'border-4 border-[#0284C7]'
                            : 'border-2 border-[#334155]';
                      const innerFrameColor =
                        certStyle === 'classic'
                          ? 'border-[#B45309]/45'
                          : certStyle === 'modern'
                            ? 'border-[#0284C7]/25'
                            : 'border-[#CBD5E1]';
                      return (
                        <div
                          key={item.key}
                          data-testid="certificate-sheet"
                          data-orientation={resolvedCert.orientation}
                          className={`itsu-certificate-sheet itsu-keep-light relative overflow-hidden bg-white ${outerFrameClass} rounded-xl text-center flex flex-col justify-between gap-4 ${
                            certInkSaver ? 'itsu-ink-saver-preview' : ''
                          }`}
                          style={{
                            aspectRatio: `${resolvedCert.widthMm} / ${resolvedCert.heightMm}`,
                            padding: isPortraitCert ? '34px' : '28px',
                          }}
                        >
                          {certStyle === 'modern' && (
                            <div
                              className="pointer-events-none absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-[#0F172A] via-[#0284C7] to-[#047857]"
                              aria-hidden="true"
                            />
                          )}
                          {certStyle !== 'minimal' && (
                            <>
                              <div
                                className="pointer-events-none absolute top-0 left-0 w-36 h-36 itsu-dot-grid-sky opacity-65"
                                aria-hidden="true"
                              />
                              <div
                                className="pointer-events-none absolute bottom-0 right-0 w-36 h-36 itsu-dot-grid-dark opacity-45"
                                aria-hidden="true"
                              />
                            </>
                          )}
                          <div
                            className={`pointer-events-none absolute inset-3 rounded-lg border ${innerFrameColor}`}
                            aria-hidden="true"
                          />

                          <div
                            className={`relative z-10 border-b-2 ${
                              certStyle === 'classic' ? 'border-[#B45309]/45' : 'border-[#0284C7]/40'
                            } pb-4 flex ${
                              isPortraitCert
                                ? 'flex-col items-center gap-3'
                                : 'items-center justify-between gap-4'
                            }`}
                          >
                            <ItsuLogo
                              variant="horizontal"
                              theme="dark"
                              compact={isPortraitCert}
                              brandName={resolvedUnionName}
                              institutionSubtitle={resolvedInstitution}
                              brandCode={resolvedUnionCode}
                            />
                            <div
                              className={`flex items-center gap-3 ${
                                isPortraitCert ? 'w-full justify-between pt-1 border-t border-[#E2E8F0]' : ''
                              }`}
                            >
                              <div className="text-left text-xs font-mono-tabular text-[#0369A1]">
                                <div className="font-bold">{item.code}</div>
                                <div className="text-[11px] text-[#475569]">{certDate}</div>
                              </div>
                              <div className="itsu-cert-qr-wrap">
                                <QrCodeSvg value={item.qr} size={46} />
                              </div>
                            </div>
                          </div>

                          <div
                            className={`itsu-certificate-body relative z-10 my-auto flex flex-col items-center justify-center ${
                              isPortraitCert ? 'space-y-5 py-6 px-3' : 'space-y-3 py-3 px-4'
                            }`}
                          >
                            <div className="text-xs font-bold tracking-widest text-[#0369A1] uppercase">
                              {resolvedUniversity} · {resolvedInstitution}
                            </div>
                            <h3
                              className={`font-display font-extrabold text-[#0F172A] ${
                                isPortraitCert ? 'text-3xl' : 'text-2xl'
                              }`}
                            >
                              شهادة شكر وتقدير
                            </h3>
                            <div
                              className={`w-20 h-1 rounded-full ${
                                certStyle === 'classic' ? 'bg-[#B45309]' : 'bg-[#0284C7]'
                              }`}
                              aria-hidden="true"
                            />
                            <p className="text-sm text-[#475569]">
                              يتقدم <strong className="text-[#0F172A]">{resolvedUnionName}</strong> بخالص
                              الشكر والتقدير إلى:
                            </p>
                            <div
                              className={`font-display font-extrabold text-[#0F172A] border-b-2 border-[#0284C7]/35 pb-2 px-6 ${recipientSizeClass}`}
                            >
                              {item.name}
                            </div>
                            <p
                              className={`text-[#0F172A] mx-auto leading-relaxed ${
                                isPortraitCert ? 'text-base max-w-md pt-2' : 'text-base max-w-xl'
                              }`}
                            >
                              {item.role} ضمن فعاليات <strong>{certEvent}</strong>، متمنين له دوام التوفيق
                              والتميز الأكاديمي.
                            </p>
                            {certCommitteeName && (
                              <div className="text-xs font-semibold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3.5 py-1">
                                الجهة الموصية بالإصدار: {certCommitteeName}
                              </div>
                            )}
                          </div>

                          <div className="relative z-10 grid grid-cols-3 items-end gap-4 pt-4 border-t border-[#E2E8F0] text-xs">
                            <div className="text-right space-y-1">
                              <div className="font-bold text-[#0F172A]">رئيس اتحاد الطلبة</div>
                              {certPresidentName.trim() && (
                                <div className="text-[#475569]">{certPresidentName}</div>
                              )}
                              <div className="h-8 border-b border-dashed border-[#CBD5E1] w-36" />
                            </div>

                            <div className="text-center text-[10px] font-mono-tabular text-[#64748B] pb-1">
                              {resolvedUniversity}
                            </div>

                            <div className="text-left space-y-1">
                              <div className="font-bold text-[#0F172A]">{certCommitteeHead}</div>
                              <div className="text-[#475569]">{certDate}</div>
                              <div className="h-8 border-b border-dashed border-[#CBD5E1] w-36 mr-auto" />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </DocumentPagesStack>
                );

                return (
                  <>
                    <DocumentDimensionFrame
                      paperState={certPaper}
                      pageCount={sheetsToRender.length}
                      inkSaver={certInkSaver}
                      onOpenFullPreview={() => setCertPreviewOpen(true)}
                      onAutoReduceScale={() =>
                        setCertPaper((prev) => ({
                          ...prev,
                          custom: {
                            ...prev.custom,
                            scalePercent: Math.max(70, (prev.custom.scalePercent ?? 100) - 5),
                          },
                        }))
                      }
                    >
                      {renderCertificateSheets(true)}
                    </DocumentDimensionFrame>

                    <DocumentPreviewModal
                      isOpen={certPreviewOpen}
                      onClose={() => setCertPreviewOpen(false)}
                      title={
                        certMode === 'batch'
                          ? `شهادات شكر جماعية (${sheetsToRender.length})`
                          : `شهادة شكر وتقدير — ${certRecipient}`
                      }
                      paperState={certPaper}
                      pageCount={sheetsToRender.length}
                      inkSaver={certInkSaver}
                      onToggleInkSaver={setCertInkSaver}
                      onDownloadPng={
                        certMode === 'single' ? () => void handleDownloadCertificatePng() : undefined
                      }
                      pngButtonLabel="تنزيل PNG"
                      onPrint={() => void handlePrintCertificate()}
                    >
                      {renderCertificateSheets(false)}
                    </DocumentPreviewModal>
                  </>
                );
              })()}

              {certMobileView === 'preview' && (
                <div className="lg:hidden flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCertPreviewOpen(true)}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#047857] text-white text-xs font-bold"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>فتح المعاينة بملء الشاشة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePrintCertificate()}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] text-white text-xs font-bold"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    <span>طباعة / PDF</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <PrinterCalibrationModal
            isOpen={certCalibrationOpen}
            onClose={() => setCertCalibrationOpen(false)}
          />

          {hasPermanentStudioAccess && (
            <section className="itsu-surface-card border rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    سجل الشهادات الموثقة إلكترونياً ({recentCertificates.length})
                  </h3>
                  <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                    يمكن لأي طالب أو جهة التحقق من رمز الشهادة (ITSU-CERT-...) عبر دليل الطالب.
                  </p>
                </div>
                {loadingCerts && (
                  <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">جارٍ التحديث...</span>
                )}
              </div>

              {recentCertificates.length === 0 ? (
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] py-4 text-center">
                  لم تُوثّق شهادات سحابية بعد. اضغط «اعتماد وتوثيق الشهادة برقم تحقق QR» لتسجيل أول شهادة.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1]">
                        <th className="py-2 px-3">رقم الشهادة</th>
                        <th className="py-2 px-3">المكرم</th>
                        <th className="py-2 px-3">الفعالية / اللجنة</th>
                        <th className="py-2 px-3">الحالة</th>
                        <th className="py-2 px-3">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                      {recentCertificates.map((cert) => (
                        <tr key={cert.certCode}>
                          <td className="py-2 px-3 font-mono-tabular font-bold text-[#0369A1] dark:text-[#38BDF8]">
                            {cert.certCode}
                          </td>
                          <td className="py-2 px-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                            {cert.recipientName}
                          </td>
                          <td className="py-2 px-3 text-[#475569] dark:text-[#CBD5E1]">
                            {cert.eventTitle} · {cert.committeeName}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={
                                cert.status === 'active'
                                  ? 'text-[#047857] dark:text-[#34D399] font-semibold'
                                  : 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                              }
                            >
                              {cert.status === 'active' ? 'سارية' : 'ملغاة'}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const url = buildCardVerificationQrUrl(cert.certCode);
                                  void navigator.clipboard?.writeText(url);
                                  setFeedback(`تم نسخ رابط التحقق للشهادة ${cert.certCode}.`);
                                }}
                                className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] hover:border-[#0284C7]"
                              >
                                نسخ الرابط
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleCertStatus(cert)}
                                className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] hover:border-[#B91C1C]"
                              >
                                {cert.status === 'active' ? 'إلغاء' : 'تفعيل'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <Suspense fallback={<StudioTabFallback />}>
        {activeTab === 'gallery' && (
          <MediaGalleryAdminSection
            mediaPhotos={mediaPhotos}
            committees={committees}
            userUid={userUid}
            userName={userName}
            userRole={userRole}
            grantedPermissions={grantedPermissions}
            activeMediaTaskId={activeMediaTaskId}
            prefill={prefill}
            onClearPrefill={onClearPrefill}
            onRequireAuth={onRequireAuth}
            onOpenHomeCustomizer={
              visibleTabs.includes('appearance')
                ? () => onSelectTab?.('appearance')
                : undefined
            }
          />
        )}

        {activeTab === 'appearance' && visibleTabs.includes('appearance') && (
          <HomeCustomizerPanel
            unionSettings={unionSettings}
            mediaPhotos={mediaPhotos}
            userUid={userUid}
            onFeedback={(msg) => setFeedback(msg)}
          />
        )}

        {/* Category 2: Apparel & Field Uniforms */}
        {activeTab === 'apparel' && <ApparelShowcase />}

        {/* Category 3: Event Signage & Banners */}
        {activeTab === 'signage' && (
          <SignageStudioSection onPrintElement={handleStudioPrintElement} />
        )}

        {/* Category 4: Social Posts & Presentation Slides */}
        {activeTab === 'social_slides' && (
          <SocialAndSlidesStudio
            onPrintElement={handleStudioPrintElement}
            onFeedback={(msg) => setFeedback(msg)}
            newsPosts={newsPosts}
            events={events}
            initiatives={initiatives}
            metricsSnapshot={metricsSnapshot}
            unionName={unionName || resolvedUnionName}
            brandMeta={{
              unionName: resolvedUnionName,
              unionCode: resolvedUnionCode,
              institutionLabel: resolvedInstitution,
              universityLabel: resolvedUniversity,
              officialDomain: brandIdentity?.officialDomain?.trim() || 'itsu.fit.sebhau.edu.ly',
              officialEmail: brandIdentity?.officialEmail?.trim() || 'itsu@fit.sebhau.edu.ly',
            }}
          />
        )}

        {/* Category 5: Core Identity Assets (Logo, President-only Seal, CR80 Card, Envelope, Email Sig) */}
        {activeTab === 'identity_kit' && (
          <DigitalAndSignageStudio
            presidentName={presidentName}
            isPresident={isPresident}
            brandIdentity={brandIdentity}
            activeTermLabel={unionSettings.activeTermLabel}
            onFeedback={(msg) => setFeedback(msg)}
            onlyIdentityTools
          />
        )}
      </Suspense>

      {canAccessMediaStudio && (
        <MediaStudioExtras
          mediaPhotos={mediaPhotos}
          canManage={hasPermanentStudioAccess}
          userUid={userUid ?? ''}
        />
      )}
    </div>
  );
}
