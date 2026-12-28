/**
 * بوابة الطلبة العامة · مكتبة المصادر والمقررات
 * أبرز الصادرات: AcademicTriagePanel
 */
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  ExternalLink,
  Link2,
  MessageSquareWarning,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { CommitteeResourceItem } from '../../types/itsu';
import {
  formatResourceDateAr,
  getAcademicResourceTypeLabel,
  getSemesterLabel,
  isValidHttpsUrl,
} from '../../utils/committees/committeeTools';

interface AcademicTriagePanelProps {
  pendingSuggestions: CommitteeResourceItem[];
  brokenLinks: CommitteeResourceItem[];
  onApprove: (item: CommitteeResourceItem, note: string) => Promise<void>;
  onRequestRevision: (item: CommitteeResourceItem, note: string) => Promise<void>;
  onDelete: (item: CommitteeResourceItem) => Promise<void>;
  onResolveBrokenLink: (item: CommitteeResourceItem, newUrl: string) => Promise<void>;
  onDismissBrokenLink: (item: CommitteeResourceItem) => Promise<void>;
  onValidationError: (title: string, message: string) => void;
}

export function AcademicTriagePanel({
  pendingSuggestions,
  brokenLinks,
  onApprove,
  onRequestRevision,
  onDelete,
  onResolveBrokenLink,
  onDismissBrokenLink,
  onValidationError,
}: AcademicTriagePanelProps) {
  const [activeTab, setActiveTab] = useState<'suggestions' | 'broken'>(
    pendingSuggestions.length > 0 ? 'suggestions' : 'broken'
  );
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [urlDrafts, setUrlDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const totalCount = pendingSuggestions.length + brokenLinks.length;
  if (totalCount === 0) return null;

  const effectiveTab: 'suggestions' | 'broken' =
    activeTab === 'suggestions' && pendingSuggestions.length === 0 && brokenLinks.length > 0
      ? 'broken'
      : activeTab === 'broken' && brokenLinks.length === 0 && pendingSuggestions.length > 0
        ? 'suggestions'
        : activeTab;

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label="لوحة الفرز السريع للمشرف العلمي"
      className="rounded-xl border border-[#FCD34D] dark:border-[#6B4811] bg-[#FFFBEB]/85 dark:bg-[#2E210A]/35 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#92400E] dark:text-[#FCD34D]">
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>لوحة الفرز السريع للمشرف العلمي ({totalCount})</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="أقسام الفرز">
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab === 'suggestions'}
            onClick={() => setActiveTab('suggestions')}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold transition-colors ${
              effectiveTab === 'suggestions'
                ? 'bg-[#92400E] text-white dark:bg-[#F59E0B] dark:text-[#0F172A]'
                : 'bg-white/80 dark:bg-[#0E1C2F] text-[#78350F] dark:text-[#FDE68A] border border-[#FDE68A] dark:border-[#6B4811]'
            }`}
          >
            <span>مقترحات الطلبة</span>
            <span className="font-mono-tabular">({pendingSuggestions.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab === 'broken'}
            onClick={() => setActiveTab('broken')}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold transition-colors ${
              effectiveTab === 'broken'
                ? 'bg-[#B45309] text-white dark:bg-[#FB923C] dark:text-[#0F172A]'
                : 'bg-white/80 dark:bg-[#0E1C2F] text-[#78350F] dark:text-[#FDE68A] border border-[#FDE68A] dark:border-[#6B4811]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>بلاغات الروابط</span>
            <span className="font-mono-tabular">({brokenLinks.length})</span>
          </button>
        </div>
      </div>

      {effectiveTab === 'suggestions' ? (
        pendingSuggestions.length === 0 ? (
          <div className="rounded-lg border border-[#FDE68A]/70 dark:border-[#6B4811]/70 bg-white/80 dark:bg-[#0E1C2F] p-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
            لا توجد مقترحات معلّقة حالياً.
          </div>
        ) : (
          <ul className="divide-y divide-[#FDE68A]/70 dark:divide-[#6B4811]/70 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-white dark:bg-[#0E1C2F]">
            {pendingSuggestions.map((draft) => {
              const noteValue = reviewNotes[draft.id] ?? draft.reviewNote ?? '';
              const isBusy = busyId === draft.id;
              return (
                <li key={draft.id} className="p-3.5 sm:p-4 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        <span>{draft.title}</span>
                        {draft.courseCode &&
                          !draft.title
                            .toUpperCase()
                            .includes(draft.courseCode.trim().toUpperCase()) && (
                            <span className="font-mono-tabular text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                              ({draft.courseCode})
                            </span>
                          )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        <span>{draft.categoryTag}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getSemesterLabel(draft.semester)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getAcademicResourceTypeLabel(draft.resourceType)}</span>
                        {draft.instructorName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>أستاذ المادة: {draft.instructorName}</span>
                          </>
                        )}
                        {draft.contributorName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>مقترَح من: {draft.contributorName}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            draft.status === 'revision'
                              ? 'font-bold text-[#BE123C] dark:text-[#FDA4AF]'
                              : 'font-bold text-[#B45309] dark:text-[#FCD34D]'
                          }
                        >
                          {draft.status === 'revision' ? 'بانتظار تعديل الطالب' : 'مقترح جديد'}
                        </span>
                      </div>
                      {draft.notes && (
                        <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                          {draft.notes}
                        </p>
                      )}
                    </div>

                    {draft.url && (
                      <a
                        href={draft.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F8FAFC] dark:hover:bg-[#16273D]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>معاينة الرابط</span>
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-center gap-2">
                    <input
                      type="text"
                      value={noteValue}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [draft.id]: e.target.value }))
                      }
                      maxLength={400}
                      placeholder="ملاحظة للطالب (اختياري عند الاعتماد، ومفيدة عند طلب التعديل)..."
                      aria-label={`ملاحظة المراجعة لمقترح ${draft.title}`}
                      className="flex-1 min-h-[38px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleAction(draft.id, () => onApprove(draft, noteValue))
                        }
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#047857] text-white text-[11px] font-bold hover:bg-[#065F46] disabled:opacity-50"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>اعتماد وتوثيق</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleAction(draft.id, () => onRequestRevision(draft, noteValue))
                        }
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#F59E0B] dark:border-[#92400E] text-[#92400E] dark:text-[#FCD34D] text-[11px] font-bold hover:bg-[#FEF3C7] dark:hover:bg-[#3B2608] disabled:opacity-50"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>طلب تعديل</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAction(draft.id, () => onDelete(draft))}
                        aria-label={`رفض وحذف مقترح ${draft.title}`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219] disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : brokenLinks.length === 0 ? (
        <div className="rounded-lg border border-[#FDE68A]/70 dark:border-[#6B4811]/70 bg-white/80 dark:bg-[#0E1C2F] p-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
          لا توجد بلاغات روابط معطّلة حالياً.
        </div>
      ) : (
        <ul className="divide-y divide-[#FDE68A]/70 dark:divide-[#6B4811]/70 rounded-lg border border-[#FDE68A] dark:border-[#6B4811] bg-white dark:bg-[#0E1C2F]">
          {brokenLinks.map((item) => {
            const draftUrl = urlDrafts[item.id] ?? item.url ?? '';
            const isBusy = busyId === item.id;
            const reportedDate = formatResourceDateAr(item.brokenLinkReportedAt);
            return (
              <li key={item.id} className="p-3.5 sm:p-4 space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.title}
                      {item.courseCode &&
                        !item.title
                          .toUpperCase()
                          .includes(item.courseCode.trim().toUpperCase()) && (
                          <span className="mr-2 font-mono-tabular text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                            ({item.courseCode})
                          </span>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      <span>{item.categoryTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getSemesterLabel(item.semester)}</span>
                      {reportedDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">تاريخ البلاغ: {reportedDate}</span>
                        </>
                      )}
                    </div>
                    {item.brokenLinkNote && (
                      <div className="text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                        تفاصيل البلاغ: {item.brokenLinkNote}
                      </div>
                    )}
                  </div>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F8FAFC] dark:hover:bg-[#16273D]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>اختبار الرابط الحالي</span>
                    </a>
                  )}
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center gap-2">
                  <div className="relative flex-1">
                    <Link2
                      className="w-3.5 h-3.5 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="url"
                      dir="ltr"
                      value={draftUrl}
                      onChange={(e) =>
                        setUrlDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="https://..."
                      aria-label={`رابط بديل للمصدر ${item.title}`}
                      className="w-full min-h-[38px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] pr-8 pl-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        const clean = draftUrl.trim();
                        if (!isValidHttpsUrl(clean)) {
                          onValidationError(
                            'رابط غير صالح',
                            'أدخل رابطاً صحيحاً يبدأ بـ https:// لإصلاح المصدر.'
                          );
                          return;
                        }
                        void handleAction(item.id, () => onResolveBrokenLink(item, clean));
                      }}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#047857] text-white text-[11px] font-bold hover:bg-[#065F46] disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>حفظ وإصلاح الرابط</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleAction(item.id, () => onDismissBrokenLink(item))
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] text-[11px] font-semibold hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-50"
                    >
                      <span>الرابط سليم</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
