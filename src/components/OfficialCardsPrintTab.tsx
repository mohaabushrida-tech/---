import {
  Camera,
  Download,
  FileWarning,
  ListChecks,
  Lock,
  Printer,
  RefreshCw,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  issueReplacementCard,
  markOfficialCardDelivered,
  rejectLostCardRequest,
  updateMemberPhotoByOfficial,
  verifyMembershipCardsBatch,
} from '../services/itsuService';
import type {
  LostCardRequest,
  PermissionKey,
  RoleAssignment,
  UserProfile,
  UserRole,
} from '../types/itsu';
import {
  OFFICIAL_PORTAL_URL,
  buildCardSerialQrPayload,
  formatBatchResultsCsv,
  parseBulkCardCodes,
  summarizeBatchResults,
  type BulkCardVerificationItem,
} from '../utils/cardVerification';
import { compressImageFileToDataUrl } from '../utils/imageCompression';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { downloadCr80CardPng, triggerIsolatedPrint } from '../utils/printSystem';
import { canPrintOfficialCards, getRoleLabel } from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { ItsuLogo, ItsuMark, QrCodeSvg } from './ItsuBrand';

interface OfficialCardsPrintTabProps {
  userUid: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  lostCardRequests: LostCardRequest[];
  onFeedback: (message: string) => void;
}

type CardFilter = 'all' | 'ready' | 'delivered' | 'missing_photo';
type CardPrintSide = 'both' | 'front' | 'back';

function OfficialFullCardFrontGraphic({
  member,
  roleTitle,
}: {
  member: UserProfile;
  roleTitle: string;
}) {
  return (
    <div
      className="itsu-cr80-card-surface relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-white aspect-[85.6/54] w-full max-w-[380px] flex flex-col justify-between"
      aria-label={`الوجه الأمامي للبطاقة الرسمية ${member.fullName}`}
    >
      <div
        className="pointer-events-none absolute inset-0 itsu-hex-grid-sky opacity-60"
        aria-hidden="true"
      />

      {/* Top Official Gradient Stripe */}
      <div className="relative itsu-gradient-bg itsu-hex-grid px-3 py-2 flex items-center justify-between gap-2 text-white">
        <ItsuLogo variant="horizontal" appearance="mono-light" compact />
        <div className="text-left shrink-0">
          <div className="font-mono-tabular text-[9.5px] font-bold text-[#BAE6FD]">
            {member.cardNumber}
          </div>
          <div className="text-[8.5px] font-semibold text-[#10B981] whitespace-nowrap">
            عضوية رسمية · 2026 / 2027
          </div>
        </div>
      </div>

      {/* Main Front Content */}
      <div className="relative flex items-center justify-between gap-3 px-3.5 py-2 flex-1">
        <div className="flex items-center gap-2.5 min-w-0">
          {member.photoDataUrl ? (
            <img
              src={member.photoDataUrl}
              alt={`صورة ${member.fullName}`}
              className="w-14 h-[68px] rounded-md object-cover border border-[#CBD5E1] bg-[#F8FAFC] shrink-0"
            />
          ) : (
            <div className="w-14 h-[68px] rounded-md border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center text-[8.5px] text-[#475569] text-center p-1 shrink-0">
              بدون صورة
            </div>
          )}

          <div className="min-w-0 space-y-0.5">
            <div className="font-display text-sm font-extrabold text-[#0F172A] truncate">
              {member.fullName}
            </div>
            <div className="text-[10.5px] font-bold text-[#0369A1] truncate">
              {roleTitle}
            </div>
            <div className="text-[10px] text-[#475569] truncate">
              قسم {member.department}
            </div>
            <div className="font-mono-tabular text-[9.5px] text-[#0F172A] font-semibold">
              القيد: {member.studentId}
            </div>
          </div>
        </div>
      </div>

      {/* Clean Bottom Stripe */}
      <div className="relative px-3.5 py-1.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-[8.5px]">
        <span className="font-semibold text-[#047857]">اتحاد طلبة كلية تقنية المعلومات · جامعة سبها</span>
        <span className="font-mono-tabular font-bold text-[#0369A1]">{member.cardNumber}</span>
      </div>
    </div>
  );
}

function OfficialFullCardBackGraphic({
  member,
}: {
  member: UserProfile;
}) {
  return (
    <div
      className="itsu-cr80-card-surface itsu-gradient-bg itsu-hex-grid relative overflow-hidden rounded-xl border border-[#0F172A] text-white p-3.5 aspect-[85.6/54] w-full max-w-[380px] flex flex-col justify-between"
      aria-label={`الوجه الخلفي للبطاقة الرسمية ${member.fullName}`}
    >
      <div className="relative flex items-center justify-between gap-2 border-b border-white/20 pb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <ItsuMark appearance="mono-light" size={24} />
          <div className="min-w-0">
            <div className="font-display text-[11px] font-bold truncate">
              بطاقة التعريف الرسمية · التحقق الرقمي
            </div>
            <div className="text-[8.5px] text-[#BAE6FD] truncate">
              اتحاد طلبة كلية تقنية المعلومات · جامعة سبها
            </div>
          </div>
        </div>
        <span className="font-mono-tabular text-[9px] font-bold text-[#10B981] shrink-0">
          ITSU · BACK
        </span>
      </div>

      <div className="relative flex items-center justify-between gap-3 py-1.5">
        <div className="min-w-0 space-y-1 text-[9px] text-[#E2E8F0] leading-relaxed">
          <div className="font-bold text-white text-[10px]">
            تُقرأ بالماسح الضوئي للتحقق من سريان العضوية
          </div>
          <p>• هذه البطاقة ملك لاتحاد طلبة كلية تقنية المعلومات.</p>
          <p>• تُبرز لإثبات الصفة الطلابية والعضوية النشطة في الفعاليات.</p>
          <p>• يُرجى تسليمها لأمانة الاتحاد في حال العثور عليها.</p>
        </div>

        <div className="bg-white p-1.5 rounded-lg shrink-0 shadow-xs">
          <QrCodeSvg value={buildCardSerialQrPayload(member.cardNumber)} size={54} />
        </div>
      </div>

      <div className="relative pt-1.5 border-t border-white/20 flex items-center justify-between text-[8.5px] font-mono-tabular">
        <span className="text-white font-bold">SERIAL: {member.cardNumber}</span>
        <span className="text-[#BAE6FD]" dir="ltr">itsu@fit.sebhau.edu.ly</span>
      </div>
    </div>
  );
}

export function OfficialCardsPrintTab({
  userUid,
  userRole,
  grantedPermissions,
  allUsers,
  allRoles,
  lostCardRequests,
  onFeedback,
}: OfficialCardsPrintTabProps) {
  const confirm = useConfirm();
  const canPrint = canPrintOfficialCards(userRole, grantedPermissions);
  const [filter, setFilter] = useState<CardFilter>('all');
  const [cardSide, setCardSide] = useState<CardPrintSide>('both');
  const [selectedPrintUid, setSelectedPrintUid] = useState<string | null>(null);
  const [batchUids, setBatchUids] = useState<string[]>([]);
  const [printMode, setPrintMode] = useState<'single' | 'batch'>('single');
  const [lostNotes, setLostNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [batchVerifyInput, setBatchVerifyInput] = useState('');
  const [batchVerifyLoading, setBatchVerifyLoading] = useState(false);
  const [batchVerifyError, setBatchVerifyError] = useState<string | null>(null);
  const [batchVerifyResults, setBatchVerifyResults] = useState<BulkCardVerificationItem[] | null>(null);
  const [batchVerifyFilter, setBatchVerifyFilter] = useState<'all' | 'active' | 'issues'>('all');
  const singleCardPrintRef = useRef<HTMLDivElement>(null);
  const singleBackWrapperRef = useRef<HTMLDivElement>(null);
  const batchCardPrintRef = useRef<HTMLDivElement>(null);
  const batchSheetRef = useRef<HTMLDivElement>(null);

  const batchSummary = useMemo(
    () => (batchVerifyResults ? summarizeBatchResults(batchVerifyResults) : null),
    [batchVerifyResults]
  );

  const filteredBatchVerifyResults = useMemo(() => {
    if (!batchVerifyResults) return [];
    if (batchVerifyFilter === 'active') {
      return batchVerifyResults.filter((item) => item.outcome === 'active');
    }
    if (batchVerifyFilter === 'issues') {
      return batchVerifyResults.filter((item) => item.outcome !== 'active');
    }
    return batchVerifyResults;
  }, [batchVerifyResults, batchVerifyFilter]);

  const handleBatchVerifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBatchVerifyError(null);
    const parsedCodes = parseBulkCardCodes(batchVerifyInput, 100);
    if (parsedCodes.length === 0) {
      setBatchVerifyError('يرجى إدخال رمز بطاقة واحد على الأقل (مفصولة بسطر جديد أو فاصلة).');
      return;
    }
    setBatchVerifyLoading(true);
    try {
      const res = await verifyMembershipCardsBatch(batchVerifyInput);
      setBatchVerifyResults(res);
      setBatchVerifyFilter('all');
    } catch (err) {
      setBatchVerifyError(formatFirestoreUiError(err, 'تعذر فحص دفعة البطاقات.'));
    } finally {
      setBatchVerifyLoading(false);
    }
  };

  const handleExportBatchCsv = () => {
    if (!batchVerifyResults || batchVerifyResults.length === 0) return;
    const csvContent = `\uFEFF${formatBatchResultsCsv(filteredBatchVerifyResults)}`;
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

  if (!canPrint) {
    return (
      <div className="p-6 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#475569] flex items-center gap-2">
        <Lock className="w-4 h-4 text-[#0369A1] shrink-0" aria-hidden="true" />
        <span>
          البطاقة الرسمية الكاملة وطباعتها للتسليم يداً بيد وإدارة طلبات بدل الفاقد محصورة في رئيس الاتحاد أو المخوّل بإذن «طباعة وإصدار البطاقات الكاملة».
        </span>
      </div>
    );
  }

  const approvedMembers = allUsers.filter(
    (u) => u.membershipStatus === 'active' && u.cardNumber !== 'PENDING-0000'
  );

  const filteredMembers = approvedMembers.filter((m) => {
    if (filter === 'ready') return Boolean(m.photoDataUrl) && !m.cardDelivered;
    if (filter === 'delivered') return Boolean(m.cardDelivered);
    if (filter === 'missing_photo') return !m.photoDataUrl;
    return true;
  });

  const getRoleForUser = (uid: string): UserRole =>
    allRoles.find((r) => r.uid === uid)?.role ?? 'student';

  const handleIssueReplacement = async (req: LostCardRequest) => {
    if (!userUid) return;
    const member = allUsers.find((u) => u.uid === req.applicantUid);
    if (!member) {
      onFeedback('تعذر العثور على ملف العضو صاحب الطلب.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد إصدار بطاقة بديلة وإلغاء السابقة',
      message: `سيتم إلغاء الرمز السابق (${req.oldCardNumber}) للعضو «${req.applicantName}» وإصدار رقم بطاقة جديد. هل تريد المتابعة؟`,
      confirmLabel: 'اعتماد وإصدار البطاقة',
    });
    if (!confirmed) return;

    setBusyId(req.id);
    try {
      const newNum = await issueReplacementCard({
        request: req,
        user: member,
        userRole: getRoleForUser(member.uid),
        reviewerUid: userUid,
        reviewNote: lostNotes[req.id],
      });
      setSelectedPrintUid(member.uid);
      setPrintMode('single');
      onFeedback(
        `تم إلغاء الرمز السابق (${req.oldCardNumber}) وإصدار البطاقة الجديدة برقم ${newNum} جاهزة للطباعة والتسليم يداً بيد.`
      );
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر إصدار البطاقة البديلة.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectLost = async (req: LostCardRequest) => {
    if (!userUid) return;
    const confirmed = await confirm({
      title: 'تأكيد رفض طلب البطاقة البديلة',
      message: `هل أنت متأكد من رفض طلب البطاقة البديلة للعضو «${req.applicantName}»؟`,
      confirmLabel: 'رفض الطلب',
      tone: 'danger',
    });
    if (!confirmed) return;

    setBusyId(req.id);
    try {
      await rejectLostCardRequest({
        requestId: req.id,
        reviewerUid: userUid,
        reviewNote: lostNotes[req.id],
      });
      onFeedback(`تم رفض طلب البطاقة البديلة للعضو ${req.applicantName}.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر رفض طلب البطاقة البديلة.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkDelivered = async (member: UserProfile) => {
    if (!userUid) return;
    const confirmed = await confirm({
      title: 'تأكيد توثيق التسليم يداً بيد',
      message: `هل تؤكد تسليم البطاقة الرسمية (${member.cardNumber}) للعضو «${member.fullName}» يداً بيد؟`,
      confirmLabel: 'توثيق التسليم',
    });
    if (!confirmed) return;

    setBusyId(member.uid);
    try {
      await markOfficialCardDelivered({
        user: member,
        lostCardRequests,
        reviewerUid: userUid,
      });
      onFeedback(`تم توثيق تسليم البطاقة (${member.cardNumber}) للعضو ${member.fullName} يداً بيد.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر توثيق تسليم البطاقة.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleOfficialPhotoUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    member: UserProfile
  ) => {
    setPhotoUploadError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const confirmed = await confirm({
      title: 'تأكيد تحديث الصورة الشخصية للبطاقة',
      message: `هل تؤكد اعتماد هذه الصورة الشخصية في ملف البطاقة الرسمية للعضو «${member.fullName}»؟`,
      confirmLabel: 'حفظ الصورة',
    });
    if (!confirmed) return;

    setBusyId(member.uid);
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth: 480,
        maxLength: 220000,
      });
      await updateMemberPhotoByOfficial(member.uid, compressed);
      onFeedback(`تم تحديث الصورة الشخصية لبطاقة العضو ${member.fullName}.`);
    } catch (err) {
      setPhotoUploadError(formatFirestoreUiError(err, 'تعذر رفع الصورة.'));
    } finally {
      setBusyId(null);
    }
  };

  const triggerSinglePrint = async (uid: string, format: 'cr80-card' | 'cr80-sheet' = 'cr80-card') => {
    const member = approvedMembers.find((m) => m.uid === uid);
    const sideLabel =
      cardSide === 'both' ? 'الوجهان (صفحتان)' : cardSide === 'front' ? 'الوجه الأمامي' : 'الوجه الخلفي';
    const confirmed = await confirm({
      title:
        format === 'cr80-card'
          ? `طباعة بمقاس البطاقة الفعلي CR80 — ${sideLabel}`
          : 'طباعة / تجميع على ورقة A4 (اختياري)',
      message:
        format === 'cr80-card'
          ? `سيتم طباعة البطاقة الرسمية للعضو «${member?.fullName ?? 'المحدد'}» بمقاس 85.6 × 54 مم (${sideLabel}) مباشرة دون ورقة A4.`
          : `سيتم تجهيز البطاقة للعضو «${member?.fullName ?? 'المحدد'}» على ورقة A4 بمقاس قص 85.6 × 54 مم.`,
      confirmLabel: 'متابعة للطباعة / PDF',
    });
    if (!confirmed) return;
    setSelectedPrintUid(uid);
    setPrintMode('single');
    setTimeout(() => {
      if (singleCardPrintRef.current) {
        triggerIsolatedPrint(singleCardPrintRef.current, format);
      }
    }, 60);
  };

  const triggerBatchPrint = async (format: 'cr80-card' | 'cr80-sheet' = 'cr80-card') => {
    if (batchUids.length === 0) return;
    const confirmed = await confirm({
      title:
        format === 'cr80-card'
          ? 'طباعة الدفعة بمقاس البطاقة الفعلي CR80 (85.6×54 مم)'
          : 'تأكيد طباعة الدفعة على ورق A4 (اختياري)',
      message:
        format === 'cr80-card'
          ? `سيتم توليد صفحات بمقاس البطاقة الفعلي (85.6 × 54 مم) للدفعة المحددة (${batchUids.length} عضو) جاهزة لطابعات البطاقات أو PDF مباشر.`
          : `سيتم تجميع الدفعة المحددة (${batchUids.length} عضو) داخل ورق A4 للقص اليدوي.`,
      confirmLabel: 'طباعة الدفعة',
    });
    if (!confirmed) return;
    setPrintMode('batch');
    setTimeout(() => {
      const target = format === 'cr80-card' ? batchCardPrintRef.current : batchSheetRef.current;
      if (target) {
        triggerIsolatedPrint(target, format);
      }
    }, 60);
  };

  const handleDownloadCardPng = async (member: UserProfile, side: 'front' | 'back') => {
    const qrSvgEl = singleBackWrapperRef.current?.querySelector('svg[data-qr="1"], svg:not([data-mark="1"])') as
      | SVGSVGElement
      | null;
    const allSvgs = singleBackWrapperRef.current?.querySelectorAll('svg');
    const resolvedQrSvg =
      (allSvgs && allSvgs.length > 0 ? (allSvgs[allSvgs.length - 1] as SVGSVGElement) : qrSvgEl) ??
      null;

    const ok = await downloadCr80CardPng({
      side,
      filename: `ITSU-Card-${member.cardNumber}-${side}`,
      fullName: member.fullName,
      roleTitle: getRoleLabel(getRoleForUser(member.uid)),
      department: member.department,
      studentId: member.studentId,
      cardNumber: member.cardNumber,
      photoDataUrl: member.photoDataUrl,
      qrSvgElement: resolvedQrSvg,
    });
    if (ok) {
      onFeedback(
        `تم تصدير ${side === 'front' ? 'الوجه الأمامي' : 'الوجه الخلفي'} للبطاقة (${member.cardNumber}) بصيغة PNG عالية الدقة (85.6×54 مم).`
      );
    }
  };

  const toggleBatchUid = (uid: string) => {
    setBatchUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const activeSingleMember =
    approvedMembers.find((m) => m.uid === selectedPrintUid) ?? filteredMembers[0] ?? null;

  const batchMembers = approvedMembers.filter((m) => batchUids.includes(m.uid));
  const pendingLostRequests = lostCardRequests.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-8">
      {/* 1. Lost / New Card Requests Queue */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileWarning className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              طلبات إخراج بطاقة جديدة / بدل فاقد
            </h2>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-[#0369A1]">
            طلبات جديدة: {pendingLostRequests.length}
          </span>
        </div>

        {lostCardRequests.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#475569]">
            لا توجد طلبات بطاقات بديلة أو جديدة مسجلة حالياً.
          </div>
        ) : (
          <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
            {lostCardRequests.map((req) => {
              const member = allUsers.find((u) => u.uid === req.applicantUid);
              const previewPhoto =
                req.photoChoice === 'new_photo' ? req.newPhotoDataUrl : member?.photoDataUrl;

              return (
                <article key={req.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      {previewPhoto ? (
                        <img
                          src={previewPhoto}
                          alt={`صورة ${req.applicantName}`}
                          className="w-14 h-16 rounded-lg object-cover border border-[#CBD5E1] shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center text-[9px] text-[#475569] text-center p-1 shrink-0">
                          بدون صورة
                        </div>
                      )}
                      <div className="space-y-1 text-xs">
                        <div className="font-display text-sm font-bold text-[#0F172A]">
                          {req.applicantName}
                        </div>
                        <div className="font-mono-tabular text-[#475569]">
                          الرمز السابق: <strong className="text-[#B91C1C]">{req.oldCardNumber}</strong>
                          {req.newCardNumber && (
                            <>
                              {' '}
                              → الجديد: <strong className="text-[#047857]">{req.newCardNumber}</strong>
                            </>
                          )}
                        </div>
                        <div className="text-[#0369A1] font-semibold">
                          خيار الصورة:{' '}
                          {req.photoChoice === 'new_photo'
                            ? 'صورة شخصية جديدة مرفقة'
                            : 'استخدام الصورة الشخصية القديمة'}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold ${
                        req.status === 'delivered'
                          ? 'text-[#047857]'
                          : req.status === 'issued'
                            ? 'text-[#0369A1]'
                            : req.status === 'rejected'
                              ? 'text-[#B91C1C]'
                              : 'text-[#B45309]'
                      }`}
                    >
                      {req.status === 'delivered'
                        ? 'تم التسليم يداً بيد'
                        : req.status === 'issued'
                          ? 'تم الإصدار وإلغاء القديم'
                          : req.status === 'rejected'
                            ? 'مرفوض'
                            : 'قيد المراجعة'}
                    </span>
                  </div>

                  <p className="text-xs text-[#475569]">
                    <strong className="text-[#0F172A]">سبب الطلب:</strong> {req.reason}
                  </p>

                  {req.status === 'pending' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                      <input
                        type="text"
                        value={lostNotes[req.id] ?? ''}
                        onChange={(e) =>
                          setLostNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="ملاحظة إدارية (اختياري)..."
                        className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => void handleIssueReplacement(req)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>اعتماد وإلغاء القديم وإصدار بطاقة جديدة</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => void handleRejectLost(req)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>رفض</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Official Full Card Printing & Hand-to-Hand Delivery Desk */}
      <section className="pt-6 border-t border-[#E2E8F0] space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              مكتب طباعة البطاقات الرسمية ذات الوجهين (CR80 85.6 × 54 مم)
            </h2>
            <p className="text-xs text-[#475569]">
              تُطبع البطاقة الرسمية بوجهين بمقاس البطاقة الفعلي (85.6×54 مم) مباشرة للطابعات أو PDF/PNG بدون إجبار ورق A4.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'ready', label: 'جاهزة للتسليم' },
                { id: 'delivered', label: 'تم تسليمها' },
                { id: 'missing_photo', label: 'تنتظر الصورة' },
              ] as { id: CardFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold border transition-colors ${
                  filter === f.id
                    ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                    : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                }`}
              >
                {f.label}
              </button>
            ))}

            <button
              type="button"
              disabled={batchUids.length === 0}
              onClick={() => void triggerBatchPrint('cr80-card')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-[13px] font-semibold hover:bg-[#1E293B] disabled:opacity-40"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة الدفعة CR80 ({batchUids.length})</span>
            </button>
            {batchUids.length > 0 && (
              <button
                type="button"
                onClick={() => void triggerBatchPrint('cr80-sheet')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[11px] font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                <span>شيت A4 للقص (اختياري)</span>
              </button>
            )}
          </div>
        </div>

        {photoUploadError && (
          <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            {photoUploadError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Members List */}
          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
            {filteredMembers.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#475569]">
                لا يوجد أعضاء مطابقون لهذا التصنيف حالياً.
              </div>
            ) : (
              filteredMembers.map((member) => {
                const isSelectedBatch = batchUids.includes(member.uid);
                const isActivePreview = activeSingleMember?.uid === member.uid;
                return (
                  <div
                    key={member.uid}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isActivePreview ? 'bg-[#F8FAFC]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelectedBatch}
                        onChange={() => toggleBatchUid(member.uid)}
                        aria-label={`تحديد ${member.fullName} للطباعة المجمعة`}
                        className="rounded border-[#CBD5E1]"
                      />
                      {member.photoDataUrl ? (
                        <img
                          src={member.photoDataUrl}
                          alt={member.fullName}
                          className="w-11 h-14 rounded-md object-cover border border-[#CBD5E1] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-14 rounded-md border border-dashed border-[#CBD5E1] bg-white flex items-center justify-center text-[9px] text-[#475569] text-center shrink-0">
                          بلا صورة
                        </div>
                      )}

                      <div className="min-w-0 space-y-0.5 text-xs">
                        <div className="font-bold text-[#0F172A] truncate">{member.fullName}</div>
                        <div className="font-mono-tabular text-[#0369A1]">
                          {member.cardNumber}
                        </div>
                        <div
                          className={`text-[11px] font-semibold ${
                            member.cardDelivered
                              ? 'text-[#047857]'
                              : member.photoDataUrl
                                ? 'text-[#0284C7]'
                                : 'text-[#B45309]'
                          }`}
                        >
                          {member.cardDelivered
                            ? 'تم التسليم يداً بيد'
                            : member.photoDataUrl
                              ? 'جاهزة للطباعة والتسليم'
                              : 'ينتظر رفع الصورة الشخصية'}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                        title="رفع أو تحديث الصورة الشخصية من المكتب"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>{member.photoDataUrl ? 'تحديث صورة' : 'إرفاق صورة'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => void handleOfficialPhotoUpload(e, member)}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPrintUid(member.uid);
                          setPrintMode('single');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                      >
                        معاينة
                      </button>

                      <button
                        type="button"
                        onClick={() => void triggerSinglePrint(member.uid)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>طباعة</span>
                      </button>

                      {!member.cardDelivered && (
                        <button
                          type="button"
                          disabled={busyId === member.uid}
                          onClick={() => void handleMarkDelivered(member)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                        >
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>توثيق التسليم يداً بيد</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Official Two-Sided Printable Card Preview */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  معاينة البطاقة الرسمية (وجهان · 85.6 × 54 مم)
                </h3>
                <p className="text-[11px] text-[#475569]">
                  البطاقة المطبوعة تصدر بوجهين منفصلين بمقاس البطاقة الفعلي
                </p>
              </div>
              {activeSingleMember && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void triggerSinglePrint(activeSingleMember.uid, 'cr80-card')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-[#1E293B]"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>طباعة CR80 (85.6×54 مم)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void triggerSinglePrint(activeSingleMember.uid, 'cr80-sheet')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-[11px] font-semibold text-[#475569] hover:text-[#0F172A]"
                  >
                    <span>A4 للقص (اختياري)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Print Side Mode Selector */}
            <div className="grid grid-cols-3 gap-1.5 bg-[#F8FAFC] p-1 rounded-lg border border-[#E2E8F0] text-[11px]">
              {(
                [
                  { id: 'both', label: 'الوجهان معاً' },
                  { id: 'front', label: 'الأمامي فقط' },
                  { id: 'back', label: 'الخلفي فقط' },
                ] as { id: CardPrintSide; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCardSide(opt.id)}
                  className={`py-1.5 px-2 rounded-md font-bold transition-colors ${
                    cardSide === opt.id
                      ? 'bg-[#0284C7] text-white'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {activeSingleMember ? (
              <div className="space-y-4">
                <div ref={singleCardPrintRef} className="itsu-cr80-print-stack space-y-3">
                  {(cardSide === 'both' || cardSide === 'front') && (
                    <div className="itsu-cr80-print-page space-y-1">
                      <div className="print:hidden text-[11px] font-bold text-[#0369A1]">
                        الوجه الأمامي (بيانات العضو)
                      </div>
                      <OfficialFullCardFrontGraphic
                        member={activeSingleMember}
                        roleTitle={getRoleLabel(getRoleForUser(activeSingleMember.uid))}
                      />
                    </div>
                  )}
                  {(cardSide === 'both' || cardSide === 'back') && (
                    <div ref={singleBackWrapperRef} className="itsu-cr80-print-page space-y-1">
                      <div className="print:hidden text-[11px] font-bold text-[#047857]">
                        الوجه الخلفي (التحقق QR والبصمة السداسية)
                      </div>
                      <OfficialFullCardBackGraphic member={activeSingleMember} />
                    </div>
                  )}
                </div>

                {/* High-Res PNG Export Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => void handleDownloadCardPng(activeSingleMember, 'front')}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>تصدير PNG الأمامي</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadCardPng(activeSingleMember, 'back')}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                    <span>تصدير PNG الخلفي</span>
                  </button>
                </div>

                <div className="text-xs text-[#475569] flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                  <span>حالة التسليم الفعلي</span>
                  <strong
                    className={
                      activeSingleMember.cardDelivered ? 'text-[#047857]' : 'text-[#B45309]'
                    }
                  >
                    {activeSingleMember.cardDelivered
                      ? 'تم التسليم يداً بيد'
                      : 'بانتظار التسليم يداً بيد'}
                  </strong>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#475569]">
                اختر عضواً من القائمة لمعاينة بطاقته الرسمية ذات الوجهين وطباعتها.
              </p>
            )}
          </div>
        </div>

        {/* Batch Preview & Hidden Native CR80 Print Stack */}
        {batchMembers.length > 0 && (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
              <div className="text-xs font-bold text-[#0F172A]">
                معاينة الدفعة المحددة ({batchMembers.length} عضو · مقاس البطاقة 85.6 × 54 مم)
              </div>
              <span className="text-[11px] font-mono-tabular text-[#0369A1]">
                {printMode === 'batch' ? 'جاهز للطباعة المجمعة CR80' : 'محدد للدفعة'}
              </span>
            </div>

            {/* Optional A4 Cutting Sheet Source */}
            <div
              ref={batchSheetRef}
              className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-2"
            >
              {batchMembers.map((member) => (
                <div key={member.uid} className="space-y-2">
                  {(cardSide === 'both' || cardSide === 'front') && (
                    <OfficialFullCardFrontGraphic
                      member={member}
                      roleTitle={getRoleLabel(getRoleForUser(member.uid))}
                    />
                  )}
                  {(cardSide === 'both' || cardSide === 'back') && (
                    <OfficialFullCardBackGraphic member={member} />
                  )}
                </div>
              ))}
            </div>

            {/* Native CR80 Multi-Page Print Stack */}
            <div className="hidden" aria-hidden="true">
              <div ref={batchCardPrintRef} className="itsu-cr80-print-stack">
                {batchMembers.map((member) => (
                  <div key={member.uid} className="contents">
                    {(cardSide === 'both' || cardSide === 'front') && (
                      <div className="itsu-cr80-print-page">
                        <OfficialFullCardFrontGraphic
                          member={member}
                          roleTitle={getRoleLabel(getRoleForUser(member.uid))}
                        />
                      </div>
                    )}
                    {(cardSide === 'both' || cardSide === 'back') && (
                      <div className="itsu-cr80-print-page">
                        <OfficialFullCardBackGraphic member={member} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Authorized Staff Batch Card Verification Panel (Up to 100 Codes + CSV Export) */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
        <div className="border-b border-[#E2E8F0] pb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#047857]">أداة المراجعة والتسليم الإداري</div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              التحقق الجماعي من صلاحية البطاقات (حتى 100 كود)
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              الصق قائمة من أكواد البطاقات لفحص حالتها دفعة واحدة وتصدير التقرير بصيغة CSV (مخصص لفريق البطاقات فقط).
            </p>
          </div>
        </div>

        <form onSubmit={handleBatchVerifySubmit} className="space-y-3" noValidate>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="admin-batch-verify-codes" className="text-xs font-semibold text-[#0F172A]">
              قائمة أكواد البطاقات أو محتويات QR
            </label>
            <button
              type="button"
              onClick={() =>
                setBatchVerifyInput(
                  approvedMembers
                    .slice(0, 5)
                    .map((m) => m.cardNumber)
                    .join('\n') || 'ITSU-2026-0001'
                )
              }
              className="text-[11px] font-semibold text-[#0369A1] hover:underline"
            >
              تعبئة من البطاقات المعتمدة
            </button>
          </div>
          <textarea
            id="admin-batch-verify-codes"
            rows={4}
            dir="ltr"
            value={batchVerifyInput}
            onChange={(e) => setBatchVerifyInput(e.target.value)}
            placeholder={`ITSU-2026-0001\nITSU-2026-0002\n${OFFICIAL_PORTAL_URL}?verify=ITSU-2026-0003`}
            className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-xs font-mono-tabular text-left focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono-tabular text-[#475569]">
              الأكواد المستخرجة للفحص: {parseBulkCardCodes(batchVerifyInput, 100).length} / 100
            </span>
            <button
              type="submit"
              disabled={batchVerifyLoading}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg itsu-btn-growth-gradient text-white text-xs font-semibold disabled:opacity-50"
            >
              <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{batchVerifyLoading ? 'جارٍ فحص الدفعة...' : 'فحص الدفعة الآن'}</span>
            </button>
          </div>
        </form>

        {batchVerifyError && (
          <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            {batchVerifyError}
          </div>
        )}

        {batchSummary && batchVerifyResults && (
          <div className="space-y-3 pt-1">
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

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="inline-flex items-center gap-1">
                {[
                  { id: 'all', label: `الكل (${batchVerifyResults.length})` },
                  { id: 'active', label: `السارية (${batchSummary.active})` },
                  {
                    id: 'issues',
                    label: `مشاكل / غير موجودة (${batchVerifyResults.length - batchSummary.active})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBatchVerifyFilter(f.id as 'all' | 'active' | 'issues')}
                    className={`px-2.5 py-1 rounded border font-semibold ${
                      batchVerifyFilter === f.id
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
                  {filteredBatchVerifyResults.map((item) => {
                    const badge =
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
                          <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${badge.cls}`}>
                            {badge.text}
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
      </section>
    </div>
  );
}
