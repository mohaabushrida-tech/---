import {
  Award,
  CheckCircle2,
  Copy,
  Lock,
  MonitorPlay,
  Palette,
  QrCode,
  ShieldCheck,
  Shirt,
  Signpost,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { SEED_UNION_SETTINGS } from '../data/seedData';
import { SectionLoadingSkeleton } from './SectionLoadingSkeleton';
import {
  fetchRecentCertificates,
  issueCertificateVerification,
  updateCertificateVerificationStatus,
} from '../services/itsuService';
import type {
  CertificateVerification,
  Committee,
  MediaPhoto,
  PermissionKey,
  UnionSettings,
  UserRole,
} from '../types/itsu';
import {
  buildCardVerificationQrUrl,
  OFFICIAL_PORTAL_URL,
} from '../utils/cardVerification';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { certificateIssueSchema, getFirstZodErrorMessage } from '../utils/schemas';
import {
  PRINT_FORMAT_SPECS,
  resolvePrintSettings,
  triggerIsolatedPrint,
  type CustomPrintDimensions,
  type PrintFormatId,
} from '../utils/printSystem';
import { hasPermission } from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { ItsuLogo, QrCodeSvg } from './ItsuBrand';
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

function StudioTabFallback() {
  return (
    <SectionLoadingSkeleton
      variant="panel"
      label="جارٍ تحميل أدوات الاستوديو..."
    />
  );
}

export type MediaStudioTab =
  | 'certificates'
  | 'apparel'
  | 'signage'
  | 'social_slides'
  | 'identity_kit';

interface MediaStudioSectionProps {
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  hasTemporaryCertificateGrant?: boolean;
  certificateGrantTaskId?: string | null;
  unionSettings?: UnionSettings;
  presidentName?: string;
  userName?: string | null;
  mediaPhotos?: MediaPhoto[];
  userUid?: string | null;
  committees?: Committee[];
  initialTab?: MediaStudioTab;
}

const MEDIA_STUDIO_CATEGORIES: {
  id: MediaStudioTab;
  label: string;
  description: string;
  Icon: typeof Award;
}[] = [
  {
    id: 'certificates',
    label: 'شهادات الشكر والتكريم',
    description: 'تصميم وطباعة شهادات التقدير المعتمدة بمقاس A4 أفقياً',
    Icon: Award,
  },
  {
    id: 'apparel',
    label: 'الملابس والأزياء الإعلامية',
    description: 'السترات والقمصان والقبعات وشارات الفريق الميداني للفعاليات',
    Icon: Shirt,
  },
  {
    id: 'signage',
    label: 'اللافتات والبنرات الميدانية',
    description: 'بنرات المسرح والقاعات والرول أب وبطاقات المنصة بمقاسات الطباعة',
    Icon: Signpost,
  },
  {
    id: 'social_slides',
    label: 'منشورات العرض والشرائح',
    description: 'قوالب منصات التواصل والستوري وشرائح العروض الرسمية',
    Icon: MonitorPlay,
  },
  {
    id: 'identity_kit',
    label: 'الشعار والختم والبطاقات',
    description: 'الشعارات، الختم الرسمي، بطاقات التعريف CR80، والمظاريف',
    Icon: Palette,
  },
];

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
  unionSettings = SEED_UNION_SETTINGS,
  presidentName = 'رئيس اتحاد الطلبة',
  userName = null,
  mediaPhotos = [],
  userUid = null,
  committees = [],
  initialTab = 'certificates',
}: MediaStudioSectionProps) {
  const confirm = useConfirm();
  const hasPermanentStudioAccess =
    hasPermission(userRole, grantedPermissions, 'templates') ||
    hasPermission(userRole, grantedPermissions, 'media_gallery');
  const isTempCertificateOnly = !hasPermanentStudioAccess && hasTemporaryCertificateGrant;
  const canAccessMediaStudio = hasPermanentStudioAccess || hasTemporaryCertificateGrant;
  const isPresident = userRole === 'super_admin';

  const resolvedCategories = MEDIA_STUDIO_CATEGORIES.map((category) => {
    if (category.id !== 'identity_kit') return category;
    return isPresident
      ? category
      : {
          ...category,
          label: 'الهوية البصرية والبطاقات',
          description: 'الشعارات، الأيقونة السداسية، بطاقات التعريف CR80 ذات الوجهين، والمظاريف',
        };
  });

  const brandIdentity = unionSettings.brandIdentity;
  const resolvedUnionName =
    brandIdentity?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const resolvedUnionCode = brandIdentity?.unionCode?.trim() || 'ITSU';
  const resolvedInstitution =
    brandIdentity?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const resolvedUniversity =
    brandIdentity?.universityLabel?.trim() || 'جامعة سبها';

  const [activeTab, setActiveTab] = useState<MediaStudioTab>(initialTab);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const certificateRef = useRef<HTMLDivElement>(null);
  const [certPaper, setCertPaper] = useState<PaperPresetState>(makeDefaultCertificatePaper);
  const [certQrPayload, setCertQrPayload] = useState('');
  const [certRecipient, setCertRecipient] = useState('طارق الغرياني');
  const [certRole, setCertRole] = useState(
    'تقديراً لجهوده المتميزة في دعم الأنشطة الطلابية والتقنية'
  );
  const [certEvent, setCertEvent] = useState('منظومة التحول الرقمي ITSU 2026');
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

  const handlePrintCertificate = async () => {
    setErrorMsg(null);
    if (!certificateRef.current) {
      setErrorMsg('تعذر تجهيز قالب الشهادة للطباعة حالياً.');
      return;
    }
    const resolved = resolvePrintSettings(certPaper.format, certPaper.custom);
    const confirmed = await confirm({
      title: `تأكيد طباعة شهادة الشكر (${resolved.shortName})`,
      message: `سيتم طباعة شهادة «${certRecipient}» على ${resolved.paperName} بمقاس ${resolved.dimensionsLabel} وهامش ${resolved.marginMm} مم.`,
      confirmLabel: `طباعة ${resolved.shortName}`,
    });
    if (!confirmed) return;
    triggerIsolatedPrint(certificateRef.current, certPaper.format, certPaper.custom);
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

  const currentCategory =
    resolvedCategories.find((cat) => cat.id === activeTab) ??
    resolvedCategories[0];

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
    <div className="space-y-6">
      <SectionVisualBanner
        section="media_studio"
        icon={Palette}
        subtitleOverride={`استوديو العلامات والشهادات والأزياء واللافتات · ${resolvedUniversity}`}
      />

      {isTempCertificateOnly && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-xs text-[#0369A1] dark:text-[#7DD3FC] leading-relaxed font-medium"
        >
          تم فتح استوديو الشهادات مؤقتاً لك لتنفيذ مهمة إصدار شهادات الشكر والتقدير، وتُلغى هذه الصلاحية تلقائياً عند اعتماد إتمام المهمة.
        </div>
      )}

      {/* 6 Clear Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {resolvedCategories.map((category) => {
          const Icon = category.Icon;
          const active = activeTab === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => {
                setActiveTab(category.id);
                setFeedback(null);
                setErrorMsg(null);
              }}
              aria-pressed={active}
              className={`text-right rounded-xl border p-3.5 transition-all flex flex-col gap-2 min-h-[92px] ${
                active
                  ? 'itsu-btn-soft-theme border-[#0284C7] dark:border-[#38BDF8] shadow-sm'
                  : 'itsu-surface-card itsu-card-hover'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    active
                      ? 'itsu-btn-theme-gradient text-white'
                      : 'bg-[#EEF6FD] dark:bg-[#102238] text-[#0369A1] dark:text-[#38BDF8]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                  {category.label}
                </span>
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {category.description}
              </p>
            </button>
          );
        })}
      </div>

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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
                بيانات الشهادة التقديرية
              </h2>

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
              <div>
                <label htmlFor="media-cert-role" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  سبب التكريم / الصفة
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

              {issuedCertCode && (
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

              <TemplatePrintToolbar
                value={certPaper}
                defaultFormat="a4-landscape"
                compact
                showOrientationQuickSwitch
                onChange={setCertPaper}
                onPrint={() => void handlePrintCertificate()}
              />
            </div>

            <div className="lg:col-span-8">
              <DocumentDimensionFrame paperState={certPaper} pageCount={1}>
                {(() => {
                  const resolvedCert = resolvePrintSettings(certPaper.format, certPaper.custom);
                  const isPortraitCert = resolvedCert.orientation === 'portrait';
                  return (
                    <div
                      ref={certificateRef}
                      data-testid="certificate-sheet"
                      data-orientation={resolvedCert.orientation}
                      className="itsu-certificate-sheet itsu-keep-light relative overflow-hidden bg-white border-4 border-double border-[#0F172A] rounded-xl text-center flex flex-col justify-between gap-4"
                      style={{
                        aspectRatio: `${resolvedCert.widthMm} / ${resolvedCert.heightMm}`,
                        padding: isPortraitCert ? 'clamp(22px, 4vw, 38px)' : 'clamp(18px, 3vw, 32px)',
                      }}
                    >
                      <div
                        className="pointer-events-none absolute top-0 left-0 w-36 h-36 itsu-dot-grid-sky opacity-70"
                        aria-hidden="true"
                      />
                      <div
                        className="pointer-events-none absolute bottom-0 right-0 w-36 h-36 itsu-dot-grid-dark opacity-50"
                        aria-hidden="true"
                      />
                      <div
                        className="pointer-events-none absolute inset-3 rounded-lg border border-[#0284C7]/20"
                        aria-hidden="true"
                      />

                      <div
                        className={`relative z-10 border-b-2 border-[#0284C7]/40 pb-4 flex ${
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
                          <div className="text-right sm:text-left text-xs font-mono-tabular text-[#0369A1]">
                            <div className="font-bold">
                              {issuedCertCode || `CERT · ${resolvedUnionCode} · 2026`}
                            </div>
                            <div className="text-[11px] text-[#475569]">{certDate}</div>
                          </div>
                          <QrCodeSvg value={certQrPayload || autoCertQrPayload} size={46} />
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
                            isPortraitCert ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                          }`}
                        >
                          شهادة شكر وتقدير
                        </h3>
                        <div className="w-20 h-1 rounded-full bg-[#0284C7]" aria-hidden="true" />
                        <p className="text-sm text-[#475569]">
                          يتقدم <strong className="text-[#0F172A]">{resolvedUnionName}</strong> بخالص
                          الشكر والتقدير إلى:
                        </p>
                        <div
                          className={`font-display font-extrabold text-[#0F172A] border-b-2 border-[#0284C7]/35 pb-2 px-6 ${
                            isPortraitCert ? 'text-3xl sm:text-4xl mt-1' : 'text-3xl sm:text-4xl'
                          }`}
                        >
                          {certRecipient}
                        </div>
                        <p
                          className={`text-[#0F172A] mx-auto leading-relaxed ${
                            isPortraitCert ? 'text-base max-w-md pt-2' : 'text-sm sm:text-base max-w-xl'
                          }`}
                        >
                          {certRole} ضمن فعاليات <strong>{certEvent}</strong>، متمنين له دوام التوفيق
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
                          <div className="h-8 border-b border-dashed border-[#CBD5E1] w-32 sm:w-36" />
                        </div>

                        <div className="text-center text-[10px] font-mono-tabular text-[#64748B] pb-1">
                          {resolvedUniversity}
                        </div>

                        <div className="text-left space-y-1">
                          <div className="font-bold text-[#0F172A]">{certCommitteeHead}</div>
                          <div className="text-[#475569]">{certDate}</div>
                          <div className="h-8 border-b border-dashed border-[#CBD5E1] w-32 sm:w-36 mr-auto" />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </DocumentDimensionFrame>
            </div>
          </div>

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
          />
        )}

        {/* Category 5: Core Identity Assets (Logo, President-only Seal, CR80 Card, Envelope, Email Sig) */}
        {activeTab === 'identity_kit' && (
          <DigitalAndSignageStudio
            presidentName={presidentName}
            isPresident={isPresident}
            onFeedback={(msg) => setFeedback(msg)}
            onlyIdentityTools
          />
        )}
      </Suspense>
    </div>
  );
}
