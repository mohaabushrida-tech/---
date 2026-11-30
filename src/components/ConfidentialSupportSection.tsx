import { CheckCircle2, Lock, Search, Send, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  createSupportTicket,
  lookupSupportTracker,
  updateSupportTicketStatus,
} from '../services/itsuService';
import type { PermissionKey, SupportTicket, SupportTracker, UserRole } from '../types/itsu';
import { hasPermission } from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';

interface ConfidentialSupportSectionProps {
  tickets: SupportTicket[];
  userUid: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
}

interface SavedPublicReceipt {
  id: string;
  subject: string;
  channelType: SupportTicket['channelType'];
  receiptCode: string;
}

const PUBLIC_RECEIPTS_STORAGE_KEY = 'itsu_public_tickets_v1';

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
  userRole,
  grantedPermissions,
}: ConfidentialSupportSectionProps) {
  const confirm = useConfirm();
  const canManageSupport =
    Boolean(userUid) && hasPermission(userRole, grantedPermissions, 'confidential_support');

  const [channelType, setChannelType] = useState<SupportTicket['channelType']>('male_affairs');
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [publicReceipts, setPublicReceipts] = useState<SavedPublicReceipt[]>(() => loadSavedReceipts());

  const [trackerTicketId, setTrackerTicketId] = useState('');
  const [trackerCode, setTrackerCode] = useState('');
  const [trackerBusy, setTrackerBusy] = useState(false);
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [trackerResult, setTrackerResult] = useState<SupportTracker | null | undefined>(undefined);

  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  const persistReceipts = (next: SavedPublicReceipt[]) => {
    setPublicReceipts(next);
    try {
      window.localStorage.setItem(PUBLIC_RECEIPTS_STORAGE_KEY, JSON.stringify(next.slice(0, 12)));
    } catch {
      // Ignore storage error
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (subject.trim().length < 3 || subject.trim().length > 160) {
      setError('عنوان الشكوى أو الاستفسار يجب أن يكون بين 3 و160 حرفاً.');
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

    const confirmed = await confirm({
      title: 'تأكيد إرسال الشكوى بسرية',
      message: `هل تريد إرسال الشكوى بعنوان «${subject.trim()}» إلى ${
        channelType === 'female_affairs' ? 'وحدة شؤون الطالبات' : 'وحدة شؤون الطلاب'
      }؟`,
      confirmLabel: 'إرسال الشكوى',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const created = await createSupportTicket({
        channelType,
        subject,
        details,
        reporterName,
        reporterContact,
        submitterUid: userUid ?? 'public_visitor',
      });
      if (!userUid) {
        persistReceipts([
          {
            id: created.id,
            subject: subject.trim(),
            channelType,
            receiptCode: created.receiptCode,
          },
          ...publicReceipts,
        ]);
      }
      setSubject('');
      setDetails('');
      setReporterName('');
      setReporterContact('');
      setSuccess(
        `تم استلام الشكوى بنجاح. رقم المرجع: (${created.id}) · رمز المتابعة: (${created.receiptCode}). احتفظ بهما لمتابعة الرد في أي وقت.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الشكوى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupTracker = async (e: FormEvent) => {
    e.preventDefault();
    setTrackerError(null);
    setTrackerResult(undefined);
    if (!trackerTicketId.trim() || !trackerCode.trim()) {
      setTrackerError('يرجى إدخال رقم المرجع ورمز المتابعة (6 أرقام).');
      return;
    }
    setTrackerBusy(true);
    try {
      const res = await lookupSupportTracker(trackerTicketId, trackerCode);
      setTrackerResult(res);
    } catch (err) {
      setTrackerError(err instanceof Error ? err.message : 'تعذر التحقق من حالة الشكوى.');
    } finally {
      setTrackerBusy(false);
    }
  };

  const handleUpdateTicketStatus = async (
    ticket: SupportTicket,
    status: 'in_review' | 'resolved'
  ) => {
    const confirmed = await confirm({
      title: status === 'resolved' ? 'تأكيد اعتماد معالجة الشكوى' : 'تأكيد تحويل الشكوى للمراجعة',
      message:
        status === 'resolved'
          ? `هل تريد اعتماد إغلاق ومعالجة شكوى «${ticket.subject}»؟`
          : `هل تريد وضع شكوى «${ticket.subject}» قيد المراجعة؟`,
      confirmLabel: status === 'resolved' ? 'اعتماد المعالجة' : 'قيد المراجعة',
    });
    if (!confirmed) return;

    await updateSupportTicketStatus({
      ticketId: ticket.id,
      status,
      resolutionNote:
        resolutionNotes[ticket.id] ||
        (status === 'resolved' ? 'تمت المعالجة والتواصل مع الجهة المختصة.' : undefined),
      trackerKey: ticket.trackerKey,
    });
  };

  return (
    <div className="space-y-8">
      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0369A1]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>بوابة عامة مفتوحة للجميع · معالجة سرية</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            الشكاوى والمقترحات الطلابية
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            يمكن لأي طالب أو زائر إرسال شكوى أو ملاحظة مباشرة دون الحاجة لتسجيل الدخول، وتُحفظ الرسائل بسرية تامة لدى وحدة شؤون الطلاب المختصة.
          </p>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Complaint Submission Form */}
        <section className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-lg font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
            تقديم شكوى أو استفسار جديد
          </h2>

          {error && (
            <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="sup-channel" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                القناة المختصة
              </label>
              <select
                id="sup-channel"
                value={channelType}
                onChange={(e) => setChannelType(e.target.value as SupportTicket['channelType'])}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                <option value="male_affairs">وحدة شؤون الطلاب</option>
                <option value="female_affairs">وحدة شؤون الطالبات</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="sup-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  الاسم (اختياري)
                </label>
                <input
                  id="sup-name"
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="يمكن تركه فارغاً للإرسال المجهول"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="sup-contact" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  بريد أو هاتف للتواصل (اختياري)
                </label>
                <input
                  id="sup-contact"
                  type="text"
                  value={reporterContact}
                  onChange={(e) => setReporterContact(e.target.value)}
                  placeholder="بريد جامعي أو رقم هاتف"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sup-subj" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                موضوع الشكوى أو الاستفسار
              </label>
              <input
                id="sup-subj"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثال: إشكالية تعارض جدول امتحان الفصل السادس"
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="sup-details" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                التفاصيل
              </label>
              <textarea
                id="sup-details"
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="اكتب التفاصيل بدقة للمتابعة..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال الشكوى بسرية'}</span>
            </button>
          </form>
        </section>

        {/* Privacy Charter / Ticket Feed */}
        <section className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                {canManageSupport
                  ? 'الشكاوى الواردة للوحدة'
                  : userUid
                    ? 'سجل شكاواك وطلباتك'
                    : 'الخصوصية وسرية المتابعة'}
              </h2>
            </div>
            {(userUid || publicReceipts.length > 0) && (
              <span className="font-mono-tabular text-xs font-semibold text-[#475569]">
                {userUid ? tickets.length : publicReceipts.length}
              </span>
            )}
          </div>

          {!userUid ? (
            <div className="p-6 space-y-5">
              <div className="text-sm text-[#475569] leading-relaxed space-y-2">
                <div className="font-bold text-[#0F172A]">
                  حماية خصوصية المرسلين ومتابعة الرد برمز الإيصال
                </div>
                <p>
                  الشكاوى المرسلة من الزوار تصل مباشرة وبشكل سري إلى وحدة شؤون الطلاب ورئاسة الاتحاد، ويمكنك متابعة حالة شكواك أو قراءة رد الوحدة برقم المرجع ورمز المتابعة (6 أرقام).
                </p>
              </div>

              <form onSubmit={handleLookupTracker} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
                <div className="text-xs font-bold text-[#0F172A]">متابعة حالة شكوى سابقة</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    dir="ltr"
                    value={trackerTicketId}
                    onChange={(e) => setTrackerTicketId(e.target.value)}
                    placeholder="رقم المرجع (sup_...)"
                    aria-label="رقم مرجع الشكوى"
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular text-left"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={trackerCode}
                    onChange={(e) => setTrackerCode(e.target.value)}
                    placeholder="رمز المتابعة (6 أرقام)"
                    aria-label="رمز متابعة الشكوى"
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular text-left"
                  />
                </div>
                <button
                  type="submit"
                  disabled={trackerBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50"
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{trackerBusy ? 'جارٍ البحث...' : 'استعلام عن الحالة'}</span>
                </button>

                {trackerError && (
                  <div role="alert" className="text-xs text-[#B91C1C]">
                    {trackerError}
                  </div>
                )}

                {trackerResult === null && (
                  <div role="status" className="text-xs text-[#B91C1C]">
                    لم يُعثر على سجل متابعة مطابق لرقم المرجع ورمز المتابعة المدخلين.
                  </div>
                )}

                {trackerResult && (
                  <div role="status" className="p-3.5 rounded-lg bg-white border border-[#CBD5E1] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-[#0F172A]">
                        {trackerResult.channelType === 'female_affairs'
                          ? 'وحدة شؤون الطالبات'
                          : 'وحدة شؤون الطلاب'}
                      </span>
                      <span
                        className={
                          trackerResult.status === 'resolved'
                            ? 'text-[#047857]'
                            : trackerResult.status === 'in_review'
                              ? 'text-[#0369A1]'
                              : 'text-[#B45309]'
                        }
                      >
                        {trackerResult.status === 'resolved'
                          ? 'تمت المعالجة'
                          : trackerResult.status === 'in_review'
                            ? 'قيد المراجعة'
                            : 'جديد / مفتوح'}
                      </span>
                    </div>
                    {trackerResult.resolutionNote && (
                      <p className="text-[#047857]">رد الوحدة: {trackerResult.resolutionNote}</p>
                    )}
                  </div>
                )}
              </form>

              {publicReceipts.length > 0 && (
                <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] pt-2">
                  <div className="py-2 text-xs font-bold text-[#0F172A]">
                    إيصالاتك المحفوظة في هذا المتصفح
                  </div>
                  {publicReceipts.map((rec) => (
                    <div key={rec.id} className="py-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[#047857] font-semibold">
                        <span>{rec.subject}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setTrackerTicketId(rec.id);
                            setTrackerCode(rec.receiptCode);
                          }}
                          className="text-[#0369A1] hover:underline whitespace-nowrap"
                        >
                          تعبئة للاستعلام
                        </button>
                      </div>
                      <div className="font-mono-tabular text-[#475569]">
                        المرجع: {rec.id} · الرمز: {rec.receiptCode}
                      </div>
                      <div className="text-[#475569]">
                        {rec.channelType === 'female_affairs' ? 'وحدة شؤون الطالبات' : 'وحدة شؤون الطلاب'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#475569]">
              لا توجد شكاوى أو طلبات مسجلة حالياً.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {tickets.map((t) => (
                <article key={t.id} className="p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0369A1]">
                      {t.channelType === 'female_affairs' ? 'وحدة شؤون الطالبات' : 'وحدة شؤون الطلاب'}
                    </span>
                    <span
                      className={`font-semibold ${
                        t.status === 'resolved'
                          ? 'text-[#047857]'
                          : t.status === 'in_review'
                            ? 'text-[#0369A1]'
                            : 'text-[#B45309]'
                      }`}
                    >
                      {t.status === 'resolved'
                        ? 'تمت المعالجة'
                        : t.status === 'in_review'
                          ? 'قيد المراجعة'
                          : 'جديد / مفتوح'}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#0F172A]">{t.subject}</h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{t.details}</p>

                  {canManageSupport && (t.reporterName || t.reporterContact) && (
                    <div className="text-[11px] text-[#475569] flex flex-wrap gap-3 pt-1">
                      {t.reporterName && <span>المرسل: {t.reporterName}</span>}
                      {t.reporterContact && <span>التواصل: {t.reporterContact}</span>}
                    </div>
                  )}

                  {t.resolutionNote && (
                    <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857] flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>رد الوحدة: {t.resolutionNote}</span>
                    </div>
                  )}

                  {canManageSupport && (
                    <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                      <input
                        type="text"
                        placeholder="ملاحظة المعالجة السرية (اختياري)..."
                        value={resolutionNotes[t.id] ?? t.resolutionNote ?? ''}
                        onChange={(e) =>
                          setResolutionNotes((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleUpdateTicketStatus(t, 'in_review')}
                          className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#0369A1] font-medium hover:bg-[#F8FAFC]"
                        >
                          قيد المراجعة
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleUpdateTicketStatus(t, 'resolved')}
                          className="px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-medium hover:bg-[#065F46]"
                        >
                          اعتماد المعالجة
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
