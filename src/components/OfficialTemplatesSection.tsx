import {
  Archive,
  Award,
  ClipboardList,
  Clock3,
  FileSpreadsheet,
  FileText,
  Lock,
  Palette,
  Plus,
  Printer,
  Shirt,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SEED_UNION_SETTINGS } from '../data/seedData';
import { createArchiveDocument } from '../services/itsuService';
import type {
  ArchiveDocument,
  Committee,
  Initiative,
  PermissionKey,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import {
  calculateBudgetRequestTotal,
  type BudgetTemplateItem,
} from '../utils/committeeIdentity';
import type { MonthlyPerformanceReport } from '../utils/metrics';
import { triggerIsolatedPrint, type PrintFormatId } from '../utils/printSystem';
import { hasPermission } from '../utils/rbac';
import { ApparelShowcase } from './ApparelShowcase';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { DigitalAndSignageStudio } from './DigitalAndSignageStudio';
import { EmptyState } from './EmptyState';
import { ItsuLogo, QrCodeSvg } from './ItsuBrand';
import { UnionPlanSection } from './UnionPlanSection';

interface OfficialTemplatesSectionProps {
  userUid: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  committees: Committee[];
  archiveDocs: ArchiveDocument[];
  unionSettings?: UnionSettings;
  departments?: string[];
  taskForces?: TaskForce[];
  initiatives?: Initiative[];
  safetyValveGovernance?: SafetyValveGovernance | null;
  allUsers?: UserProfile[];
  allRoles?: RoleAssignment[];
  report?: MonthlyPerformanceReport | null;
  presidentName?: string;
  onRequireAuth: () => void;
}

type OfficialTab =
  | 'letterhead'
  | 'certificate'
  | 'minutes'
  | 'budget_request'
  | 'digital_studio'
  | 'apparel'
  | 'quick_doc'
  | 'archive'
  | 'union_plan';

export function OfficialTemplatesSection({
  userUid,
  userRole,
  grantedPermissions,
  committees,
  archiveDocs,
  unionSettings = SEED_UNION_SETTINGS,
  departments = unionSettings.departments ?? [],
  taskForces = [],
  initiatives = [],
  safetyValveGovernance = null,
  allUsers = [],
  allRoles = [],
  report = null,
  presidentName = 'رئيس اتحاد الطلبة',
  onRequireAuth,
}: OfficialTemplatesSectionProps) {
  const confirm = useConfirm();
  const canOfficialDocs = hasPermission(userRole, grantedPermissions, 'official_docs');
  const canTemplates = hasPermission(userRole, grantedPermissions, 'templates');

  const [activeTab, setActiveTab] = useState<OfficialTab>(
    canTemplates ? 'letterhead' : 'archive'
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const letterheadRef = useRef<HTMLDivElement>(null);
  const certificateRef = useRef<HTMLDivElement>(null);
  const minutesRef = useRef<HTMLDivElement>(null);
  const budgetRef = useRef<HTMLDivElement>(null);
  const archivePreviewRef = useRef<HTMLDivElement>(null);

  // 1. Letterhead A4 State
  const [lhRef, setLhRef] = useState('ITSU-IT-2026/022');
  const [lhDate, setLhDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [lhCommittee, setLhCommittee] = useState('المكتب التنفيذي والرئاسة');
  const [lhRecipient, setLhRecipient] = useState('السيد / عميد كلية تقنية المعلومات المحترم');
  const [lhSubject, setLhSubject] = useState('طلب اعتماد خطة الأنشطة العلمية والتقنية');
  const [lhBody, setLhBody] = useState(
    'تحية طيبة وبعد،\n\nيتشرف اتحاد طلبة كلية تقنية المعلومات بإحالة مقترح جدول الورش التدريبية والندوات العلمية للفصل الدراسي الحالي، راجين من سيادتكم التكرم بالاطلاع والموافقة على حجز القاعات والمعامل الموضحة بالخطة المرفقة.'
  );

  // 2. Certificate A4 Landscape State
  const [certRecipient, setCertRecipient] = useState('طارق الغرياني');
  const [certRole, setCertRole] = useState('تقديراً لجهوده المتميزة في تطوير المنصة الرقمية للاتحاد');
  const [certEvent, setCertEvent] = useState('منظومة التحول الرقمي ITSU 2026');
  const [certPresidentName, setCertPresidentName] = useState(presidentName);
  const [certPresidentEdited, setCertPresidentEdited] = useState(false);
  const [certCommitteeHead, setCertCommitteeHead] = useState('رئيس اللجنة التقنية');
  const [certDate, setCertDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long' })
  );

  // 3. Official Meeting Minutes A4 State (NEW)
  const [minRef, setMinRef] = useState('ITSU-MIN-2026/004');
  const [minDate, setMinDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [minTime, setMinTime] = useState('11:00 صباحاً – 12:30 ظهراً');
  const [minLocation, setMinLocation] = useState('مقر اتحاد الطلبة · كلية تقنية المعلومات');
  const [minTitle, setMinTitle] = useState('الاجتماع التنسيقي الدوري للجان الاتحاد');
  const [minChair, setMinChair] = useState(presidentName);
  const [minChairEdited, setMinChairEdited] = useState(false);
  const [minSecretary, setMinSecretary] = useState('أمين سر الاتحاد');
  const [minAttendees, setMinAttendees] = useState(
    '• رئيس اتحاد الطلبة\n• رؤساء اللجان التخصصية (التقنية، العلمية، الإعلامية، الأنشطة، العلاقات العامة)\n• منسق شؤون الطلبة بالكلية'
  );
  const [minDecisions, setMinDecisions] = useState(
    '1. اعتماد الجدول الزمني للمبادرات والدورات التدريبية بالرقم الأكاديمي.\n2. تفعيل التوثيق السريع لكل نشاط خلال 24 ساعة من تنفيذه.\n3. تخصيص قاعات المعامل بالتنسيق مع عمادة الكلية.'
  );
  const [minNextActions, setMinNextActions] = useState(
    '• نشر مواعيد الورش في بوابة الفعاليات قبل 5 أيام على الأقل.\n• رفع تقرير المتابعة الأسبوعي عبر لوحة القيادة.'
  );

  // 4. Activity Budget / Advance Request A4 State (NEW)
  const [bgRef, setBgRef] = useState('ITSU-FIN-2026/011');
  const [bgDate, setBgDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [bgCommittee, setBgCommittee] = useState(
    committees.find((c) => c.isActive !== false)?.name ?? 'اللجنة التقنية'
  );
  const [bgActivityTitle, setBgActivityTitle] = useState('تنظيم معسكر أساسيات الأمن السيبراني');
  const [bgJustification, setBgJustification] = useState(
    'تغطية مستلزمات الطباعة الإرشادية وضيافة المدربين والمشاركين وتجهيز شهادات التقدير المعتمدة للطلبة.'
  );
  const [bgItems, setBgItems] = useState<BudgetTemplateItem[]>([
    { id: 'bg-1', label: 'طباعة شهادات تقدير ومطويات تعريفية (A4)', quantity: 40, unitPrice: 4 },
    { id: 'bg-2', label: 'ضيافة ومياه للمشاركين والمدربين', quantity: 2, unitPrice: 65 },
    { id: 'bg-3', label: 'مستلزمات قرطاسية وبطاقات تعريف', quantity: 1, unitPrice: 55 },
  ]);

  // 5. 3-Minute Quick Event Doc State
  const [qdRef, setQdRef] = useState(`ITSU-EVT-2026/00${archiveDocs.length + 1}`);
  const [qdRefEdited, setQdRefEdited] = useState(false);
  const [qdTitle, setQdTitle] = useState('');
  const [qdCommittee, setQdCommittee] = useState(
    committees.find((c) => c.isActive)?.name ?? 'لجنة الأنشطة والفعاليات الطلابية'
  );
  const [qdDate, setQdDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [qdAttendance, setQdAttendance] = useState('65');
  const [qdRating, setQdRating] = useState('4.8');
  const [qdPlanNotes, setQdPlanNotes] = useState('');

  // Archive Modal & Preview
  const [previewDoc, setPreviewDoc] = useState<ArchiveDocument | null>(null);

  useEffect(() => {
    if (!certPresidentEdited && presidentName) {
      setCertPresidentName(presidentName);
    }
  }, [presidentName, certPresidentEdited]);

  useEffect(() => {
    if (!minChairEdited && presidentName) {
      setMinChair(presidentName);
    }
  }, [presidentName, minChairEdited]);

  useEffect(() => {
    if (!qdRefEdited) {
      setQdRef(`ITSU-EVT-2026/${String(archiveDocs.length + 1).padStart(3, '0')}`);
    }
  }, [archiveDocs.length, qdRefEdited]);

  useEffect(() => {
    const firstActive = committees.find((c) => c.isActive !== false)?.name;
    if (firstActive && !committees.some((c) => c.name === qdCommittee)) {
      setQdCommittee(firstActive);
    }
    if (firstActive && !committees.some((c) => c.name === bgCommittee)) {
      setBgCommittee(firstActive);
    }
  }, [committees, qdCommittee, bgCommittee]);

  if (!canOfficialDocs && !canTemplates) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-3">
        <Lock className="w-8 h-8 text-[#475569] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-[#0F172A]">
          الأوراق الرسمية والقوالب المعتمدة
        </h1>
        <p className="text-sm text-[#475569] max-w-md mx-auto">
          هذا القسم مقيد الصلاحية؛ يقتصر الوصول إليه على رئيس الاتحاد ومن يمنحه الرئيس إذناً مباشراً بذلك.
        </p>
      </div>
    );
  }

  const budgetTotal = calculateBudgetRequestTotal(bgItems);

  const handleQuickDocSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (qdTitle.trim().length < 3 || qdPlanNotes.trim().length < 5) {
      setErrorMsg('يرجى إدخال اسم الفعالية (3 أحرف على الأقل) وملخص الخطة والتنفيذ (5 أحرف على الأقل).');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد حفظ التوثيق في الأرشيف الرسمي',
      message: `هل تريد حفظ ملف «${qdTitle.trim()}» بالرقم الإشاري (${qdRef.trim()}) في الأرشيف الرسمي؟`,
      confirmLabel: 'حفظ في الأرشيف',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const summary = `ملف التوثيق السريع (3 دقائق): عدد الحضور الرقمي ${qdAttendance} طالب/طالبة · تقييم المشاركين ${qdRating} من 5 · ملخص التنفيذ: ${qdPlanNotes.trim()}`;
      await createArchiveDocument({
        refNumber: qdRef.trim(),
        title: `توثيق سريع — ${qdTitle.trim()}`,
        docType: 'تقرير فعالية',
        dateLabel: qdDate.trim(),
        summary: summary.slice(0, 790),
        committeeName: qdCommittee,
        authorUid: userUid,
      });
      setQdTitle('');
      setQdPlanNotes('');
      setQdRefEdited(false);
      setFeedback('تم حفظ ملف توثيق الـ 3 دقائق في الأرشيف الرسمي بنجاح.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ التوثيق في الأرشيف الرسمي.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveMinutesToArchive = async () => {
    setFeedback(null);
    setErrorMsg(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (minTitle.trim().length < 3 || minDecisions.trim().length < 5) {
      setErrorMsg('يرجى كتابة عنوان الاجتماع والقرارات المتخذة قبل الحفظ في الأرشيف.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد أرشفة محضر الاجتماع الرسمي',
      message: `سيتم حفظ محضر «${minTitle.trim()}» بالرقم الإشاري (${minRef.trim()}) في الأرشيف السحابي الرسمي. هل تريد المتابعة؟`,
      confirmLabel: 'حفظ المحضر في الأرشيف',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const summary = `المكان: ${minLocation.trim()} (${minTime.trim()}) · برئاسة: ${minChair.trim()} · القرارات: ${minDecisions
        .trim()
        .replace(/\n+/g, ' | ')}`;
      await createArchiveDocument({
        refNumber: minRef.trim(),
        title: minTitle.trim(),
        docType: 'محضر اجتماع',
        dateLabel: minDate.trim(),
        summary: summary.slice(0, 790),
        committeeName: 'المكتب التنفيذي والرئاسة',
        authorUid: userUid,
      });
      setFeedback('تم حفظ محضر الاجتماع الرسمي في الأرشيف السحابي بنجاح.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ محضر الاجتماع في الأرشيف.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintOfficialTemplate = async (
    label: string,
    element: HTMLElement | null,
    format: PrintFormatId
  ) => {
    if (!element) {
      setErrorMsg('تعذر تجهيز القالب للطباعة حالياً.');
      return;
    }
    const formatTitle =
      format === 'a4-landscape'
        ? 'A4 أفقي'
        : format === 'dl-envelope'
          ? 'مظروف DL (22×11 سم)'
          : 'A4 عمودي';
    const confirmed = await confirm({
      title: `تأكيد الطباعة (${formatTitle})`,
      message: `هل تريد فتح نافذة الطباعة المعزولة لـ «${label}» بالمقاس الفعلي؟`,
      confirmLabel: 'متابعة للطباعة',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(element, format);
  };

  const handleAddBudgetRow = () => {
    if (bgItems.length >= 12) return;
    setBgItems((prev) => [
      ...prev,
      {
        id: `bg-${Date.now()}-${prev.length + 1}`,
        label: 'بند تشغيلي جديد',
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const updateBudgetRow = (
    id: string,
    patch: Partial<Pick<BudgetTemplateItem, 'label' | 'quantity' | 'unitPrice'>>
  ) => {
    setBgItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeBudgetRow = (id: string) => {
    if (bgItems.length <= 1) return;
    setBgItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-8">
      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            صلاحية خاصة معتمدة من رئاسة الاتحاد · جامعة سبها · منظومة القوالب والهوية الموحدة
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            الأوراق الرسمية واستوديو القوالب والهوية البصرية
          </h1>
          <p className="text-sm text-[#475569] max-w-3xl">
            تحرير المراسلات والشهادات والمحاضر وطلبات الميزانية، وإصدار البطاقات والمظاريف والقوالب الرقمية واللافتات والأزياء الميدانية بمقاسات طباعة معزولة ومضبوطة لكل صيغة.
          </p>
        </div>

        {/* Unified Underline Sub-Tabs */}
        <div className="border-b border-[#E2E8F0] -mb-6 flex items-center gap-5 overflow-x-auto">
          {canTemplates && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('letterhead')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'letterhead'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الترويسة الرسمية A4</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('certificate')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'certificate'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span>شهادة تقدير A4</span>
              </button>
            </>
          )}

          {(canTemplates || canOfficialDocs) && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('minutes')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'minutes'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                <span>محضر اجتماع رسمي A4</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('budget_request')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'budget_request'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طلب ميزانية نشاط A4</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('digital_studio')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'digital_studio'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                <span>استوديو الهوية والميديا</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('apparel')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'apparel'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الأزياء والمستلزمات</span>
              </button>
            </>
          )}

          {canOfficialDocs && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('quick_doc')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'quick_doc'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>توثيق الـ 3 دقائق</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('archive')}
                className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'archive'
                    ? 'border-[#0284C7] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الأرشيف الرسمي ({archiveDocs.length})</span>
              </button>
            </>
          )}

          {(canOfficialDocs || canTemplates) && (
            <button
              type="button"
              onClick={() => setActiveTab('union_plan')}
              className={`inline-flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === 'union_plan'
                  ? 'border-[#0284C7] text-[#0F172A]'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>خطة الاتحاد</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C] flex items-center justify-between"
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
          className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857] flex items-center justify-between"
        >
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: Official Letterhead Builder */}
      {activeTab === 'letterhead' && canTemplates && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
              حقول المراسلة الرسمية
            </h2>

            <div>
              <label htmlFor="lh-ref" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                الرقم الإشاري
              </label>
              <input
                id="lh-ref"
                type="text"
                value={lhRef}
                onChange={(e) => setLhRef(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="lh-date" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                التاريخ
              </label>
              <input
                id="lh-date"
                type="text"
                value={lhDate}
                onChange={(e) => setLhDate(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="lh-comm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                الجهة الصادرة (الشعار الفرعي للجنة)
              </label>
              <input
                id="lh-comm"
                type="text"
                value={lhCommittee}
                onChange={(e) => setLhCommittee(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="lh-rec" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                المرسل إليه
              </label>
              <input
                id="lh-rec"
                type="text"
                value={lhRecipient}
                onChange={(e) => setLhRecipient(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="lh-subj" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                الموضوع
              </label>
              <input
                id="lh-subj"
                type="text"
                value={lhSubject}
                onChange={(e) => setLhSubject(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="lh-body" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                نص المراسلة الرسمية
              </label>
              <textarea
                id="lh-body"
                rows={5}
                value={lhBody}
                onChange={(e) => setLhBody(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                void handlePrintOfficialTemplate(
                  `المراسلة الرسمية (${lhRef})`,
                  letterheadRef.current,
                  'a4-portrait'
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>طباعة المراسلة بصيغة A4</span>
            </button>
          </div>

          <div className="lg:col-span-7">
            <div
              ref={letterheadRef}
              className="bg-white border border-[#CBD5E1] rounded-xl p-8 sm:p-10 space-y-6"
            >
              <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-5">
                <ItsuLogo variant="horizontal" theme="dark" committeeSubtitle={lhCommittee} />
                <div className="flex items-center gap-3 text-left">
                  <div className="text-xs text-[#475569] space-y-1">
                    <div className="font-mono-tabular font-semibold text-[#0F172A]">{lhRef}</div>
                    <div>{lhDate}</div>
                  </div>
                  <QrCodeSvg value={`ITSU-DOC:${lhRef}:${lhDate}`} size={46} />
                </div>
              </div>

              <div className="space-y-4 text-sm text-[#0F172A]">
                <div className="font-bold">{lhRecipient}</div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-3 font-semibold">
                  الموضوع: {lhSubject}
                </div>
                <p className="whitespace-pre-line leading-loose text-[#1E293B]">{lhBody}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 items-end gap-4 pt-8 border-t border-[#E2E8F0]">
                <div className="text-xs text-[#475569] space-y-1.5">
                  <div className="font-bold text-[#0F172A]">توقيع رئيس اتحاد الطلبة</div>
                  <div>{presidentName} · {lhCommittee}</div>
                  <div className="h-10 border-b border-dashed border-[#CBD5E1] w-48" />
                </div>
                <div className="flex sm:justify-end">
                  <div className="w-40 h-20 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[11px] text-[#64748B] text-center px-2">
                    <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                    <span>يُختم يدوياً بعد الطباعة</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span>اتحاد طلبة كلية تقنية المعلومات · جامعة سبها · مبنى الأنشطة الطلابية</span>
                <span className="font-mono-tabular" dir="ltr">itsu@it.edu.ly · {lhRef}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: A4 Appreciation Certificate Builder */}
      {activeTab === 'certificate' && canTemplates && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
              بيانات الشهادة التقديرية
            </h2>

            <div>
              <label htmlFor="cert-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                اسم المكرم / المشارك
              </label>
              <input
                id="cert-name"
                type="text"
                value={certRecipient}
                onChange={(e) => setCertRecipient(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="cert-role" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                سبب التكريم / الصفة
              </label>
              <input
                id="cert-role"
                type="text"
                value={certRole}
                onChange={(e) => setCertRole(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="cert-evt" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                الفعالية أو المشروع
              </label>
              <input
                id="cert-evt"
                type="text"
                value={certEvent}
                onChange={(e) => setCertEvent(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="cert-president" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                اسم رئيس اتحاد الطلبة
              </label>
              <input
                id="cert-president"
                type="text"
                value={certPresidentName}
                onChange={(e) => {
                  setCertPresidentEdited(true);
                  setCertPresidentName(e.target.value);
                }}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="cert-head" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                التوقيع الثاني
              </label>
              <input
                id="cert-head"
                type="text"
                value={certCommitteeHead}
                onChange={(e) => setCertCommitteeHead(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <div>
              <label htmlFor="cert-date" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                تاريخ الإصدار
              </label>
              <input
                id="cert-date"
                type="text"
                value={certDate}
                onChange={(e) => setCertDate(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                void handlePrintOfficialTemplate(
                  `شهادة التقدير (${certRecipient})`,
                  certificateRef.current,
                  'a4-landscape'
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>طباعة الشهادة (A4 أفقي)</span>
            </button>
          </div>

          <div className="lg:col-span-8">
            <div
              ref={certificateRef}
              className="relative overflow-hidden bg-white border-4 border-double border-[#0F172A] rounded-xl p-8 sm:p-10 text-center space-y-6"
            >
              <div
                className="pointer-events-none absolute top-0 left-0 w-36 h-36 itsu-dot-grid-sky opacity-70"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-0 right-0 w-36 h-36 itsu-dot-grid-dark opacity-50"
                aria-hidden="true"
              />

              <div className="relative flex items-center justify-between border-b-2 border-[#0284C7]/40 pb-4">
                <ItsuLogo variant="horizontal" theme="dark" />
                <div className="flex items-center gap-3">
                  <div className="text-left text-xs font-mono-tabular text-[#0369A1]">
                    <div className="font-bold">CERT · ITSU · 2026</div>
                    <div className="text-[11px] text-[#475569]">{certDate}</div>
                  </div>
                  <QrCodeSvg value={`ITSU-CERT:${certDate}:${certRecipient}`} size={48} />
                </div>
              </div>

              <div className="relative space-y-2.5 py-3">
                <div className="text-xs font-bold tracking-widest text-[#0369A1]">
                  شهادة شكر وتقدير
                </div>
                <p className="text-sm text-[#475569]">
                  يتقدم اتحاد طلبة كلية تقنية المعلومات بخالص الشكر والتقدير إلى:
                </p>
                <div className="font-display text-3xl font-extrabold text-[#0F172A] py-2">
                  {certRecipient}
                </div>
                <p className="text-sm text-[#0F172A] max-w-xl mx-auto leading-relaxed">
                  {certRole} ضمن فعاليات <strong>{certEvent}</strong>، متمنين له دوام التوفيق والتميز الأكاديمي.
                </p>
              </div>

              <div className="relative grid grid-cols-3 items-end gap-4 pt-6 border-t border-[#E2E8F0] text-xs">
                <div className="text-right space-y-1">
                  <div className="font-bold text-[#0F172A]">رئيس اتحاد الطلبة</div>
                  <div className="text-[#475569]">{certPresidentName}</div>
                  <div className="h-8 border-b border-dashed border-[#CBD5E1] w-36" />
                </div>

                <div className="flex justify-center">
                  <div className="w-32 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] px-2">
                    <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                    <span>يُختم يدوياً</span>
                  </div>
                </div>

                <div className="text-left space-y-1">
                  <div className="font-bold text-[#0F172A]">{certCommitteeHead}</div>
                  <div className="text-[#475569]">{certDate}</div>
                  <div className="h-8 border-b border-dashed border-[#CBD5E1] w-36 mr-auto" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3 (NEW): Official Meeting Minutes A4 */}
      {activeTab === 'minutes' && (canTemplates || canOfficialDocs) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
              حقول محضر الاجتماع الرسمي
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="min-ref" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  الرقم الإشاري للمحضر
                </label>
                <input
                  id="min-ref"
                  type="text"
                  value={minRef}
                  onChange={(e) => setMinRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="min-date" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  تاريخ الاجتماع
                </label>
                <input
                  id="min-date"
                  type="text"
                  value={minDate}
                  onChange={(e) => setMinDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="min-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                عنوان / موضوع الجلسة
              </label>
              <input
                id="min-title"
                type="text"
                value={minTitle}
                onChange={(e) => setMinTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="min-time" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  التوقيت
                </label>
                <input
                  id="min-time"
                  type="text"
                  value={minTime}
                  onChange={(e) => setMinTime(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="min-loc" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  المكان
                </label>
                <input
                  id="min-loc"
                  type="text"
                  value={minLocation}
                  onChange={(e) => setMinLocation(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="min-chair" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  رئيس الجلسة
                </label>
                <input
                  id="min-chair"
                  type="text"
                  value={minChair}
                  onChange={(e) => {
                    setMinChairEdited(true);
                    setMinChair(e.target.value);
                  }}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="min-sec" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  مقرر الجلسة
                </label>
                <input
                  id="min-sec"
                  type="text"
                  value={minSecretary}
                  onChange={(e) => setMinSecretary(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="min-att" className="block text-xs font-semibold text-[#0F172A] mb-1">
                الحضور والمشاركون
              </label>
              <textarea
                id="min-att"
                rows={3}
                value={minAttendees}
                onChange={(e) => setMinAttendees(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="min-dec" className="block text-xs font-semibold text-[#0F172A] mb-1">
                بنود النقاش والقرارات المعتمدة
              </label>
              <textarea
                id="min-dec"
                rows={4}
                value={minDecisions}
                onChange={(e) => setMinDecisions(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="min-next" className="block text-xs font-semibold text-[#0F172A] mb-1">
                التوصيات ومتابعة التنفيذ
              </label>
              <textarea
                id="min-next"
                rows={2}
                value={minNextActions}
                onChange={(e) => setMinNextActions(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  void handlePrintOfficialTemplate(
                    `محضر اجتماع (${minRef})`,
                    minutesRef.current,
                    'a4-portrait'
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>طباعة المحضر A4</span>
              </button>
              {canOfficialDocs && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSaveMinutesToArchive()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                >
                  <Archive className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ في الأرشيف'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div
              ref={minutesRef}
              className="bg-white border border-[#CBD5E1] rounded-xl p-8 sm:p-10 space-y-6"
            >
              <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-4">
                <ItsuLogo
                  variant="horizontal"
                  theme="dark"
                  committeeSubtitle="محضر اجتماع رسمي معتمد"
                />
                <div className="flex items-center gap-3 text-left">
                  <div className="text-xs text-[#475569] space-y-0.5">
                    <div className="font-mono-tabular font-bold text-[#0F172A]">{minRef}</div>
                    <div>{minDate}</div>
                  </div>
                  <QrCodeSvg value={`ITSU-MIN:${minRef}:${minDate}`} size={46} />
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2">
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    {minTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#475569]">
                    <div><strong>التوقيت:</strong> {minTime}</div>
                    <div><strong>المكان:</strong> {minLocation}</div>
                    <div><strong>رئيس الجلسة:</strong> {minChair}</div>
                    <div><strong>مقرر الجلسة:</strong> {minSecretary}</div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-[#0369A1]">أولاً: السادة الحضور</div>
                  <p className="whitespace-pre-line leading-relaxed text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg p-3">
                    {minAttendees}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-[#0369A1]">ثانياً: جدول الأعمال والقرارات المعتمدة</div>
                  <p className="whitespace-pre-line leading-loose text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg p-3.5">
                    {minDecisions}
                  </p>
                </div>

                {minNextActions.trim() && (
                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-[#047857]">ثالثاً: التوصيات وتكليفات المتابعة</div>
                    <p className="whitespace-pre-line leading-relaxed text-[#1E293B] bg-[#ECFDF5]/40 border border-[#A7F3D0] rounded-lg p-3">
                      {minNextActions}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 items-end gap-4 pt-6 border-t border-[#E2E8F0] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">توقيع رئيس الجلسة</div>
                  <div className="text-[#475569]">{minChair}</div>
                  <div className="h-9 border-b border-dashed border-[#CBD5E1]" />
                </div>
                <div className="flex justify-center">
                  <div className="w-32 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] px-2 text-center">
                    <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                    <span>يُختم يدوياً</span>
                  </div>
                </div>
                <div className="space-y-1 text-left">
                  <div className="font-bold text-[#0F172A]">توقيع مقرر الجلسة</div>
                  <div className="text-[#475569]">{minSecretary}</div>
                  <div className="h-9 border-b border-dashed border-[#CBD5E1]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4 (NEW): Activity Budget / Advance Request A4 */}
      {activeTab === 'budget_request' && (canTemplates || canOfficialDocs) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
              استمارة طلب اعتماد ميزانية / سلفة نشاط
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bg-ref" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  الرقم الإشاري
                </label>
                <input
                  id="bg-ref"
                  type="text"
                  value={bgRef}
                  onChange={(e) => setBgRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="bg-date" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  تاريخ الطلب
                </label>
                <input
                  id="bg-date"
                  type="text"
                  value={bgDate}
                  onChange={(e) => setBgDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bg-comm" className="block text-xs font-semibold text-[#0F172A] mb-1">
                اللجنة الطالبة للمخصص
              </label>
              <select
                id="bg-comm"
                value={bgCommittee}
                onChange={(e) => setBgCommittee(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
              >
                {committees.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bg-act" className="block text-xs font-semibold text-[#0F172A] mb-1">
                اسم النشاط أو المشروع
              </label>
              <input
                id="bg-act"
                type="text"
                value={bgActivityTitle}
                onChange={(e) => setBgActivityTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="bg-just" className="block text-xs font-semibold text-[#0F172A] mb-1">
                المبررات والأهداف التنفيذية
              </label>
              <textarea
                id="bg-just"
                rows={2}
                value={bgJustification}
                onChange={(e) => setBgJustification(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            {/* Dynamic Cost Breakdown Rows */}
            <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">
                  بنود التكلفة التقديرية ({bgItems.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddBudgetRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إضافة بند</span>
                </button>
              </div>

              <div className="space-y-2">
                {bgItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      value={item.label}
                      aria-label="وصف البند"
                      onChange={(e) => updateBudgetRow(item.id, { label: e.target.value })}
                      className="col-span-6 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      aria-label="الكمية"
                      onChange={(e) =>
                        updateBudgetRow(item.id, { quantity: Number(e.target.value) || 0 })
                      }
                      className="col-span-2 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-mono-tabular text-center"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={item.unitPrice}
                      aria-label="سعر الوحدة"
                      onChange={(e) =>
                        updateBudgetRow(item.id, { unitPrice: Number(e.target.value) || 0 })
                      }
                      className="col-span-3 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-mono-tabular text-center"
                    />
                    <button
                      type="button"
                      disabled={bgItems.length <= 1}
                      onClick={() => removeBudgetRow(item.id)}
                      aria-label={`حذف ${item.label}`}
                      className="col-span-1 flex justify-center text-[#B91C1C] disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 text-xs font-bold text-[#0F172A]">
                <span>الإجمالي المطلوب اعتماده:</span>
                <span className="font-mono-tabular text-sm text-[#047857]">
                  {budgetTotal.toFixed(2)} د.ل
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void handlePrintOfficialTemplate(
                  `طلب اعتماد ميزانية (${bgRef})`,
                  budgetRef.current,
                  'a4-portrait'
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>طباعة طلب الميزانية A4</span>
            </button>
          </div>

          <div className="lg:col-span-7">
            <div
              ref={budgetRef}
              className="bg-white border border-[#CBD5E1] rounded-xl p-8 sm:p-10 space-y-6"
            >
              <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-4">
                <ItsuLogo
                  variant="horizontal"
                  theme="dark"
                  committeeSubtitle="طلب اعتماد ميزانية / سلفة مالية لنشاط"
                />
                <div className="flex items-center gap-3 text-left">
                  <div className="text-xs text-[#475569] space-y-0.5">
                    <div className="font-mono-tabular font-bold text-[#0F172A]">{bgRef}</div>
                    <div>{bgDate}</div>
                  </div>
                  <QrCodeSvg value={`ITSU-FIN:${bgRef}:${budgetTotal.toFixed(2)}`} size={46} />
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CommitteeMarker committeeName={bgCommittee} compact />
                  <span className="font-mono-tabular font-semibold text-[#475569]">{bgDate}</span>
                </div>
                <div className="font-display text-base font-extrabold text-[#0F172A]">
                  النشاط: {bgActivityTitle}
                </div>
                <p className="text-[#475569] leading-relaxed">{bgJustification}</p>
              </div>

              <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
                <table className="w-full text-right text-xs border-collapse">
                  <thead className="bg-[#0F172A] text-white">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">#</th>
                      <th className="py-2.5 px-3 font-semibold">بيان البند والمستلزمات</th>
                      <th className="py-2.5 px-3 font-semibold">الكمية</th>
                      <th className="py-2.5 px-3 font-semibold">سعر الوحدة</th>
                      <th className="py-2.5 px-3 font-semibold">الإجمالي الفرعي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {bgItems.map((item, idx) => {
                      const sub = (item.quantity || 0) * (item.unitPrice || 0);
                      return (
                        <tr key={item.id}>
                          <td className="py-2.5 px-3 font-mono-tabular text-[#475569]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#0F172A]">{item.label}</td>
                          <td className="py-2.5 px-3 font-mono-tabular text-[#475569]">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular text-[#475569]">
                            {item.unitPrice.toFixed(2)} د.ل
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular font-bold text-[#0F172A]">
                            {sub.toFixed(2)} د.ل
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#ECFDF5]/70 border-t-2 border-[#A7F3D0]">
                      <td colSpan={4} className="py-3 px-4 font-bold text-[#0F172A]">
                        الإجمالي الكلي المطلوب اعتماده
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-sm font-extrabold text-[#047857]">
                        {budgetTotal.toFixed(2)} د.ل
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="grid grid-cols-3 items-end gap-4 pt-6 border-t border-[#E2E8F0] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">رئيس اللجنة الطالبة</div>
                  <div className="text-[#475569]">{bgCommittee}</div>
                  <div className="h-9 border-b border-dashed border-[#CBD5E1]" />
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">اعتماد رئيس الاتحاد</div>
                  <div className="text-[#475569]">{presidentName}</div>
                  <div className="h-9 border-b border-dashed border-[#CBD5E1]" />
                </div>
                <div className="flex justify-end">
                  <div className="w-36 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] px-2 text-center">
                    <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                    <span>واعتماد الصرف المالي</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Digital Identity Studio, Cards, Envelopes, Social & Signage */}
      {activeTab === 'digital_studio' && (canTemplates || canOfficialDocs) && (
        <DigitalAndSignageStudio
          presidentName={presidentName}
          onFeedback={(msg) => setFeedback(msg)}
        />
      )}

      {/* TAB: Field Uniforms, Merch & Press Kit */}
      {activeTab === 'apparel' && (canTemplates || canOfficialDocs) && (
        <ApparelShowcase />
      )}

      {/* TAB 5: 3-Minute Rapid Event Documentation */}
      {activeTab === 'quick_doc' && canOfficialDocs && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 max-w-3xl">
          <form onSubmit={handleQuickDocSubmit} className="space-y-5">
            <div className="border-b border-[#E2E8F0] pb-4">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                نموذج التوثيق السريع للفعاليات (قاعدة الـ 3 دقائق)
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                توثيق فوري بعد انتهاء النشاط يتضمن كشف الحضور الرقمي وبطاقة الخطة والتقييم المختصر لحفظه في الأرشيف السحابي.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qd-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  اسم الفعالية / النشاط
                </label>
                <input
                  id="qd-title"
                  type="text"
                  value={qdTitle}
                  onChange={(e) => setQdTitle(e.target.value)}
                  placeholder="مثال: ورشة عمل Git & GitHub"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="qd-ref" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  الرقم الإشاري
                </label>
                <input
                  id="qd-ref"
                  type="text"
                  value={qdRef}
                  onChange={(e) => {
                    setQdRefEdited(true);
                    setQdRef(e.target.value);
                  }}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="qd-comm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  اللجنة المنفذة
                </label>
                <select
                  id="qd-comm"
                  value={qdCommittee}
                  onChange={(e) => setQdCommittee(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  {committees.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="qd-date" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  تاريخ التنفيذ
                </label>
                <input
                  id="qd-date"
                  type="text"
                  value={qdDate}
                  onChange={(e) => setQdDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="qd-att" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  عدد الحضور الرقمي
                </label>
                <input
                  id="qd-att"
                  type="number"
                  min={1}
                  value={qdAttendance}
                  onChange={(e) => setQdAttendance(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="qd-rat" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  متوسط التقييم (من 5)
                </label>
                <input
                  id="qd-rat"
                  type="text"
                  value={qdRating}
                  onChange={(e) => setQdRating(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="qd-notes" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  ملخص بطاقة الخطة والتنفيذ
                </label>
                <textarea
                  id="qd-notes"
                  rows={3}
                  value={qdPlanNotes}
                  onChange={(e) => setQdPlanNotes(e.target.value)}
                  placeholder="أبرز المخرجات، التوصيات، والمشاركون الرئيسيون..."
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors"
            >
              {submitting ? 'جارٍ الحفظ...' : 'حفظ التوثيق في الأرشيف الرسمي'}
            </button>
          </form>
        </section>
      )}

      {/* TAB 6: Official Archive */}
      {activeTab === 'archive' && canOfficialDocs && (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            الأرشيف السحابي للمراسلات والمحاضر والتوثيق
          </h2>
          {archiveDocs.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="الأرشيف السحابي فارغ حالياً"
              description="تُحفظ هنا محاضر الاجتماعات الرسمية وملفات التوثيق السريع بعد حفظها مباشرة من القوالب."
              actionLabel="توثيق نشاط خلال 3 دقائق"
              onAction={() => setActiveTab('quick_doc')}
              secondaryActionLabel="إعداد محضر اجتماع"
              onSecondaryAction={() => setActiveTab('minutes')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {archiveDocs.map((docItem) => (
                <article
                  key={docItem.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#475569] mb-2">
                      <span className="font-mono-tabular text-[#0369A1] font-semibold">
                        {docItem.refNumber}
                      </span>
                      <span>{docItem.docType}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] mb-1.5">
                      {docItem.title}
                    </h3>
                    <p className="text-[13px] text-[#475569] leading-relaxed">{docItem.summary}</p>
                  </div>
                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                    <span className="text-[#475569]">{docItem.dateLabel}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(docItem)}
                      className="inline-flex items-center gap-1 text-[#0369A1] font-semibold hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>معاينة الترويسة A4</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: Union Plan Export & Printable Guide */}
      {activeTab === 'union_plan' && (canOfficialDocs || canTemplates) && (
        <UnionPlanSection
          unionSettings={unionSettings}
          departments={departments}
          committees={committees}
          taskForces={taskForces}
          initiatives={initiatives}
          safetyValveGovernance={safetyValveGovernance}
          allUsers={allUsers}
          allRoles={allRoles}
          report={report}
          presidentName={presidentName}
        />
      )}

      {/* Preview Modal (No Embedded Seal / Blank Manual Box) */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="official-doc-preview-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-xl max-h-[92vh] overflow-y-auto">
            <div ref={archivePreviewRef} className="space-y-6 bg-white p-2">
              <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-5">
                <ItsuLogo variant="horizontal" theme="dark" committeeSubtitle={previewDoc.committeeName} />
                <div className="flex items-center gap-3 text-left">
                  <div className="text-xs text-[#475569] space-y-1">
                    <div className="font-mono-tabular font-semibold text-[#0F172A]">
                      {previewDoc.refNumber}
                    </div>
                    <div>{previewDoc.dateLabel}</div>
                  </div>
                  <QrCodeSvg value={`ITSU-ARC:${previewDoc.refNumber}`} size={44} />
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4">
                  <div className="text-xs text-[#0369A1] font-semibold mb-1">
                    {previewDoc.docType} · {previewDoc.committeeName}
                  </div>
                  <h3 id="official-doc-preview-title" className="font-display text-lg font-bold text-[#0F172A]">
                    الموضوع: {previewDoc.title}
                  </h3>
                </div>

                <p className="text-sm text-[#0F172A] leading-loose">{previewDoc.summary}</p>
              </div>

              <div className="grid grid-cols-2 items-end gap-4 pt-6 border-t border-[#E2E8F0]">
                <div className="text-xs text-[#475569]">
                  <div className="font-bold text-[#0F172A]">أمانة اتحاد الطلبة</div>
                  <div>كلية تقنية المعلومات (ITSU) · جامعة سبها</div>
                </div>
                <div className="flex justify-end">
                  <div className="w-36 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] px-2 text-center">
                    <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                    <span>يُختم يدوياً عند الطباعة</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="print:hidden flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() =>
                  void handlePrintOfficialTemplate(
                    `الوثيقة المؤرشفة (${previewDoc.refNumber})`,
                    archivePreviewRef.current,
                    'a4-portrait'
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة بصيغة A4</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>إغلاق</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
