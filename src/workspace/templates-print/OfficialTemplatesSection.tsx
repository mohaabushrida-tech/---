/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: OfficialTemplatesSection
 */
import {
  Archive,
  CalendarCheck,
  ClipboardList,
  Clock3,
  Droplets,
  Eye,
  FileCheck2,
  FileText,
  Lock,
  Printer,
  QrCode,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Stamp,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { SEED_UNION_SETTINGS } from '../../data/seedData';
import { SectionLoadingSkeleton } from '../../core/ui/SectionLoadingSkeleton';
import {
  createArchiveDocument,
  lookupInitiativePassByCardNumber,
  verifyMembershipCard,
} from '../../core/services/itsuService';
import type {
  ArchiveDocument,
  CardVerification,
  InitiativePass,
} from '../../types/itsu';
import {
  appendScannedAttendanceRow,
  DEFAULT_SAMPLE_ATTENDANCE_ROWS,
  formatAttendanceSheetCsv,
  resolveAttendanceCandidateFromCardData,
  type AttendanceSheetRow,
} from '../../utils/activities/attendanceSheet';
import { extractCardCodeFromQrPayload, OFFICIAL_PORTAL_URL } from '../../utils/media/cardVerification';
import { parseAttendanceQrPayload } from '../../utils/activities/qrAttendance';
import {
  calculateBudgetRequestTotal,
  type BudgetTemplateItem,
} from '../../utils/committees/committeeIdentity';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { lazyWithRetry } from '../../utils/core/lazyWithRetry';
import {
  resolvePrintSettings,
  triggerIsolatedPrint,
} from '../../utils/media/printSystem';
import {
  clearTemplateDraft,
  loadTemplateDraft,
  saveTemplateDraft,
} from '../../utils/media/templateDrafts';
import { PrinterCalibrationModal } from './PrinterCalibrationModal';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import {
  canAccessCommitteeTemplates,
  canAccessExecutiveTemplates,
  canPrintOfficialDocs,
  getVisibleOfficialTemplateTabs,
} from '../../utils/rbac/rbac';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import type { QrScanOutcome } from '../../core/ui/QrAttendanceScanner';
import type { PaperPresetState } from './TemplatePrintToolbar';
import {
  makeDefaultPaper,
  type OfficialTab,
  type OfficialTemplatesSectionProps,
  type TemplateBrandMeta,
} from './templateTypes';

const CommitteeDocsTabs = lazyWithRetry(() =>
  import('./CommitteeDocsTabs').then((m) => ({ default: m.CommitteeDocsTabs }))
);
const OfficialArchiveTab = lazyWithRetry(() =>
  import('./OfficialArchiveTab').then((m) => ({ default: m.OfficialArchiveTab }))
);
const SovereignDocsTabs = lazyWithRetry(() =>
  import('./SovereignDocsTabs').then((m) => ({ default: m.SovereignDocsTabs }))
);

function TemplatesTabFallback() {
  return (
    <SectionLoadingSkeleton
      variant="panel"
      label="جارٍ تحميل القالب الرسمي..."
    />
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
  events = [],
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
  const canPrintArchiveDocs = canPrintOfficialDocs(userRole, grantedPermissions);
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

  const canViewArchive = canOfficialDocs || canPrintArchiveDocs;

  const [activeTab, setActiveTab] = useState<OfficialTab>(() => {
    if (canOfficialDocs) return 'letterhead';
    if (canCommitteeDocs) return 'attendance';
    if (canPrintArchiveDocs) return 'archive';
    return 'attendance';
  });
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

  const [inkSaver, setInkSaver] = useState(false);
  const [watermarkText, setWatermarkText] = useState('');
  const [showSealSlot, setShowSealSlot] = useState(true);
  const [mobileViewMode, setMobileViewMode] = useState<'edit' | 'preview'>('edit');
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);

  const todayFormatted = new Date().toLocaleDateString('ar-LY', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // 1. Letterhead A4 State (auto-saved draft)
  const defaultLhDraft = {
    lhRef: 'ITSU-IT-2026/022',
    lhDate: todayFormatted,
    lhCommittee: 'المكتب التنفيذي والرئاسة',
    lhRecipient: 'السيد / عميد كلية تقنية المعلومات المحترم',
    lhSubject: 'طلب اعتماد خطة الأنشطة العلمية والتقنية',
    lhBody:
      'تحية طيبة وبعد،\n\nيتشرف اتحاد طلبة كلية تقنية المعلومات بإحالة مقترح جدول الورش التدريبية والندوات العلمية للفصل الدراسي الحالي، راجين من سيادتكم التكرم بالاطلاع والموافقة على حجز القاعات والمعامل الموضحة بالخطة المرفقة.',
    lhAttachments: '',
    lhCcList: '',
    lhClosing: 'وتفضلوا بقبول فائق الاحترام والتقدير،',
  };
  const initialLhDraft = loadTemplateDraft('letterhead', defaultLhDraft);
  const [lhRef, setLhRef] = useState(initialLhDraft.lhRef);
  const [lhDate, setLhDate] = useState(initialLhDraft.lhDate);
  const [lhCommittee, setLhCommittee] = useState(initialLhDraft.lhCommittee);
  const [lhRecipient, setLhRecipient] = useState(initialLhDraft.lhRecipient);
  const [lhSubject, setLhSubject] = useState(initialLhDraft.lhSubject);
  const [lhBody, setLhBody] = useState(initialLhDraft.lhBody);
  const [lhAttachments, setLhAttachments] = useState(initialLhDraft.lhAttachments);
  const [lhCcList, setLhCcList] = useState(initialLhDraft.lhCcList);
  const [lhClosing, setLhClosing] = useState(initialLhDraft.lhClosing);

  // 3. Official Meeting Minutes A4 State (auto-saved draft)
  const defaultMinDraft = {
    minRef: 'ITSU-MIN-2026/004',
    minDate: todayFormatted,
    minTime: '11:00 صباحاً – 12:30 ظهراً',
    minLocation: 'مقر اتحاد الطلبة · كلية تقنية المعلومات',
    minTitle: 'الاجتماع التنسيقي الدوري للجان الاتحاد',
    minChair: presidentName,
    minSecretary: 'أمين سر الاتحاد',
    minAttendees:
      '• رئيس اتحاد الطلبة\n• رؤساء اللجان التخصصية (التقنية، العلمية، الإعلامية، الأنشطة، العلاقات العامة)\n• منسق شؤون الطلبة بالكلية',
    minDecisions:
      '1. اعتماد الجدول الزمني للمبادرات والدورات التدريبية بالرقم الأكاديمي.\n2. تفعيل التوثيق السريع لكل نشاط خلال 24 ساعة من تنفيذه.\n3. تخصيص قاعات المعامل بالتنسيق مع عمادة الكلية.',
    minNextActions:
      '• نشر مواعيد الورش في بوابة الفعاليات قبل 5 أيام على الأقل.\n• رفع تقرير المتابعة الأسبوعي عبر لوحة القيادة.',
  };
  const initialMinDraft = loadTemplateDraft('minutes', defaultMinDraft);
  const [minRef, setMinRef] = useState(initialMinDraft.minRef);
  const [minDate, setMinDate] = useState(initialMinDraft.minDate);
  const [minTime, setMinTime] = useState(initialMinDraft.minTime);
  const [minLocation, setMinLocation] = useState(initialMinDraft.minLocation);
  const [minTitle, setMinTitle] = useState(initialMinDraft.minTitle);
  const [minChair, setMinChair] = useState(initialMinDraft.minChair);
  const [minChairEdited, setMinChairEdited] = useState(initialMinDraft.minChair !== presidentName);
  const [minSecretary, setMinSecretary] = useState(initialMinDraft.minSecretary);
  const [minAttendees, setMinAttendees] = useState(initialMinDraft.minAttendees);
  const [minDecisions, setMinDecisions] = useState(initialMinDraft.minDecisions);
  const [minNextActions, setMinNextActions] = useState(initialMinDraft.minNextActions);

  // 4. Activity Budget / Advance Request A4 State (auto-saved draft)
  const defaultBgCommittee =
    committees.find((c) => c.isActive !== false)?.name ?? 'اللجنة التقنية';
  const defaultBgDraft = {
    bgRef: 'ITSU-FIN-2026/011',
    bgDate: todayFormatted,
    bgCommittee: defaultBgCommittee,
    bgActivityTitle: 'تنظيم معسكر أساسيات الأمن السيبراني',
    bgJustification:
      'تغطية مستلزمات الطباعة الإرشادية وضيافة المدربين والمشاركين وتجهيز شهادات التقدير المعتمدة للطلبة.',
    bgItems: [
      { id: 'bg-1', label: 'طباعة شهادات تقدير ومطويات تعريفية (A4)', quantity: 40, unitPrice: 4 },
      { id: 'bg-2', label: 'ضيافة ومياه للمشاركين والمدربين', quantity: 2, unitPrice: 65 },
      { id: 'bg-3', label: 'مستلزمات قرطاسية وبطاقات تعريف', quantity: 1, unitPrice: 55 },
    ] as BudgetTemplateItem[],
  };
  const initialBgDraft = loadTemplateDraft('budget_request', defaultBgDraft);
  const [bgRef, setBgRef] = useState(initialBgDraft.bgRef);
  const [bgDate, setBgDate] = useState(initialBgDraft.bgDate);
  const [bgCommittee, setBgCommittee] = useState(initialBgDraft.bgCommittee);
  const [bgActivityTitle, setBgActivityTitle] = useState(initialBgDraft.bgActivityTitle);
  const [bgJustification, setBgJustification] = useState(initialBgDraft.bgJustification);
  const [bgItems, setBgItems] = useState<BudgetTemplateItem[]>(
    Array.isArray(initialBgDraft.bgItems) && initialBgDraft.bgItems.length > 0
      ? initialBgDraft.bgItems
      : defaultBgDraft.bgItems
  );

  // 5. Administrative Decision / Assignment Order State (auto-saved draft)
  const defaultDecDraft = {
    decRef: 'ITSU-DEC-2026/009',
    decDate: todayFormatted,
    decNumber: 'قرار إداري رقم (09) لسنة 2026',
    decTitle: 'تشكيل وتكليف فريق التغطية والتوثيق الرقمي للاتحاد',
    decPreamble:
      'بعد الاطلاع على النظام الأساسي لاتحاد طلبة الكلية، وعلى مخرجات اجتماع المكتب التنفيذي الدوري، وبناءً على ما تقتضيه مصلحة العمل الطلابي، تقرر الآتي:',
    decArticles:
      'المادة الأولى: يُكلّف فريق التغطية والتوثيق الرقمي بمتابعة وتوثيق كافة الفعاليات والندوات العلمية المعتمدة.\nالمادة الثانية: تلتزم اللجان المختصة بموافاة الفريق بجدول الأنشطة قبل موعدها بـ 72 ساعة على الأقل.\nالمادة الثالثة: يُعمل بهذا القرار من تاريخ صدوره ويُبلّغ للجهات ذات العلاقة للتنفيذ.',
    decAssignee: 'اللجنة الإعلامية واللجنة التقنية',
  };
  const initialDecDraft = loadTemplateDraft('decision', defaultDecDraft);
  const [decRef, setDecRef] = useState(initialDecDraft.decRef);
  const [decDate, setDecDate] = useState(initialDecDraft.decDate);
  const [decNumber, setDecNumber] = useState(initialDecDraft.decNumber);
  const [decTitle, setDecTitle] = useState(initialDecDraft.decTitle);
  const [decPreamble, setDecPreamble] = useState(initialDecDraft.decPreamble);
  const [decArticles, setDecArticles] = useState(initialDecDraft.decArticles);
  const [decAssignee, setDecAssignee] = useState(initialDecDraft.decAssignee);

  // 6. Official Event Invitation / Circular State (auto-saved draft)
  const defaultInvDraft = {
    invBadge: 'دعوة رسمية معتمدة',
    invTitle: 'ملتقى مشاريع التخرج والابتكار الطلابي 2026',
    invTarget: 'السادة أعضاء هيئة التدريس وطلبة الكلية المحترمون',
    invDateLine: 'الخميس الموافق 18 ديسمبر 2026 · الساعة 10:30 صباحاً',
    invVenue: 'المدرج الرئيسي — مبنى الكلية · جامعة سبها',
    invDetails:
      'يتضمن الملتقى عرضاً لأبرز المشاريع التطبيقية، جلسة حوارية حول فرص التدريب الميداني، وتكريم الفرق البحثية المتميزة.',
    invOrganizers: scopedCommitteeName || 'اللجنة العلمية بالتعاون مع لجنة الأنشطة الطلابية',
  };
  const initialInvDraft = loadTemplateDraft('invitation', defaultInvDraft);
  const [invBadge, setInvBadge] = useState(initialInvDraft.invBadge);
  const [invTitle, setInvTitle] = useState(initialInvDraft.invTitle);
  const [invTarget, setInvTarget] = useState(initialInvDraft.invTarget);
  const [invDateLine, setInvDateLine] = useState(initialInvDraft.invDateLine);
  const [invVenue, setInvVenue] = useState(initialInvDraft.invVenue);
  const [invDetails, setInvDetails] = useState(initialInvDraft.invDetails);
  const [invOrganizers, setInvOrganizers] = useState(initialInvDraft.invOrganizers);

  // 7. Field Attendance & Participation Roster State
  const [attRef, setAttRef] = useState('ITSU-ATT-2026/014');
  const [attTitle, setAttTitle] = useState('كشف الحضور الرسمي — ورشة تطوير الويب والذكاء الاصطناعي');
  const [attDate, setAttDate] = useState(todayFormatted);
  const [attSupervisor, setAttSupervisor] = useState(
    () => (scopedCommitteeName ? `رئيس / منسق ${scopedCommitteeName}` : 'منسق الورشة / أمين اللجنة التقنية')
  );
  const [attRows, setAttRows] = useState<AttendanceSheetRow[]>(DEFAULT_SAMPLE_ATTENDANCE_ROWS);
  const [attIsSample, setAttIsSample] = useState(true);
  const attRowsRef = useRef(attRows);
  const attIsSampleRef = useRef(attIsSample);
  attRowsRef.current = attRows;
  attIsSampleRef.current = attIsSample;

  // 8. 3-Minute Quick Event Doc State (auto-saved draft)
  const defaultQdCommittee =
    scopedCommitteeName ??
    committees.find((c) => c.isActive)?.name ??
    'لجنة الأنشطة والفعاليات الطلابية';
  const defaultQdDraft = {
    qdRef: `ITSU-EVT-2026/${String(archiveDocs.length + 1).padStart(3, '0')}`,
    qdTitle: '',
    qdCommittee: defaultQdCommittee,
    qdDate: todayFormatted,
    qdAttendance: '65',
    qdRating: '4.8',
    qdPlanNotes: '',
  };
  const initialQdDraft = loadTemplateDraft('quick_doc', defaultQdDraft);
  const [qdRef, setQdRef] = useState(initialQdDraft.qdRef);
  const [qdRefEdited, setQdRefEdited] = useState(initialQdDraft.qdRef !== defaultQdDraft.qdRef);
  const [qdTitle, setQdTitle] = useState(initialQdDraft.qdTitle);
  const [qdCommittee, setQdCommittee] = useState(initialQdDraft.qdCommittee);
  const [qdDate, setQdDate] = useState(initialQdDraft.qdDate);
  const [qdAttendance, setQdAttendance] = useState(initialQdDraft.qdAttendance);
  const [qdRating, setQdRating] = useState(initialQdDraft.qdRating);
  const [qdPlanNotes, setQdPlanNotes] = useState(initialQdDraft.qdPlanNotes);

  // Archive Modal & Preview
  const [previewDoc, setPreviewDoc] = useState<ArchiveDocument | null>(null);

  // Auto-save drafts to localStorage
  useEffect(() => {
    saveTemplateDraft('letterhead', {
      lhRef,
      lhDate,
      lhCommittee,
      lhRecipient,
      lhSubject,
      lhBody,
      lhAttachments,
      lhCcList,
      lhClosing,
    });
  }, [lhRef, lhDate, lhCommittee, lhRecipient, lhSubject, lhBody, lhAttachments, lhCcList, lhClosing]);

  useEffect(() => {
    saveTemplateDraft('minutes', {
      minRef,
      minDate,
      minTime,
      minLocation,
      minTitle,
      minChair,
      minSecretary,
      minAttendees,
      minDecisions,
      minNextActions,
    });
  }, [minRef, minDate, minTime, minLocation, minTitle, minChair, minSecretary, minAttendees, minDecisions, minNextActions]);

  useEffect(() => {
    saveTemplateDraft('budget_request', {
      bgRef,
      bgDate,
      bgCommittee,
      bgActivityTitle,
      bgJustification,
      bgItems,
    });
  }, [bgRef, bgDate, bgCommittee, bgActivityTitle, bgJustification, bgItems]);

  useEffect(() => {
    saveTemplateDraft('decision', {
      decRef,
      decDate,
      decNumber,
      decTitle,
      decPreamble,
      decArticles,
      decAssignee,
    });
  }, [decRef, decDate, decNumber, decTitle, decPreamble, decArticles, decAssignee]);

  useEffect(() => {
    saveTemplateDraft('invitation', {
      invBadge,
      invTitle,
      invTarget,
      invDateLine,
      invVenue,
      invDetails,
      invOrganizers,
    });
  }, [invBadge, invTitle, invTarget, invDateLine, invVenue, invDetails, invOrganizers]);

  useEffect(() => {
    saveTemplateDraft('quick_doc', {
      qdRef,
      qdTitle,
      qdCommittee,
      qdDate,
      qdAttendance,
      qdRating,
      qdPlanNotes,
    });
  }, [qdRef, qdTitle, qdCommittee, qdDate, qdAttendance, qdRating, qdPlanNotes]);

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

  if (!canCommitteeDocs && !canPrintArchiveDocs) {
    return (
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center space-y-3">
        <Lock className="w-8 h-8 text-[#475569] dark:text-[#94A3B8] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          القوالب والوثائق الإدارية
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
          هذا القسم مخصص لرؤساء اللجان للوصول إلى قوالب الأنشطة وكشوف الحضور، ولرئاسة الاتحاد والمخوّلين لإصدار الوثائق الرسمية أو طباعتها من الأرشيف.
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
      const summary = `تقرير توثيق فعالية: عدد الحضور الرقمي ${qdAttendance} طالب/طالبة · تقييم المشاركين ${qdRating} من 5 · ملخص التنفيذ: ${qdPlanNotes.trim()}`;
      await createArchiveDocument({
        refNumber: qdRef.trim(),
        title: `توثيق فعالية — ${qdTitle.trim()}`,
        docType: 'تقرير فعالية',
        dateLabel: qdDate.trim(),
        summary: summary.slice(0, 790),
        committeeName: qdCommittee,
        authorUid: userUid,
      });
      setQdTitle('');
      setQdPlanNotes('');
      setQdRefEdited(false);
      setFeedback('تم حفظ تقرير توثيق الفعالية في الأرشيف الرسمي بنجاح.');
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
        docType: 'قرار إداري',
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

  const handleSaveBudgetToArchive = async () => {
    setFeedback(null);
    setErrorMsg(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (bgActivityTitle.trim().length < 3 || bgItems.length === 0) {
      setErrorMsg('يرجى إدخال عنوان النشاط وبند تكلفة واحد على الأقل قبل الحفظ في الأرشيف.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد أرشفة طلب الميزانية',
      message: `سيتم حفظ طلب ميزانية «${bgActivityTitle.trim()}» بإجمالي (${budgetTotal.toFixed(2)} د.ل) بالرقم الإشاري (${bgRef.trim()}).`,
      confirmLabel: 'حفظ الطلب في الأرشيف',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const itemsPreview = bgItems
        .slice(0, 6)
        .map((it) => `${it.label} (${it.quantity}×${it.unitPrice})`)
        .join(' | ');
      const summary = `الإجمالي: ${budgetTotal.toFixed(2)} د.ل · المبرر: ${bgJustification.trim()} · البنود: ${itemsPreview}`;
      await createArchiveDocument({
        refNumber: bgRef.trim(),
        title: `طلب ميزانية: ${bgActivityTitle.trim()}`,
        docType: 'طلب ميزانية',
        dateLabel: bgDate.trim(),
        summary: summary.slice(0, 790),
        committeeName: bgCommittee.trim() || 'المكتب التنفيذي والرئاسة',
        authorUid: userUid,
      });
      setFeedback('تم حفظ طلب الميزانية في الأرشيف السحابي بنجاح.');
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, 'تعذر حفظ طلب الميزانية.'));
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
        docType: 'كشف حضور',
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

  const handlePrintOfficialTemplate = useCallback(
    async (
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
        message: `سيتم طباعة «${label}» على ${resolved.paperName} بمقاس ${resolved.dimensionsLabel} وهامش ${resolved.marginMm} مم ومقياس ${resolved.scalePercent}%${inkSaver ? ' (بوضع توفير الحبر)' : ''}.`,
        confirmLabel: `طباعة ${resolved.shortName}`,
      });
      if (!confirmed) return;
      triggerIsolatedPrint(element, paper.format, paper.custom, { inkSaver });
    },
    [confirm, inkSaver]
  );

  // Intercept Ctrl+P / Cmd+P on templates section to print active fixed sheet cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        const map: Partial<Record<OfficialTab, { label: string; el: HTMLElement | null; paper: PaperPresetState }>> = {
          letterhead: { label: `المراسلة الرسمية (${lhRef})`, el: letterheadRef.current, paper: lhPaper },
          minutes: { label: `محضر اجتماع (${minRef})`, el: minutesRef.current, paper: minPaper },
          decision: { label: `${decNumber} (${decRef})`, el: decisionRef.current, paper: decPaper },
          budget_request: { label: `طلب اعتماد ميزانية (${bgRef})`, el: budgetRef.current, paper: bgPaper },
          invitation: { label: `بطاقة الدعوة (${invTitle})`, el: invitationRef.current, paper: invPaper },
          attendance: { label: `كشف الحضور (${attRef})`, el: attendanceRef.current, paper: attPaper },
          quick_doc: { label: `بطاقة توثيق فعالية (${qdRef})`, el: quickDocRef.current, paper: qdPaper },
        };
        const activeTarget = previewDoc
          ? { label: previewDoc.refNumber, el: archivePreviewRef.current, paper: archivePaper }
          : map[activeTab];
        if (activeTarget?.el) {
          e.preventDefault();
          void handlePrintOfficialTemplate(activeTarget.label, activeTarget.el, activeTarget.paper);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    previewDoc,
    archivePaper,
    lhRef,
    lhPaper,
    minRef,
    minPaper,
    decNumber,
    decRef,
    decPaper,
    bgRef,
    bgPaper,
    invTitle,
    invPaper,
    attRef,
    attPaper,
    qdRef,
    qdPaper,
    handlePrintOfficialTemplate,
  ]);

  const handleResetDraft = (tab: OfficialTab) => {
    clearTemplateDraft(tab);
    if (tab === 'letterhead') {
      setLhRef(defaultLhDraft.lhRef);
      setLhDate(defaultLhDraft.lhDate);
      setLhCommittee(defaultLhDraft.lhCommittee);
      setLhRecipient(defaultLhDraft.lhRecipient);
      setLhSubject(defaultLhDraft.lhSubject);
      setLhBody(defaultLhDraft.lhBody);
      setLhAttachments('');
      setLhCcList('');
      setLhClosing(defaultLhDraft.lhClosing);
    } else if (tab === 'minutes') {
      setMinRef(defaultMinDraft.minRef);
      setMinDate(defaultMinDraft.minDate);
      setMinTime(defaultMinDraft.minTime);
      setMinLocation(defaultMinDraft.minLocation);
      setMinTitle(defaultMinDraft.minTitle);
      setMinChair(presidentName);
      setMinChairEdited(false);
      setMinSecretary(defaultMinDraft.minSecretary);
      setMinAttendees(defaultMinDraft.minAttendees);
      setMinDecisions(defaultMinDraft.minDecisions);
      setMinNextActions(defaultMinDraft.minNextActions);
    } else if (tab === 'decision') {
      setDecRef(defaultDecDraft.decRef);
      setDecDate(defaultDecDraft.decDate);
      setDecNumber(defaultDecDraft.decNumber);
      setDecTitle(defaultDecDraft.decTitle);
      setDecAssignee(defaultDecDraft.decAssignee);
      setDecPreamble(defaultDecDraft.decPreamble);
      setDecArticles(defaultDecDraft.decArticles);
    } else if (tab === 'budget_request') {
      setBgRef(defaultBgDraft.bgRef);
      setBgDate(defaultBgDraft.bgDate);
      setBgCommittee(defaultBgDraft.bgCommittee);
      setBgActivityTitle(defaultBgDraft.bgActivityTitle);
      setBgJustification(defaultBgDraft.bgJustification);
      setBgItems(defaultBgDraft.bgItems);
    } else if (tab === 'invitation') {
      setInvBadge(defaultInvDraft.invBadge);
      setInvOrganizers(defaultInvDraft.invOrganizers);
      setInvTarget(defaultInvDraft.invTarget);
      setInvTitle(defaultInvDraft.invTitle);
      setInvDateLine(defaultInvDraft.invDateLine);
      setInvVenue(defaultInvDraft.invVenue);
      setInvDetails(defaultInvDraft.invDetails);
    } else if (tab === 'quick_doc') {
      setQdRef(defaultQdDraft.qdRef);
      setQdRefEdited(false);
      setQdTitle('');
      setQdCommittee(defaultQdDraft.qdCommittee);
      setQdDate(defaultQdDraft.qdDate);
      setQdAttendance('65');
      setQdRating('4.8');
      setQdPlanNotes('');
    }
    setFeedback('تم استعادة النص الافتراضي للقالب ومسح المسودة المحلية.');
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
              ? `إدارة الوثائق الرسمية وقوالب اللجان · ${brandMeta.resolvedUniversity}`
              : `قوالب اللجان والأنشطة التشغيلية${scopedCommitteeName ? ` — ${scopedCommitteeName}` : ''} · ${brandMeta.resolvedUniversity}`
          }
          titleOverride={
            canOfficialDocs
              ? 'القوالب الإدارية والوثائق الرسمية والأرشيف'
              : 'قوالب اللجان وكشوف الحضور والتوثيق'
          }
          subtitleOverride={
            canOfficialDocs
              ? 'تنظيم واضح بين قوالب اللجان والأنشطة اليومية وبين الوثائق الرسمية للإدارة (الترويسة، القرار الإداري، محضر الاجتماع، طلب الميزانية، والأرشيف).'
              : 'إعداد وطباعة كشوف الحضور بالكاميرا، بطاقات الدعوة والتعميم للأنشطة، وتوثيق الفعاليات بصيغة A4 جاهزة للطباعة والتصدير.'
          }
        />

        {/* Clean Two-Tier Grouped Template Switcher */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Group 1: Operational Committee & Activity Templates */}
          {canCommitteeDocs && (
            <div
              className={`${
                canViewArchive ? 'lg:col-span-5' : 'lg:col-span-12'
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
                  <span>تقرير توثيق فعالية</span>
                </button>
              </div>
            </div>
          )}

          {/* Group 2: Official Executive Documents / Archive Print */}
          {canViewArchive ? (
            <div
              className={`${
                canCommitteeDocs ? 'lg:col-span-7' : 'lg:col-span-12'
              } itsu-card-sovereign border rounded-xl p-3 space-y-2`}
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>
                    {canOfficialDocs ? 'الوثائق الرسمية للإدارة' : 'الأرشيف الرسمي للطباعة'}
                  </span>
                </span>
                <span className="text-[11px] text-[#0369A1] dark:text-[#38BDF8] font-medium">
                  {canOfficialDocs
                    ? 'لرئيس الاتحاد والمخوّل بالإصدار'
                    : 'صلاحية عرض وطباعة الأرشيف فقط'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {canOfficialDocs && (
                  <>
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
                  </>
                )}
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
                الوثائق الرسمية (الترويسة الرسمية، القرار الإداري، محضر الاجتماع، طلب الميزانية، والأرشيف) مخصصة لرئيس الاتحاد والمخوّل له.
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

      {activeTab !== 'archive' && (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Mobile Edit / Preview Mode Toggle (< lg screens) */}
            <div className="flex lg:hidden items-center gap-1.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileViewMode('edit')}
                aria-pressed={mobileViewMode === 'edit'}
                className={`flex-1 sm:flex-initial px-3 py-2 rounded-lg text-xs font-bold border ${
                  mobileViewMode === 'edit'
                    ? 'bg-[#0284C7] text-white border-[#0284C7]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                تحرير البيانات
              </button>
              <button
                type="button"
                onClick={() => setMobileViewMode('preview')}
                aria-pressed={mobileViewMode === 'preview'}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border ${
                  mobileViewMode === 'preview'
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>معاينة الورقة</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowSealSlot((prev) => !prev)}
                aria-pressed={showSealSlot}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                  showSealSlot
                    ? 'bg-[#0284C7] text-white border-[#0284C7]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                <Stamp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ختم الاعتماد</span>
              </button>

              <button
                type="button"
                onClick={() => setInkSaver((prev) => !prev)}
                aria-pressed={inkSaver}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                  inkSaver
                    ? 'bg-[#047857] text-white border-[#047857]'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                <span>توفير الحبر</span>
              </button>

              <button
                type="button"
                onClick={() => setCalibrationOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:border-[#0284C7]"
              >
                <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                <span>معايرة الطابعة</span>
              </button>

              <button
                type="button"
                onClick={() => setFullPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#047857] hover:bg-[#059669] text-white text-[11px] font-bold"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>معاينة كاملة بملء الشاشة</span>
              </button>

              {activeTab !== 'attendance' && (
                <button
                  type="button"
                  onClick={() => handleResetDraft(activeTab)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                  title="حذف المسودة المحفوظة واستعادة النص الافتراضي"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>استعادة النص الافتراضي</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-[#475569] dark:text-[#CBD5E1]">علامة مائية:</span>
              {(['', 'مسودة للمراجعة', 'سري للغاية', 'نسخة معتمدة'] as const).map((wm) => (
                <button
                  key={wm || 'none'}
                  type="button"
                  onClick={() => setWatermarkText(wm)}
                  aria-pressed={watermarkText === wm}
                  className={`px-2 py-1 rounded-md border font-semibold transition-colors ${
                    watermarkText === wm
                      ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-transparent'
                      : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  {wm || 'بدون'}
                </button>
              ))}
              <input
                type="text"
                value={watermarkText}
                aria-label="نص العلامة المائية المخصص"
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="مخصصة..."
                className="w-24 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1 text-[11px]"
              />
            </div>
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
            <span>تُحفظ المسودات تلقائياً في جهازك أثناء الكتابة · اختصار الطباعة السريع Ctrl+P</span>
            <button
              type="button"
              onClick={() => setMobileViewMode('preview')}
              className="lg:hidden inline-flex items-center gap-1 text-[#0284C7] font-bold"
            >
              <Printer className="w-3 h-3" aria-hidden="true" />
              <span>انتقل إلى معاينة الورقة</span>
            </button>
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
            inkSaver={inkSaver}
            onToggleInkSaver={setInkSaver}
            watermarkText={watermarkText}
            showSealSlot={showSealSlot}
            mobileViewMode={mobileViewMode}
            fullPreviewOpen={fullPreviewOpen}
            setFullPreviewOpen={setFullPreviewOpen}
            onOpenCalibration={() => setCalibrationOpen(true)}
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
            lhAttachments={lhAttachments}
            setLhAttachments={setLhAttachments}
            lhCcList={lhCcList}
            setLhCcList={setLhCcList}
            lhClosing={lhClosing}
            setLhClosing={setLhClosing}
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
            onSaveBudget={handleSaveBudgetToArchive}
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
            events={events}
            inkSaver={inkSaver}
            onToggleInkSaver={setInkSaver}
            watermarkText={watermarkText}
            showSealSlot={showSealSlot}
            mobileViewMode={mobileViewMode}
            fullPreviewOpen={fullPreviewOpen}
            setFullPreviewOpen={setFullPreviewOpen}
            onOpenCalibration={() => setCalibrationOpen(true)}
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
            canPrintDocs={canPrintArchiveDocs}
            archiveDocs={archiveDocs}
            previewDoc={previewDoc}
            setPreviewDoc={setPreviewDoc}
            archivePreviewRef={archivePreviewRef}
            archivePaper={archivePaper}
            setArchivePaper={setArchivePaper}
            brand={brandMeta}
            inkSaver={inkSaver}
            onToggleInkSaver={setInkSaver}
            onOpenCalibration={() => setCalibrationOpen(true)}
            onNavigateTab={setActiveTab}
            onPrintTemplate={handlePrintOfficialTemplate}
          />
        )}
      </Suspense>

      <PrinterCalibrationModal
        isOpen={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
      />
    </div>
  );
}
