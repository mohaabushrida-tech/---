import {
  BookOpen,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  IdCard,
  ListChecks,
  MonitorPlay,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  Shirt,
  Signpost,
  Upload,
  Users,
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
  getRoleLabel,
  normalizeStudentId,
  UNION_BYLAWS_ITEMS,
  VOLUNTEER_PROGRESSION_STEPS,
} from '../utils/rbac';
import { ApparelShowcase } from './ApparelShowcase';
import { CommitteeMarker } from './CommitteeMarker';
import { EmptyState } from './EmptyState';
import { ItsuLogo } from './ItsuBrand';
import { SignageStudioSection } from './SignageStudioSection';
import { SocialAndSlidesStudio } from './SocialAndSlidesStudio';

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

type GuideTab = 'directory' | 'bylaws' | 'visual_identity' | 'verifier';
type ShowcaseKind = 'apparel' | 'signage' | 'social_slides';

export function UnionGuideSection({
  committees,
  councilProfiles,
  tasks = [],
  allRoles = [],
  memberDirectory = [],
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
    initialVerifyCode ? 'verifier' : initialTab ?? 'directory'
  );
  const [showcaseKind, setShowcaseKind] = useState<ShowcaseKind>('apparel');
  const [searchQuery, setSearchQuery] = useState('');
  const [committeeFilter, setCommitteeFilter] = useState<string>('all');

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

  const unifiedProfiles = useMemo(() => {
    const completedByUid = new Map<string, number>();
    const completedByName = new Map<string, number>();
    for (const t of tasks) {
      if (t.status !== 'completed') continue;
      if (t.assigneeUid) {
        completedByUid.set(t.assigneeUid, (completedByUid.get(t.assigneeUid) ?? 0) + 1);
      }
      const normalizedName = t.assigneeName.trim().toLowerCase();
      if (normalizedName) {
        completedByName.set(normalizedName, (completedByName.get(normalizedName) ?? 0) + 1);
      }
    }

    const resolveCompletedCount = (uid?: string, name?: string, fallback = 0) => {
      const byUid = uid ? completedByUid.get(uid) ?? 0 : 0;
      const byName = name ? completedByName.get(name.trim().toLowerCase()) ?? 0 : 0;
      return Math.max(fallback, byUid, byName);
    };

    const result: CouncilProfile[] = [];
    const seenKeys = new Set<string>();

    const registerKey = (uid?: string, name?: string) => {
      if (uid) seenKeys.add(`uid:${uid}`);
      if (name?.trim()) seenKeys.add(`name:${name.trim().toLowerCase()}`);
    };
    const isSeen = (uid?: string, name?: string) =>
      (uid ? seenKeys.has(`uid:${uid}`) : false) ||
      (name?.trim() ? seenKeys.has(`name:${name.trim().toLowerCase()}`) : false);

    // 1. Explicit council_profiles enriched with live completed task count
    for (const p of councilProfiles) {
      const matchedRole = allRoles.find(
        (r) => r.displayName?.trim().toLowerCase() === p.name.trim().toLowerCase()
      );
      registerKey(matchedRole?.uid, p.name);
      result.push({
        ...p,
        tasksCompleted: resolveCompletedCount(matchedRole?.uid, p.name, p.tasksCompleted),
      });
    }

    // 2. Active member directory entries with leadership roles or committee assignments
    const roleMap = new Map(allRoles.map((r) => [r.uid, r]));
    for (const m of memberDirectory) {
      if (m.membershipStatus !== 'active') continue;
      const effectiveRole = roleMap.get(m.uid)?.role ?? m.role;
      const isCouncilOrAssigned =
        effectiveRole !== 'student' || Boolean(m.committeeInterest?.trim());
      if (!isCouncilOrAssigned || isSeen(m.uid, m.fullName)) continue;

      const matchedComm =
        activeCommittees.find(
          (c) => c.id === m.committeeInterest || c.name === m.committeeInterest
        ) ?? activeCommittees[0];
      registerKey(m.uid, m.fullName);
      result.push({
        id: `dir-${m.uid}`,
        name: m.fullName,
        roleTitle: getRoleLabel(effectiveRole),
        committeeId: matchedComm?.id ?? 'executive',
        committeeName: matchedComm?.name ?? m.committeeInterest ?? 'المكتب التنفيذي',
        specialization: m.department || 'تقنية المعلومات',
        officeHours: 'حسب جدول المكتب والمراسلات',
        bio:
          effectiveRole === 'super_admin'
            ? 'رئيس اتحاد الطلبة والمشرف العام على اللجان والمبادرات.'
            : effectiveRole === 'executive'
              ? 'عضو المكتب التنفيذي ومتابعة خطط اللجان المعتمدة.'
              : 'عضو فعال ومنسق مهام ضمن لجان الاتحاد الطلابي.',
        tasksCompleted: resolveCompletedCount(m.uid, m.fullName, 0),
      });
    }

    // 3. Committee heads declared in active committees
    for (const c of activeCommittees) {
      const head = c.headName?.trim();
      if (!head || head === 'بانتظار التكليف' || isSeen(undefined, head)) continue;
      registerKey(undefined, head);
      result.push({
        id: `head-${c.id}`,
        name: head,
        roleTitle: 'منسق لجنة',
        committeeId: c.id,
        committeeName: c.name,
        specialization: c.englishName || 'عضو مجلس',
        officeHours: 'بالتنسيق المباشر مع مقر اللجنة',
        bio: c.description,
        tasksCompleted: resolveCompletedCount(undefined, head, 0),
      });
    }

    return result;
  }, [councilProfiles, memberDirectory, allRoles, activeCommittees, tasks]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedProfiles.filter((p) => {
      const matchComm = committeeFilter === 'all' || p.committeeId === committeeFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.roleTitle.toLowerCase().includes(q) ||
        p.committeeName.toLowerCase().includes(q) ||
        p.specialization.toLowerCase().includes(q);
      return matchComm && matchQuery;
    });
  }, [unifiedProfiles, searchQuery, committeeFilter]);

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
            تعرّف على أعضاء مجلس الاتحاد وساعاتهم المكتبية، واطّلع على ضوابط الانتساب واللجان، أو تحقّق فوراً من صلاحية بطاقات العضوية والمبادرات.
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
      <div className="border-b border-[#E2E8F0] flex items-center gap-x-6 overflow-x-auto itsu-hide-scrollbar snap-x snap-mandatory">
        <button
          type="button"
          onClick={() => setActiveTab('directory')}
          className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
            activeTab === 'directory'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span>دليل المجلس والساعات المكتبية ({unifiedProfiles.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bylaws')}
          className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
            activeTab === 'bylaws'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Building2 className="w-4 h-4" aria-hidden="true" />
          <span>شروط الانتساب واللجان ({activeCommittees.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('verifier')}
          className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
            activeTab === 'verifier'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <QrCode className="w-4 h-4" aria-hidden="true" />
          <span>التحقق من البطاقات (QR / الرمز)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('visual_identity')}
          className={`min-h-[44px] inline-flex items-center gap-2 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors snap-start ${
            activeTab === 'visual_identity'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Shirt className="w-4 h-4" aria-hidden="true" />
          <span>معرض الأزياء واللافتات والمنشورات</span>
        </button>
      </div>

      {/* TAB 1: Council Directory & Office Hours */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="w-4 h-4 text-[#475569] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم أو الصفة أو التخصص..."
                aria-label="بحث في دليل مجلس الاتحاد"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white pr-9 pl-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <select
              aria-label="تصفية دليل المجلس حسب اللجنة"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              <option value="all">جميع اللجان والمكاتب</option>
              {activeCommittees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {filteredProfiles.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                unifiedProfiles.length === 0
                  ? 'دليل أعضاء المجلس بانتظار التحديث من الرئاسة'
                  : 'لا توجد نتائج مطابقة لعبارة البحث الحالية'
              }
              description={
                unifiedProfiles.length === 0
                  ? 'فور اعتماد وتوزيع مهام المجلس من رئيس الاتحاد ستظهر هنا بطاقات الأعضاء وتخصصاتهم وساعاتهم المكتبية لسهولة التواصل.'
                  : 'جرّب تغيير كلمات البحث أو اختيار «جميع اللجان والمكاتب».'
              }
              actionLabel="عرض شروط الانتساب واللجان"
              onAction={() => setActiveTab('bylaws')}
              secondaryActionLabel="استمارة العضوية"
              onSecondaryAction={() => onNavigate('membership')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProfiles.map((profile) => (
                <article
                  key={profile.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <CommitteeMarker
                        committeeId={profile.committeeId}
                        committeeName={profile.committeeName}
                        compact
                      />
                      <span className="font-mono-tabular text-xs text-[#475569] shrink-0">
                        {profile.tasksCompleted} مهمة
                      </span>
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">
                        {profile.name}
                      </h2>
                      <div className="text-[13px] font-semibold text-[#047857] mt-0.5">
                        {profile.roleTitle}
                      </div>
                    </div>
                    <p className="text-[13px] text-[#475569] leading-relaxed">{profile.bio}</p>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0] space-y-2 text-[13px] text-[#475569]">
                    <div className="flex items-center justify-between gap-2">
                      <span>التخصص:</span>
                      <span className="font-semibold text-[#0F172A]">{profile.specialization}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>الساعات المكتبية:</span>
                      </span>
                      <span className="font-semibold text-[#0F172A]">{profile.officeHours}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Bylaws, Volunteer Progression & Active Committees */}
      {activeTab === 'bylaws' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-5 py-4 print:hidden">
            <div className="text-xs text-[#475569]">
              دليل شامل لضوابط الانتساب والعمل التطوعي ضمن لجان الاتحاد المعتمدة (بدون ترشيح أو آليات انتخابية).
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
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-bold text-[#0369A1]">
                        المرحلة {item.step}
                      </span>
                      <span className="font-semibold text-[#047857]">تدرج تطوعي</span>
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
                    className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2"
                  >
                    <div className="font-mono-tabular text-xs font-bold text-[#0369A1]">
                      البند 0{idx + 1}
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

      {/* TAB 4: Public Read-Only Realistic Apparel, Signage, and Social/Slides Showcase */}
      {activeTab === 'visual_identity' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0369A1]">
                دليل الهوية البصرية والميدانية للطلبة والمنظمين
              </div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                الأزياء الرسمية، اللافتات الميدانية، ومنشورات التواصل والعروض
              </h2>
            </div>
            <div className="flex flex-wrap sm:inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] gap-1 sm:gap-0 shrink-0">
              <button
                type="button"
                onClick={() => setShowcaseKind('apparel')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  showcaseKind === 'apparel'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Shirt className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>الأزياء والمستلزمات (16)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowcaseKind('signage')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  showcaseKind === 'signage'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Signpost className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                <span>اللافتات الميدانية (7)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowcaseKind('social_slides')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  showcaseKind === 'social_slides'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <MonitorPlay className="w-3.5 h-3.5 text-[#0369A1]" aria-hidden="true" />
                <span>منشورات وعروض (21)</span>
              </button>
            </div>
          </div>

          {showcaseKind === 'apparel' && <ApparelShowcase readOnlyCatalog />}
          {showcaseKind === 'signage' && <SignageStudioSection readOnlyShowcase />}
          {showcaseKind === 'social_slides' && <SocialAndSlidesStudio readOnlyShowcase />}
        </div>
      )}
    </div>
  );
}
