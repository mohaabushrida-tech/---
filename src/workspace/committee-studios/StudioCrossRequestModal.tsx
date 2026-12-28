/**
 * مساحة فريق الاتحاد · أدوات اللجان التخصصية
 * أبرز الصادرات: StudioCrossRequestModal
 */
import { ChevronDown, ChevronUp, Send, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import { createCommitteeRequest } from '../../core/services/domain/studiosService';
import type {
  AcademicEvent,
  CommitteeRequestPriority,
  CommitteeRequestType,
  StudioId,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { validateQuickCommitteeRequest } from '../../utils/committees/studioCollaboration';
import {
  clearStudioDraft,
  getRequestPriorityLabel,
  getRequestTypeLabel,
  loadStudioDraft,
  resolveRequestTargetStudio,
  saveStudioDraft,
  STUDIO_MAP,
} from '../../utils/committees/studioCore';
import { useToast } from '../../core/ui/ToastProvider';

interface StudioCrossRequestModalProps {
  open: boolean;
  fromCommitteeId: StudioId;
  fromCommitteeName: string;
  defaultType?: CommitteeRequestType;
  defaultTitle?: string;
  defaultDetails?: string;
  defaultEventId?: string;
  events?: AcademicEvent[];
  userUid: string;
  userName: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

const REQUEST_TYPES: CommitteeRequestType[] = [
  'design_request',
  'tech_support',
  'pr_sponsorship',
  'doc_approval',
  'event_report',
];

export function StudioCrossRequestModal({
  open,
  fromCommitteeId,
  fromCommitteeName,
  defaultType = 'design_request',
  defaultTitle = '',
  defaultDetails = '',
  defaultEventId = '',
  events = [],
  userUid,
  userName,
  onClose,
  onSubmitted,
}: StudioCrossRequestModalProps) {
  const toast = useToast();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const draftKey = `cross_req_${fromCommitteeId}`;

  const [requestType, setRequestType] = useState<CommitteeRequestType>(defaultType);
  const [title, setTitle] = useState(defaultTitle);
  const [details, setDetails] = useState(defaultDetails);
  const [priority, setPriority] = useState<CommitteeRequestPriority>('normal');
  const [dueDate, setDueDate] = useState('');
  const [linkedEventId, setLinkedEventId] = useState(defaultEventId);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [showExtras, setShowExtras] = useState(Boolean(defaultDetails || defaultEventId));
  const [draftRestored, setDraftRestored] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useAccessibleDialog(open, dialogRef, onClose);

  useEffect(() => {
    if (!open) return;
    if (defaultTitle || defaultDetails || defaultEventId) {
      setRequestType(defaultType);
      setTitle(defaultTitle);
      setDetails(defaultDetails);
      setLinkedEventId(defaultEventId);
      setShowExtras(Boolean(defaultDetails || defaultEventId));
      setDraftRestored(false);
      return;
    }
    const saved = loadStudioDraft<{
      requestType: CommitteeRequestType;
      title: string;
      details: string;
      priority: CommitteeRequestPriority;
      dueDate: string;
      linkedEventId: string;
      attachmentUrl: string;
    }>(draftKey);
    if (saved?.data && (saved.data.title || saved.data.details)) {
      setRequestType(saved.data.requestType || defaultType);
      setTitle(saved.data.title || '');
      setDetails(saved.data.details || '');
      setPriority(saved.data.priority || 'normal');
      setDueDate(saved.data.dueDate || '');
      setLinkedEventId(saved.data.linkedEventId || '');
      setAttachmentUrl(saved.data.attachmentUrl || '');
      setShowExtras(
        Boolean(
          saved.data.details ||
            saved.data.dueDate ||
            saved.data.linkedEventId ||
            saved.data.attachmentUrl ||
            (saved.data.priority && saved.data.priority !== 'normal')
        )
      );
      setDraftRestored(true);
    } else {
      setRequestType(defaultType);
      setTitle('');
      setDetails('');
      setPriority('normal');
      setDueDate('');
      setLinkedEventId('');
      setAttachmentUrl('');
      setShowExtras(false);
      setDraftRestored(false);
    }
  }, [open, defaultType, defaultTitle, defaultDetails, defaultEventId, draftKey]);

  useEffect(() => {
    if (!open) return;
    if (!title.trim() && !details.trim()) return;
    saveStudioDraft(draftKey, {
      requestType,
      title,
      details,
      priority,
      dueDate,
      linkedEventId,
      attachmentUrl,
    });
  }, [open, draftKey, requestType, title, details, priority, dueDate, linkedEventId, attachmentUrl]);

  if (!open) return null;

  const targetStudioId = resolveRequestTargetStudio(requestType);
  const targetStudio = STUDIO_MAP[targetStudioId];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateQuickCommitteeRequest({
      title,
      details,
      attachmentUrl,
    });
    if (!check.valid) {
      toast.error('تحقق من بيانات الطلب', check.error || 'أدخل المطلوب بوضوح.');
      return;
    }
    const linkedEv = events.find((ev) => ev.id === linkedEventId);
    setSubmitting(true);
    try {
      await createCommitteeRequest({
        fromCommitteeId,
        fromCommitteeName,
        toCommitteeId: targetStudioId,
        requestType,
        title: check.cleanTitle,
        details: check.cleanDetails,
        priority,
        dueDate: dueDate || undefined,
        linkedEventId: linkedEv?.id,
        linkedEventTitle: linkedEv?.title,
        attachmentUrl: check.cleanAttachmentUrl,
        authorUid: userUid,
        authorName: userName || 'عضو اللجنة',
      });
      clearStudioDraft(draftKey);
      toast.success('تم إرسال الطلب', `وصل طلبك مباشرة إلى صندوق ${targetStudio.label}.`);
      onSubmitted?.();
      onClose();
    } catch (err) {
      toast.error('تعذر إرسال الطلب', formatFirestoreUiError(err, 'حاول مرة أخرى لاحقاً.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cross-req-title"
        dir="rtl"
        className={`w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border ${targetStudio.borderAccentClass} bg-white dark:bg-[#0E1C2F] shadow-xl`}
      >
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${targetStudio.borderAccentClass} ${targetStudio.surfaceTintClass}`}
        >
          <div className="min-w-0">
            <h2
              id="cross-req-title"
              className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              طلب تعاون سريع بين اللجان
            </h2>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              يصل مباشرة إلى: <strong className={targetStudio.textAccentClass}>{targetStudio.label}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-white/70 dark:hover:bg-[#13263E] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4 text-xs">
          {draftRestored && (
            <div className="rounded-lg bg-[#F0F9FF] dark:bg-[#0C2238] border border-[#BAE6FD] dark:border-[#1E466C] px-3 py-2 text-[11px] text-[#0369A1] dark:text-[#38BDF8]">
              تمت استعادة مسودتك المحفوظة تلقائياً.
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              نوع الطلب (يحدد اللجنة تلقائياً)
            </span>
            <select
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as CommitteeRequestType)}
              className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {REQUEST_TYPES.map((t) => (
                <option key={t} value={t}>
                  {getRequestTypeLabel(t)}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              شنو المطلوب باختصار؟ *
            </span>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: بوستر ورشة الذكاء الاصطناعي ليوم الخميس"
              className="w-full min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              يكفي سطر واضح للإرسال السريع، أو أضف تفاصيل أكثر بالأسفل عند الحاجة.
            </span>
          </label>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowExtras((prev) => !prev)}
              aria-expanded={showExtras}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728] text-[#334155] dark:text-[#CBD5E1] font-semibold hover:border-[#0284C7] transition-colors"
            >
              {showExtras ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>تفاصيل إضافية (اختياري)</span>
            </button>
          </div>

          {showExtras && (
            <div className="space-y-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC]/80 dark:bg-[#0B1728]/70 p-4">
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  ملاحظات أو متطلبات إضافية
                </span>
                <textarea
                  rows={3}
                  maxLength={1200}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="المقاسات، أسماء المتحدثين، أو أي معلومات تساعد الفريق..."
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">الأولوية</span>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as CommitteeRequestPriority)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    {(['normal', 'high', 'urgent'] as CommitteeRequestPriority[]).map((p) => (
                      <option key={p} value={p}>
                        {getRequestPriorityLabel(p)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">الموعد المطلوب</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </label>
              </div>

              {events.length > 0 && (
                <label className="block space-y-1">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">ربط بفعالية</span>
                  <select
                    value={linkedEventId}
                    onChange={(e) => setLinkedEventId(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <option value="">بدون ربط</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  رابط مرفق أو ملف مرجعي
                </span>
                <input
                  type="url"
                  dir="ltr"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] font-semibold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-5 rounded-lg font-bold disabled:opacity-50 ${targetStudio.primaryBtnClass}`}
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال الطلب'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
