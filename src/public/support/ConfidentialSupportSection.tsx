/**
 * بوابة الطلبة العامة · الشكاوى والدعم السري
 * أبرز الصادرات: ConfidentialSupportSection
 */
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  MessageSquare,
  Printer,
  Search,
  Send,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  createSupportTicket,
  lookupSupportTracker,
  sendSupportMessage,
  subscribeSupportTicketMessages,
  updateSupportTicketStatus,
} from '../../core/services/itsuService';
import type {
  PermissionKey,
  SupportMessage,
  SupportTicket,
  SupportTracker,
  UserRole,
} from '../../types/itsu';
import { getSupportTicketAvailableActions } from '../../utils/core/actionStates';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';
import {
  hasAnySupportUnitAccess,
  hasSupportChannelAccess,
  validateSupportMessageInput,
} from '../../utils/rbac/rbac';
import {
  formatSupportSubject,
  parseSupportSubject,
  SUPPORT_CATEGORIES,
  SUPPORT_URGENCY_LEVELS,
  type SupportCategory,
  type SupportUrgency,
} from '../../utils/communications/supportFormatting';
import {
  buildSupportTimeline,
  evaluateSupportResponseSla,
  formatSupportReceiptText,
  sortOfficerTickets,
  summarizeOfficerSupportQueue,
} from '../../utils/communications/supportJourney';
import { checkSupportCooldown } from '../../utils/communications/supportSecurity';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { SupportPrivacyIllustration } from '../../core/ui/ExplanatoryVisuals';
import { MembershipJourneyTimeline } from '../membership/MembershipJourneyTimeline';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import { useToast } from '../../core/ui/ToastProvider';

interface ConfidentialSupportSectionProps {
  tickets: SupportTicket[];
  userUid: string | null;
  userName?: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
}

interface SavedPublicReceipt {
  id: string;
  subject: string;
  channelType: SupportTicket['channelType'];
  receiptCode: string;
  category?: SupportCategory;
  urgency?: SupportUrgency;
  createdAt?: string;
}

const PUBLIC_RECEIPTS_STORAGE_KEY = 'itsu_public_tickets_v1';
const LAST_SUPPORT_SUBMIT_MS_KEY = 'itsu_last_support_submit_ms';

function loadSavedReceipts(): SavedPublicReceipt[] {
  try {
    const raw = window.localStorage.getItem(PUBLIC_RECEIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ConfidentialSupportSection({
  tickets,
  userUid,
  userName,
  userRole,
  grantedPermissions,
}: ConfidentialSupportSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const receiptPrintRef = useRef<HTMLDivElement>(null);

  const canManageSupport =
    Boolean(userUid) && hasAnySupportUnitAccess(userRole, grantedPermissions);
  const canManageMaleChannel =
    Boolean(userUid) && hasSupportChannelAccess(userRole, grantedPermissions, 'male_affairs');
  const canManageFemaleChannel =
    Boolean(userUid) && hasSupportChannelAccess(userRole, grantedPermissions, 'female_affairs');

  const [channelFilter, setChannelFilter] = useState<'all' | 'male_affairs' | 'female_affairs'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_review' | 'resolved'>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'urgent'>('all');
  const [officerSort, setOfficerSort] = useState<'priority' | 'newest'>('priority');
  const [officerSearch, setOfficerSearch] = useState('');

  // Mandatory explicit choice — neither channel is pre-selected by default
  const [channelType, setChannelType] = useState<SupportTicket['channelType'] | null>(null);
  const [category, setCategory] = useState<SupportCategory>('أكاديمي');
  const [urgency, setUrgency] = useState<SupportUrgency>('عادي');
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [latestReceipt, setLatestReceipt] = useState<SavedPublicReceipt | null>(null);
  const [copiedReceiptField, setCopiedReceiptField] = useState<'all' | 'id' | 'code' | null>(null);
  const [copiedSavedId, setCopiedSavedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [publicReceipts, setPublicReceipts] = useState<SavedPublicReceipt[]>(() =>
    loadSavedReceipts()
  );

  const [trackerTicketId, setTrackerTicketId] = useState('');
  const [trackerCode, setTrackerCode] = useState('');
  const [trackerBusy, setTrackerBusy] = useState(false);
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [trackerResult, setTrackerResult] = useState<SupportTracker | null | undefined>(undefined);
  const [publicReplyText, setPublicReplyText] = useState('');
  const [publicReplyBusy, setPublicReplyBusy] = useState(false);

  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);

  // Two-way confidential ticket conversation state
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [ticketMessages, setTicketMessages] = useState<SupportMessage[]>([]);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [ticketReplyBusy, setTicketReplyBusy] = useState(false);

  useEffect(() => {
    if (!expandedTicketId || !userUid) {
      setTicketMessages([]);
      return;
    }
    const unsub = subscribeSupportTicketMessages(expandedTicketId, setTicketMessages);
    return () => unsub();
  }, [expandedTicketId, userUid]);

  const permittedTickets = useMemo(() => {
    if (!userUid) return [];
    return tickets.filter(
      (t) =>
        t.submitterUid === userUid ||
        hasSupportChannelAccess(userRole, grantedPermissions, t.channelType)
    );
  }, [tickets, userUid, userRole, grantedPermissions]);

  const officerQueueSummary = useMemo(() => {
    if (!canManageSupport) return null;
    const officerTickets = permittedTickets.filter((t) =>
      hasSupportChannelAccess(userRole, grantedPermissions, t.channelType)
    );
    return summarizeOfficerSupportQueue(officerTickets);
  }, [canManageSupport, permittedTickets, userRole, grantedPermissions]);

  const visibleTickets = useMemo(() => {
    const query = officerSearch.trim().toLowerCase();
    const filtered = permittedTickets.filter((t) => {
      if (channelFilter !== 'all' && t.channelType !== channelFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      const parsed = parseSupportSubject(t.subject);
      if (canManageSupport && urgencyFilter === 'urgent' && parsed.urgency !== 'مستعجل') {
        return false;
      }
      if (query) {
        const haystack = [
          parsed.cleanSubject,
          parsed.category ?? '',
          parsed.urgency,
          t.details,
          t.reporterName ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
    return sortOfficerTickets(filtered, canManageSupport ? officerSort : 'newest');
  }, [
    permittedTickets,
    channelFilter,
    statusFilter,
    urgencyFilter,
    officerSort,
    officerSearch,
    canManageSupport,
  ]);

  const persistReceipts = (next: SavedPublicReceipt[]) => {
    setPublicReceipts(next);
    try {
      window.localStorage.setItem(PUBLIC_RECEIPTS_STORAGE_KEY, JSON.stringify(next.slice(0, 12)));
    } catch {
      // Ignore storage error
    }
  };

  const handleCopyText = async (text: string, field: 'all' | 'id' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReceiptField(field);
      setTimeout(() => setCopiedReceiptField(null), 2000);
      toast.success('تم نسخ بيانات المتابعة إلى الحافظة.');
    } catch {
      toast.error('تعذر النسخ التلقائي؛ يمكنك تنزيل الإيصال أو تحديد الرمز ونسخه يدوياً.');
    }
  };

  const handleCopySavedReceipt = async (rec: SavedPublicReceipt) => {
    try {
      await navigator.clipboard.writeText(formatSupportReceiptText(rec));
      setCopiedSavedId(rec.id);
      setTimeout(() => setCopiedSavedId(null), 2000);
      toast.success('تم نسخ إيصال البلاغ المحفوظ.');
    } catch {
      toast.error('تعذر النسخ التلقائي؛ يمكنك استخدام «تعبئة واستعلام».');
    }
  };

  const handleDownloadReceiptTxt = (receipt: SavedPublicReceipt) => {
    try {
      const text = formatSupportReceiptText(receipt);
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ITSU-Support-${receipt.id}.txt`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('تم تنزيل إيصال المتابعة السري كملف نصي.');
    } catch {
      toast.error('تعذر تنزيل الملف؛ يمكنك نسخ الإيصال أو طباعته.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!channelType) {
      setError('يرجى اختيار القناة المختصة (وحدة شؤون الطلاب أو وحدة شؤون الطالبات) أولاً.');
      return;
    }

    const cleanRawSubject = subject.trim();
    if (cleanRawSubject.length < 3 || cleanRawSubject.length > 130) {
      setError('عنوان الشكوى أو الاستفسار يجب أن يكون بين 3 و130 حرفاً.');
      return;
    }
    const formattedSubject = formatSupportSubject({
      rawSubject: cleanRawSubject,
      category,
      urgency,
    });
    if (formattedSubject.length < 3 || formattedSubject.length > 160) {
      setError('يرجى اختصار عنوان الشكوى ليكون ضمن الحد المسموح.');
      return;
    }

    if (details.trim().length < 10 || details.trim().length > 2000) {
      setError('يرجى كتابة تفاصيل الموضوع بوضوح (من 10 إلى 2000 حرف).');
      return;
    }
    if (reporterName.trim().length > 100) {
      setError('الاسم يجب ألا يتجاوز 100 حرف.');
      return;
    }
    if (reporterContact.trim().length > 120) {
      setError('بيانات التواصل يجب ألا تتجاوز 120 حرفاً.');
      return;
    }

    if (!userUid) {
      try {
        const rawLast = window.localStorage.getItem(LAST_SUPPORT_SUBMIT_MS_KEY);
        const lastMs = rawLast ? Number(rawLast) : null;
        const cooldown = checkSupportCooldown(lastMs);
        if (!cooldown.allowed) {
          setError(
            `للحماية من الإرسال المتكرر، يرجى الانتظار ${cooldown.remainingSeconds} ثانية قبل إرسال شكوى جديدة.`
          );
          return;
        }
      } catch {
        // Ignore storage error
      }
    }

    const confirmed = await confirm({
      title: 'تأكيد إرسال البلاغ بسرية',
      message: `هل تريد إرسال البلاغ بعنوان «${cleanRawSubject}» (${category} · ${urgency}) إلى ${
        channelType === 'female_affairs' ? 'وحدة شؤون الطالبات' : 'وحدة شؤون الطلاب'
      }؟`,
      confirmLabel: 'إرسال البلاغ السري',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const created = await createSupportTicket({
        channelType,
        subject: formattedSubject,
        details,
        reporterName,
        reporterContact,
        submitterUid: userUid ?? 'public_visitor',
      });

      const receipt: SavedPublicReceipt = {
        id: created.id,
        subject: cleanRawSubject,
        channelType,
        receiptCode: created.receiptCode,
        category,
        urgency,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      if (!userUid) {
        try {
          window.localStorage.setItem(LAST_SUPPORT_SUBMIT_MS_KEY, String(Date.now()));
        } catch {
          // Ignore storage error
        }
        persistReceipts([receipt, ...publicReceipts]);
      }

      setLatestReceipt(receipt);
      setSubject('');
      setDetails('');
      setReporterName('');
      setReporterContact('');
      toast.success('تم استلام البلاغ وإصدار إيصال المتابعة السري.');
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر إرسال البلاغ.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const runTrackerLookup = async (id: string, code: string) => {
    setTrackerError(null);
    setTrackerResult(undefined);
    const cleanId = id.trim();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanId || !cleanCode) {
      setTrackerError('يرجى إدخال رقم المرجع ورمز المتابعة.');
      return;
    }
    setTrackerTicketId(cleanId);
    setTrackerCode(cleanCode);
    setTrackerBusy(true);
    try {
      const res = await lookupSupportTracker(cleanId, cleanCode);
      setTrackerResult(res);
    } catch (err) {
      setTrackerError(formatFirestoreUiError(err, 'تعذر التحقق من حالة الشكوى.'));
    } finally {
      setTrackerBusy(false);
    }
  };

  const handleLookupTracker = async (e: FormEvent) => {
    e.preventDefault();
    await runTrackerLookup(trackerTicketId, trackerCode);
  };

  const handlePublicTrackerReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!trackerResult) return;
    const err = validateSupportMessageInput(publicReplyText);
    if (err) {
      setTrackerError(err);
      return;
    }
    setPublicReplyBusy(true);
    setTrackerError(null);
    try {
      const cleanId = trackerTicketId.trim();
      const cleanCode = trackerCode.trim().toUpperCase();
      await sendSupportMessage({
        ticketId: cleanId,
        trackerKey: `${cleanId}__${cleanCode}`,
        senderType: 'reporter',
        senderName: 'مقدم البلاغ',
        body: publicReplyText.trim(),
      });
      setPublicReplyText('');
      toast.success('تم إرسال تعقيبك للوحدة المختصة.');
      await runTrackerLookup(cleanId, cleanCode);
    } catch (sendErr) {
      const msg = formatFirestoreUiError(sendErr, 'تعذر إرسال التعقيب.');
      setTrackerError(msg);
      toast.error(msg);
    } finally {
      setPublicReplyBusy(false);
    }
  };

  const handleUpdateTicketStatus = async (
    ticket: SupportTicket,
    status: 'in_review' | 'resolved'
  ) => {
    const cleanTitle = parseSupportSubject(ticket.subject).cleanSubject;
    const confirmed = await confirm({
      title: status === 'resolved' ? 'تأكيد اعتماد معالجة الشكوى' : 'تأكيد تحويل الشكوى للمراجعة',
      message:
        status === 'resolved'
          ? `هل تريد اعتماد إغلاق ومعالجة بلاغ «${cleanTitle}»؟`
          : `هل تريد وضع بلاغ «${cleanTitle}» قيد المراجعة؟`,
      confirmLabel: status === 'resolved' ? 'اعتماد المعالجة' : 'قيد المراجعة',
    });
    if (!confirmed) return;

    setBusyTicketId(ticket.id);
    try {
      await updateSupportTicketStatus({
        ticketId: ticket.id,
        status,
        resolutionNote:
          resolutionNotes[ticket.id] ||
          (status === 'resolved' ? 'تمت المعالجة والتواصل مع الجهة المختصة.' : undefined),
        trackerKey: ticket.trackerKey,
      });
      toast.success(
        status === 'resolved'
          ? `تم اعتماد معالجة بلاغ «${cleanTitle}».`
          : `تم تحويل بلاغ «${cleanTitle}» إلى قيد المراجعة.`
      );
    } catch (err) {
      toast.error(formatFirestoreUiError(err, 'تعذر تحديث حالة الشكوى.'));
    } finally {
      setBusyTicketId(null);
    }
  };

  const handleSendTicketMessage = async (ticket: SupportTicket, e: FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    const err = validateSupportMessageInput(ticketReplyText);
    if (err) {
      toast.error(err);
      return;
    }
    const isOfficer = hasSupportChannelAccess(userRole, grantedPermissions, ticket.channelType);
    setTicketReplyBusy(true);
    try {
      await sendSupportMessage({
        ticketId: ticket.id,
        trackerKey: ticket.trackerKey,
        senderType: isOfficer ? 'officer' : 'reporter',
        senderName: isOfficer
          ? ticket.channelType === 'female_affairs'
            ? 'وحدة شؤون الطالبات'
            : 'وحدة شؤون الطلاب'
          : userName?.trim() || 'مقدم البلاغ',
        senderUid: userUid,
        body: ticketReplyText.trim(),
      });
      setTicketReplyText('');
      toast.success('تم إرسال الرسالة ضمن سجل البلاغ السري.');
    } catch (sendErr) {
      toast.error(formatFirestoreUiError(sendErr, 'تعذر إرسال الرسالة.'));
    } finally {
      setTicketReplyBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Domain Blended Section Visual Banner */}
      <SectionVisualBanner
        section="support"
        icon={ShieldCheck}
        blendMode="tri_brand"
        rightSlot={
          !userUid ? (
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('sup-receipt-tracker')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg itsu-btn-soft-theme text-xs font-bold whitespace-nowrap"
            >
              <Search className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
              <span>متابعة بلاغ برقم الإيصال</span>
            </button>
          ) : undefined
        }
      />

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Complaint Submission Form */}
        <section className="lg:col-span-6 itsu-card-sovereign border rounded-xl p-6 sm:p-8 space-y-5">
          <div className="pb-3 border-b border-[#C7D7E8] dark:border-[#244062] flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              تقديم شكوى أو مقترح بسرية
            </h2>
            <span className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">متاح للجميع</span>
          </div>

          {error && (
            <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          {/* Post-Submit Structured Follow-Up Receipt Card */}
          {latestReceipt && (
            <div
              role="status"
              ref={receiptPrintRef}
              className="rounded-xl border-2 border-[#047857] dark:border-[#10B981] bg-[#ECFDF5] dark:bg-[#0B2922] print:bg-[#ECFDF5] p-5 space-y-3 text-xs text-[#0F172A] dark:text-[#F1F5F9] print:text-[#0F172A]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#A7F3D0] dark:border-[#155E4B]">
                <div className="flex items-center gap-2 font-bold text-[#047857] dark:text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تم استلام البلاغ · احتفظ بإيصال المتابعة السري</span>
                </div>
                <span className="font-mono-tabular text-[11px] text-[#047857] dark:text-[#34D399]">
                  {latestReceipt.createdAt}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] rounded-lg p-3 space-y-1">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">رقم المرجع</div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-bold text-sm" dir="ltr">
                      {latestReceipt.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(latestReceipt.id, 'id')}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-transparent text-[#0369A1] dark:text-[#38BDF8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#A7F3D0] dark:hover:border-[#155E4B] hover:bg-[#ECFDF5] dark:hover:bg-[#13382E] shrink-0"
                      aria-label="نسخ رقم المرجع"
                    >
                      {copiedReceiptField === 'id' ? (
                        <Check className="w-4 h-4 text-[#047857] dark:text-[#34D399]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] rounded-lg p-3 space-y-1">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">رمز المتابعة (8 خانات)</div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-extrabold text-sm text-[#047857] dark:text-[#34D399]" dir="ltr">
                      {latestReceipt.receiptCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(latestReceipt.receiptCode, 'code')}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-transparent text-[#0369A1] dark:text-[#38BDF8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#A7F3D0] dark:hover:border-[#155E4B] hover:bg-[#ECFDF5] dark:hover:bg-[#13382E] shrink-0"
                      aria-label="نسخ رمز المتابعة"
                    >
                      {copiedReceiptField === 'code' ? (
                        <Check className="w-4 h-4 text-[#047857] dark:text-[#34D399]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-[#334155] dark:text-[#CBD5E1] flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  القناة:{' '}
                  <strong>
                    {latestReceipt.channelType === 'female_affairs'
                      ? 'وحدة شؤون الطالبات'
                      : 'وحدة شؤون الطلاب'}
                  </strong>
                </span>
                {latestReceipt.category && (
                  <span>
                    التصنيف: <strong>{latestReceipt.category}</strong>
                  </span>
                )}
                {latestReceipt.urgency && (
                  <span>
                    الأولوية: <strong>{latestReceipt.urgency}</strong>
                  </span>
                )}
              </div>

              <p className="text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                احتفظ برقم المرجع والمفتاح السري معاً؛ لا يمكن استعادتهما لاحقاً.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
                <button
                  type="button"
                  onClick={() => void handleCopyText(formatSupportReceiptText(latestReceipt), 'all')}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] text-[#047857] dark:text-[#34D399] font-semibold hover:bg-[#F0FDF4] dark:hover:bg-[#13382E]"
                >
                  {copiedReceiptField === 'all' ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedReceiptField === 'all' ? 'تم النسخ' : 'نسخ الإيصال كاملاً'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadReceiptTxt(latestReceipt)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] text-[#0369A1] dark:text-[#38BDF8] font-semibold hover:bg-[#F0F9FF] dark:hover:bg-[#0C263B]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تنزيل الإيصال (TXT)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (receiptPrintRef.current) {
                      triggerIsolatedPrint(receiptPrintRef.current, 'a4-portrait');
                    }
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-btn-sovereign-gradient font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>طباعة الإيصال</span>
                </button>
                {!userUid && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrackerTicketId(latestReceipt.id);
                      setTrackerCode(latestReceipt.receiptCode);
                      void runTrackerLookup(latestReceipt.id, latestReceipt.receiptCode);
                      document
                        .getElementById('sup-receipt-tracker')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-btn-theme-gradient font-semibold"
                  >
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>فحص الإيصال الآن</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Mandatory Unpreselected Channel Choice */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  1. اختر القناة المختصة (اختيار إلزامي)
                </span>
                {channelType === null && (
                  <span className="text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                    غير محددة بعد
                  </span>
                )}
              </div>
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                role="radiogroup"
                aria-label="القناة المختصة"
              >
                {(
                  [
                    {
                      value: 'male_affairs' as const,
                      title: 'وحدة شؤون الطلاب',
                      subtitle: 'متابعة استفسارات وشكاوى الطلاب',
                      Icon: UserRound,
                    },
                    {
                      value: 'female_affairs' as const,
                      title: 'وحدة شؤون الطالبات',
                      subtitle: 'خصوصية معزولة لشكاوى الطالبات',
                      Icon: Users,
                    },
                  ] as const
                ).map((ch) => {
                  const active = channelType === ch.value;
                  const ChIcon = ch.Icon;
                  return (
                    <button
                      key={ch.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setChannelType(ch.value);
                        if (error?.includes('القناة المختصة')) setError(null);
                      }}
                      className={`min-h-[56px] text-right p-3 rounded-xl border-2 flex items-center gap-3 transition-colors ${
                        active
                          ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
                          : 'bg-[#F8FAFC] dark:bg-[#102238] border-[#E2E8F0] dark:border-[#244062] text-[#475569] dark:text-[#94A3B8] hover:border-[#94A3B8] dark:hover:border-[#475569]'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#0284C7] border-[#0284C7] text-white'
                            : 'bg-white dark:bg-[#0E1C2F] border-[#CBD5E1] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                      >
                        <ChIcon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{ch.title}</div>
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">{ch.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category + Urgency Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7">
                <label htmlFor="sup-category" className="block text-xs leading-5 font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  2. تصنيف البلاغ
                </label>
                <select
                  id="sup-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportCategory)}
                  className="w-full h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  {SUPPORT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-5">
                <span className="block text-xs leading-5 font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  درجة الأولوية
                </span>
                <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="درجة الأولوية">
                  {SUPPORT_URGENCY_LEVELS.map((lvl) => {
                    const active = urgency === lvl.id;
                    const isUrgent = lvl.id === 'مستعجل';
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setUrgency(lvl.id)}
                        className={`min-h-[42px] px-2.5 py-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                          active
                            ? isUrgent
                              ? 'bg-[#FFFBEB] dark:bg-[#2E210A] border-[#D97706] dark:border-[#F59E0B] text-[#B45309] dark:text-[#FBBF24]'
                              : 'bg-[#F0F9FF] dark:bg-[#0C263B] border-[#0284C7] dark:border-[#38BDF8] text-[#0369A1] dark:text-[#7DD3FC]'
                            : 'bg-white dark:bg-[#102238] border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#94A3B8] hover:border-[#94A3B8] dark:hover:border-[#475569]'
                        }`}
                      >
                        {isUrgent && <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{lvl.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="sup-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                  الاسم (اختياري)
                </label>
                <input
                  id="sup-name"
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="اتركه فارغاً للإرسال المجهول"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="sup-contact" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                  بريد أو هاتف للتواصل (اختياري)
                </label>
                <input
                  id="sup-contact"
                  type="text"
                  value={reporterContact}
                  onChange={(e) => setReporterContact(e.target.value)}
                  placeholder="بريد جامعي أو رقم هاتف"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sup-subj" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                موضوع البلاغ أو المقترح
              </label>
              <input
                id="sup-subj"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثال: إشكالية تعارض جدول امتحان المعمل"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="sup-details" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                التفاصيل
              </label>
              <textarea
                id="sup-details"
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="اكتب التفاصيل بدقة للمتابعة والمعالجة..."
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-lg itsu-btn-growth-gradient text-sm font-semibold disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال البلاغ وإصدار الإيصال'}</span>
            </button>
          </form>
        </section>

        {/* Privacy Charter / Ticket Feed / Officer Console */}
        <section className="lg:col-span-6 itsu-surface-card border rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#C8DFEF] dark:border-[#203959] bg-gradient-to-l from-[#EEF6FE]/80 to-[#EDFDF6]/60 dark:from-[#102742] dark:to-[#0C2926] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {canManageSupport
                  ? 'صندوق البلاغات الواردة للوحدة'
                  : userUid
                    ? 'سجل بلاغاتك وطلباتك'
                    : 'الخصوصية وسرية المتابعة'}
              </h2>
            </div>
            {(userUid || publicReceipts.length > 0) && (
              <span className="font-mono-tabular text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                {userUid ? visibleTickets.length : publicReceipts.length}
              </span>
            )}
          </div>

          {userUid && (
            <div className="px-6 py-3.5 border-b border-[#C8DFEF] dark:border-[#203959] itsu-panel-tinted space-y-2.5 text-xs">
              {canManageMaleChannel && canManageFemaleChannel && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', 'جميع القنوات'],
                      ['male_affairs', 'وحدة شؤون الطلاب'],
                      ['female_affairs', 'وحدة شؤون الطالبات'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setChannelFilter(key)}
                      className={`px-3 py-1 rounded-lg border font-semibold transition-colors ${
                        channelFilter === key
                          ? 'bg-white dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7] dark:border-[#38BDF8]'
                          : 'bg-transparent text-[#475569] dark:text-[#94A3B8] border-transparent hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      ['all', 'الكل'],
                      ['open', 'مفتوحة'],
                      ['in_review', 'قيد المراجعة'],
                      ['resolved', 'محلولة'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      className={`px-2.5 py-1 rounded-md border font-semibold transition-all ${
                        statusFilter === key
                          ? 'itsu-btn-sovereign-gradient text-white border-transparent'
                          : 'itsu-btn-surface-tint'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 sm:max-w-[210px]">
                  <Search
                    className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={officerSearch}
                    onChange={(e) => setOfficerSearch(e.target.value)}
                    placeholder="بحث بالعنوان أو التصنيف..."
                    aria-label="بحث في البلاغات"
                    className="w-full rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] pr-8 pl-2.5 py-1.5 text-xs focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
              </div>

              {canManageSupport && officerQueueSummary && (
                <div className="pt-2.5 border-t border-[#C8DFEF]/80 dark:border-[#203959] flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    <span>
                      مفتوحة:{' '}
                      <span className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
                        {officerQueueSummary.openCount}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                    <span>
                      قيد المراجعة:{' '}
                      <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                        {officerQueueSummary.inReviewCount}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                    <span
                      className={
                        officerQueueSummary.urgentActiveCount > 0
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : undefined
                      }
                    >
                      مستعجلة:{' '}
                      <span className="font-mono-tabular">
                        {officerQueueSummary.urgentActiveCount}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                    <span
                      className={
                        officerQueueSummary.overdueCount > 0
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : undefined
                      }
                    >
                      تجاوزت المهلة:{' '}
                      <span className="font-mono-tabular">
                        {officerQueueSummary.overdueCount}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1" role="group" aria-label="تصفية حسب الأولوية">
                      <button
                        type="button"
                        onClick={() => setUrgencyFilter('all')}
                        className={`min-h-[30px] px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                          urgencyFilter === 'all'
                            ? 'bg-white dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7] dark:border-[#38BDF8]'
                            : 'itsu-btn-surface-tint'
                        }`}
                      >
                        كل الأولويات
                      </button>
                      <button
                        type="button"
                        onClick={() => setUrgencyFilter('urgent')}
                        className={`min-h-[30px] px-2.5 py-1 rounded-md border font-semibold inline-flex items-center gap-1 transition-colors ${
                          urgencyFilter === 'urgent'
                            ? 'bg-[#FFFBEB] dark:bg-[#2E210A] text-[#B45309] dark:text-[#FBBF24] border-[#D97706] dark:border-[#F59E0B]'
                            : 'itsu-btn-surface-tint'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        <span>مستعجل فقط</span>
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1" role="group" aria-label="ترتيب البلاغات">
                      <button
                        type="button"
                        onClick={() => setOfficerSort('priority')}
                        className={`min-h-[30px] px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                          officerSort === 'priority'
                            ? 'bg-white dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7] dark:border-[#38BDF8]'
                            : 'itsu-btn-surface-tint'
                        }`}
                      >
                        حسب الأولوية
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfficerSort('newest')}
                        className={`min-h-[30px] px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                          officerSort === 'newest'
                            ? 'bg-white dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7] dark:border-[#38BDF8]'
                            : 'itsu-btn-surface-tint'
                        }`}
                      >
                        الأحدث
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {!userUid ? (
            <div className="p-6 space-y-5">
              <SupportPrivacyIllustration />

              <div id="sup-receipt-tracker" className="p-4 rounded-xl itsu-panel-tinted border space-y-3">
                <form onSubmit={handleLookupTracker} className="space-y-3">
                  <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">متابعة حالة بلاغ سابق بالإيصال</div>
                  <p id="sup-tracker-hint" className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    أدخل رقم المرجع والمفتاح السري المكون من 8 خانات تماماً كما ظهرا في إيصال البلاغ.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0 space-y-1">
                      <label htmlFor="sup-tracker-id" className="block text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                        رقم المرجع
                      </label>
                      <input
                        id="sup-tracker-id"
                        type="text"
                        dir="ltr"
                        value={trackerTicketId}
                        onChange={(e) => setTrackerTicketId(e.target.value)}
                        placeholder="tkt_123"
                        aria-describedby="sup-tracker-hint"
                        className="w-full min-w-0 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular text-center focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <label htmlFor="sup-tracker-code" className="block text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                        رمز المتابعة (8 خانات)
                      </label>
                      <input
                        id="sup-tracker-code"
                        type="text"
                        dir="ltr"
                        value={trackerCode}
                        onChange={(e) => setTrackerCode(e.target.value)}
                        placeholder="A7K9M2X4"
                        aria-label="رمز متابعة الشكوى"
                        aria-describedby="sup-tracker-hint"
                        autoCapitalize="characters"
                        className="w-full min-w-0 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular uppercase placeholder:normal-case tracking-wider text-center focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={trackerBusy}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg itsu-btn-sovereign-gradient text-xs font-semibold disabled:opacity-50"
                  >
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{trackerBusy ? 'جارٍ البحث...' : 'استعلام عن الحالة'}</span>
                  </button>
                </form>

                {trackerError && (
                  <div role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {trackerError}
                  </div>
                )}

                {trackerResult === null && (
                  <div role="status" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    لم يُعثر على سجل متابعة مطابق لرقم المرجع ورمز المتابعة المدخلين.
                  </div>
                )}

                {trackerResult && (
                  <div role="status" className="p-3.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#244062] space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                      <span className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {trackerResult.channelType === 'female_affairs'
                          ? 'وحدة شؤون الطالبات'
                          : 'وحدة شؤون الطلاب'}
                      </span>
                      <span
                        className={
                          trackerResult.status === 'resolved'
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : trackerResult.status === 'in_review'
                              ? 'text-[#0369A1] dark:text-[#38BDF8]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                        }
                      >
                        {trackerResult.status === 'resolved'
                          ? 'تمت المعالجة'
                          : trackerResult.status === 'in_review'
                            ? 'قيد المراجعة'
                            : 'جديد / مفتوح'}
                      </span>
                    </div>

                    <MembershipJourneyTimeline
                      steps={buildSupportTimeline(trackerResult.status, {
                        hasMessages: Boolean(trackerResult.messages?.length),
                        hasResolutionNote: Boolean(trackerResult.resolutionNote),
                      })}
                      ariaLabel="مراحل متابعة البلاغ السري"
                    />

                    {trackerResult.updatedAt && (
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                        <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>آخر تحديث:</span>
                        <span className="font-mono-tabular" dir="ltr">
                          {trackerResult.updatedAt.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                    )}

                    {trackerResult.resolutionNote && (
                      <p className="text-[#047857] dark:text-[#6EE7B7] font-medium">
                        رد الوحدة: {trackerResult.resolutionNote}
                      </p>
                    )}

                    {trackerResult.messages && trackerResult.messages.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">المراسلات المتبادلة</div>
                        {trackerResult.messages.map((m, idx) => (
                          <div
                            key={`${m.createdAt}-${idx}`}
                            className={`p-2.5 rounded-lg border ${
                              m.senderType === 'officer'
                                ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border-[#BAE6FD] dark:border-[#1E496D]'
                                : 'bg-[#F8FAFC] dark:bg-[#102238] border-[#E2E8F0] dark:border-[#203959]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px] font-semibold mb-0.5">
                              <span className="text-[#0F172A] dark:text-[#F1F5F9]">{m.senderName}</span>
                              <span className="font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                                {m.createdAt.slice(0, 10)}
                              </span>
                            </div>
                            <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">{m.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {trackerResult.status !== 'resolved' && (
                      <form onSubmit={handlePublicTrackerReply} className="pt-2 border-t border-[#E2E8F0] dark:border-[#203959] space-y-2">
                        <textarea
                          rows={2}
                          value={publicReplyText}
                          onChange={(e) => setPublicReplyText(e.target.value)}
                          placeholder="أضف توضيحاً أو رداً للوحدة المختصة..."
                          aria-label="تعقيب مقدم الشكوى"
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]"
                        />
                        <button
                          type="submit"
                          disabled={publicReplyBusy}
                          className="px-3.5 py-1.5 rounded-lg itsu-btn-theme-gradient text-xs font-semibold disabled:opacity-50"
                        >
                          {publicReplyBusy ? 'جارٍ الإرسال...' : 'إرسال تعقيب'}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {publicReceipts.length > 0 && (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border-t border-[#E2E8F0] dark:border-[#203959] pt-2">
                  <div className="py-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    إيصالاتك المحفوظة في هذا المتصفح
                  </div>
                  {publicReceipts.map((rec) => {
                    const parsedRec = parseSupportSubject(rec.subject);
                    return (
                      <div key={rec.id} className="py-3 text-xs space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[#047857] dark:text-[#34D399] font-semibold">
                          <span>{parsedRec.cleanSubject}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleCopySavedReceipt(rec)}
                              className="min-h-[32px] inline-flex items-center gap-1 px-2 rounded-md border border-[#E2E8F0] dark:border-[#244062] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] whitespace-nowrap"
                              aria-label={`نسخ إيصال ${parsedRec.cleanSubject}`}
                            >
                              {copiedSavedId === rec.id ? (
                                <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>{copiedSavedId === rec.id ? 'نُسخ' : 'نسخ'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTrackerTicketId(rec.id);
                                setTrackerCode(rec.receiptCode);
                                void runTrackerLookup(rec.id, rec.receiptCode);
                              }}
                              className="min-h-[32px] text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                            >
                              تعبئة واستعلام
                            </button>
                          </div>
                        </div>
                        <div className="font-mono-tabular text-[#475569] dark:text-[#94A3B8]">
                          المرجع: {rec.id} · الرمز: {rec.receiptCode}
                        </div>
                        <div className="text-[#475569] dark:text-[#94A3B8]">
                          {rec.channelType === 'female_affairs' ? 'وحدة شؤون الطالبات' : 'وحدة شؤون الطلاب'}
                          {(rec.category || parsedRec.category) && (
                            <> · {rec.category ?? parsedRec.category}</>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : visibleTickets.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
              لا توجد بلاغات أو شكاوى مطابقة للتصفية الحالية.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {visibleTickets.map((t) => {
                const isExpanded = expandedTicketId === t.id;
                const isOfficerForTicket = hasSupportChannelAccess(
                  userRole,
                  grantedPermissions,
                  t.channelType
                );
                const ticketActions = getSupportTicketAvailableActions(t.status);
                const parsed = parseSupportSubject(t.subject);
                const officerSla = isOfficerForTicket
                  ? evaluateSupportResponseSla({
                      status: t.status,
                      urgency: parsed.urgency,
                      createdAt: t.createdAt,
                      updatedAt: t.updatedAt,
                    })
                  : null;
                const slaColorClass =
                  officerSla?.level === 'overdue'
                    ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                    : officerSla?.level === 'due_soon'
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : officerSla?.level === 'resolved'
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : 'text-[#475569] dark:text-[#94A3B8]';

                return (
                  <article key={t.id} className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                          {t.channelType === 'female_affairs' ? 'وحدة شؤون الطالبات' : 'وحدة شؤون الطلاب'}
                        </span>
                        {parsed.category && (
                          <span className="px-2 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#13253E] border border-[#E2E8F0] dark:border-[#244062] text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                            {parsed.category}
                          </span>
                        )}
                        {parsed.urgency === 'مستعجل' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            <span>مستعجل</span>
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-semibold ${
                          t.status === 'resolved'
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : t.status === 'in_review'
                              ? 'text-[#0369A1] dark:text-[#38BDF8]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                        }`}
                      >
                        {t.status === 'resolved'
                          ? 'تمت المعالجة'
                          : t.status === 'in_review'
                            ? 'قيد المراجعة'
                            : 'جديد / مفتوح'}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {parsed.cleanSubject}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{t.details}</p>

                    <MembershipJourneyTimeline
                      steps={buildSupportTimeline(t.status, {
                        hasMessages: isExpanded && ticketMessages.length > 0,
                        hasResolutionNote: Boolean(t.resolutionNote),
                      })}
                      ariaLabel="حالة مراحل البلاغ"
                      compact
                    />

                    {isOfficerForTicket && officerSla && (
                      <div className={`text-[11px] font-semibold flex items-center gap-1.5 ${slaColorClass}`}>
                        <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="font-mono-tabular">{officerSla.summaryLabel}</span>
                      </div>
                    )}

                    {isOfficerForTicket && (t.reporterName || t.reporterContact) && (
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] flex flex-wrap gap-3 pt-1">
                        {t.reporterName && <span>المرسل: {t.reporterName}</span>}
                        {t.reporterContact && <span>التواصل: {t.reporterContact}</span>}
                      </div>
                    )}

                    {t.resolutionNote && (
                      <div className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs text-[#047857] dark:text-[#6EE7B7] flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>رد الوحدة: {t.resolutionNote}</span>
                      </div>
                    )}

                    {/* Conversation Toggle */}
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTicketReplyText('');
                          setExpandedTicketId(isExpanded ? null : t.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#244062] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:border-[#0284C7] dark:hover:border-[#38BDF8]"
                      >
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isExpanded ? 'إخفاء المراسلات السرية' : 'المراسلات السرية والردود'}</span>
                      </button>
                      <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {t.createdAt.slice(0, 10)}
                      </span>
                    </div>

                    {isExpanded && (
                      <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-3">
                        {ticketMessages.length === 0 ? (
                          <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                            لا توجد رسائل متبادلة بعد. يمكنك إرسال رسالة لبدء المتابعة السرية.
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {ticketMessages.map((msg) => (
                              <div
                                key={msg.id}
                                className={`p-2.5 rounded-lg border text-xs ${
                                  msg.senderType === 'officer'
                                    ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border-[#BAE6FD] dark:border-[#1E496D]'
                                    : 'bg-white dark:bg-[#0E1C2F] border-[#E2E8F0] dark:border-[#203959]'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                                  <span className="text-[#0F172A] dark:text-[#F1F5F9]">{msg.senderName}</span>
                                  <span className="font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                                    {msg.createdAt.slice(0, 16).replace('T', ' ')}
                                  </span>
                                </div>
                                <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">{msg.body}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {t.status !== 'resolved' && (
                          <form
                            onSubmit={(e) => void handleSendTicketMessage(t, e)}
                            className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]"
                          >
                            <input
                              type="text"
                              value={ticketReplyText}
                              onChange={(e) => setTicketReplyText(e.target.value)}
                              placeholder={
                                isOfficerForTicket
                                  ? 'اكتب رداً رسمياً لصاحب البلاغ...'
                                  : 'أضف رسالة أو توضيحاً للوحدة...'
                              }
                              aria-label="نص الرسالة السرية"
                              className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
                            />
                            <button
                              type="submit"
                              disabled={ticketReplyBusy}
                              className="px-4 py-1.5 rounded-lg itsu-btn-theme-gradient text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
                            >
                              {ticketReplyBusy ? 'جارٍ الإرسال...' : 'إرسال رسالة'}
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    {isOfficerForTicket && (
                      ticketActions.isClosed ? (
                        <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">
                          تم اعتماد المعالجة وإغلاق هذا البلاغ.
                        </div>
                      ) : (
                        <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-2">
                          {ticketActions.showResolutionInput && (
                            <input
                              type="text"
                              placeholder="ملاحظة المعالجة السرية (اختياري)..."
                              value={resolutionNotes[t.id] ?? t.resolutionNote ?? ''}
                              onChange={(e) =>
                                setResolutionNotes((prev) => ({ ...prev, [t.id]: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
                            />
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            {ticketActions.showInReviewButton && (
                              <button
                                type="button"
                                disabled={busyTicketId === t.id}
                                onClick={() => void handleUpdateTicketStatus(t, 'in_review')}
                                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#244062] bg-white dark:bg-[#102238] text-xs text-[#0369A1] dark:text-[#38BDF8] font-medium hover:bg-[#F8FAFC] dark:hover:bg-[#162C46] disabled:opacity-50"
                              >
                                قيد المراجعة
                              </button>
                            )}
                            {ticketActions.showResolveButton && (
                              <button
                                type="button"
                                disabled={busyTicketId === t.id}
                                onClick={() => void handleUpdateTicketStatus(t, 'resolved')}
                                className="px-3 py-1.5 rounded-lg itsu-emerald-btn text-xs font-medium disabled:opacity-50"
                              >
                                اعتماد المعالجة
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
