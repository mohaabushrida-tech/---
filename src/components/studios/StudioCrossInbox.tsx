import { ExternalLink, Inbox, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  deleteCommitteeRequest,
  fetchIncomingCommitteeRequests,
  updateCommitteeRequestStatus,
} from '../../services/domain/studiosService';
import type {
  CommitteeRequest,
  CommitteeRequestStatus,
  StudioId,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import {
  getRequestPriorityLabel,
  getRequestStatusLabel,
  getRequestTypeLabel,
} from '../../utils/studioCore';
import { useToast } from '../ToastProvider';

interface StudioCrossInboxProps {
  studioId: StudioId;
  title?: string;
  canManage: boolean;
  userUid: string;
  reloadKey?: number;
}

const STATUS_OPTIONS: CommitteeRequestStatus[] = [
  'new',
  'in_progress',
  'in_review',
  'completed',
  'rejected',
];

export function StudioCrossInbox({
  studioId,
  title = 'صندوق الطلبات الواردة من اللجان',
  canManage,
  userUid,
  reloadKey = 0,
}: StudioCrossInboxProps) {
  const toast = useToast();
  const [items, setItems] = useState<CommitteeRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | CommitteeRequestStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchIncomingCommitteeRequests(studioId);
      setItems(list);
    } catch (err) {
      toast.error('تعذر تحميل الصندوق', formatFirestoreUiError(err, 'تعذر تحميل الطلبات الواردة.'));
    } finally {
      setLoading(false);
    }
  }, [studioId, toast]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const filtered = filterStatus === 'all' ? items : items.filter((i) => i.status === filterStatus);

  const handleUpdate = async (req: CommitteeRequest, nextStatus: CommitteeRequestStatus) => {
    try {
      await updateCommitteeRequestStatus(req.id, nextStatus, replyDrafts[req.id] ?? req.responseNote);
      toast.success('تم تحديث حالة الطلب', getRequestStatusLabel(nextStatus));
      await load();
    } catch (err) {
      toast.error('تعذر التحديث', formatFirestoreUiError(err, 'لا تملك صلاحية تعديل هذا الطلب.'));
    }
  };

  const handleDelete = async (req: CommitteeRequest) => {
    try {
      await deleteCommitteeRequest(req.id);
      toast.success('تم حذف الطلب');
      await load();
    } catch (err) {
      toast.error('تعذر الحذف', formatFirestoreUiError(err, 'لا يمكن حذف هذا الطلب الآن.'));
    }
  };

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
        <div className="flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {title} <span className="font-mono-tabular text-xs font-normal text-[#64748B]">({items.length})</span>
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="تصفية الطلبات حسب الحالة"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | CommitteeRequestStatus)}
            className="min-h-[36px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">جميع الحالات</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {getRequestStatusLabel(st)}
              </option>
            ))}
          </select>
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

      {filtered.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
          {loading ? 'جارٍ تحميل الطلبات...' : 'لا توجد طلبات واردة مطابقة حالياً.'}
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
          {filtered.map((req) => (
            <article key={req.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    من: {req.fromCommitteeName}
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
                <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {getRequestStatusLabel(req.status)}
                </span>
              </div>

              <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{req.title}</div>
              <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                {req.details}
              </p>

              {req.linkedEventTitle && (
                <div className="text-[11px] text-[#0369A1] dark:text-[#38BDF8]">
                  الفعالية المرتبطة: {req.linkedEventTitle}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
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

                {canManage && (
                  <>
                    <input
                      type="text"
                      value={replyDrafts[req.id] ?? req.responseNote ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="ملاحظة التسليم أو الرد (اختياري)..."
                      className="flex-1 min-w-[160px] min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-2.5 text-[11px] text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                    <select
                      aria-label={`تغيير حالة الطلب ${req.title}`}
                      value={req.status}
                      onChange={(e) => void handleUpdate(req, e.target.value as CommitteeRequestStatus)}
                      className="min-h-[34px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1728] px-2 text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {getRequestStatusLabel(st)}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                {(canManage || (req.authorUid === userUid && req.status === 'new')) && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(req)}
                    aria-label={`حذف الطلب ${req.title}`}
                    className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {!canManage && req.responseNote && (
                <div className="text-[11px] text-[#047857] dark:text-[#34D399]">
                  رد الفريق: {req.responseNote}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
