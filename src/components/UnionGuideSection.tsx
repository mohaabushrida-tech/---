import {
  Award,
  BookOpen,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  Download,
  FileCheck2,
  IdCard,
  ListChecks,
  Printer,
  QrCode,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  verifyInitiativePassDirect,
  verifyMembershipCard,
  verifyMembershipCardsBatch,
} from '../services/itsuService';
import type {
  BrandIdentityConfig,
  CardVerification,
  Committee,
  CouncilProfile,
  CouncilTask,
  Initiative,
  InitiativePass,
  MemberDirectoryEntry,
  NavSection,
  RoleAssignment,
} from '../types/itsu';
import {
  OFFICIAL_PORTAL_URL,
  extractCardCodeFromQrPayload,
  formatBatchResultsCsv,
  parseBulkCardCodes,
  summarizeBatchResults,
  type BulkCardVerificationItem,
} from '../utils/cardVerification';
import { triggerIsolatedPrint } from '../utils/printSystem';
import {
  normalizeStudentId,
  UNION_BYLAWS_ITEMS,
  VOLUNTEER_PROGRESSION_STEPS,
} from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { QrVerificationIllustration } from './ExplanatoryVisuals';
import { ItsuLogo } from './ItsuBrand';

interface UnionGuideSectionProps {
  committees: Committee[];
  councilProfiles: CouncilProfile[];
  tasks?: CouncilTask[];
  allRoles?: RoleAssignment[];
  memberDirectory?: MemberDirectoryEntry[];
  brandIdentity?: BrandIdentityConfig;
  departments: string[];
  initiatives: Initiative[];
  initialTab?: GuideTab;
  initialVerifyCode?: string;
  onNavigate: (section: NavSection) => void;
}

type GuideTab = 'bylaws' | 'verifier';

export function UnionGuideSection({
  committees,
  councilProfiles: _councilProfiles,
  tasks: _tasks = [],
  allRoles: _allRoles = [],
  memberDirectory: _memberDirectory = [],
  brandIdentity,
  departments,
  initiatives,
  initialTab,
  initialVerifyCode,
  onNavigate,
}: UnionGuideSectionProps) {
  const bylawsPrintRef = useRef<HTMLDivElement>(null);
  const lastAutoVerifiedCodeRef = useRef<string>('');
  const [activeTab, setActiveTab] = useState<GuideTab>(
    initialVerifyCode ? 'verifier' : initialTab ?? 'bylaws'
  );

  // Membership Card Verification State (Single / Camera & Batch)
  const [cardVerifyMode, setCardVerifyMode] = useState<'single' | 'batch'>('single');
  const [cardInput, setCardInput] = useState(initialVerifyCode ?? '');
  const [cardLoading, setCardLoading] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardResult, setCardResult] = useState<CardVerification | null | undefined>(undefined);

  const [batchInput, setBatchInput] = useState('');
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchResults, setBatchResults] = useState<BulkCardVerificationItem[] | null>(null);
  const [batchFilter, setBatchFilter] = useState<'all' | 'active' | 'issues'>('all');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerInfo, setScannerInfo] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // Initiative Pass Verification State
  const [passInitiativeId, setPassInitiativeId] = useState(initiatives[0]?.id ?? '');
  const [passStudentId, setPassStudentId] = useState('');
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passResult, setPassResult] = useState<InitiativePass | null | undefined>(undefined);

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

  const activeCommittees = useMemo(
    () => committees.filter((c) => c.isActive !== false).slice().sort((a, b) => a.order - b.order),
    [committees]
  );

  const runSingleVerifyCode = async (rawCode: string) => {
    setCardError(null);
    setCardResult(undefined);
    const extracted = extractCardCodeFromQrPayload(rawCode);
    if (extracted.length < 4) {
      setCardError('يرجى إدخال رمز البطاقة أو مسح رمز QR (مثال: ITSU-2026-0001).');
      return;
    }
    setCardLoading(true);
    try {
      const res = await verifyMembershipCard(extracted);
      setCardResult(res);
    } catch (err) {
      setCardError(err instanceof Error ? err.message : 'تعذر التحقق من رمز البطاقة.');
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
    setCardVerifyMode('single');
    setCardInput(code);
    void runSingleVerifyCode(code);
  }, [initialVerifyCode]);

  const startCameraScanner = async () => {
    setScannerInfo(null);
    setCardError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerInfo('المتصفح لا يدعم الوصول للكاميرا هنا؛ يمكنك رفع صورة لرمز QR أو إدخال الكود مباشرة.');
      return;
    }
    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => {
          detect: (source: ImageBitmapSource) => Promise<{ rawValue?: string }[]>;
        };
      }
    ).BarcodeDetector;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScannerOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      if (!BarcodeDetectorCtor) {
        setScannerInfo('الكاميرا مفتوحة للمعاينة، لكن قراءة QR التلقائية تتطلب متصفحاً حديثاً أو يمكنك رفع صورة QR.');
        return;
      }

      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const scanFrame = async () => {
        if (!videoRef.current || !streamRef.current) return;
        if (videoRef.current.readyState >= 2) {
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue?.trim();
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
        rafRef.current = requestAnimationFrame(() => {
          void scanFrame();
        });
      };
      rafRef.current = requestAnimationFrame(() => {
        void scanFrame();
      });
    } catch {
      setScannerInfo('تعذر تشغيل الكاميرا (تحقق من الأذونات). يمكنك استخدام رفع صورة QR أو التحقق بالكمية.');
      stopCameraScanner();
    }
  };

  const handleScanQrImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScannerInfo(null);
    setCardError(null);
    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => {
          detect: (source: ImageBitmapSource) => Promise<{ rawValue?: string }[]>;
        };
      }
    ).BarcodeDetector;

    if (!BarcodeDetectorCtor) {
      setScannerInfo('قراءة صور QR تلقائياً غير مدعومة في هذا المتصفح؛ أدخل الكود نصياً أو استخدم التحقق بالكمية.');
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const detected = await detector.detect(bitmap);
      const raw = detected[0]?.rawValue?.trim();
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

  const handleVerifyBatch = async (e: FormEvent) => {
    e.preventDefault();
    setBatchError(null);
    const parsedCodes = parseBulkCardCodes(batchInput, 100);
    if (parsedCodes.length === 0) {
      setBatchError('يرجى إدخال رمز واحد على الأقل (افصل بين الأكواد بسطر جديد أو فاصلة).');
      return;
    }
    setBatchLoading(true);
    try {
      const res = await verifyMembershipCardsBatch(batchInput);
      setBatchResults(res);
      setBatchFilter('all');
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'تعذر فحص دفعة البطاقات.');
    } finally {
      setBatchLoading(false);
    }
  };

  const batchSummary = useMemo(
    () => (batchResults ? summarizeBatchResults(batchResults) : null),
    [batchResults]
  );

  const filteredBatchResults = useMemo(() => {
    if (!batchResults) return [];
    if (batchFilter === 'active') {
      return batchResults.filter((item) => item.outcome === 'active');
    }
    if (batchFilter === 'issues') {
      return batchResults.filter((item) => item.outcome !== 'active');
    }
    return batchResults;
  }, [batchResults, batchFilter]);

  const handleExportBatchCsv = () => {
    if (!batchResults || batchResults.length === 0) return;
    const csvContent = `\uFEFF${formatBatchResultsCsv(filteredBatchResults)}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ITSU-Cards-Batch-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleVerifyPass = async (e: FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassResult(undefined);
    const selectedIniId = passInitiativeId || initiatives[0]?.id || '';
    const normSid = normalizeStudentId(passStudentId);
    if (!selectedIniId) {
      setPassError('لا توجد مبادرات متاحة للتحقق منها حالياً.');
      return;
    }
    if (normSid.length < 4) {
      setPassError('يرجى إدخال رقم القيد الجامعي للمشارك (4 خانات على الأقل).');
      return;
    }
    setPassLoading(true);
    try {
      const res = await verifyInitiativePassDirect(selectedIniId, normSid);
      setPassResult(res);
    } catch (err) {
      setPassError(err instanceof Error ? err.message : 'تعذر التحقق من بطاقة المشارك.');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            بوابة الشفافية والإرشاد الطلابي · ITSU
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            دليل الاتحاد واللوائح والتحقق من البطاقات
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            اطّلع على اللوائح وضوابط الانتساب واللجان، أو تحقّق من صلاحية البطاقات عبر الرمز أو QR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('membership')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap"
          >
            <IdCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>التقديم للعضوية</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('initiatives')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
            <span>استعراض المبادرات</span>
          </button>
        </div>
      </div>

      {/* Underline Sub-Navigation */}
      <div className="border-b border-[#E2E8F0] flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1">
        <button
          type="button"
          onClick={() => setActiveTab('bylaws')}
          className={`min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 py-2.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
            activeTab === 'bylaws'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>الضوابط واللجان ({activeCommittees.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('verifier')}
          className={`min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 py-2.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
            activeTab === 'verifier'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>التحقق من البطاقات</span>
        </button>
      </div>

      {/* TAB 1: Bylaws, Volunteer Progression & Active Committees */}
      {activeTab === 'bylaws' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-5 py-4 print:hidden">
            <div className="text-xs text-[#475569]">
              دليل شامل لضوابط الانتساب والعمل التطوعي ومسارات التدرج داخل لجان الاتحاد المعتمدة.
            </div>
            <button
              type="button"
              onClick={() => {
                if (bylawsPrintRef.current) {
                  triggerIsolatedPrint(bylawsPrintRef.current, 'a4-portrait');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة اللائحة ومسار التطوع (A4)</span>
            </button>
          </div>

          <div ref={bylawsPrintRef} className="space-y-8 bg-white rounded-xl sm:p-2">
            {/* Print-Only Header */}
            <div className="hidden print:flex items-center justify-between border-b border-[#CBD5E1] pb-4 mb-4">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brandIdentity?.unionName || 'اتحاد الطلبة'}
                institutionSubtitle={brandIdentity?.institutionLabel || 'كلية تقنية المعلومات'}
                brandCode={brandIdentity?.unionCode || 'ITSU'}
              />
              <div className="text-left text-xs text-[#475569]">
                <div className="font-bold text-[#0F172A]">اللائحة التنظيمية ومسار الانتساب التطوعي</div>
                <div className="font-mono-tabular">{new Date().toISOString().slice(0, 10)}</div>
              </div>
            </div>

            {/* 4-Step Volunteer Progression Roadmap */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#047857]">خارطة الانتساب والتطوع</div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    مسار الانضمام والتدرج التطوعي داخل اللجان
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('membership')}
                  className="print:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
                >
                  <IdCard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>قدّم طلب الانتساب الآن</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {VOLUNTEER_PROGRESSION_STEPS.map((item) => (
                  <article
                    key={item.step}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular font-bold text-[#0369A1]">
                        <Compass className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                        <span>المرحلة {item.step}</span>
                      </span>
                      <Award className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{item.description}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                اللائحة التنظيمية وضوابط الانتساب والمشاركة
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {UNION_BYLAWS_ITEMS.map((item, idx) => (
                  <article
                    key={item.title}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2.5"
                  >
                    <div className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-bold text-[#0369A1]">
                      <FileCheck2 className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                      <span>البند 0{idx + 1}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {item.details}
                    </p>
                  </article>
                ))}
              </div>
            </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                هيكل اللجان التطوعية الفعّالة
              </h2>
              <span className="font-mono-tabular text-xs text-[#475569]">
                {activeCommittees.length} لجان
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {activeCommittees.map((comm) => (
                <article
                  key={comm.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                    <span className="font-mono-tabular font-semibold text-[#475569]">
                      {comm.englishName}
                    </span>
                    <span className="font-mono-tabular">الهدف: {comm.plannedGoal}</span>
                  </div>
                  <div className="font-display text-base font-bold text-[#0F172A]">
                    <CommitteeMarker committeeId={comm.id} committeeName={comm.name} />
                  </div>
                  <p className="text-[13px] text-[#475569] leading-relaxed">{comm.description}</p>
                  <div className="pt-3 border-t border-[#E2E8F0] text-xs text-[#475569]">
                    المنسق / المسؤول:{' '}
                    <strong className="text-[#0F172A]">{comm.headName}</strong>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              الأقسام والتخصصات العلمية المعتمدة في استمارات الاتحاد
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {departments.map((dept, i) => (
                <div
                  key={dept}
                  className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-2 font-semibold text-[#0F172A]"
                >
                  <span className="font-mono-tabular text-[#0369A1]">0{i + 1}</span>
                  <span>{dept}</span>
                </div>
              ))}
            </div>
          </section>
          </div>
        </div>
      )}

      {/* TAB 3: Public QR / Code Verification Desk */}
      {activeTab === 'verifier' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="lg:col-span-2">
            <QrVerificationIllustration />
          </div>
          {/* Membership Card Lookup: Single / Camera + Batch Verification */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7 space-y-5">
            <div className="space-y-3 border-b border-[#E2E8F0] pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#0369A1]">التحقق الفوري وبالكمية</div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    فحص صلاحية بطاقات أعضاء الاتحاد
                  </h2>
                </div>
                <div className="inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setCardVerifyMode('single');
                      stopCameraScanner();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                      cardVerifyMode === 'single'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>مفرد / كاميرا</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardVerifyMode('batch');
                      stopCameraScanner();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                      cardVerifyMode === 'batch'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                    <span>التحقق بالكمية</span>
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#475569]">
                {cardVerifyMode === 'single'
                  ? 'أدخل رقم البطاقة، الصق رابط/بيانات رمز QR، أو افتح الكاميرا / ارفع صورة QR لفحص البطاقة فوراً.'
                  : 'الصق قائمة من أكواد البطاقات (حتى 100 كود دفعة واحدة مفصولة بأسطر أو فواصل) لفحصها مع تصدير النتائج.'}
              </p>
            </div>

            {cardVerifyMode === 'single' ? (
              <>
                <form onSubmit={handleVerifyCard} className="space-y-3" noValidate>
                  <label htmlFor="verify-card-code" className="block text-xs font-semibold text-[#0F172A]">
                    رقم البطاقة أو محتوى رمز QR
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="verify-card-code"
                      type="text"
                      dir="ltr"
                      value={cardInput}
                      onChange={(e) => setCardInput(e.target.value)}
                      placeholder="ITSU-2026-0001 أو ITSU:ITSU-2026-0001"
                      className="flex-1 rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                    <button
                      type="submit"
                      disabled={cardLoading}
                      className="px-5 py-2 rounded-lg bg-[#0284C7] text-white text-[13px] font-semibold hover:bg-[#0369A1] disabled:opacity-50 whitespace-nowrap"
                    >
                      {cardLoading ? 'جارٍ الفحص...' : 'تحقق من البطاقة'}
                    </button>
                  </div>

                  {/* Camera / Image QR Scan Bar */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                    {!scannerOpen ? (
                      <button
                        type="button"
                        onClick={() => void startCameraScanner()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] font-semibold hover:border-[#0284C7]"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>مسح بالكاميرا</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopCameraScanner}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white font-semibold"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>إيقاف الكاميرا</span>
                      </button>
                    )}

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] font-semibold hover:border-[#0284C7] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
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
                  <div className="p-3 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] text-xs text-[#0369A1]">
                    {scannerInfo}
                  </div>
                )}

                {cardError && (
                  <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                    {cardError}
                  </div>
                )}

                {cardResult === null && (
                  <div role="status" className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-xs text-[#B91C1C]">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold">لم يُعثر على بطاقة مطابقة لهذا الرمز</div>
                      <p className="mt-0.5">تأكد من كتابة الرمز كاملاً بدون فراغات إضافية.</p>
                    </div>
                  </div>
                )}

                {cardResult && (
                  <div
                    role="status"
                    className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                      cardResult.status === 'active'
                        ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                        : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        {cardResult.status === 'active' ? (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {cardResult.status === 'active'
                            ? 'بطاقة عضوية سارية ومعتمدة'
                            : cardResult.status === 'suspended'
                              ? 'بطاقة موقوفة مؤقتاً'
                              : 'بطاقة غير مفعّلة / ملغاة'}
                        </span>
                      </span>
                      <span className="font-mono-tabular">{cardResult.cardNumber}</span>
                    </div>
                    <div className="pt-2 border-t border-current/15 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#0F172A]">
                      <div>
                        <span className="text-[#475569]">حامل البطاقة: </span>
                        <strong>{cardResult.holderName}</strong>
                      </div>
                      <div>
                        <span className="text-[#475569]">الصفة: </span>
                        <strong>{cardResult.roleTitle}</strong>
                      </div>
                      <div>
                        <span className="text-[#475569]">القسم العلمي: </span>
                        <strong>{cardResult.department}</strong>
                      </div>
                      <div>
                        <span className="text-[#475569]">العام: </span>
                        <strong className="font-mono-tabular">{cardResult.issuedYear}</strong>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handleVerifyBatch} className="space-y-3" noValidate>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="verify-batch-codes" className="text-xs font-semibold text-[#0F172A]">
                      قائمة أكواد البطاقات أو محتويات QR (حتى 100 كود)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setBatchInput(
                          'ITSU-2026-0001\nITSU-2026-0002, ITSU:ITSU-2026-0003\nITSU-2026-9999'
                        )
                      }
                      className="text-[11px] font-semibold text-[#0369A1] hover:underline"
                    >
                      تعبئة نموذج تجريبي
                    </button>
                  </div>
                  <textarea
                    id="verify-batch-codes"
                    rows={4}
                    dir="ltr"
                    value={batchInput}
                    onChange={(e) => setBatchInput(e.target.value)}
                    placeholder={`ITSU-2026-0001\nITSU-2026-0002\n${OFFICIAL_PORTAL_URL}?code=ITSU-2026-0003`}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-xs font-mono-tabular text-left focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-tabular text-[#475569]">
                      الأكواد المستخرجة للفحص: {parseBulkCardCodes(batchInput, 100).length} / 100
                    </span>
                    <button
                      type="submit"
                      disabled={batchLoading}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                    >
                      <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{batchLoading ? 'جارٍ فحص الدفعة...' : 'فحص بالكمية الآن'}</span>
                    </button>
                  </div>
                </form>

                {batchError && (
                  <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                    {batchError}
                  </div>
                )}

                {batchSummary && batchResults && (
                  <div className="space-y-3 pt-1">
                    {/* 4-cell KPI summary */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                        <div className="font-mono-tabular text-base font-extrabold text-[#0F172A]">
                          {batchSummary.total}
                        </div>
                        <div className="text-[11px] text-[#475569]">الإجمالي</div>
                      </div>
                      <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-2.5">
                        <div className="font-mono-tabular text-base font-extrabold text-[#047857]">
                          {batchSummary.active}
                        </div>
                        <div className="text-[11px] text-[#047857]">سارية</div>
                      </div>
                      <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-2.5">
                        <div className="font-mono-tabular text-base font-extrabold text-[#B45309]">
                          {batchSummary.suspended + batchSummary.revoked}
                        </div>
                        <div className="text-[11px] text-[#B45309]">موقوفة/ملغاة</div>
                      </div>
                      <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2.5">
                        <div className="font-mono-tabular text-base font-extrabold text-[#B91C1C]">
                          {batchSummary.notFound + batchSummary.invalid}
                        </div>
                        <div className="text-[11px] text-[#B91C1C]">غير موجودة</div>
                      </div>
                    </div>

                    {/* Filter + CSV Export */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="inline-flex items-center gap-1">
                        {[
                          { id: 'all', label: `الكل (${batchResults.length})` },
                          { id: 'active', label: `السارية (${batchSummary.active})` },
                          {
                            id: 'issues',
                            label: `مشاكل / غير موجودة (${batchResults.length - batchSummary.active})`,
                          },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setBatchFilter(f.id as 'all' | 'active' | 'issues')}
                            className={`px-2.5 py-1 rounded border font-semibold ${
                              batchFilter === f.id
                                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                : 'bg-white text-[#475569] border-[#CBD5E1]'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleExportBatchCsv}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-[#0F172A] font-semibold hover:border-[#0284C7]"
                      >
                        <Download className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                        <span>تصدير CSV</span>
                      </button>
                    </div>

                    {/* Results Table */}
                    <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg max-h-72 overflow-y-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                          <tr>
                            <th className="py-2 px-3 font-semibold">الكود</th>
                            <th className="py-2 px-3 font-semibold">الحالة</th>
                            <th className="py-2 px-3 font-semibold">حامل البطاقة</th>
                            <th className="py-2 px-3 font-semibold">القسم</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {filteredBatchResults.map((item) => {
                            const statusBadge =
                              item.outcome === 'active'
                                ? { text: 'سارية ومعتمدة', cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' }
                                : item.outcome === 'suspended'
                                  ? { text: 'موقوفة مؤقتاً', cls: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' }
                                  : item.outcome === 'revoked'
                                    ? { text: 'ملغاة', cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' }
                                    : item.outcome === 'invalid_format'
                                      ? { text: 'صيغة خاطئة', cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' }
                                      : { text: 'غير موجودة', cls: 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1]' };
                            return (
                              <tr key={item.normalizedCode}>
                                <td className="py-2 px-3 font-mono-tabular font-semibold text-[#0F172A]" dir="ltr">
                                  {item.normalizedCode}
                                </td>
                                <td className="py-2 px-3">
                                  <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${statusBadge.cls}`}>
                                    {statusBadge.text}
                                  </span>
                                </td>
                                <td className="py-2 px-3 font-semibold text-[#0F172A]">
                                  {item.verification?.holderName ?? '—'}
                                </td>
                                <td className="py-2 px-3 text-[#475569]">
                                  {item.verification?.department ?? '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Initiative Participant Pass Lookup */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7 space-y-5">
            <div className="space-y-1 border-b border-[#E2E8F0] pb-4">
              <div className="text-xs font-semibold text-[#047857]">التحقق من حضور الدورات والمبادرات</div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                فحص بطاقة مشارك في مبادرة
              </h2>
              <p className="text-xs text-[#475569]">
                اختر المبادرة وأدخل رقم القيد الجامعي للتحقق من قبول المشارك وسريان بطاقته.
              </p>
            </div>

            <form onSubmit={handleVerifyPass} className="space-y-3" noValidate>
              <div>
                <label htmlFor="verify-pass-ini" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  المبادرة أو الدورة
                </label>
                <select
                  id="verify-pass-ini"
                  value={passInitiativeId}
                  onChange={(e) => setPassInitiativeId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium"
                >
                  {initiatives.length === 0 ? (
                    <option value="">لا توجد مبادرات منشورة حالياً</option>
                  ) : (
                    initiatives.map((ini) => (
                      <option key={ini.id} value={ini.id}>
                        {ini.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="verify-pass-sid" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  رقم القيد الأكاديمي
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="verify-pass-sid"
                    type="text"
                    dir="ltr"
                    value={passStudentId}
                    onChange={(e) => setPassStudentId(e.target.value)}
                    placeholder="20241088"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
                  />
                  <button
                    type="submit"
                    disabled={passLoading || initiatives.length === 0}
                    className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                  >
                    {passLoading ? 'جارٍ الفحص...' : 'تحقق من المشارك'}
                  </button>
                </div>
              </div>
            </form>

            {passError && (
              <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {passError}
              </div>
            )}

            {passResult === null && (
              <div role="status" className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-xs text-[#B91C1C]">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-bold">لا توجد بطاقة مشارك مسجلة لهذا الرقم في المبادرة المحددة</div>
                  <p className="mt-0.5">تحقق من اختيار المبادرة الصحيحة ورقم القيد المدخل.</p>
                </div>
              </div>
            )}

            {passResult && (
              <div
                role="status"
                className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                  passResult.status === 'active'
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span>
                    {passResult.status === 'active'
                      ? 'بطاقة مشارك مفعّلة ومعتمدة'
                      : passResult.status === 'pending'
                        ? 'الطلب قيد المراجعة'
                        : 'البطاقة غير مفعّلة'}
                  </span>
                  <span className="font-mono-tabular">{passResult.participantCardNumber}</span>
                </div>
                <div className="pt-2 border-t border-current/15 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#0F172A]">
                  <div>
                    <span className="text-[#475569]">المشارك: </span>
                    <strong>{passResult.applicantName}</strong>
                  </div>
                  <div>
                    <span className="text-[#475569]">رقم القيد: </span>
                    <strong className="font-mono-tabular">{passResult.studentId}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[#475569]">المبادرة: </span>
                    <strong>{passResult.initiativeTitle}</strong>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
