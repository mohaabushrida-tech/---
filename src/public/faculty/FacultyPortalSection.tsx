/**
 * بوابة الطلبة العامة · بوابة هيئة التدريس والاستفسارات
 * أبرز الصادرات: FacultyPortalSection
 */
import {
  Archive,
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  GraduationCap,
  Inbox,
  MessageCircleQuestion,
  Printer,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  lookupFacultyInquiryTracker,
  submitFacultyInquiry,
  subscribeFacultyInquiries,
  updateFacultyInquiryStatus,
} from '../../core/services/facultyInquiryService';
import type {
  FacultyInquiry,
  FacultyInquiryCategory,
  FacultyInquiryStatus,
  FacultyInquiryTrack,
  FacultyInquiryTracker,
  NavSection,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  buildFacultyInquiryTimeline,
  canReviewFacultyInquiryCategory,
  FACULTY_CATEGORY_META,
  FACULTY_STATUS_META,
  FACULTY_TRACK_CATEGORIES,
  formatFacultyInquiryReceiptText,
  resolveFacultyInquiryScope,
  summarizeFacultyInquiryQueue,
  validateFacultyInquiryDraft,
} from '../../utils/communications/facultyInquiry';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';
import { checkSupportCooldown } from '../../utils/communications/supportSecurity';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { MembershipJourneyTimeline } from '../membership/MembershipJourneyTimeline';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import { useToast } from '../../core/ui/ToastProvider';

interface FacultyPortalSectionProps {
  departments: string[];
  userUid: string | null;
  userName?: string | null;
  userEmail?: string | null;
  userRole: UserRole;
  userCommitteeId?: string | null;
  onNavigate: (section: NavSection) => void;
}

interface SavedFacultyReceipt {
  id: string;
  receiptCode: string;
  track: FacultyInquiryTrack;
  category: FacultyInquiryCategory;
  subject: string;
  createdAt: string;
}

const FACULTY_RECEIPTS_STORAGE_KEY = 'itsu_faculty_receipts_v1';
const LAST_FACULTY_SUBMIT_MS_KEY = 'itsu_last_faculty_submit_ms';

function loadSavedFacultyReceipts(): SavedFacultyReceipt[] {
  try {
    const raw = window.localStorage.getItem(FACULTY_RECEIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function FacultyPortalSection({
  departments,
  userUid,
  userName,
  userEmail,
  userRole,
  userCommitteeId,
  onNavigate,
}: FacultyPortalSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const receiptPrintRef = useRef<HTMLDivElement>(null);

  const reviewerScope = useMemo(
    () => resolveFacultyInquiryScope(userRole, userCommitteeId),
    [userRole, userCommitteeId]
  );
  const canReviewAny = Boolean(userUid) && reviewerScope !== 'none';

  // Form state
  const [track, setTrack] = useState<FacultyInquiryTrack>('faculty');
  const [category, setCategory] = useState<FacultyInquiryCategory>('academic_announcement');
  const [requesterName, setRequesterName] = useState(userName ?? '');
  const [department, setDepartment] = useState('');
  const [requesterEmail, setRequesterEmail] = useState(userEmail ?? '');
  const [requesterPhone, setRequesterPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Receipts
  const [latestReceipt, setLatestReceipt] = useState<SavedFacultyReceipt | null>(null);
  const [copiedField, setCopiedField] = useState<'all' | 'id' | 'code' | null>(null);
  const [copiedSavedId, setCopiedSavedId] = useState<string | null>(null);
  const [savedReceipts, setSavedReceipts] = useState<SavedFacultyReceipt[]>(() =>
    loadSavedFacultyReceipts()
  );

  // Public Tracker lookup
  const [trackerId, setTrackerId] = useState('');
  const [trackerCode, setTrackerCode] = useState('');
  const [trackerBusy, setTrackerBusy] = useState(false);
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [trackerResult, setTrackerResult] = useState<FacultyInquiryTracker | null | undefined>(
    undefined
  );

  // Live reviewer/owner inbox
  const [inquiries, setInquiries] = useState<FacultyInquiry[]>([]);
  const [inboxTrackFilter, setInboxTrackFilter] = useState<'all' | FacultyInquiryTrack>('all');
  const [inboxStatusFilter, setInboxStatusFilter] = useState<'all' | FacultyInquiryStatus>('all');
  const [inboxSearch, setInboxSearch] = useState('');
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>({});
  const [busyInquiryId, setBusyInquiryId] = useState<string | null>(null);

  useEffect(() => {
    if (!userUid) {
      setInquiries([]);
      return;
    }
    const unsub = subscribeFacultyInquiries({
      uid: userUid,
      scope: reviewerScope,
      onItems: setInquiries,
    });
    return () => unsub();
  }, [userUid, reviewerScope]);

  const activeCategories = FACULTY_TRACK_CATEGORIES[track];
  const selectedCategoryMeta = FACULTY_CATEGORY_META[category];

  const queueSummary = useMemo(
    () => (canReviewAny ? summarizeFacultyInquiryQueue(inquiries) : null),
    [canReviewAny, inquiries]
  );

  const visibleInquiries = useMemo(() => {
    const q = inboxSearch.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (inboxTrackFilter !== 'all' && item.track !== inboxTrackFilter) return false;
      if (inboxStatusFilter !== 'all' && item.status !== inboxStatusFilter) return false;
      if (q) {
        const hay = [
          item.subject,
          item.details,
          item.requesterName,
          item.department ?? '',
          FACULTY_CATEGORY_META[item.category].shortLabel,
          item.id,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inquiries, inboxTrackFilter, inboxStatusFilter, inboxSearch]);

  const handleSelectTrack = (nextTrack: FacultyInquiryTrack) => {
    setTrack(nextTrack);
    const allowed = FACULTY_TRACK_CATEGORIES[nextTrack];
    if (!allowed.includes(category)) {
      setCategory(allowed[0]);
    }
    setFormError(null);
  };

  const persistReceipts = (next: SavedFacultyReceipt[]) => {
    setSavedReceipts(next);
    try {
      window.localStorage.setItem(FACULTY_RECEIPTS_STORAGE_KEY, JSON.stringify(next.slice(0, 12)));
    } catch {
      // Ignore storage error
    }
  };

  const handleCopy = async (text: string, field: 'all' | 'id' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
      toast.success('تم نسخ بيانات المتابعة إلى الحافظة.');
    } catch {
      toast.error('تعذر النسخ التلقائي؛ يمكنك تنزيل الإيصال أو تحديد الرمز يدوياً.');
    }
  };

  const handleCopySaved = async (rec: SavedFacultyReceipt) => {
    try {
      await navigator.clipboard.writeText(formatFacultyInquiryReceiptText(rec));
      setCopiedSavedId(rec.id);
      setTimeout(() => setCopiedSavedId(null), 2000);
      toast.success('تم نسخ إيصال الطلب المحفوظ.');
    } catch {
      toast.error('تعذر النسخ التلقائي؛ يمكنك استخدام «تعبئة واستعلام».');
    }
  };

  const handleDownloadReceipt = (rec: SavedFacultyReceipt) => {
    try {
      const blob = new Blob([formatFacultyInquiryReceiptText(rec)], {
        type: 'text/plain;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ITSU-Faculty-${rec.id}.txt`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('تم تنزيل إيصال الاستلام كملف نصي.');
    } catch {
      toast.error('تعذر تنزيل الملف؛ يمكنك النسخ أو الطباعة.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validationError = validateFacultyInquiryDraft({
      track,
      category,
      requesterName,
      subject,
      details,
      department,
      requesterEmail,
      requesterPhone,
      preferredDate,
      locationNote,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }

    if (!userUid) {
      try {
        const rawLast = window.localStorage.getItem(LAST_FACULTY_SUBMIT_MS_KEY);
        const cooldown = checkSupportCooldown(rawLast ? Number(rawLast) : null);
        if (!cooldown.allowed) {
          setFormError(
            `يرجى الانتظار ${cooldown.remainingSeconds} ثانية قبل إرسال طلب جديد.`
          );
          return;
        }
      } catch {
        // Ignore storage error
      }
    }

    const confirmed = await confirm({
      title: 'تأكيد إرسال الطلب الرسمي',
      message: `هل تريد إرسال «${subject.trim()}» (${FACULTY_CATEGORY_META[category].shortLabel}) إلى ${FACULTY_CATEGORY_META[category].routedUnit}؟`,
      confirmLabel: 'إرسال وإصدار المرجع',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const created = await submitFacultyInquiry({
        track,
        category,
        subject,
        details,
        requesterName,
        department,
        requesterEmail,
        requesterPhone,
        preferredDate,
        locationNote,
        submitterUid: userUid,
      });

      const receipt: SavedFacultyReceipt = {
        id: created.id,
        receiptCode: created.receiptCode,
        track,
        category,
        subject: subject.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      };

      if (!userUid) {
        try {
          window.localStorage.setItem(LAST_FACULTY_SUBMIT_MS_KEY, String(Date.now()));
        } catch {
          // Ignore storage error
        }
      }
      persistReceipts([receipt, ...savedReceipts]);
      setLatestReceipt(receipt);
      setSubject('');
      setDetails('');
      setPreferredDate('');
      setLocationNote('');
      toast.success('تم استلام طلبك وإصدار الرقم المرجعي الرسمي.');
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر إرسال الطلب.');
      setFormError(msg);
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
    setTrackerId(cleanId);
    setTrackerCode(cleanCode);
    setTrackerBusy(true);
    try {
      const res = await lookupFacultyInquiryTracker(cleanId, cleanCode);
      setTrackerResult(res);
    } catch (err) {
      setTrackerError(formatFirestoreUiError(err, 'تعذر التحقق من حالة الطلب.'));
    } finally {
      setTrackerBusy(false);
    }
  };

  const handleTrackerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runTrackerLookup(trackerId, trackerCode);
  };

  const handleUpdateInquiry = async (
    item: FacultyInquiry,
    nextStatus: FacultyInquiryStatus
  ) => {
    if (!userUid) return;
    const label = FACULTY_STATUS_META[nextStatus].label;
    const confirmed = await confirm({
      title: `تحديث حالة الطلب إلى «${label}»`,
      message: `هل تريد اعتماد تغيير حالة طلب «${item.subject}» إلى «${label}»؟`,
      confirmLabel: 'تأكيد التحديث',
    });
    if (!confirmed) return;

    setBusyInquiryId(item.id);
    try {
      await updateFacultyInquiryStatus({
        inquiry: item,
        status: nextStatus,
        responseNote: responseDrafts[item.id] ?? item.responseNote,
        handledByUid: userUid,
      });
      toast.success(`تم تحديث حالة الطلب إلى «${label}».`);
    } catch (err) {
      toast.error(formatFirestoreUiError(err, 'تعذر تحديث حالة الطلب.'));
    } finally {
      setBusyInquiryId(null);
    }
  };

  return (
    <div className="space-y-8">
      <SectionVisualBanner
        section="faculty"
        icon={GraduationCap}
        blendMode="tri_brand"
        rightSlot={
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('fac-inquiry-tracker')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg itsu-btn-soft-theme text-xs font-bold whitespace-nowrap"
          >
            <Search className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
            <span>متابعة طلب بالمرجع</span>
          </button>
        }
      />

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Submission Form */}
        <section className="lg:col-span-7 itsu-card-sovereign border rounded-xl p-6 sm:p-8 space-y-5">
          <div className="pb-3 border-b border-[#C7D7E8] dark:border-[#244062] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                تقديم طلب رسمي أو استفسار عام
              </h2>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                مسار مستقل تماماً عن بوابة الشكاوى السرية، موجّه لأساتذة الكلية والاستفسارات العامة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
            >
              شكوى طلابية سرية؟
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]"
            >
              {formError}
            </div>
          )}

          {latestReceipt && (
            <div
              role="status"
              ref={receiptPrintRef}
              className="rounded-xl border-2 border-[#047857] dark:border-[#10B981] bg-[#ECFDF5] dark:bg-[#0B2922] print:bg-[#ECFDF5] p-5 space-y-3 text-xs text-[#0F172A] dark:text-[#F1F5F9] print:text-[#0F172A]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#A7F3D0] dark:border-[#155E4B]">
                <div className="flex items-center gap-2 font-bold text-[#047857] dark:text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تم استلام الطلب وإحالته إلى {FACULTY_CATEGORY_META[latestReceipt.category].routedUnit}</span>
                </div>
                <span className="font-mono-tabular text-[11px] text-[#047857] dark:text-[#34D399]">
                  {latestReceipt.createdAt}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] rounded-lg p-3 space-y-1">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">رقم المرجع</div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-bold text-sm truncate" dir="ltr">
                      {latestReceipt.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(latestReceipt.id, 'id')}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-transparent text-[#0369A1] dark:text-[#38BDF8] hover:border-[#A7F3D0] dark:hover:border-[#155E4B] shrink-0"
                      aria-label="نسخ رقم المرجع"
                    >
                      {copiedField === 'id' ? (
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
                      onClick={() => void handleCopy(latestReceipt.receiptCode, 'code')}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-transparent text-[#0369A1] dark:text-[#38BDF8] hover:border-[#A7F3D0] dark:hover:border-[#155E4B] shrink-0"
                      aria-label="نسخ رمز المتابعة"
                    >
                      {copiedField === 'code' ? (
                        <Check className="w-4 h-4 text-[#047857] dark:text-[#34D399]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
                <button
                  type="button"
                  onClick={() => void handleCopy(formatFacultyInquiryReceiptText(latestReceipt), 'all')}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] text-[#047857] dark:text-[#34D399] font-semibold"
                >
                  {copiedField === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedField === 'all' ? 'تم النسخ' : 'نسخ الإيصال'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(latestReceipt)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#A7F3D0] dark:border-[#155E4B] text-[#0369A1] dark:text-[#38BDF8] font-semibold"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تنزيل (TXT)</span>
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
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void runTrackerLookup(latestReceipt.id, latestReceipt.receiptCode);
                    document
                      .getElementById('fac-inquiry-tracker')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-btn-theme-gradient font-semibold"
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>فحص الحالة الآن</span>
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Track Choice */}
            <div>
              <span className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-2">
                1. اختر المسار المناسب
              </span>
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                role="radiogroup"
                aria-label="مسار الطلب"
              >
                {(
                  [
                    {
                      id: 'faculty' as const,
                      title: 'هيئة التدريس بالكلية',
                      subtitle: 'إعلان أكاديمي · تنسيق قاعة · مراجعة مصدر',
                      Icon: GraduationCap,
                    },
                    {
                      id: 'general' as const,
                      title: 'استفسار عام وتواصل',
                      subtitle: 'الأسئلة العامة والتنسيق الخارجي المبدئي',
                      Icon: MessageCircleQuestion,
                    },
                  ] as const
                ).map((item) => {
                  const active = track === item.id;
                  const Icon = item.Icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectTrack(item.id)}
                      className={`min-h-[58px] text-right p-3 rounded-xl border-2 flex items-center gap-3 transition-colors ${
                        active
                          ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
                          : 'bg-[#F8FAFC] dark:bg-[#102238] border-[#E2E8F0] dark:border-[#244062] text-[#475569] dark:text-[#94A3B8] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#0284C7] border-[#0284C7] text-white'
                            : 'bg-white dark:bg-[#0E1C2F] border-[#CBD5E1] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category selector (only for faculty track with 3 options) */}
            {track === 'faculty' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="fac-category"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  2. نوع الطلب الأكاديمي
                </label>
                <select
                  id="fac-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FacultyInquiryCategory)}
                  className="w-full h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  {activeCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {FACULTY_CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {selectedCategoryMeta.description} · الجهة المستلمة:{' '}
                  <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                    {selectedCategoryMeta.routedUnit}
                  </strong>
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="fac-name"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                >
                  {track === 'faculty' ? 'اسم عضو هيئة التدريس واللقب' : 'الاسم الكامل'}
                </label>
                <input
                  id="fac-name"
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder={track === 'faculty' ? 'مثال: د. خالد المهدي' : 'مثال: محمد سالم'}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              {track === 'faculty' ? (
                <div>
                  <label
                    htmlFor="fac-dept"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                  >
                    القسم العلمي (اختياري)
                  </label>
                  <select
                    id="fac-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] px-3 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    <option value="">عام / غير محدد</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="fac-dept-text"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                  >
                    الجهة أو الصفة (اختياري)
                  </label>
                  <input
                    id="fac-dept-text"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="طالب / خريج / جهة خارجية"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="fac-email"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                >
                  البريد الإلكتروني (اختياري)
                </label>
                <input
                  id="fac-email"
                  type="email"
                  dir="ltr"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="name@fit.sebhau.edu.ly"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2 text-sm text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="fac-phone"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
                >
                  رقم الهاتف للتنسيق (اختياري)
                </label>
                <input
                  id="fac-phone"
                  type="tel"
                  dir="ltr"
                  value={requesterPhone}
                  onChange={(e) => setRequesterPhone(e.target.value)}
                  placeholder="09X XXX XXXX"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2 text-sm font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
            </div>

            {category === 'event_coordination' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D]">
                <div>
                  <label
                    htmlFor="fac-date"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    الموعد المقترح (اختياري)
                  </label>
                  <input
                    id="fac-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fac-location"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    القاعة أو المعمل المقترح (اختياري)
                  </label>
                  <input
                    id="fac-location"
                    type="text"
                    value={locationNote}
                    onChange={(e) => setLocationNote(e.target.value)}
                    placeholder="مثال: مدرج 1 أو معمل الشبكات"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="fac-subject"
                className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
              >
                عنوان الطلب أو الاستفسار
              </label>
              <input
                id="fac-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  track === 'faculty'
                    ? 'مثال: تنسيق ندوة حول أمن الشبكات لطلبة الفصل الخامس'
                    : 'مثال: الاستفسار عن موعد فتح باب الانتساب للفصل القادم'
                }
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label
                htmlFor="fac-details"
                className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5"
              >
                التفاصيل الكاملة
              </label>
              <textarea
                id="fac-details"
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="اكتب التفاصيل والاحتياجات المطلوبة من الاتحاد بدقة..."
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-lg itsu-btn-theme-gradient text-sm font-semibold disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال الطلب وإصدار الرقم المرجعي'}</span>
            </button>
          </form>
        </section>

        {/* Right Column: Official Lookup Tracker + Scope Info */}
        <section className="lg:col-span-5 space-y-5">
          <div className="itsu-surface-card border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#C8DFEF] dark:border-[#203959] bg-gradient-to-l from-[#EEF6FE]/80 to-[#EDFDF6]/60 dark:from-[#102742] dark:to-[#0C2926] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                متابعة حالة الطلب بالرقم المرجعي
              </h2>
            </div>

            <div className="p-5 space-y-4">
              <div id="fac-inquiry-tracker" className="p-4 rounded-xl itsu-panel-tinted border space-y-3">
                <form onSubmit={handleTrackerSubmit} className="space-y-3">
                  <p id="fac-tracker-hint" className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    أدخل رقم المرجع ورمز المتابعة (8 خانات) للاطلاع على حالة الطلب ورد الاتحاد دون كشف بيانات التواصل.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0 space-y-1">
                      <label htmlFor="fac-tracker-id" className="block text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                        رقم المرجع
                      </label>
                      <input
                        id="fac-tracker-id"
                        type="text"
                        dir="ltr"
                        value={trackerId}
                        onChange={(e) => setTrackerId(e.target.value)}
                        placeholder="fac_123"
                        aria-describedby="fac-tracker-hint"
                        className="w-full min-w-0 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular text-center focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <label htmlFor="fac-tracker-code" className="block text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                        رمز المتابعة (8 خانات)
                      </label>
                      <input
                        id="fac-tracker-code"
                        type="text"
                        dir="ltr"
                        value={trackerCode}
                        onChange={(e) => setTrackerCode(e.target.value)}
                        placeholder="A7K9M2X4"
                        aria-describedby="fac-tracker-hint"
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
                    <span>{trackerBusy ? 'جارٍ البحث...' : 'استعلام عن الطلب'}</span>
                  </button>
                </form>

                {trackerError && (
                  <div role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {trackerError}
                  </div>
                )}

                {trackerResult === null && (
                  <div role="status" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    لم يُعثر على طلب مطابق لرقم المرجع ورمز المتابعة المدخلين.
                  </div>
                )}

                {trackerResult && (
                  <div role="status" className="p-3.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#244062] space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                      <span className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {FACULTY_CATEGORY_META[trackerResult.category].shortLabel}
                      </span>
                      <span className={FACULTY_STATUS_META[trackerResult.status].colorClass}>
                        {FACULTY_STATUS_META[trackerResult.status].label}
                      </span>
                    </div>
                    <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {trackerResult.subject}
                    </p>
                    <MembershipJourneyTimeline
                      steps={buildFacultyInquiryTimeline(
                        trackerResult.status,
                        Boolean(trackerResult.responseNote)
                      )}
                      ariaLabel="مراحل متابعة الطلب الرسمي"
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
                    {trackerResult.responseNote && (
                      <div className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-[#047857] dark:text-[#6EE7B7] font-medium">
                        رد الاتحاد: {trackerResult.responseNote}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Saved browser receipts */}
              {savedReceipts.length > 0 && (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border-t border-[#E2E8F0] dark:border-[#203959] pt-2">
                  <div className="py-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    إيصالاتك المحفوظة في هذا المتصفح
                  </div>
                  {savedReceipts.map((rec) => (
                    <div key={rec.id} className="py-2.5 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        <span className="truncate">{rec.subject}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleCopySaved(rec)}
                            className="min-h-[32px] inline-flex items-center gap-1 px-2 rounded-md border border-[#E2E8F0] dark:border-[#244062] text-[#475569] dark:text-[#CBD5E1]"
                            aria-label={`نسخ إيصال ${rec.subject}`}
                          >
                            {copiedSavedId === rec.id ? (
                              <Check className="w-3.5 h-3.5 text-[#047857]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedSavedId === rec.id ? 'نُسخ' : 'نسخ'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void runTrackerLookup(rec.id, rec.receiptCode)}
                            className="min-h-[32px] text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                          >
                            استعلام
                          </button>
                        </div>
                      </div>
                      <div className="font-mono-tabular text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {rec.id} · {rec.receiptCode}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Routing overview card */}
          <div className="p-5 rounded-xl border border-[#CBD5E1] dark:border-[#244062] bg-[#F8FAFC] dark:bg-[#102238] space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <ShieldCheck className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              <span>مسارات التوجيه داخل الاتحاد</span>
            </div>
            <ul className="space-y-2 text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              <li>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">الإعلانات الأكاديمية ومراجعة المصادر:</strong>{' '}
                تُحال مباشرة إلى اللجنة العلمية والمكتب التنفيذي.
              </li>
              <li>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">تنسيق الندوات والقاعات والمعامل:</strong>{' '}
                تُحال إلى لجنة الأنشطة والفعاليات والمكتب التنفيذي.
              </li>
              <li>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">الاستفسارات العامة:</strong>{' '}
                تُراجع عبر الرئاسة والمكتب التنفيذي مع حفظ بيانات التواصل داخلياً فقط.
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* Reviewer / Signed-in User Inbox */}
      {userUid && (canReviewAny || inquiries.length > 0) && (
        <section className="itsu-surface-card border rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#C8DFEF] dark:border-[#203959] bg-gradient-to-l from-[#EEF6FE]/80 to-[#EDFDF6]/60 dark:from-[#102742] dark:to-[#0C2926] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Inbox className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {canReviewAny
                  ? 'صندوق طلبات هيئة التدريس والاستفسارات العامة'
                  : 'طلباتك واستفساراتك المرسلة'}
              </h2>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              {visibleInquiries.length}
            </span>
          </div>

          <div className="px-6 py-3.5 border-b border-[#C8DFEF] dark:border-[#203959] itsu-panel-tinted space-y-2.5 text-xs">
            {canReviewAny && queueSummary && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                <span>
                  جديدة:{' '}
                  <span className="font-mono-tabular text-[#B45309] dark:text-[#FBBF24]">
                    {queueSummary.newCount}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span>
                  قيد المراجعة:{' '}
                  <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                    {queueSummary.inReviewCount}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span>
                  تم الرد:{' '}
                  <span className="font-mono-tabular text-[#047857] dark:text-[#34D399]">
                    {queueSummary.answeredCount}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span>
                  هيئة التدريس:{' '}
                  <span className="font-mono-tabular">{queueSummary.facultyCount}</span>
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span>
                  استفسارات عامة:{' '}
                  <span className="font-mono-tabular">{queueSummary.generalCount}</span>
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['all', 'كل المسارات'],
                    ['faculty', 'هيئة التدريس'],
                    ['general', 'عامة'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setInboxTrackFilter(key)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md border font-semibold ${
                      inboxTrackFilter === key
                        ? 'bg-white dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7] dark:border-[#38BDF8]'
                        : 'itsu-btn-surface-tint'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <span aria-hidden="true" className="mx-1 text-[#CBD5E1] dark:text-[#334155]">|</span>
                {(
                  [
                    ['all', 'الكل'],
                    ['new', 'جديد'],
                    ['in_review', 'قيد المراجعة'],
                    ['answered', 'تم الرد'],
                    ['archived', 'مؤرشف'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setInboxStatusFilter(key)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md border font-semibold ${
                      inboxStatusFilter === key
                        ? 'itsu-btn-sovereign-gradient text-white border-transparent'
                        : 'itsu-btn-surface-tint'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:max-w-[230px]">
                <Search
                  className="w-3.5 h-3.5 text-[#64748B] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={inboxSearch}
                  onChange={(e) => setInboxSearch(e.target.value)}
                  placeholder="بحث بالمرجع أو العنوان أو الاسم..."
                  aria-label="بحث في طلبات هيئة التدريس والاستفسارات"
                  className="w-full rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] pr-8 pl-2.5 py-1.5 text-xs focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {visibleInquiries.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
              لا توجد طلبات مطابقة للتصفية الحالية.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {visibleInquiries.map((item) => {
                const catMeta = FACULTY_CATEGORY_META[item.category];
                const statusMeta = FACULTY_STATUS_META[item.status];
                const canEditThis = canReviewFacultyInquiryCategory({
                  role: userRole,
                  committeeId: userCommitteeId,
                  category: item.category,
                });

                return (
                  <article key={item.id} className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-[#475569] dark:text-[#94A3B8]">
                        <span className="font-bold text-[#0369A1] dark:text-[#38BDF8]">
                          {catMeta.shortLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular" dir="ltr">
                          {item.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{item.createdAt.slice(0, 10)}</span>
                      </div>
                      <span className={`font-bold ${statusMeta.colorClass}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.subject}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                      {item.details}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      <span>المرسل: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{item.requesterName}</strong></span>
                      {item.department && <span>· {item.department}</span>}
                      {item.requesterEmail && (
                        <span dir="ltr" className="font-mono-tabular">
                          · {item.requesterEmail}
                        </span>
                      )}
                      {item.requesterPhone && (
                        <span dir="ltr" className="font-mono-tabular">
                          · {item.requesterPhone}
                        </span>
                      )}
                      {item.preferredDate && (
                        <span className="font-mono-tabular">· الموعد: {item.preferredDate}</span>
                      )}
                      {item.locationNote && <span>· المكان: {item.locationNote}</span>}
                    </div>

                    <MembershipJourneyTimeline
                      steps={buildFacultyInquiryTimeline(item.status, Boolean(item.responseNote))}
                      ariaLabel="مراحل معالجة الطلب"
                      compact
                    />

                    {item.responseNote && (
                      <div className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs text-[#047857] dark:text-[#6EE7B7]">
                        الرد الرسمي المعتمد: {item.responseNote}
                      </div>
                    )}

                    {canEditThis && (
                      <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-2">
                        <textarea
                          rows={2}
                          value={responseDrafts[item.id] ?? item.responseNote ?? ''}
                          onChange={(e) =>
                            setResponseDrafts((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="اكتب الرد الرسمي الذي سيظهر لصاحب الطلب عند الاستعلام بالرقم المرجعي..."
                          aria-label={`رد الاتحاد على ${item.subject}`}
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          {item.status !== 'in_review' && item.status !== 'archived' && (
                            <button
                              type="button"
                              disabled={busyInquiryId === item.id}
                              onClick={() => void handleUpdateInquiry(item, 'in_review')}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#244062] bg-white dark:bg-[#102238] text-xs text-[#0369A1] dark:text-[#38BDF8] font-semibold disabled:opacity-50"
                            >
                              قيد المراجعة
                            </button>
                          )}
                          {item.status !== 'answered' && (
                            <button
                              type="button"
                              disabled={busyInquiryId === item.id}
                              onClick={() => void handleUpdateInquiry(item, 'answered')}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg itsu-emerald-btn text-xs font-semibold disabled:opacity-50"
                            >
                              اعتماد الرد
                            </button>
                          )}
                          {item.status !== 'archived' && (
                            <button
                              type="button"
                              disabled={busyInquiryId === item.id}
                              onClick={() => void handleUpdateInquiry(item, 'archived')}
                              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs text-[#475569] dark:text-[#CBD5E1] font-semibold disabled:opacity-50"
                            >
                              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>أرشفة</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
