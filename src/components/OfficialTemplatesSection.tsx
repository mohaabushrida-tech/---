import {
  Archive,
  CalendarCheck,
  ClipboardList,
  Clock3,
  Download,
  FileCheck2,
  FileText,
  Lock,
  Plus,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SEED_UNION_SETTINGS } from '../data/seedData';
import {
  createArchiveDocument,
  lookupInitiativePassByCardNumber,
  verifyMembershipCard,
} from '../services/itsuService';
import type {
  ArchiveDocument,
  CardVerification,
  Committee,
  Initiative,
  InitiativeApplication,
  InitiativePass,
  MemberDirectoryEntry,
  PermissionKey,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import {
  appendScannedAttendanceRow,
  DEFAULT_SAMPLE_ATTENDANCE_ROWS,
  formatAttendanceSheetCsv,
  resolveAttendanceCandidateFromCardData,
  type AttendanceSheetRow,
} from '../utils/attendanceSheet';
import { extractCardCodeFromQrPayload, OFFICIAL_PORTAL_URL } from '../utils/cardVerification';
import { parseAttendanceQrPayload } from '../utils/qrAttendance';
import {
  calculateBudgetRequestTotal,
  type BudgetTemplateItem,
} from '../utils/committeeIdentity';
import type { MonthlyPerformanceReport } from '../utils/metrics';
import { formatFirestoreUiError } from '../utils/errorMessages';
import {
  PRINT_FORMAT_SPECS,
  resolvePrintSettings,
  triggerIsolatedPrint,
  type PrintFormatId,
} from '../utils/printSystem';
import {
  canAccessCommitteeTemplates,
  canAccessExecutiveTemplates,
  getVisibleOfficialTemplateTabs,
  type OfficialTemplateTabId,
} from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { ItsuLogo, QrCodeSvg } from './ItsuBrand';
import { QrAttendanceScanner, type QrScanOutcome } from './QrAttendanceScanner';
import {
  DocumentDimensionFrame,
  TemplatePrintToolbar,
  type PaperPresetState,
} from './TemplatePrintToolbar';

interface OfficialTemplatesSectionProps {
  userUid: string | null;
  userRole: UserRole;
  userCommitteeId?: string | null;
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
  memberDirectory?: MemberDirectoryEntry[];
  initiativeApplications?: InitiativeApplication[];
  report?: MonthlyPerformanceReport | null;
  presidentName?: string;
  onRequireAuth: () => void;
}

type OfficialTab = OfficialTemplateTabId;

function makeDefaultPaper(format: PrintFormatId): PaperPresetState {
  const spec = PRINT_FORMAT_SPECS[format];
  return {
    format,
    custom: {
      widthMm: spec.widthMm,
      heightMm: spec.heightMm,
      marginMm: spec.defaultMarginMm,
      scalePercent: 100,
    },
  };
}

export function OfficialTemplatesSection({
  userUid,
  userRole,
  userCommitteeId = null,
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
  memberDirectory = [],
  initiativeApplications = [],
  report = null,
  presidentName = 'رئيس اتحاد الطلبة',
  onRequireAuth,
}: OfficialTemplatesSectionProps) {
  const confirm = useConfirm();
  const canCommitteeDocs = canAccessCommitteeTemplates(userRole, grantedPermissions);
  const canOfficialDocs = canAccessExecutiveTemplates(userRole, grantedPermissions);
  const visibleTemplateTabs = getVisibleOfficialTemplateTabs(userRole, grantedPermissions);

  const scopedCommitteeName =
    userCommitteeId
      ? committees.find((c) => c.id === userCommitteeId)?.name ?? null
      : null;

  const brandIdentity = unionSettings.brandIdentity;
  const resolvedUnionName =
    brandIdentity?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const resolvedUnionCode = brandIdentity?.unionCode?.trim() || 'ITSU';
  const resolvedInstitution =
    brandIdentity?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const resolvedUniversity =
    brandIdentity?.universityLabel?.trim() || 'جامعة سبها';
  const resolvedEmail = brandIdentity?.officialEmail?.trim() || 'itsu@fit.sebhau.edu.ly';

  const [activeTab, setActiveTab] = useState<OfficialTab>(() =>
    canOfficialDocs ? 'letterhead' : 'attendance'
  );
  const [docQrPayload, setDocQrPayload] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const letterheadRef = useRef<HTMLDivElement>(null);
  const minutesRef = useRef<HTMLDivElement>(null);
  const decisionRef = useRef<HTMLDivElement>(null);
  const invitationRef = useRef<HTMLDivElement>(null);
  const attendanceRef = useRef<HTMLDivElement>(null);
  const budgetRef = useRef<HTMLDivElement>(null);
  const quickDocRef = useRef<HTMLDivElement>(null);
  const archivePreviewRef = useRef<HTMLDivElement>(null);

  // Per-template flexible paper format & custom mm dimensions
  const [lhPaper, setLhPaper] = useState<PaperPresetState>(() => makeDefaultPaper('a4-portrait'));
  const [minPaper, setMinPaper] = useState<PaperPresetState>(() => makeDefaultPaper('a4-portrait'));
  const [decPaper, setDecPaper] = useState<PaperPresetState>(() => makeDefaultPaper('a4-portrait'));
  const [invPaper, setInvPaper] = useState<PaperPresetState>(() => makeDefaultPaper('a5-portrait'));
  const [attPaper, setAttPaper] = useState<PaperPresetState>(() => makeDefaultPaper('a4-portrait'));
  const [bgPaper, setBgPaper] = useState<PaperPresetState>(() => makeDefaultPaper('a4-portrait'));
  const [qdPaper, setQdPaper] = useState<PaperPresetState>(() => makeDefaultPaper('a4-portrait'));
  const [archivePaper, setArchivePaper] = useState<PaperPresetState>(() => makeDefaultPaper('a4-portrait'));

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

  // 5. NEW: Administrative Decision / Assignment Order State
  const [decRef, setDecRef] = useState('ITSU-DEC-2026/009');
  const [decDate, setDecDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [decNumber, setDecNumber] = useState('قرار إداري رقم (09) لسنة 2026');
  const [decTitle, setDecTitle] = useState('تشكيل وتكليف فريق التغطية والتوثيق الرقمي للاتحاد');
  const [decPreamble, setDecPreamble] = useState(
    'بعد الاطلاع على النظام الأساسي لاتحاد طلبة الكلية، وعلى مخرجات اجتماع المكتب التنفيذي الدوري، وبناءً على ما تقتضيه مصلحة العمل الطلابي، تقرر الآتي:'
  );
  const [decArticles, setDecArticles] = useState(
    'المادة الأولى: يُكلّف فريق التغطية والتوثيق الرقمي بمتابعة وتوثيق كافة الفعاليات والندوات العلمية المعتمدة.\nالمادة الثانية: تلتزم اللجان المختصة بموافاة الفريق بجدول الأنشطة قبل موعدها بـ 72 ساعة على الأقل.\nالمادة الثالثة: يُعمل بهذا القرار من تاريخ صدوره ويُبلّغ للجهات ذات العلاقة للتنفيذ.'
  );
  const [decAssignee, setDecAssignee] = useState('اللجنة الإعلامية واللجنة التقنية');

  // 6. NEW: Official Event Invitation / Circular State
  const [invBadge, setInvBadge] = useState('دعوة رسمية معتمدة');
  const [invTitle, setInvTitle] = useState('ملتقى مشاريع التخرج والابتكار الطلابي 2026');
  const [invTarget, setInvTarget] = useState('السادة أعضاء هيئة التدريس وطلبة الكلية المحترمون');
  const [invDateLine, setInvDateLine] = useState('الخميس الموافق 18 ديسمبر 2026 · الساعة 10:30 صباحاً');
  const [invVenue, setInvVenue] = useState('المدرج الرئيسي — مبنى الكلية · جامعة سبها');
  const [invDetails, setInvDetails] = useState(
    'يتضمن الملتقى عرضاً لأبرز المشاريع التطبيقية، جلسة حوارية حول فرص التدريب الميداني، وتكريم الفرق البحثية المتميزة.'
  );
  const [invOrganizers, setInvOrganizers] = useState(
    () => scopedCommitteeName || 'اللجنة العلمية بالتعاون مع لجنة الأنشطة الطلابية'
  );

  // 7. Field Attendance & Participation Roster State
  const [attRef, setAttRef] = useState('ITSU-ATT-2026/014');
  const [attTitle, setAttTitle] = useState('كشف الحضور الرسمي — ورشة تطوير الويب والذكاء الاصطناعي');
  const [attDate, setAttDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [attSupervisor, setAttSupervisor] = useState(
    () => (scopedCommitteeName ? `رئيس / منسق ${scopedCommitteeName}` : 'منسق الورشة / أمين اللجنة التقنية')
  );
  const [attRows, setAttRows] = useState<AttendanceSheetRow[]>(DEFAULT_SAMPLE_ATTENDANCE_ROWS);
  const [attIsSample, setAttIsSample] = useState(true);
  const attRowsRef = useRef(attRows);
  const attIsSampleRef = useRef(attIsSample);
  attRowsRef.current = attRows;
  attIsSampleRef.current = attIsSample;

  // 8. 3-Minute Quick Event Doc State
  const [qdRef, setQdRef] = useState(`ITSU-EVT-2026/00${archiveDocs.length + 1}`);
  const [qdRefEdited, setQdRefEdited] = useState(false);
  const [qdTitle, setQdTitle] = useState('');
  const [qdCommittee, setQdCommittee] = useState(
    () =>
      scopedCommitteeName ??
      committees.find((c) => c.isActive)?.name ??
      'لجنة الأنشطة والفعاليات الطلابية'
  );
  const [qdDate, setQdDate] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [qdAttendance, setQdAttendance] = useState('65');
  const [qdRating, setQdRating] = useState('4.8');
  const [qdPlanNotes, setQdPlanNotes] = useState('');

  // Archive Modal & Preview
  const [previewDoc, setPreviewDoc] = useState<ArchiveDocument | null>(null);

  // Keep activeTab always aligned with user permissions
  useEffect(() => {
    if (visibleTemplateTabs.length > 0 && !visibleTemplateTabs.includes(activeTab)) {
      setActiveTab(visibleTemplateTabs[0]);
    }
  }, [activeTab, visibleTemplateTabs]);

  useEffect(() => {
    if (scopedCommitteeName && userRole === 'committee_head') {
      setQdCommittee(scopedCommitteeName);
      setInvOrganizers(scopedCommitteeName);
      setAttSupervisor(`منسق ${scopedCommitteeName}`);
    }
  }, [scopedCommitteeName, userRole]);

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

  if (!canCommitteeDocs) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-3">
        <Lock className="w-8 h-8 text-[#475569] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-[#0F172A]">
          القوالب والوثائق الإدارية
        </h1>
        <p className="text-sm text-[#475569] max-w-md mx-auto">
          هذا القسم مخصص لرؤساء اللجان للوصول إلى قوالب الأنشطة وكشوف الحضور، ولرئاسة الاتحاد والمخوّلين لإصدار الوثائق السيادية والأرشيف.
        </p>
      </div>
    );
  }

  const budgetTotal = calculateBudgetRequestTotal(bgItems);

  const activeAutoQrPayload =
    activeTab === 'letterhead'
      ? `ITSU-DOC:${lhRef}:${lhDate}`
      : activeTab === 'minutes'
        ? `ITSU-MIN:${minRef}:${minDate}`
        : activeTab === 'decision'
          ? `ITSU-DEC:${decRef}:${decDate}`
          : activeTab === 'invitation'
            ? `ITSU-INV:${invTitle}:${invDateLine}`
            : activeTab === 'attendance'
              ? `ITSU-ATT:${attRef}:${attDate}`
              : activeTab === 'budget_request'
                ? `ITSU-FIN:${bgRef}:${budgetTotal.toFixed(2)}`
                : activeTab === 'quick_doc'
                  ? `ITSU-EVT:${qdRef}:${qdDate}`
                  : '';

  const isDocQrTab =
    activeTab === 'letterhead' ||
    activeTab === 'minutes' ||
    activeTab === 'decision' ||
    activeTab === 'invitation' ||
    activeTab === 'attendance' ||
    activeTab === 'budget_request' ||
    activeTab === 'quick_doc';

  const handleQuickDocSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    if (!canOfficialDocs) {
      setErrorMsg('الحفظ في الأرشيف الرسمي السحابي يقتصر على رئيس الاتحاد والمخوّل له؛ يمكنك طباعة النموذج بصيغة A4 مباشرة.');
      return;
    }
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
      setErrorMsg(formatFirestoreUiError(err, 'تعذر حفظ التوثيق في الأرشيف الرسمي.'));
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
      setErrorMsg(formatFirestoreUiError(err, 'تعذر حفظ محضر الاجتماع في الأرشيف.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDecisionToArchive = async () => {
    setFeedback(null);
    setErrorMsg(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (decTitle.trim().length < 3 || decArticles.trim().length < 5) {
      setErrorMsg('يرجى كتابة عنوان القرار ومواده التنفيذية قبل الحفظ في الأرشيف.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد أرشفة القرار الإداري',
      message: `سيتم حفظ «${decNumber.trim()}» بالرقم الإشاري (${decRef.trim()}) في الأرشيف السحابي الرسمي.`,
      confirmLabel: 'حفظ القرار في الأرشيف',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const summary = `${decNumber.trim()} · الجهة المكلفة: ${decAssignee.trim()} · ${decArticles
        .trim()
        .replace(/\n+/g, ' | ')}`;
      await createArchiveDocument({
        refNumber: decRef.trim(),
        title: `قرار إداري: ${decTitle.trim()}`,
        docType: 'مراسلة رسمية',
        dateLabel: decDate.trim(),
        summary: summary.slice(0, 790),
        committeeName: decAssignee.trim() || 'المكتب التنفيذي والرئاسة',
        authorUid: userUid,
      });
      setFeedback('تم حفظ القرار الإداري في الأرشيف السحابي بنجاح.');
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, 'تعذر حفظ القرار الإداري.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAttendanceRow = () => {
    if (attRowsRef.current.length >= 500) return;
    const base = attIsSampleRef.current ? [] : attRowsRef.current;
    const nextRows = [
      ...base,
      {
        id: `att-${Date.now()}-${base.length + 1}`,
        name: 'اسم مشارك جديد',
        academicId: '20250000',
        unit: 'طالب / مشارك',
        status: 'حاضر',
      },
    ];
    attIsSampleRef.current = false;
    attRowsRef.current = nextRows;
    setAttIsSample(false);
    setAttRows(nextRows);
  };

  const updateAttendanceRow = (
    id: string,
    patch: Partial<Pick<AttendanceSheetRow, 'name' | 'academicId' | 'unit' | 'status'>>
  ) => {
    attIsSampleRef.current = false;
    setAttIsSample(false);
    setAttRows((prev) => {
      const next = prev.map((row) => (row.id === id ? { ...row, ...patch } : row));
      attRowsRef.current = next;
      return next;
    });
  };

  const removeAttendanceRow = (id: string) => {
    attIsSampleRef.current = false;
    setAttIsSample(false);
    setAttRows((prev) => {
      const next = prev.filter((row) => row.id !== id);
      attRowsRef.current = next;
      return next;
    });
  };

  const handleResetAttendanceRows = () => {
    attRowsRef.current = [];
    attIsSampleRef.current = false;
    setAttRows([]);
    setAttIsSample(false);
    setFeedback('تم تفريغ كشف الحضور — شغّل الكاميرا ومرّر البطاقات لإضافتها تلقائياً.');
    setErrorMsg(null);
  };

  const handleAttendanceQrScan = async (rawPayload: string): Promise<QrScanOutcome> => {
    const parsed = parseAttendanceQrPayload(rawPayload);
    const extractedCode = extractCardCodeFromQrPayload(rawPayload);

    let cardVerification: CardVerification | null = null;
    let initiativePass: InitiativePass | null = null;

    if (parsed?.kind === 'initiative_pass') {
      initiativePass = await lookupInitiativePassByCardNumber(
        parsed.cardNumber,
        parsed.initiativeId
      );
    } else if (extractedCode.length >= 4) {
      try {
        cardVerification = await verifyMembershipCard(extractedCode);
      } catch {
        cardVerification = null;
      }
    }

    const resolved = resolveAttendanceCandidateFromCardData({
      rawPayload,
      cardVerification,
      initiativePass,
      allUsers,
      allRoles,
      memberDirectory,
      initiativeApplications,
    });

    if (!resolved.ok) {
      return { ok: false, message: resolved.message };
    }

    const nowTimeLabel = new Date().toLocaleTimeString('ar-LY', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const outcome = appendScannedAttendanceRow({
      currentRows: attRowsRef.current,
      isSampleList: attIsSampleRef.current,
      candidate: resolved.candidate,
      nowTimeLabel,
    });

    attRowsRef.current = outcome.rows;
    attIsSampleRef.current = false;
    setAttRows(outcome.rows);
    setAttIsSample(false);

    if (outcome.duplicate) {
      return {
        ok: true,
        duplicate: true,
        message: `البطاقة مسجلة مسبقاً في الكشف (صف #${outcome.rowNumber}): ${outcome.row.name} — الكاميرا مستمرة للبطاقة التالية.`,
      };
    }

    return {
      ok: true,
      message: `تمت إضافة «${outcome.row.name}» (${outcome.row.academicId}) في الصف #${outcome.rowNumber} تلقائياً${
        outcome.replacedSampleRows ? ' بعد تفريغ بيانات المعاينة' : ''
      }.`,
    };
  };

  const handleSaveAttendanceToArchive = async () => {
    setFeedback(null);
    setErrorMsg(null);
    if (!canOfficialDocs) {
      setErrorMsg('الحفظ في الأرشيف السحابي يقتصر على رئيس الاتحاد والمخوّل له؛ يمكنك طباعة الكشف أو تصديره بصيغة CSV.');
      return;
    }
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (!attTitle.trim() || attRows.length === 0) {
      setErrorMsg('يرجى كتابة عنوان الكشف وإدراج مشارك واحد على الأقل قبل الحفظ في الأرشيف.');
      return;
    }
    const confirmed = await confirm({
      title: 'حفظ كشف الحضور في الأرشيف الرسمي',
      message: `سيتم توثيق «${attTitle.trim()}» بعدد (${attRows.length}) مشارك بالرقم الإشاري (${attRef.trim()}).`,
      confirmLabel: 'حفظ الكشف في الأرشيف',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const namesPreview = attRows
        .slice(0, 8)
        .map((r, i) => `${i + 1}. ${r.name} (${r.academicId})`)
        .join(' | ');
      const extraNote = attRows.length > 8 ? ` ... (+${attRows.length - 8} آخرين)` : '';
      const summary = `عدد الحضور: ${attRows.length} · الإشراف: ${attSupervisor.trim()} · المشاركون: ${namesPreview}${extraNote}`;
      await createArchiveDocument({
        refNumber: attRef.trim(),
        title: attTitle.trim(),
        docType: 'تقرير فعالية',
        dateLabel: attDate.trim(),
        summary: summary.slice(0, 790),
        committeeName: scopedCommitteeName || 'المكتب التنفيذي والرئاسة',
        authorUid: userUid,
      });
      setFeedback(`تم حفظ كشف الحضور (${attRows.length} مشارك) في الأرشيف الرسمي بنجاح.`);
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, 'تعذر حفظ كشف الحضور في الأرشيف.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadAttendanceCsv = () => {
    if (attRows.length === 0) {
      setErrorMsg('الكشف فارغ حالياً — أضف مشاركاً واحداً على الأقل قبل التصدير.');
      return;
    }
    const csvContent = formatAttendanceSheetCsv(attRows, {
      title: attTitle.trim(),
      refNumber: attRef.trim(),
      dateLabel: attDate.trim(),
      supervisor: attSupervisor.trim(),
    });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeRef = (attRef.trim() || 'attendance').replace(/[^a-zA-Z0-9_-]/g, '-');
    link.href = url;
    link.download = `attendance-${safeRef}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setFeedback(`تم تصدير كشف الحضور (${attRows.length} مشارك) إلى ملف CSV بنجاح.`);
  };

  const handlePrintOfficialTemplate = async (
    label: string,
    element: HTMLElement | null,
    paper: PaperPresetState
  ) => {
    if (!element) {
      setErrorMsg('تعذر تجهيز القالب للطباعة حالياً.');
      return;
    }
    const resolved = resolvePrintSettings(paper.format, paper.custom);
    const confirmed = await confirm({
      title: `تأكيد الطباعة (${resolved.shortName})`,
      message: `سيتم طباعة «${label}» على ${resolved.paperName} بمقاس ${resolved.dimensionsLabel} وهامش ${resolved.marginMm} مم ومقياس ${resolved.scalePercent}%.`,
      confirmLabel: `طباعة ${resolved.shortName}`,
    });
    if (!confirmed) return;
    triggerIsolatedPrint(element, paper.format, paper.custom);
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
      {/* Editorial Section Header with Explicit Two-Tier Hierarchy */}
      <div className="border-b border-[#E2E8F0] pb-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0369A1] inline-flex items-center gap-1.5">
              {canOfficialDocs ? (
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {canOfficialDocs
                  ? `إدارة الوثائق السيادية وقوالب اللجان · ${resolvedUniversity}`
                  : `قوالب اللجان والأنشطة التشغيلية${scopedCommitteeName ? ` — ${scopedCommitteeName}` : ''} · ${resolvedUniversity}`}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              {canOfficialDocs
                ? 'القوالب الإدارية والوثائق الرسمية والأرشيف'
                : 'قوالب اللجان وكشوف الحضور والتوثيق'}
            </h1>
            <p className="text-sm text-[#475569] max-w-3xl">
              {canOfficialDocs
                ? 'فصل تنظيمي واضح بين قوالب اللجان والأنشطة اليومية وبين الوثائق السيادية للإدارة العليا (الترويسة، القرار الإداري، محضر الاجتماع، طلب الميزانية، والأرشيف).'
                : 'إعداد وطباعة كشوف الحضور بالكاميرا، بطاقات الدعوة والتعميم للأنشطة، وتوثيق الفعاليات بصيغة A4 جاهزة للطباعة والتصدير.'}
            </p>
          </div>
        </div>

        {/* Clean Two-Tier Grouped Template Switcher */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Group 1: Operational Committee & Activity Templates */}
          <div
            className={`${
              canOfficialDocs ? 'lg:col-span-5' : 'lg:col-span-12'
            } bg-white border border-[#E2E8F0] rounded-xl p-3 space-y-2`}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold text-[#047857]">
                قوالب اللجان والأنشطة التشغيلية
              </span>
              <span className="text-[11px] text-[#64748B]">لرؤساء اللجان والإدارة</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                aria-pressed={activeTab === 'attendance'}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                  activeTab === 'attendance'
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#047857] hover:text-[#0F172A]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>كشف حضور (QR)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('invitation')}
                aria-pressed={activeTab === 'invitation'}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                  activeTab === 'invitation'
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#047857] hover:text-[#0F172A]'
                }`}
              >
                <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>دعوة وتعميم</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('quick_doc')}
                aria-pressed={activeTab === 'quick_doc'}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                  activeTab === 'quick_doc'
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#047857] hover:text-[#0F172A]'
                }`}
              >
                <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>توثيق الـ 3 دقائق</span>
              </button>
            </div>
          </div>

          {/* Group 2: Sovereign Executive Documents — Strictly Visible ONLY to Super Admin / Official Docs Delegates */}
          {canOfficialDocs ? (
            <div className="lg:col-span-7 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-[#0F172A] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>الوثائق السيادية للإدارة العليا</span>
                </span>
                <span className="text-[11px] text-[#0369A1] font-medium">
                  حصرية لرئيس الاتحاد والمخوّل له
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('letterhead')}
                  aria-pressed={activeTab === 'letterhead'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                    activeTab === 'letterhead'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0F172A]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>الترويسة الرسمية A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('decision')}
                  aria-pressed={activeTab === 'decision'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                    activeTab === 'decision'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0F172A]'
                  }`}
                >
                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>قرار إداري</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('minutes')}
                  aria-pressed={activeTab === 'minutes'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                    activeTab === 'minutes'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0F172A]'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>محضر اجتماع</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('budget_request')}
                  aria-pressed={activeTab === 'budget_request'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                    activeTab === 'budget_request'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0F172A]'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>طلب ميزانية</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('archive')}
                  aria-pressed={activeTab === 'archive'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                    activeTab === 'archive'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0F172A]'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>الأرشيف الرسمي ({archiveDocs.length})</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="lg:col-span-12 flex items-center gap-2 text-xs text-[#64748B] px-1">
              <Lock className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
              <span>
                الوثائق السيادية (الترويسة الرسمية، القرار الإداري، محضر الاجتماع، طلب الميزانية، والأرشيف) مخصصة لرئيس الاتحاد والمخوّل له.
              </span>
            </div>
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

      {isDocQrTab && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0F172A]">
                بيانات موضع رمز QR في المستند الرسمي
              </div>
              <div className="text-[11px] text-[#475569]">
                يظهر موضع الرمز جاهزاً في زاوية المستند، وبمجرد إدخال البيانات أو النقر على «صناعة من بيانات النموذج» يُرسم رمز QR فوراً.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 flex-1 lg:max-w-xl">
            <input
              type="text"
              dir="ltr"
              value={docQrPayload}
              aria-label="بيانات رمز QR للمستند الرسمي"
              onChange={(e) => setDocQrPayload(e.target.value)}
              placeholder={`أدخل نص/رابط التوثيق أو اضغط صناعة (${activeAutoQrPayload})`}
              className="flex-1 min-w-[200px] rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-mono-tabular text-left"
            />
            <button
              type="button"
              onClick={() => setDocQrPayload(activeAutoQrPayload)}
              className="px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] whitespace-nowrap"
            >
              صناعة من بيانات النموذج
            </button>
            <button
              type="button"
              onClick={() => setDocQrPayload(OFFICIAL_PORTAL_URL)}
              className="px-3 py-1.5 rounded-lg border border-[#047857] bg-[#ECFDF5] text-[#047857] text-xs font-semibold hover:bg-[#D1FAE5] whitespace-nowrap"
            >
              رابط موقع الاتحاد
            </button>
            {docQrPayload.trim() && (
              <button
                type="button"
                onClick={() => setDocQrPayload('')}
                className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                تفريغ
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: Official Letterhead Builder */}
      {activeTab === 'letterhead' && canOfficialDocs && (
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
            <TemplatePrintToolbar
              value={lhPaper}
              defaultFormat="a4-portrait"
              compact
              onChange={setLhPaper}
              onPrint={() =>
                void handlePrintOfficialTemplate(
                  `المراسلة الرسمية (${lhRef})`,
                  letterheadRef.current,
                  lhPaper
                )
              }
            />
          </div>

          <div className="lg:col-span-7">
            <DocumentDimensionFrame paperState={lhPaper}>
              <div
                ref={letterheadRef}
                className="bg-white border border-[#CBD5E1] rounded-xl space-y-6"
                style={{ padding: 'var(--itsu-preview-pad, 32px)' }}
              >
                <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-5">
                  <ItsuLogo
                    variant="horizontal"
                    theme="dark"
                    brandName={resolvedUnionName}
                    institutionSubtitle={resolvedInstitution}
                    brandCode={resolvedUnionCode}
                    committeeSubtitle={lhCommittee}
                  />
                  <div className="flex items-center gap-3 text-left">
                    <div className="text-xs text-[#475569] space-y-1">
                      <div className="font-mono-tabular font-semibold text-[#0F172A]">{lhRef}</div>
                      <div>{lhDate}</div>
                    </div>
                    <QrCodeSvg value={docQrPayload} size={46} />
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
                  <span>{resolvedUnionName} · {resolvedUniversity} · مبنى الأنشطة الطلابية</span>
                  <span className="font-mono-tabular" dir="ltr">{resolvedEmail} · {lhRef}</span>
                </div>
              </div>
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 2: Official Meeting Minutes A4 */}
      {activeTab === 'minutes' && canOfficialDocs && (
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

            <TemplatePrintToolbar
              value={minPaper}
              defaultFormat="a4-portrait"
              compact
              onChange={setMinPaper}
              onPrint={() =>
                void handlePrintOfficialTemplate(
                  `محضر اجتماع (${minRef})`,
                  minutesRef.current,
                  minPaper
                )
              }
            />

            {canOfficialDocs && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSaveMinutesToArchive()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
              >
                <Archive className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ المحضر في الأرشيف'}</span>
              </button>
            )}
          </div>

          <div className="lg:col-span-7">
            <DocumentDimensionFrame paperState={minPaper}>
              <div
                ref={minutesRef}
                className="bg-white border border-[#CBD5E1] rounded-xl space-y-6"
                style={{ padding: 'var(--itsu-preview-pad, 32px)' }}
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
                    <QrCodeSvg value={docQrPayload} size={46} />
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
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 3B (NEW): Administrative Decision / Official Assignment */}
      {activeTab === 'decision' && canOfficialDocs && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
              إصدار قرار إداري أو تكليف رسمي
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dec-ref" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  الرقم الإشاري
                </label>
                <input
                  id="dec-ref"
                  type="text"
                  value={decRef}
                  onChange={(e) => setDecRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="dec-date" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  تاريخ الصدور
                </label>
                <input
                  id="dec-date"
                  type="text"
                  value={decDate}
                  onChange={(e) => setDecDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="dec-num" className="block text-xs font-semibold text-[#0F172A] mb-1">
                رقم وتصنيف القرار
              </label>
              <input
                id="dec-num"
                type="text"
                value={decNumber}
                onChange={(e) => setDecNumber(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label htmlFor="dec-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                موضوع القرار / التكليف
              </label>
              <input
                id="dec-title"
                type="text"
                value={decTitle}
                onChange={(e) => setDecTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="dec-assignee" className="block text-xs font-semibold text-[#0F172A] mb-1">
                الجهة أو العضو المكلف بالتنفيذ
              </label>
              <input
                id="dec-assignee"
                type="text"
                value={decAssignee}
                onChange={(e) => setDecAssignee(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="dec-pre" className="block text-xs font-semibold text-[#0F172A] mb-1">
                الديباجة والاستناد التنظيمي
              </label>
              <textarea
                id="dec-pre"
                rows={3}
                value={decPreamble}
                onChange={(e) => setDecPreamble(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="dec-art" className="block text-xs font-semibold text-[#0F172A] mb-1">
                مواد القرار التنفيذية
              </label>
              <textarea
                id="dec-art"
                rows={4}
                value={decArticles}
                onChange={(e) => setDecArticles(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            <TemplatePrintToolbar
              value={decPaper}
              defaultFormat="a4-portrait"
              compact
              onChange={setDecPaper}
              onPrint={() =>
                void handlePrintOfficialTemplate(
                  `${decNumber} (${decRef})`,
                  decisionRef.current,
                  decPaper
                )
              }
            />

            {canOfficialDocs && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSaveDecisionToArchive()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
              >
                <Archive className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ القرار في الأرشيف'}</span>
              </button>
            )}
          </div>

          <div className="lg:col-span-7">
            <DocumentDimensionFrame paperState={decPaper}>
              <div
                ref={decisionRef}
                className="bg-white border border-[#CBD5E1] rounded-xl space-y-6"
                style={{ padding: 'var(--itsu-preview-pad, 32px)' }}
              >
                <div className="flex items-start justify-between border-b-2 border-[#0F172A] pb-4">
                  <ItsuLogo variant="horizontal" theme="dark" committeeSubtitle="أمانة الرئاسة · القرارات الإدارية" />
                  <div className="flex items-center gap-3 text-left">
                    <div className="text-xs text-[#475569] space-y-0.5">
                      <div className="font-mono-tabular font-bold text-[#0F172A]">{decRef}</div>
                      <div>{decDate}</div>
                    </div>
                    <QrCodeSvg value={docQrPayload} size={46} />
                  </div>
                </div>

                <div className="text-center space-y-2 py-2 border-b border-[#E2E8F0]">
                  <span className="inline-block px-3 py-1 rounded bg-[#0F172A] text-white text-xs font-bold">
                    {decNumber}
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    بشأن: {decTitle}
                  </h3>
                  <div className="text-xs text-[#0369A1] font-semibold">
                    الجهة المكلفة: {decAssignee}
                  </div>
                </div>

                <p className="text-sm text-[#1E293B] leading-loose">{decPreamble}</p>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2">
                  <div className="text-xs font-bold text-[#047857]">نص المواد المعتمدة</div>
                  <p className="whitespace-pre-line text-sm text-[#0F172A] leading-loose font-medium">
                    {decArticles}
                  </p>
                </div>

                <div className="grid grid-cols-2 items-end gap-4 pt-6 border-t border-[#E2E8F0] text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-[#0F172A]">اعتماد وتوقيع رئيس اتحاد الطلبة</div>
                    <div className="text-[#475569]">{presidentName}</div>
                    <div className="h-10 border-b border-dashed border-[#CBD5E1] w-48" />
                  </div>
                  <div className="flex justify-end">
                    <div className="w-36 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] text-center px-2">
                      <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                      <span>يُختم يدوياً لاعتماد النفاذ</span>
                    </div>
                  </div>
                </div>
              </div>
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 3C: Event Invitation / Official Circular (Default A5 or A4) */}
      {activeTab === 'invitation' && canCommitteeDocs && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
              بطاقة دعوة وتعميم فعالية رسمية
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="inv-badge" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  التصنيف العلوي
                </label>
                <input
                  id="inv-badge"
                  type="text"
                  value={invBadge}
                  onChange={(e) => setInvBadge(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label htmlFor="inv-org" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  الجهة المنظمة
                </label>
                <input
                  id="inv-org"
                  type="text"
                  value={invOrganizers}
                  onChange={(e) => setInvOrganizers(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="inv-target" className="block text-xs font-semibold text-[#0F172A] mb-1">
                الفئة المدعوة
              </label>
              <input
                id="inv-target"
                type="text"
                value={invTarget}
                onChange={(e) => setInvTarget(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="inv-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                عنوان الفعالية / الملتقى
              </label>
              <input
                id="inv-title"
                type="text"
                value={invTitle}
                onChange={(e) => setInvTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="inv-date" className="block text-xs font-semibold text-[#0F172A] mb-1">
                الموعد والتوقيت
              </label>
              <input
                id="inv-date"
                type="text"
                value={invDateLine}
                onChange={(e) => setInvDateLine(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="inv-venue" className="block text-xs font-semibold text-[#0F172A] mb-1">
                المكان والقاعة
              </label>
              <input
                id="inv-venue"
                type="text"
                value={invVenue}
                onChange={(e) => setInvVenue(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="inv-details" className="block text-xs font-semibold text-[#0F172A] mb-1">
                محاور الفعالية ومحتوى الدعوة
              </label>
              <textarea
                id="inv-details"
                rows={3}
                value={invDetails}
                onChange={(e) => setInvDetails(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            <TemplatePrintToolbar
              value={invPaper}
              defaultFormat="a5-portrait"
              compact
              onChange={setInvPaper}
              onPrint={() =>
                void handlePrintOfficialTemplate(
                  `بطاقة الدعوة (${invTitle})`,
                  invitationRef.current,
                  invPaper
                )
              }
            />
          </div>

          <div className="lg:col-span-7">
            <DocumentDimensionFrame paperState={invPaper}>
              <div
                ref={invitationRef}
                className="relative overflow-hidden bg-white border-2 border-[#0F172A] rounded-xl space-y-5"
                style={{ padding: 'var(--itsu-preview-pad, 28px)' }}
              >
                <div className="flex items-center justify-between border-b-2 border-[#0284C7] pb-4">
                  <ItsuLogo
                    variant="horizontal"
                    theme="dark"
                    brandName={resolvedUnionName}
                    institutionSubtitle={resolvedInstitution}
                    brandCode={resolvedUnionCode}
                    committeeSubtitle={invOrganizers}
                  />
                  <span className="px-3 py-1 rounded bg-[#047857] text-white text-[11px] font-bold">
                    {invBadge}
                  </span>
                </div>

                <div className="space-y-2 py-2">
                  <div className="text-xs font-semibold text-[#0369A1]">{invTarget}</div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A] leading-snug">
                    {invTitle}
                  </h3>
                  <p className="text-sm text-[#334155] leading-relaxed">{invDetails}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 text-xs">
                  <div>
                    <div className="font-bold text-[#0F172A] mb-0.5">التاريخ والتوقيت</div>
                    <div className="text-[#475569]">{invDateLine}</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#0F172A] mb-0.5">القاعة والموقع</div>
                    <div className="text-[#475569]">{invVenue}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#E2E8F0]">
                  <div className="text-xs text-[#475569] space-y-0.5">
                    <div className="font-bold text-[#0F172A]">{resolvedUnionName}</div>
                    <div>{resolvedUniversity} · {invOrganizers}</div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="text-[10px] text-[#64748B] text-left">
                      <div className="font-semibold text-[#0F172A]">تأكيد الحضور</div>
                      <div>امسح الرمز ضوئياً</div>
                    </div>
                    <QrCodeSvg value={docQrPayload} size={46} />
                  </div>
                </div>
              </div>
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 3D: Signable Official Attendance & Participation Sheet with Continuous Camera QR Fill */}
      {activeTab === 'attendance' && canCommitteeDocs && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
              إعداد كشف الحضور وتوثيق المشاركين بالكاميرا
            </h2>

            {/* Continuous Camera QR Attendance Scanner */}
            <QrAttendanceScanner
              title="ملء كشف الحضور بالكاميرا (تشغيل متواصل)"
              subtitle="شغّل الكاميرا ومرّر البطاقات تباعاً؛ كل رمز QR يُقرأ يرجع تلقائياً لبيانات البطاقة ويزيد صفاً جديداً في الكشف دون إطفاء الكاميرا."
              placeholder="ITSU-2026-... أو ITSU-INI:... أو رقم القيد"
              submitLabel="إضافة للكشف"
              cameraHint="الكاميرا تبقى شغّالة بشكل متواصل — مرّر البطاقة التالية مباشرة لإضافتها تلقائياً."
              continuousMode
              onScanCode={handleAttendanceQrScan}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="att-ref" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  الرقم الإشاري
                </label>
                <input
                  id="att-ref"
                  type="text"
                  value={attRef}
                  onChange={(e) => setAttRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="att-date" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  التاريخ
                </label>
                <input
                  id="att-date"
                  type="text"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="att-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                عنوان النشاط أو الجلسة
              </label>
              <input
                id="att-title"
                type="text"
                value={attTitle}
                onChange={(e) => setAttTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="att-sup" className="block text-xs font-semibold text-[#0F172A] mb-1">
                مشرف الكشف / مقرر اللجنة
              </label>
              <input
                id="att-sup"
                type="text"
                value={attSupervisor}
                onChange={(e) => setAttSupervisor(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A] font-mono-tabular">
                  {attIsSample
                    ? `معاينة مبدئية (${attRows.length} أمثلة)`
                    : `قائمة الحضور المسجلة (${attRows.length})`}
                </span>
                <div className="flex items-center gap-3">
                  {attRows.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetAttendanceRows}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{attIsSample ? 'تفريغ الأمثلة' : 'تصفير الكشف'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddAttendanceRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] hover:underline whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إضافة يدوية</span>
                  </button>
                </div>
              </div>

              {attRows.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-center text-xs text-[#475569]">
                  الكشف فارغ حالياً — شغّل الكاميرا بالأعلى ومرّر بطاقات الطلبة لإضافة كل بطاقة في صف جديد تلقائياً.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {attRows.map((row, index) => (
                    <div
                      key={row.id}
                      className="p-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-12 gap-1.5 items-center text-xs"
                    >
                      <span className="col-span-1 text-center font-mono-tabular text-[11px] font-bold text-[#64748B]">
                        {index + 1}
                      </span>
                      <input
                        type="text"
                        value={row.name}
                        aria-label="اسم المشارك"
                        onChange={(e) => updateAttendanceRow(row.id, { name: e.target.value })}
                        className="col-span-4 rounded border border-[#CBD5E1] bg-white px-2 py-1"
                      />
                      <input
                        type="text"
                        value={row.academicId}
                        aria-label="الرقم الأكاديمي"
                        onChange={(e) => updateAttendanceRow(row.id, { academicId: e.target.value })}
                        className="col-span-3 rounded border border-[#CBD5E1] bg-white px-2 py-1 font-mono-tabular text-center"
                      />
                      <input
                        type="text"
                        value={row.unit}
                        aria-label="الصفة أو المرحلة"
                        onChange={(e) => updateAttendanceRow(row.id, { unit: e.target.value })}
                        className="col-span-3 rounded border border-[#CBD5E1] bg-white px-2 py-1"
                      />
                      <button
                        type="button"
                        onClick={() => removeAttendanceRow(row.id)}
                        aria-label={`حذف ${row.name}`}
                        className="col-span-1 flex justify-center text-[#B91C1C] hover:text-[#991B1B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                disabled={attRows.length === 0}
                onClick={handleDownloadAttendanceCsv}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:border-[#0284C7] hover:text-[#0369A1] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>تصدير CSV ({attRows.length})</span>
              </button>

              {canOfficialDocs && (
                <button
                  type="button"
                  disabled={submitting || attRows.length === 0}
                  onClick={() => void handleSaveAttendanceToArchive()}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>حفظ كشف الحضور في الأرشيف الرسمي</span>
                </button>
              )}
            </div>

            {!canOfficialDocs && (
              <p className="text-[11px] text-[#64748B]">
                يمكنك طباعة كشف الحضور بصيغة A4 أو تصديره مباشرة كملف CSV؛ الحفظ في الأرشيف السحابي مخصص للرئاسة والمخوّل له.
              </p>
            )}

            <TemplatePrintToolbar
              value={attPaper}
              defaultFormat="a4-portrait"
              compact
              onChange={setAttPaper}
              onPrint={() =>
                void handlePrintOfficialTemplate(
                  `كشف الحضور (${attRef})`,
                  attendanceRef.current,
                  attPaper
                )
              }
            />
          </div>

          <div className="lg:col-span-7">
            <DocumentDimensionFrame paperState={attPaper}>
              <div
                ref={attendanceRef}
                className="bg-white border border-[#CBD5E1] rounded-xl space-y-5"
                style={{ padding: 'var(--itsu-preview-pad, 28px)' }}
              >
                <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-4">
                  <ItsuLogo variant="horizontal" theme="dark" committeeSubtitle="كشف الحضور الرسمي" />
                  <div className="flex items-center gap-3 text-left text-xs text-[#475569]">
                    <div>
                      <div className="font-mono-tabular font-bold text-[#0F172A]">{attRef}</div>
                      <div>{attDate}</div>
                    </div>
                    <QrCodeSvg value={docQrPayload} size={44} />
                  </div>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-[#0F172A]">{attTitle}</h3>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono-tabular text-[#475569]">
                      الإجمالي: <strong className="text-[#0F172A]">{attRows.length}</strong>
                    </span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span className="text-[#0369A1] font-semibold">الإشراف: {attSupervisor}</span>
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead className="bg-[#0F172A] text-white">
                      <tr>
                        <th className="py-2 px-2.5 font-semibold w-8">#</th>
                        <th className="py-2 px-3 font-semibold">الاسم الكامل</th>
                        <th className="py-2 px-3 font-semibold">الرقم الجامعي</th>
                        <th className="py-2 px-3 font-semibold">الصفة / اللجنة</th>
                        <th className="py-2 px-3 font-semibold">الحالة</th>
                        <th className="py-2 px-3 font-semibold w-28">التوقيع</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {attRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 px-4 text-center text-xs text-[#64748B]">
                            لا توجد أسماء مسجلة بعد — مرّر بطاقات QR أمام الكاميرا لتعبئة الجدول تلقائياً.
                          </td>
                        </tr>
                      ) : (
                        attRows.map((row, idx) => (
                          <tr key={row.id}>
                            <td className="py-2.5 px-2.5 font-mono-tabular text-[#475569]">{idx + 1}</td>
                            <td className="py-2.5 px-3 font-semibold text-[#0F172A]">{row.name}</td>
                            <td className="py-2.5 px-3 font-mono-tabular text-[#475569]">{row.academicId}</td>
                            <td className="py-2.5 px-3 text-[#475569]">{row.unit}</td>
                            <td className="py-2.5 px-3 font-semibold text-[#047857]">
                              {row.status}
                              {row.scannedAt ? (
                                <span className="block text-[10px] font-mono-tabular font-normal text-[#64748B]">
                                  {row.scannedAt}
                                </span>
                              ) : null}
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#E2E8F0]" />
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-2 items-end gap-4 pt-4 border-t border-[#E2E8F0] text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-[#0F172A]">اعتماد {attSupervisor}</div>
                    <div className="h-8 border-b border-dashed border-[#CBD5E1] w-44" />
                  </div>
                  <div className="flex justify-end">
                    <div className="w-32 h-14 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] text-center">
                      <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                    </div>
                  </div>
                </div>
              </div>
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 4 (NEW): Activity Budget / Advance Request A4 */}
      {activeTab === 'budget_request' && canOfficialDocs && (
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

            <TemplatePrintToolbar
              value={bgPaper}
              defaultFormat="a4-portrait"
              compact
              onChange={setBgPaper}
              onPrint={() =>
                void handlePrintOfficialTemplate(
                  `طلب اعتماد ميزانية (${bgRef})`,
                  budgetRef.current,
                  bgPaper
                )
              }
            />
          </div>

          <div className="lg:col-span-7">
            <DocumentDimensionFrame paperState={bgPaper}>
              <div
                ref={budgetRef}
                className="bg-white border border-[#CBD5E1] rounded-xl space-y-6"
                style={{ padding: 'var(--itsu-preview-pad, 32px)' }}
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
                  <QrCodeSvg value={docQrPayload} size={46} />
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
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 7: 3-Minute Rapid Event Documentation with Live A4 Preview */}
      {activeTab === 'quick_doc' && canCommitteeDocs && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6">
            <form onSubmit={handleQuickDocSubmit} className="space-y-4">
              <div className="border-b border-[#E2E8F0] pb-3">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  نموذج التوثيق السريع للفعاليات (قاعدة الـ 3 دقائق)
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  توثيق فوري بعد انتهاء النشاط يتضمن عدد الحضور وملخص الخطة للطباعة A4 أو الحفظ السحابي.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="qd-title" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    اسم الفعالية / النشاط
                  </label>
                  <input
                    id="qd-title"
                    type="text"
                    value={qdTitle}
                    onChange={(e) => setQdTitle(e.target.value)}
                    placeholder="مثال: ورشة عمل Git & GitHub"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="qd-ref" className="block text-xs font-semibold text-[#0F172A] mb-1">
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
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="qd-date" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    تاريخ التنفيذ
                  </label>
                  <input
                    id="qd-date"
                    type="text"
                    value={qdDate}
                    onChange={(e) => setQdDate(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="qd-comm" className="block text-xs font-semibold text-[#0F172A] mb-1">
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
                  <label htmlFor="qd-att" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    عدد الحضور الرقمي
                  </label>
                  <input
                    id="qd-att"
                    type="number"
                    min={1}
                    value={qdAttendance}
                    onChange={(e) => setQdAttendance(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="qd-rat" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    متوسط التقييم (من 5)
                  </label>
                  <input
                    id="qd-rat"
                    type="text"
                    value={qdRating}
                    onChange={(e) => setQdRating(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="qd-notes" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    ملخص بطاقة الخطة والتنفيذ
                  </label>
                  <textarea
                    id="qd-notes"
                    rows={4}
                    value={qdPlanNotes}
                    onChange={(e) => setQdPlanNotes(e.target.value)}
                    placeholder="أبرز المخرجات، التوصيات، والمشاركون الرئيسيون..."
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
              </div>

              {canOfficialDocs ? (
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 transition-colors"
                >
                  <Archive className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ التوثيق في الأرشيف الرسمي'}</span>
                </button>
              ) : (
                <p className="text-[11px] text-[#64748B]">
                  الطباعة المباشرة متاحة للجنة عبر شريط الطباعة أدناه؛ الأرشفة السحابية النهائية تقتصر على رئيس الاتحاد والمخوّل له.
                </p>
              )}

              <TemplatePrintToolbar
                value={qdPaper}
                defaultFormat="a4-portrait"
                compact
                onChange={setQdPaper}
                onPrint={() =>
                  void handlePrintOfficialTemplate(
                    `بطاقة توثيق فعالية (${qdRef})`,
                    quickDocRef.current,
                    qdPaper
                  )
                }
              />
            </form>
          </section>

          <div className="lg:col-span-7">
            <DocumentDimensionFrame paperState={qdPaper}>
              <div
                ref={quickDocRef}
                className="bg-white border border-[#CBD5E1] rounded-xl space-y-6"
                style={{ padding: 'var(--itsu-preview-pad, 32px)' }}
              >
                <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-4">
                  <ItsuLogo
                    variant="horizontal"
                    theme="dark"
                    brandName={resolvedUnionName}
                    institutionSubtitle={resolvedInstitution}
                    brandCode={resolvedUnionCode}
                    committeeSubtitle="توثيق فعالية — نموذج الـ 3 دقائق"
                  />
                  <div className="flex items-center gap-3 text-left">
                    <div className="text-xs text-[#475569] space-y-0.5">
                      <div className="font-mono-tabular font-bold text-[#0F172A]">{qdRef}</div>
                      <div>{qdDate}</div>
                    </div>
                    <QrCodeSvg value={docQrPayload || `ITSU-EVT:${qdRef}:${qdDate}`} size={46} />
                  </div>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CommitteeMarker committeeName={qdCommittee} compact />
                    <span className="text-xs font-semibold text-[#047857]">{qdDate}</span>
                  </div>
                  <h3 className="font-display text-xl font-extrabold text-[#0F172A]">
                    {qdTitle.trim() || 'عنوان الفعالية / الورشة التدريبية'}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg border border-[#E2E8F0] bg-white">
                    <div className="text-[#475569] mb-1">عدد الحضور الرقمي الموثق</div>
                    <div className="font-mono-tabular text-xl font-extrabold text-[#0F172A]">
                      {qdAttendance || '0'} طالب وطالبة
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-[#E2E8F0] bg-white">
                    <div className="text-[#475569] mb-1">متوسط رضا وتقييم المشاركين</div>
                    <div className="font-mono-tabular text-xl font-extrabold text-[#047857]">
                      {qdRating || '—'} / 5
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#0369A1]">ملخص التنفيذ والمخرجات</div>
                  <div className="min-h-[110px] rounded-lg border border-[#E2E8F0] bg-white p-4 text-sm text-[#1E293B] whitespace-pre-line leading-loose">
                    {qdPlanNotes.trim() ||
                      'أبرز محاور التنفيذ، المخرجات العلمية، ونتائج التقييم تُعرض هنا جاهزة للاعتماد والطباعة.'}
                  </div>
                </div>

                <div className="grid grid-cols-2 items-end gap-4 pt-6 border-t border-[#E2E8F0] text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-[#0F172A]">توقيع منسق / رئيس اللجنة</div>
                    <div className="text-[#475569]">{qdCommittee}</div>
                    <div className="h-9 border-b border-dashed border-[#CBD5E1] w-48" />
                  </div>
                  <div className="flex justify-end">
                    <div className="w-36 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] px-2 text-center">
                      <span className="font-semibold text-[#475569]">اعتماد اللجنة والاتحاد</span>
                      <span>{resolvedUnionCode} · {resolvedUniversity}</span>
                    </div>
                  </div>
                </div>
              </div>
            </DocumentDimensionFrame>
          </div>
        </div>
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
                <ItsuLogo
                  variant="horizontal"
                  theme="dark"
                  brandName={resolvedUnionName}
                  institutionSubtitle={resolvedInstitution}
                  brandCode={resolvedUnionCode}
                  committeeSubtitle={previewDoc.committeeName}
                />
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
                  <div>{resolvedInstitution} ({resolvedUnionCode}) · {resolvedUniversity}</div>
                </div>
                <div className="flex justify-end">
                  <div className="w-36 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex flex-col items-center justify-center text-[10px] text-[#64748B] px-2 text-center">
                    <span className="font-semibold text-[#475569]">موضع الختم الرسمي</span>
                    <span>يُختم يدوياً عند الطباعة</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="print:hidden space-y-3 pt-4 border-t border-[#E2E8F0]">
              <TemplatePrintToolbar
                value={archivePaper}
                defaultFormat="a4-portrait"
                compact
                onChange={setArchivePaper}
                onPrint={() =>
                  void handlePrintOfficialTemplate(
                    `الوثيقة المؤرشفة (${previewDoc.refNumber})`,
                    archivePreviewRef.current,
                    archivePaper
                  )
                }
              />
              <div className="flex justify-end">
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
        </div>
      )}
    </div>
  );
}
