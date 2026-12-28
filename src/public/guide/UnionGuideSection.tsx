/**
 * بوابة الطلبة العامة · دليل الاتحاد والتحقق
 * أبرز الصادرات: UnionGuideSection
 */
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  FileCheck2,
  HelpCircle,
  IdCard,
  Layers,
  Network,
  Printer,
  QrCode,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  IT_COLLEGE_FOUR_DEPARTMENTS,
  IT_STUDENT_FAQ,
  IT_UNION_STUDENT_SERVICES,
} from '../../data/itCollegeGuide';
import { verifyCertificateCode, verifyMembershipCard } from '../../core/services/itsuService';
import type {
  BrandIdentityConfig,
  Committee,
  CouncilProfile,
  CouncilTask,
  Initiative,
  MemberDirectoryEntry,
  NavSection,
  RoleAssignment,
} from '../../types/itsu';
import {
  buildPortalSectionUrl,
  extractCardCodeFromQrPayload,
  isCertificateVerificationCode,
  type GuideSectionTab,
} from '../../utils/media/cardVerification';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  buildUnifiedVerificationVerdict,
  detectVerificationInputKind,
  looksLikeVerificationCode,
  searchUnionGuide,
  type GuideSearchResult,
  type UnifiedVerificationVerdict,
} from '../../utils/portal/guideSearch';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';
import {
  createNativeQrDetector,
  decodeQrFromImageFile,
  decodeQrFromVideoFrame,
  openEnvironmentCameraStream,
} from '../../utils/activities/qrDecoder';
import {
  UNION_BYLAWS_ITEMS,
  VOLUNTEER_PROGRESSION_STEPS,
} from '../../utils/rbac/rbac';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
import { QrVerificationIllustration } from '../../core/ui/ExplanatoryVisuals';
import { UnifiedVerificationCard } from './UnifiedVerificationCard';
import { ItsuLogo } from '../../core/ui/ItsuBrand';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';

interface UnionGuideSectionProps {
  committees: Committee[];
  councilProfiles: CouncilProfile[];
  tasks?: CouncilTask[];
  allRoles?: RoleAssignment[];
  memberDirectory?: MemberDirectoryEntry[];
  brandIdentity?: BrandIdentityConfig;
  departments: string[];
  initiatives: Initiative[];
  initialTab?: GuideSectionTab;
  initialVerifyCode?: string;
  onNavigate: (section: NavSection) => void;
}

type ActiveGuideTab = 'services' | 'departments' | 'faq_charter' | 'verifier';

function resolveInitialGuideTab(
  tab?: GuideSectionTab,
  verifyCode?: string
): ActiveGuideTab {
  if (verifyCode?.trim()) return 'verifier';
  if (tab === 'bylaws' || tab === 'faq_charter') return 'faq_charter';
  if (tab === 'departments') return 'departments';
  if (tab === 'verifier') return 'verifier';
  return 'services';
}

const DEPARTMENT_ICONS = {
  general: Layers,
  networks: Network,
  ai: Cpu,
  is: Database,
} as const;

const DEPARTMENT_ACCENTS = {
  general: 'border-t-4 border-t-[#0284C7] dark:border-t-[#38BDF8]',
  networks: 'border-t-4 border-t-[#047857] dark:border-t-[#34D399]',
  ai: 'border-t-4 border-t-[#0369A1] dark:border-t-[#38BDF8]',
  is: 'border-t-4 border-t-[#0F172A] dark:border-t-[#94A3B8]',
} as const;

const SERVICE_CTA_CLASSES: Record<string, string> = {
  initiatives: 'itsu-btn-theme-gradient',
  events: 'itsu-btn-growth-gradient',
  membership: 'itsu-btn-sovereign-gradient',
  support: 'itsu-emerald-btn',
};

export function UnionGuideSection({
  committees,
  councilProfiles: _councilProfiles,
  tasks: _tasks = [],
  allRoles: _allRoles = [],
  memberDirectory: _memberDirectory = [],
  brandIdentity,
  departments,
  initiatives: _initiatives,
  initialTab,
  initialVerifyCode,
  onNavigate,
}: UnionGuideSectionProps) {
  const bylawsPrintRef = useRef<HTMLDivElement>(null);
  const lastAutoVerifiedCodeRef = useRef<string>('');
  const [activeTab, setActiveTab] = useState<ActiveGuideTab>(() =>
    resolveInitialGuideTab(initialTab, initialVerifyCode)
  );

  // Unified instant Arabic guide search
  const [guideSearchQuery, setGuideSearchQuery] = useState('');

  // Single Membership Card / Certificate QR Verification State (Strict privacy: single record only)
  const [cardInput, setCardInput] = useState(initialVerifyCode ?? '');
  const [cardLoading, setCardLoading] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<UnifiedVerificationVerdict | null>(null);
  const [checkedAtLabel, setCheckedAtLabel] = useState('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerInfo, setScannerInfo] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCameraScanner = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(resolveInitialGuideTab(initialTab, initialVerifyCode));
    }
  }, [initialTab, initialVerifyCode]);

  const activeCommittees = useMemo(
    () => committees.filter((c) => c.isActive !== false).slice().sort((a, b) => a.order - b.order),
    [committees]
  );

  const customAdditionalDepartments = useMemo(() => {
    const officialNames = new Set(IT_COLLEGE_FOUR_DEPARTMENTS.map((d) => d.name.trim()));
    return departments.filter((dept) => dept.trim() && !officialNames.has(dept.trim()));
  }, [departments]);

  const guideSearchResults = useMemo(
    () =>
      searchUnionGuide({
        query: guideSearchQuery,
        services: IT_UNION_STUDENT_SERVICES,
        departments: IT_COLLEGE_FOUR_DEPARTMENTS,
        faqs: IT_STUDENT_FAQ,
        roadmapSteps: VOLUNTEER_PROGRESSION_STEPS,
        committees: activeCommittees,
        bylaws: UNION_BYLAWS_ITEMS,
      }),
    [guideSearchQuery, activeCommittees]
  );

  const searchLooksLikeCode = useMemo(
    () => looksLikeVerificationCode(guideSearchQuery),
    [guideSearchQuery]
  );

  const detectedInput = useMemo(
    () => detectVerificationInputKind(cardInput),
    [cardInput]
  );

  const handleOpenSearchResult = (res: GuideSearchResult) => {
    stopCameraScanner();
    setActiveTab(res.targetTab);
    if (typeof window !== 'undefined') {
      const nextUrl = buildPortalSectionUrl(window.location.href, 'guide', res.targetTab);
      window.history.replaceState({ section: 'guide', guideTab: res.targetTab }, '', nextUrl);
    }
    setGuideSearchQuery('');
    if (res.anchorId) {
      window.setTimeout(() => {
        document.getElementById(res.anchorId!)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const runSingleVerifyCode = async (rawCode: string) => {
    setCardError(null);
    setVerdict(null);
    const extracted = extractCardCodeFromQrPayload(rawCode);
    if (extracted.length < 4) {
      setCardError(
        'يرجى إدخال رمز البطاقة أو الشهادة أو مسح رمز QR (مثال: ITSU-2026-0001 أو ITSU-CERT-2026-XXXX).'
      );
      return;
    }
    setCardLoading(true);
    try {
      const stamp = new Date().toLocaleString('ar-LY', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      if (isCertificateVerificationCode(extracted)) {
        const cert = await verifyCertificateCode(extracted);
        setVerdict(
          buildUnifiedVerificationVerdict({
            docKind: 'certificate',
            queriedCode: extracted,
            cert,
          })
        );
      } else {
        const card = await verifyMembershipCard(extracted);
        setVerdict(
          buildUnifiedVerificationVerdict({
            docKind: 'card',
            queriedCode: extracted,
            card,
          })
        );
      }
      setCheckedAtLabel(stamp);
    } catch (err) {
      setCardError(formatFirestoreUiError(err, 'تعذر التحقق من الرمز المدخل.'));
    } finally {
      setCardLoading(false);
    }
  };

  const handleVerifyCard = async (e: FormEvent) => {
    e.preventDefault();
    await runSingleVerifyCode(cardInput);
  };

  useEffect(() => {
    const code = initialVerifyCode?.trim();
    if (!code) return;
    if (lastAutoVerifiedCodeRef.current === code) return;
    lastAutoVerifiedCodeRef.current = code;
    setActiveTab('verifier');
    setCardInput(code);
    void runSingleVerifyCode(code);
  }, [initialVerifyCode]);

  const startCameraScanner = async () => {
    setScannerInfo(null);
    setCardError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerInfo(
        'المتصفح لا يدعم الوصول للكاميرا هنا؛ يمكنك رفع صورة لرمز QR أو إدخال الكود مباشرة.'
      );
      return;
    }

    try {
      const stream = await openEnvironmentCameraStream();
      streamRef.current = stream;
      setScannerOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      const detector = createNativeQrDetector();
      const scanFrame = async () => {
        if (!videoRef.current || !streamRef.current) return;
        const video = videoRef.current;
        if (video.readyState >= 2) {
          try {
            if (!qrCanvasRef.current) {
              qrCanvasRef.current = document.createElement('canvas');
            }
            const raw = await decodeQrFromVideoFrame(video, qrCanvasRef.current, detector);
            if (raw) {
              const extracted = extractCardCodeFromQrPayload(raw);
              setCardInput(extracted || raw);
              stopCameraScanner();
              await runSingleVerifyCode(raw);
              return;
            }
          } catch {
            // Continue next frame
          }
        }
        if (streamRef.current) {
          rafRef.current = requestAnimationFrame(() => {
            void scanFrame();
          });
        }
      };
      rafRef.current = requestAnimationFrame(() => {
        void scanFrame();
      });
    } catch {
      setScannerInfo('تعذر تشغيل الكاميرا (تحقق من الأذونات). يمكنك استخدام رفع صورة QR.');
      stopCameraScanner();
    }
  };

  const handleScanQrImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScannerInfo(null);
    setCardError(null);
    try {
      if (!qrCanvasRef.current) {
        qrCanvasRef.current = document.createElement('canvas');
      }
      const raw = await decodeQrFromImageFile(file, qrCanvasRef.current);
      if (!raw) {
        setScannerInfo('لم يتم العثور على رمز QR واضح داخل الصورة المرفوعة.');
        return;
      }
      const extracted = extractCardCodeFromQrPayload(raw);
      setCardInput(extracted || raw);
      await runSingleVerifyCode(raw);
    } catch {
      setScannerInfo('تعذر قراءة الصورة المحددة كرمز QR.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Domain Blended Section Visual Banner */}
      <SectionVisualBanner
        section="guide"
        icon={Compass}
        blendMode="sky_emerald"
        rightSlot={
          <button
            type="button"
            onClick={() => onNavigate('membership')}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg itsu-btn-theme-gradient text-xs font-bold transition-all whitespace-nowrap"
          >
            <IdCard className="w-4 h-4" aria-hidden="true" />
            <span>التقديم للعضوية التطوعية</span>
          </button>
        }
      />

      {/* IT Student Guide Underline Sub-Navigation */}
      <div
        role="tablist"
        aria-label="أقسام دليل الطالب بتقنية المعلومات"
        className="itsu-panel-tinted border rounded-xl px-4 flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1"
      >
        {(
          [
            { id: 'services', label: 'خدمات الاتحاد للطالب', Icon: Sparkles },
            { id: 'departments', label: 'الأقسام الأربعة بالكلية (4)', Icon: BookOpen },
            {
              id: 'faq_charter',
              label: `الأسئلة الشائعة واللجان (${activeCommittees.length})`,
              Icon: Building2,
            },
            { id: 'verifier', label: 'التحقق من البطاقات والشهادات', Icon: QrCode },
          ] as const
        ).map((tab) => {
          const TabIcon = tab.Icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (tab.id !== 'verifier') stopCameraScanner();
                setActiveTab(tab.id);
                if (typeof window !== 'undefined') {
                  const nextUrl = buildPortalSectionUrl(window.location.href, 'guide', tab.id);
                  window.history.replaceState({ section: 'guide', guideTab: tab.id }, '', nextUrl);
                }
              }}
              className={`min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 py-2.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? 'border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
                  : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <TabIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Unified Instant Arabic Search Across Guide, Regulations, Departments, Committees & FAQ */}
      {activeTab !== 'verifier' && (
      <section aria-label="بحث موحّد في دليل الاتحاد واللوائح" className="space-y-3 print:hidden">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={guideSearchQuery}
            onChange={(e) => setGuideSearchQuery(e.target.value)}
            placeholder="ابحث في الخدمات، الأقسام، اللجان، اللوائح، الأسئلة الشائعة، أو ألصق رمز بطاقة/شهادة..."
            aria-label="بحث فوري داخل دليل الاتحاد واللوائح والأسئلة الشائعة"
            className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] pr-10 pl-10 text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
          />
          {guideSearchQuery && (
            <button
              type="button"
              onClick={() => setGuideSearchQuery('')}
              aria-label="مسح البحث"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-white absolute left-2 top-1/2 -translate-y-1/2"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {guideSearchQuery.trim() !== '' && (
          <div className="rounded-xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] p-4 space-y-3 shadow-sm">
            {searchLooksLikeCode && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
                <div className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                  تم رصد رمز تحقق محتمل:{' '}
                  <strong dir="ltr" className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                    {extractCardCodeFromQrPayload(guideSearchQuery)}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const code = guideSearchQuery.trim();
                    setGuideSearchQuery('');
                    setActiveTab('verifier');
                    setCardInput(code);
                    void runSingleVerifyCode(code);
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46]"
                >
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>فحص الصلاحية مباشرة</span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
              <span>
                نتائج البحث داخل الدليل واللوائح:{' '}
                <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
                  {guideSearchResults.length}
                </strong>
              </span>
            </div>

            {guideSearchResults.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                لا توجد نتائج مطابقة داخل الدليل واللوائح. جرّب كلمة أقصر أو استخدم قسم التحقق من البطاقات والشهادات.
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {guideSearchResults.slice(0, 12).map((res) => (
                  <li key={res.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                        <span className="font-bold text-[#0369A1] dark:text-[#38BDF8]">
                          {res.kindLabel}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {res.title}
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] line-clamp-1">
                        {res.snippet}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenSearchResult(res)}
                      className="min-h-[36px] shrink-0 inline-flex items-center gap-1 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7]"
                    >
                      <span>عرض في الدليل</span>
                      <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
      )}

      {/* TAB 1: Services Dedicated to IT Students */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="itsu-card-news border rounded-xl p-6 space-y-2">
            <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              دليلك العملي داخل كلية تقنية المعلومات · جامعة سبها
            </div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              الخدمات والبوابات المباشرة المتاحة لكل طالب
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-3xl">
              صُمم الاتحاد ليكون شريكك الفعلي طوال رحلتك الدراسية؛ من التدريب العملي والمشاركة في المبادرات برقم القيد الجامعي، وصولاً للتمثيل الطلابي والدعم السري.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {IT_UNION_STUDENT_SERVICES.map((service) => {
              const btnClass =
                SERVICE_CTA_CLASSES[service.targetSection] ?? 'itsu-btn-theme-gradient';
              return (
                <article
                  key={service.id}
                  className="itsu-surface-card border itsu-card-hover rounded-xl p-6 flex flex-col justify-between gap-4 transition-all"
                >
                  <div className="space-y-2">
                    <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {service.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                      {service.summary}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#F1F5F9] dark:border-[#203959] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(service.targetSection)}
                      className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${btnClass}`}
                    >
                      <span>{service.actionLabel}</span>
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Quick Jump Strip to Departments & FAQ */}
          <div className="itsu-panel-tinted border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                هل تبحث عن توصيف الأقسام العلمية الأربعة أو آلية الانضمام للجان؟
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                تعرّف على الفروق بين الاتجاه العام، الشبكات، الذكاء الاصطناعي، ونظم المعلومات، وكيف يدعم الاتحاد مسارك.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('departments')}
                className="min-h-[44px] px-4 py-2 rounded-lg itsu-btn-theme-gradient text-xs font-semibold"
              >
                تصفح الأقسام الأربعة
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('faq_charter')}
                className="min-h-[44px] px-4 py-2 rounded-lg itsu-btn-soft-theme text-xs font-semibold"
              >
                الأسئلة الشائعة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Official 4 College Departments */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="itsu-card-growth border rounded-xl p-6 space-y-1.5">
            <div className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">
              دليل التخصصات الأكاديمية المعتمدة بالكلية
            </div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              الأقسام والمسارات العلمية الأربعة بكلية تقنية المعلومات
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-3xl">
              تشمل الكلية أربعة مسارات وأقسام معتمدة رسمياً في خطط الدراسة واستمارات الاتحاد (الاتجاه العام، الشبكات، الذكاء الاصطناعي، نظم المعلومات).
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {IT_COLLEGE_FOUR_DEPARTMENTS.map((dept, index) => {
              const DeptIcon = DEPARTMENT_ICONS[dept.id];
              const accentClass = DEPARTMENT_ACCENTS[dept.id];
              return (
                <article
                  key={dept.id}
                  className={`itsu-surface-card border ${accentClass} rounded-xl p-6 space-y-4`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] flex items-center justify-center shrink-0">
                        <DeptIcon className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="font-mono-tabular text-[11px] font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                          القسم 0{index + 1} · {dept.englishName}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {dept.name}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {dept.summary}
                  </p>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">محاور التركيز الدراسي:</div>
                    <ul className="space-y-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                      {dept.coreFocus.map((focus) => (
                        <li key={focus} className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{focus}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">المسارات المهنية المتوقعة:</div>
                    <div className="flex flex-wrap gap-2">
                      {dept.careerTracks.map((track) => (
                        <span
                          key={track}
                          className="px-2.5 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[11px] font-semibold text-[#0F172A] dark:text-[#E2E8F0]"
                        >
                          {track}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs text-[#047857] dark:text-[#6EE7B7] leading-relaxed">
                    <strong className="font-bold">دعم الاتحاد لهذا المسار: </strong>
                    {dept.unionSupport}
                  </div>
                </article>
              );
            })}
          </div>

          {customAdditionalDepartments.length > 0 && (
            <section className="bg-[#F8FAFC] dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#243247] rounded-xl p-5 space-y-2.5">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                مسارات إضافية معتمدة في إعدادات الاستمارات الحالية
              </div>
              <div className="flex flex-wrap gap-2">
                {customAdditionalDepartments.map((dept) => (
                  <span
                    key={dept}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]"
                  >
                    {dept}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 3: Student FAQ, Volunteer Path, Public Committees (Privacy-Hardened) & Charter */}
      {activeTab === 'faq_charter' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 itsu-panel-tinted border rounded-xl px-5 py-3.5 print:hidden">
            <nav aria-label="فهرس دليل الطالب واللجان" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              <a href="#guide-faq" className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors">
                الأسئلة الشائعة
              </a>
              <span className="text-[#CBD5E1] dark:text-[#475569]" aria-hidden="true">·</span>
              <a href="#guide-roadmap" className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors">
                مسار التطوع
              </a>
              <span className="text-[#CBD5E1] dark:text-[#475569]" aria-hidden="true">·</span>
              <a href="#guide-committees" className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors">
                اللجان التطوعية ({activeCommittees.length})
              </a>
              <span className="text-[#CBD5E1] dark:text-[#475569]" aria-hidden="true">·</span>
              <a href="#guide-bylaws" className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors">
                ميثاق وضوابط الطالب
              </a>
            </nav>
            <button
              type="button"
              onClick={() => {
                if (bylawsPrintRef.current) {
                  triggerIsolatedPrint(bylawsPrintRef.current, 'a4-portrait');
                }
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg itsu-btn-sovereign-gradient text-xs font-semibold transition-all shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة الدليل واللائحة (A4)</span>
            </button>
          </div>

          <div ref={bylawsPrintRef} className="space-y-8 rounded-xl sm:p-2">
            {/* Print-Only Header */}
            <div className="hidden print:flex items-center justify-between border-b border-[#CBD5E1] pb-4 mb-4">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brandIdentity?.unionName || 'اتحاد طلبة كلية تقنية المعلومات'}
                institutionSubtitle={brandIdentity?.institutionLabel || 'كلية تقنية المعلومات — جامعة سبها'}
                brandCode={brandIdentity?.unionCode || 'ITSU'}
              />
              <div className="text-left text-xs text-[#475569]">
                <div className="font-bold text-[#0F172A]">دليل الطالب وميثاق المشاركة الطلابية</div>
                <div className="font-mono-tabular">{new Date().toISOString().slice(0, 10)}</div>
              </div>
            </div>

            {/* Student FAQ */}
            <section id="guide-faq" className="space-y-4 scroll-mt-20">
              <div>
                <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">إجابات سريعة</div>
                <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  الأسئلة الشائعة لطلبة تقنية المعلومات
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {IT_STUDENT_FAQ.map((item, idx) => (
                  <article
                    key={item.question}
                    className="itsu-card-news border rounded-xl p-5 space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
                      <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {idx + 1}. {item.question}
                      </h3>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{item.answer}</p>
                  </article>
                ))}
              </div>
            </section>

            {/* 4-Step Volunteer Progression Roadmap */}
            <section id="guide-roadmap" className="space-y-4 scroll-mt-20">
              <div>
                <div className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">خارطة الانتساب والتطوع</div>
                <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  مسار الانضمام والتدرج التطوعي داخل اللجان
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {VOLUNTEER_PROGRESSION_STEPS.map((item) => (
                  <article
                    key={item.step}
                    className="itsu-card-growth border rounded-xl p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular font-bold text-[#0369A1] dark:text-[#38BDF8]">
                        <Compass className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                        <span>المرحلة {item.step}</span>
                      </span>
                      <Award className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{item.description}</p>
                  </article>
                ))}
              </div>
            </section>

            {/* Active Public Committees: strictly ZERO plannedGoal and ZERO headName */}
            <section id="guide-committees" className="space-y-4 scroll-mt-20">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  اللجان التطوعية المتاحة للانضمام
                </h2>
                <span className="font-mono-tabular text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  {activeCommittees.length} لجان
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeCommittees.map((comm) => (
                  <article
                    key={comm.id}
                    className="itsu-surface-card border rounded-xl p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                      <span className="font-mono-tabular font-semibold text-[#475569] dark:text-[#94A3B8]">
                        {comm.englishName}
                      </span>
                      <span className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">متاحة للتطوع</span>
                    </div>
                    <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      <CommitteeMarker committeeId={comm.id} committeeName={comm.name} />
                    </div>
                    <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{comm.description}</p>
                  </article>
                ))}
              </div>
            </section>

            {/* Student Rights & Union Charter */}
            <section id="guide-bylaws" className="space-y-4 scroll-mt-20">
              <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                اللائحة العامة وضوابط الانتساب والمشاركة
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {UNION_BYLAWS_ITEMS.map((item, idx) => (
                  <article
                    key={item.title}
                    className="itsu-card-sovereign border rounded-xl p-6 space-y-2.5"
                  >
                    <div className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-bold text-[#0369A1] dark:text-[#38BDF8]">
                      <FileCheck2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                      <span>البند 0{idx + 1}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                      {item.details}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: Public Single-Card QR / Code Verifier ONLY */}
      {activeTab === 'verifier' && (
        <div className="space-y-6 max-w-3xl mx-auto">
          <section className="itsu-card-news border rounded-xl p-6 sm:p-8 space-y-5">
            <div className="space-y-2 border-b border-[#C8DFEF] dark:border-[#1E3A5F] pb-4">
              <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                التحقق العلني الفردي الآمن
              </div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                فحص صلاحية بطاقة عضوية أو شهادة رسمية عبر الكود أو QR
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                أدخل رقم بطاقة العضوية (ITSU-...) أو الرقم التسلسلي للشهادة (ITSU-CERT-...) أو امسح رمز QR للتحقق الفوري من السجل المعتمد بالاتحاد.
              </p>
            </div>

            <form onSubmit={handleVerifyCard} className="space-y-3" noValidate>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="verify-card-code" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  رقم البطاقة / الشهادة أو محتوى رمز QR
                </label>
                {detectedInput.hintLabel && (
                  <span className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                    {detectedInput.hintLabel}
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="verify-card-code"
                  type="text"
                  dir="ltr"
                  value={cardInput}
                  onChange={(e) => setCardInput(e.target.value)}
                  placeholder="ITSU-2026-0001 أو ITSU-CERT-2026-XXXXX"
                  className="flex-1 rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
                <button
                  type="submit"
                  disabled={cardLoading}
                  className="min-h-[44px] px-5 py-2 rounded-lg itsu-btn-theme-gradient text-[13px] font-semibold disabled:opacity-50 whitespace-nowrap"
                >
                  {cardLoading ? 'جارٍ الفحص...' : 'تحقق الآن'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                {!scannerOpen ? (
                  <button
                    type="button"
                    onClick={() => void startCameraScanner()}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg itsu-btn-soft-theme text-xs font-semibold"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>مسح بالكاميرا</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCameraScanner}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#B91C1C] text-white font-semibold"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إيقاف الكاميرا</span>
                  </button>
                )}

                <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg itsu-btn-soft-theme text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                  <span>قراءة من صورة QR</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleScanQrImageFile(e)}
                    className="sr-only"
                  />
                </label>
              </div>
            </form>

            {scannerOpen && (
              <div className="rounded-xl overflow-hidden border border-[#0284C7] bg-[#0F172A] p-2 space-y-1.5">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full max-h-56 rounded-lg object-cover"
                />
                <div className="text-[11px] text-[#CBD5E1] text-center">
                  وجّه رمز QR المطبوع على البطاقة نحو العدسة ليتم التقاطه تلقائياً.
                </div>
              </div>
            )}

            {scannerInfo && (
              <div className="p-3 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-xs text-[#0369A1] dark:text-[#7DD3FC]">
                {scannerInfo}
              </div>
            )}

            {cardError && (
              <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {cardError}
              </div>
            )}

            {verdict && (
              <UnifiedVerificationCard
                verdict={verdict}
                checkedAtLabel={checkedAtLabel}
              />
            )}
          </section>

          <QrVerificationIllustration />
        </div>
      )}
    </div>
  );
}
