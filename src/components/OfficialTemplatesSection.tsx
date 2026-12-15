import {
  Archive,
  CalendarCheck,
  ClipboardList,
  Clock3,
  FileCheck2,
  FileText,
  Lock,
  QrCode,
  ShieldCheck,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { SEED_UNION_SETTINGS } from '../data/seedData';
import {
  createArchiveDocument,
  lookupInitiativePassByCardNumber,
  verifyMembershipCard,
} from '../services/itsuService';
import type {
  ArchiveDocument,
  CardVerification,
  InitiativePass,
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
import { formatFirestoreUiError } from '../utils/errorMessages';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import {
  resolvePrintSettings,
  triggerIsolatedPrint,
} from '../utils/printSystem';
import { SectionVisualBanner } from './SectionVisualBanner';
import {
  canAccessCommitteeTemplates,
  canAccessExecutiveTemplates,
  getVisibleOfficialTemplateTabs,
} from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import type { QrScanOutcome } from './QrAttendanceScanner';
import type { PaperPresetState } from './TemplatePrintToolbar';
import {
  makeDefaultPaper,
  type OfficialTab,
  type OfficialTemplatesSectionProps,
  type TemplateBrandMeta,
} from './templates/templateTypes';

const CommitteeDocsTabs = lazyWithRetry(() =>
  import('./templates/CommitteeDocsTabs').then((m) => ({ default: m.CommitteeDocsTabs }))
);
const OfficialArchiveTab = lazyWithRetry(() =>
  import('./templates/OfficialArchiveTab').then((m) => ({ default: m.OfficialArchiveTab }))
);
const SovereignDocsTabs = lazyWithRetry(() =>
  import('./templates/SovereignDocsTabs').then((m) => ({ default: m.SovereignDocsTabs }))
);

function TemplatesTabFallback() {
  return (
    <div
      role="status"
      className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]"
    >
      <div className="inline-block w-6 h-6 rounded-full border-2 border-[#0284C7] dark:border-[#38BDF8] border-t-transparent animate-spin" />
      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">جارٍ تحميل القالب الرسمي...</div>
    </div>
  );
}

const SOVEREIGN_TABS: ReadonlySet<OfficialTab> = new Set([
  'letterhead',
  'minutes',
  'decision',
  'budget_request',
]);
const COMMITTEE_DOC_TABS: ReadonlySet<OfficialTab> = new Set([
  'invitation',
  'attendance',
  'quick_doc',
]);

export type { OfficialTemplatesSectionProps };

export function OfficialTemplatesSection({
  userUid,
  userRole,
  userCommitteeId = null,
  grantedPermissions,
  committees,
  archiveDocs,
  unionSettings = SEED_UNION_SETTINGS,
  allUsers = [],
  allRoles = [],
  memberDirectory = [],
  initiativeApplications = [],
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
  const brandMeta: TemplateBrandMeta = {
    resolvedUnionName:
      brandIdentity?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات',
    resolvedUnionCode: brandIdentity?.unionCode?.trim() || 'ITSU',
    resolvedInstitution:
      brandIdentity?.institutionLabel?.trim() || 'كلية تقنية المعلومات',
    resolvedUniversity:
      brandIdentity?.universityLabel?.trim() || 'جامعة سبها',
    resolvedEmail: brandIdentity?.officialEmail?.trim() || 'itsu@fit.sebhau.edu.ly',
    presidentName,
  };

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

  // 3. Official Meeting Minutes A4 State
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

  // 4. Activity Budget / Advance Request A4 State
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

  // 5. Administrative Decision / Assignment Order State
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

  // 6. Official Event Invitation / Circular State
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
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center space-y-3">
        <Lock className="w-8 h-8 text-[#475569] dark:text-[#94A3B8] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          القوالب والوثائق الإدارية
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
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
      <div className="space-y-5">
        <SectionVisualBanner
          section="official_templates"
          icon={canOfficialDocs ? ShieldCheck : UserCheck}
          kickerOverride={
            canOfficialDocs
              ? `إدارة الوثائق السيادية وقوالب اللجان · ${brandMeta.resolvedUniversity}`
              : `قوالب اللجان والأنشطة التشغيلية${scopedCommitteeName ? ` — ${scopedCommitteeName}` : ''} · ${brandMeta.resolvedUniversity}`
          }
          titleOverride={
            canOfficialDocs
              ? 'القوالب الإدارية والوثائق الرسمية والأرشيف'
              : 'قوالب اللجان وكشوف الحضور والتوثيق'
          }
          subtitleOverride={
            canOfficialDocs
              ? 'فصل تنظيمي واضح بين قوالب اللجان والأنشطة اليومية وبين الوثائق السيادية للإدارة العليا (الترويسة، القرار الإداري، محضر الاجتماع، طلب الميزانية، والأرشيف).'
              : 'إعداد وطباعة كشوف الحضور بالكاميرا، بطاقات الدعوة والتعميم للأنشطة، وتوثيق الفعاليات بصيغة A4 جاهزة للطباعة والتصدير.'
          }
        />

        {/* Clean Two-Tier Grouped Template Switcher */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Group 1: Operational Committee & Activity Templates */}
          <div
            className={`${
              canOfficialDocs ? 'lg:col-span-5' : 'lg:col-span-12'
            } itsu-card-growth border rounded-xl p-3 space-y-2`}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
                قوالب اللجان والأنشطة التشغيلية
              </span>
              <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">لرؤساء اللجان والإدارة</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                aria-pressed={activeTab === 'attendance'}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                  activeTab === 'attendance'
                    ? 'itsu-btn-growth-gradient border-transparent'
                    : 'itsu-btn-surface-tint'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>كشف حضور (QR)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('invitation')}
                aria-pressed={activeTab === 'invitation'}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                  activeTab === 'invitation'
                    ? 'itsu-btn-growth-gradient border-transparent'
                    : 'itsu-btn-surface-tint'
                }`}
              >
                <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>دعوة وتعميم</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('quick_doc')}
                aria-pressed={activeTab === 'quick_doc'}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                  activeTab === 'quick_doc'
                    ? 'itsu-btn-growth-gradient border-transparent'
                    : 'itsu-btn-surface-tint'
                }`}
              >
                <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>توثيق الـ 3 دقائق</span>
              </button>
            </div>
          </div>

          {/* Group 2: Sovereign Executive Documents */}
          {canOfficialDocs ? (
            <div className="lg:col-span-7 itsu-card-sovereign border rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>الوثائق السيادية للإدارة العليا</span>
                </span>
                <span className="text-[11px] text-[#0369A1] dark:text-[#38BDF8] font-medium">
                  حصرية لرئيس الاتحاد والمخوّل له
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('letterhead')}
                  aria-pressed={activeTab === 'letterhead'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                    activeTab === 'letterhead'
                      ? 'itsu-btn-sovereign-gradient border-transparent'
                      : 'itsu-btn-surface-tint'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>الترويسة الرسمية A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('decision')}
                  aria-pressed={activeTab === 'decision'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                    activeTab === 'decision'
                      ? 'itsu-btn-sovereign-gradient border-transparent'
                      : 'itsu-btn-surface-tint'
                  }`}
                >
                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>قرار إداري</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('minutes')}
                  aria-pressed={activeTab === 'minutes'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                    activeTab === 'minutes'
                      ? 'itsu-btn-sovereign-gradient border-transparent'
                      : 'itsu-btn-surface-tint'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>محضر اجتماع</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('budget_request')}
                  aria-pressed={activeTab === 'budget_request'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                    activeTab === 'budget_request'
                      ? 'itsu-btn-sovereign-gradient border-transparent'
                      : 'itsu-btn-surface-tint'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>طلب ميزانية</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('archive')}
                  aria-pressed={activeTab === 'archive'}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                    activeTab === 'archive'
                      ? 'itsu-btn-sovereign-gradient border-transparent'
                      : 'itsu-btn-surface-tint'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>الأرشيف الرسمي ({archiveDocs.length})</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="lg:col-span-12 flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] px-1">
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

      {isDocQrTab && (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                بيانات موضع رمز QR في المستند الرسمي
              </div>
              <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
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
              className="flex-1 min-w-[200px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs font-mono-tabular text-left"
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
              className="px-3 py-1.5 rounded-lg border border-[#047857] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#047857] dark:text-[#34D399] text-xs font-semibold hover:bg-[#D1FAE5] dark:hover:bg-[#134E4A] whitespace-nowrap"
            >
              رابط موقع الاتحاد
            </button>
            {docQrPayload.trim() && (
              <button
                type="button"
                onClick={() => setDocQrPayload('')}
                className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              >
                تفريغ
              </button>
            )}
          </div>
        </div>
      )}

      <Suspense fallback={<TemplatesTabFallback />}>
        {SOVEREIGN_TABS.has(activeTab) && (
          <SovereignDocsTabs
            activeTab={activeTab}
            canOfficialDocs={canOfficialDocs}
            submitting={submitting}
            docQrPayload={docQrPayload}
            brand={brandMeta}
            committees={committees}
            onPrintTemplate={handlePrintOfficialTemplate}
            letterheadRef={letterheadRef}
            lhPaper={lhPaper}
            setLhPaper={setLhPaper}
            lhRef={lhRef}
            setLhRef={setLhRef}
            lhDate={lhDate}
            setLhDate={setLhDate}
            lhCommittee={lhCommittee}
            setLhCommittee={setLhCommittee}
            lhRecipient={lhRecipient}
            setLhRecipient={setLhRecipient}
            lhSubject={lhSubject}
            setLhSubject={setLhSubject}
            lhBody={lhBody}
            setLhBody={setLhBody}
            minutesRef={minutesRef}
            minPaper={minPaper}
            setMinPaper={setMinPaper}
            minRef={minRef}
            setMinRef={setMinRef}
            minDate={minDate}
            setMinDate={setMinDate}
            minTitle={minTitle}
            setMinTitle={setMinTitle}
            minTime={minTime}
            setMinTime={setMinTime}
            minLocation={minLocation}
            setMinLocation={setMinLocation}
            minChair={minChair}
            onChangeMinChair={(val) => {
              setMinChairEdited(true);
              setMinChair(val);
            }}
            minSecretary={minSecretary}
            setMinSecretary={setMinSecretary}
            minAttendees={minAttendees}
            setMinAttendees={setMinAttendees}
            minDecisions={minDecisions}
            setMinDecisions={setMinDecisions}
            minNextActions={minNextActions}
            setMinNextActions={setMinNextActions}
            onSaveMinutes={handleSaveMinutesToArchive}
            decisionRef={decisionRef}
            decPaper={decPaper}
            setDecPaper={setDecPaper}
            decRef={decRef}
            setDecRef={setDecRef}
            decDate={decDate}
            setDecDate={setDecDate}
            decNumber={decNumber}
            setDecNumber={setDecNumber}
            decTitle={decTitle}
            setDecTitle={setDecTitle}
            decAssignee={decAssignee}
            setDecAssignee={setDecAssignee}
            decPreamble={decPreamble}
            setDecPreamble={setDecPreamble}
            decArticles={decArticles}
            setDecArticles={setDecArticles}
            onSaveDecision={handleSaveDecisionToArchive}
            budgetRef={budgetRef}
            bgPaper={bgPaper}
            setBgPaper={setBgPaper}
            bgRef={bgRef}
            setBgRef={setBgRef}
            bgDate={bgDate}
            setBgDate={setBgDate}
            bgCommittee={bgCommittee}
            setBgCommittee={setBgCommittee}
            bgActivityTitle={bgActivityTitle}
            setBgActivityTitle={setBgActivityTitle}
            bgJustification={bgJustification}
            setBgJustification={setBgJustification}
            bgItems={bgItems}
            budgetTotal={budgetTotal}
            onAddBudgetRow={handleAddBudgetRow}
            onUpdateBudgetRow={updateBudgetRow}
            onRemoveBudgetRow={removeBudgetRow}
          />
        )}

        {COMMITTEE_DOC_TABS.has(activeTab) && (
          <CommitteeDocsTabs
            activeTab={activeTab}
            canCommitteeDocs={canCommitteeDocs}
            canOfficialDocs={canOfficialDocs}
            submitting={submitting}
            docQrPayload={docQrPayload}
            brand={brandMeta}
            committees={committees}
            onPrintTemplate={handlePrintOfficialTemplate}
            invitationRef={invitationRef}
            invPaper={invPaper}
            setInvPaper={setInvPaper}
            invBadge={invBadge}
            setInvBadge={setInvBadge}
            invOrganizers={invOrganizers}
            setInvOrganizers={setInvOrganizers}
            invTarget={invTarget}
            setInvTarget={setInvTarget}
            invTitle={invTitle}
            setInvTitle={setInvTitle}
            invDateLine={invDateLine}
            setInvDateLine={setInvDateLine}
            invVenue={invVenue}
            setInvVenue={setInvVenue}
            invDetails={invDetails}
            setInvDetails={setInvDetails}
            attendanceRef={attendanceRef}
            attPaper={attPaper}
            setAttPaper={setAttPaper}
            attRef={attRef}
            setAttRef={setAttRef}
            attDate={attDate}
            setAttDate={setAttDate}
            attTitle={attTitle}
            setAttTitle={setAttTitle}
            attSupervisor={attSupervisor}
            setAttSupervisor={setAttSupervisor}
            attRows={attRows}
            attIsSample={attIsSample}
            onScanAttendanceQr={handleAttendanceQrScan}
            onAddAttendanceRow={handleAddAttendanceRow}
            onUpdateAttendanceRow={updateAttendanceRow}
            onRemoveAttendanceRow={removeAttendanceRow}
            onResetAttendanceRows={handleResetAttendanceRows}
            onDownloadAttendanceCsv={handleDownloadAttendanceCsv}
            onSaveAttendanceToArchive={handleSaveAttendanceToArchive}
            quickDocRef={quickDocRef}
            qdPaper={qdPaper}
            setQdPaper={setQdPaper}
            qdRef={qdRef}
            onChangeQdRef={(val) => {
              setQdRefEdited(true);
              setQdRef(val);
            }}
            qdTitle={qdTitle}
            setQdTitle={setQdTitle}
            qdCommittee={qdCommittee}
            setQdCommittee={setQdCommittee}
            qdDate={qdDate}
            setQdDate={setQdDate}
            qdAttendance={qdAttendance}
            setQdAttendance={setQdAttendance}
            qdRating={qdRating}
            setQdRating={setQdRating}
            qdPlanNotes={qdPlanNotes}
            setQdPlanNotes={setQdPlanNotes}
            onQuickDocSubmit={handleQuickDocSubmit}
          />
        )}

        {activeTab === 'archive' && (
          <OfficialArchiveTab
            activeTab={activeTab}
            canOfficialDocs={canOfficialDocs}
            archiveDocs={archiveDocs}
            previewDoc={previewDoc}
            setPreviewDoc={setPreviewDoc}
            archivePreviewRef={archivePreviewRef}
            archivePaper={archivePaper}
            setArchivePaper={setArchivePaper}
            brand={brandMeta}
            onNavigateTab={setActiveTab}
            onPrintTemplate={handlePrintOfficialTemplate}
          />
        )}
      </Suspense>
    </div>
  );
}
