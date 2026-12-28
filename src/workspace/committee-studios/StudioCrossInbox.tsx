/**
 * مساحة فريق الاتحاد · أدوات اللجان التخصصية
 * أبرز الصادرات: StudioCrossInbox
 */
import { CheckCircle2, ExternalLink, Inbox, RefreshCw, Save, Send, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteCommitteeRequest,
  fetchIncomingCommitteeRequests,
  fetchOutgoingCommitteeRequests,
  updateCommitteeRequestStatus,
} from '../../core/services/domain/studiosService';
import type {
  CommitteeRequest,
  CommitteeRequestPriority,
  CommitteeRequestStatus,
  StudioId,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  filterAndSortCommitteeRequests,
  getQuickRequestActions,
  getSimpleRequestStatusLabel,
  summarizeCommitteeRequests,
} from '../../utils/committees/studioCollaboration';
import {
  getRequestPriorityLabel,
  getRequestTypeLabel,
  STUDIO_MAP,
} from '../../utils/committees/studioCore';
import { useToast } from '../../core/ui/ToastProvider';

interface StudioCrossInboxProps {
  studioId: StudioId;
  title?: string;
  canManage: boolean;
  userUid: string;
  reloadKey?: number;
  onOpenNewRequest?: () => void;
}

const STATUS_FILTERS: Array<{ value: 'all' | 'open' | CommitteeRequestStatus; label: string }> = [
  { value: 'open', label: 'المفتوحة فقط' },
  { value: 'all', label: 'الكل' },
  { value: 'new', label: 'جديد' },
  { value: 'in_progress', label: 'شغالين عليه' },
  { value: 'completed', label: 'تم التسليم' },
  { value: 'rejected', label: 'مرفوض' },
];

export function StudioCrossInbox({
  studioId,
  title = 'طلبات التعاون بين اللجان',
  canManage,
  userUid,
  reloadKey = 0,
  onOpenNewRequest,
}: StudioCrossInboxProps) {
  const toast = useToast();
  const studioMeta = STUDIO_MAP[studioId];

  const [direction, setDirection] = useState<'incoming' | 'outgoing'>('incoming');
  const [incomingItems, setIncomingItems] = useState<CommitteeRequest[]>([]);
  const [outgoingItems, setOutgoingItems] = useState<CommitteeRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | CommitteeRequestStatus>('open');
  const [priorityFilter, setPriorityFilter] = useState<'all' | CommitteeRequestPriority>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [incoming, outgoing] = await Promise.all([
        fetchIncomingCommitteeRequests(studioId),
        userUid ? fetchOutgoingCommitteeRequests(userUid) : Promise.resolve([]),
      ]);
      setIncomingItems(incoming);
      setOutgoingItems(outgoing);
    } catch (err) {
      toast.error('تعذر تحميل الطلبات', formatFirestoreUiError(err, 'تعذر تحميل طلبات التعاون.'));
    } finally {
      setLoading(false);
    }
  }, [studioId, userUid, toast]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const activeItems = direction === 'incoming' ? incomingItems : outgoingItems;
  const summary = useMemo(() => summarizeCommitteeRequests(activeItems), [activeItems]);
  const filtered = useMemo(
    () =>
      filterAndSortCommitteeRequests(activeItems, {
        statusFilter,
        priorityFilter,
      }),
    [activeItems, statusFilter, priorityFilter]
  );

  const handleUpdate = async (
    req: CommitteeRequest,
    nextStatus: CommitteeRequestStatus,
    noteOverride?: string
  ) => {
    setSavingId(req.id);
    try {
      const noteToSave = noteOverride ?? replyDrafts[req.id] ?? req.responseNote;
      await updateCommitteeRequestStatus(req.id, nextStatus, noteToSave);
      toast.success(
        nextStatus === req.status ? 'تم حفظ الرد' : 'تم تحديث حالة الطلب',
        getSimpleRequestStatusLabel(nextStatus)
      );
      await load();
    } catch (err) {
      toast.error('تعذر التحديث', formatFirestoreUiError(err, 'لا تملك صلاحية تعديل هذا الطلب.'));
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (req: CommitteeRequest) => {
    setSavingId(req.id);
    try {
      await deleteCommitteeRequest(req.id);
      toast.success('تم حذف الطلب');
      await load();
    } catch (err) {
      toast.error('تعذر الحذف', formatFirestoreUiError(err, 'لا يمكن حذف هذا الطلب الآن.'));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section
      className={`bg-white dark:bg-[#0E1C2F] border ${studioMeta.borderAccentClass} rounded-xl p-5 space-y-4`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <Inbox className={`w-4 h-4 shrink-0 ${studioMeta.textAccentClass}`} aria-hidden="true" />
            <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {title}
            </h3>
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-x-2 font-mono-tabular">
            <span>جديد: {summary.newCount}</span>
            <span aria-hidden="true">·</span>
            <span>شغالين عليه: {summary.activeCount}</span>
            <span aria-hidden="true">·</span>
            <span>تم: {summary.completedCount}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenNewRequest && (
            <button
              type="button"
              onClick={onOpenNewRequest}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap ${studioMeta.primaryBtnClass}`}
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طلب سريع</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {/* Direction tabs + lightweight filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="اتجاه طلبات التعاون">
          <button
            type="button"
            role="tab"
            aria-selected={direction === 'incoming'}
            onClick={() => setDirection('incoming')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              direction === 'incoming' ? studioMeta.primaryBtnClass : studioMeta.softBtnClass
            }`}
          >
            طلبات وصلتنا ({incomingItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={direction === 'outgoing'}
            onClick={() => setDirection('outgoing')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              direction === 'outgoing' ? studioMeta.primaryBtnClass : studioMeta.softBtnClass
            }`}
          >
            طلبات أرسلتها ({outgoingItems.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="تصفية الطلبات حسب الحالة"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'open' | CommitteeRequestStatus)}
            className="min-h-[36px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            aria-label="تصفية الطلبات حسب الأولوية"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | CommitteeRequestPriority)}
            className="min-h-[36px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">كل الأولويات</option>
            <option value="urgent">عاجل</option>
            <option value="high">مهم</option>
            <option value="normal">عادي</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className={`rounded-xl border border-dashed ${studioMeta.borderAccentClass} ${studioMeta.surfaceTintClass} py-8 px-4 text-center space-y-2`}
        >
          <p className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {loading
              ? 'جارٍ تحميل الطلبات...'
              : direction === 'incoming'
                ? 'لا توجد طلبات واردة مطابقة الآن'
                : 'لم ترسل أي طلبات تعاون مطابقة بعد'}
          </p>
          {!loading && statusFilter === 'open' && activeItems.length > 0 && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${studioMeta.softBtnClass}`}
            >
              عرض جميع الطلبات ({activeItems.length})
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
          {filtered.map((req) => {
            const isIncoming = direction === 'incoming';
            const canEditThis = isIncoming && canManage;
            const targetMeta = STUDIO_MAP[req.toCommitteeId];
            const draftNote = replyDrafts[req.id] ?? req.responseNote ?? '';
            const hasUnsavedNote =
              draftNote.trim() !== (req.responseNote ?? '').trim();
            const isBusy = savingId === req.id;

            return (
              <article key={req.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {isIncoming ? `من: ${req.fromCommitteeName}` : `إلى: ${targetMeta?.label ?? req.toCommitteeId}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{getRequestTypeLabel(req.requestType)}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        req.priority === 'urgent'
                          ? 'font-bold text-[#B91C1C] dark:text-[#FCA5A5]'
                          : req.priority === 'high'
                            ? 'font-semibold text-[#B45309] dark:text-[#FBBF24]'
                            : ''
                      }
                    >
                      {getRequestPriorityLabel(req.priority)}
                    </span>
                    {req.dueDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">موعد: {req.dueDate}</span>
                      </>
                    )}
                  </div>
                  <span
                    className={`font-semibold text-[11px] inline-flex items-center gap-1 ${
                      req.status === 'completed'
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : req.status === 'rejected'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : studioMeta.textAccentClass
                    }`}
                  >
                    {req.status === 'completed' && (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{getSimpleRequestStatusLabel(req.status)}</span>
                  </span>
                </div>

                <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                  {req.title}
                </div>
                {req.details && req.details.trim() !== req.title.trim() && (
                  <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                    {req.details}
                  </p>
                )}

                {req.linkedEventTitle && (
                  <div className={`text-[11px] font-semibold ${studioMeta.textAccentClass}`}>
                    الفعالية المرتبطة: {req.linkedEventTitle}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {req.attachmentUrl && (
                    <a
                      href={req.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                    >
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      <span>المرفق</span>
                    </a>
                  )}

                  {canEditThis &&
                    getQuickRequestActions(req.status).map((action) => (
                      <button
                        key={action.status}
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUpdate(req, action.status)}
                        className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold transition-colors disabled:opacity-50 ${
                          action.tone === 'done'
                            ? 'bg-[#047857] hover:bg-[#065F46] text-white'
                            : action.tone === 'start'
                              ? studioMeta.primaryBtnClass
                              : action.tone === 'reject'
                                ? 'border border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]'
                                : studioMeta.softBtnClass
                        }`}
                      >
                        {action.label}
                      </button>
                    ))}

                  {(canEditThis || (req.authorUid === userUid && req.status === 'new')) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(req)}
                      aria-label={`حذف الطلب ${req.title}`}
                      className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219] disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {canEditThis && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={draftNote}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="رد مختصر أو رابط التسليم (اختياري)..."
                      className="flex-1 min-w-[180px] min-h-[36px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 text-[11px] text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                    <button
                      type="button"
                      disabled={isBusy || !hasUnsavedNote}
                      onClick={() => void handleUpdate(req, req.status, draftNote)}
                      className={`min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg text-[11px] font-bold disabled:opacity-45 ${studioMeta.softBtnClass}`}
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>حفظ الرد</span>
                    </button>
                  </div>
                )}

                {!canEditThis && req.responseNote && (
                  <div className="rounded-lg border border-[#A7F3D0] dark:border-[#155E4B] bg-[#ECFDF5]/70 dark:bg-[#0B2922]/60 px-3 py-2 text-[11px] text-[#047857] dark:text-[#34D399]">
                    <strong>رد الفريق:</strong> {req.responseNote}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
