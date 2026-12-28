/**
 * بوابة الطلبة العامة · الفعاليات المفتوحة
 * أبرز الصادرات: ActivityTeamCandidate، EventEditorModal
 */
import { CalendarPlus, Trash2, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  AcademicEvent,
  ActivitySession,
  Committee,
  EventCategory,
  TaskForce,
} from '../../types/itsu';

export interface ActivityTeamCandidate {
  uid: string;
  label: string;
}

interface EventEditorModalProps {
  open: boolean;
  editingEvent: AcademicEvent | null;
  committees: Committee[];
  taskForces: TaskForce[];
  teamCandidates: ActivityTeamCandidate[];
  scopedCommitteeId: string | null;
  formError: string | null;
  submitting: boolean;
  newTitle: string;
  newCategory: EventCategory;
  newCommitteeId: string;
  newDateLabel: string;
  newLocation: string;
  newCapacity: string;
  newStatus: AcademicEvent['status'];
  newTermLabel: string;
  newDesc: string;
  newSessions: ActivitySession[];
  newDirectorUid: string;
  newOrganizerUids: string[];
  newTaskForceId: string;
  onChangeTitle: (val: string) => void;
  onChangeCategory: (val: EventCategory) => void;
  onChangeCommitteeId: (val: string) => void;
  onChangeDateLabel: (val: string) => void;
  onChangeLocation: (val: string) => void;
  onChangeCapacity: (val: string) => void;
  onChangeStatus: (val: AcademicEvent['status']) => void;
  onChangeTermLabel: (val: string) => void;
  onChangeDesc: (val: string) => void;
  onChangeSessions: (val: ActivitySession[]) => void;
  onChangeDirectorUid: (val: string) => void;
  onChangeOrganizerUids: (val: string[]) => void;
  onChangeTaskForceId: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function EventEditorModal({
  open,
  editingEvent,
  committees,
  taskForces,
  teamCandidates,
  scopedCommitteeId,
  formError,
  submitting,
  newTitle,
  newCategory,
  newCommitteeId,
  newDateLabel,
  newLocation,
  newCapacity,
  newStatus,
  newTermLabel,
  newDesc,
  newSessions,
  newDirectorUid,
  newOrganizerUids,
  newTaskForceId,
  onChangeTitle,
  onChangeCategory,
  onChangeCommitteeId,
  onChangeDateLabel,
  onChangeLocation,
  onChangeCapacity,
  onChangeStatus,
  onChangeTermLabel,
  onChangeDesc,
  onChangeSessions,
  onChangeDirectorUid,
  onChangeOrganizerUids,
  onChangeTaskForceId,
  onClose,
  onSubmit,
}: EventEditorModalProps) {
  const [draftSessionTitle, setDraftSessionTitle] = useState('');
  const [draftSessionDate, setDraftSessionDate] = useState('');

  if (!open) return null;

  const handleAddSession = () => {
    const cleanTitle = draftSessionTitle.trim();
    if (cleanTitle.length < 2) return;
    onChangeSessions([
      ...newSessions,
      {
        id: `sess_${Date.now()}_${newSessions.length + 1}`,
        title: cleanTitle,
        ...(draftSessionDate.trim() ? { dateLabel: draftSessionDate.trim() } : {}),
        createdAt: new Date().toISOString(),
      },
    ]);
    setDraftSessionTitle('');
    setDraftSessionDate('');
  };

  const toggleOrganizer = (uid: string) => {
    if (newOrganizerUids.includes(uid)) {
      onChangeOrganizerUids(newOrganizerUids.filter((id) => id !== uid));
    } else {
      onChangeOrganizerUids([...newOrganizerUids, uid]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45 dark:bg-[#020617]/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-event-title"
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl sm:max-w-2xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl"
      >
        <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
          <h3 id="create-event-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {editingEvent ? 'تعديل بيانات الفعالية' : 'نشر نشاط أو فعالية أكاديمية'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {formError && (
          <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A1219] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="evt-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              عنوان الفعالية
            </label>
            <input
              id="evt-title"
              type="text"
              value={newTitle}
              onChange={(e) => onChangeTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="مثال: ورشة أساسيات الذكاء الاصطناعي"
            />
          </div>

          <div>
            <label htmlFor="evt-cat" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              التصنيف
            </label>
            <select
              id="evt-cat"
              value={newCategory}
              onChange={(e) => onChangeCategory(e.target.value as EventCategory)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3 py-2 text-sm bg-white dark:bg-[#102238] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              <option value="ورشة تقنية">ورشة تقنية</option>
              <option value="ندوة أكاديمية">ندوة أكاديمية</option>
              <option value="مسابقة برمجية">مسابقة برمجية</option>
              <option value="إعلان رسمي">إعلان رسمي</option>
            </select>
          </div>

          <div>
            <label htmlFor="evt-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              اللجنة المنظمة
            </label>
            <select
              id="evt-comm"
              value={scopedCommitteeId ?? newCommitteeId}
              disabled={Boolean(scopedCommitteeId)}
              onChange={(e) => onChangeCommitteeId(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3 py-2 text-sm bg-white dark:bg-[#102238] disabled:bg-[#F8FAFC] dark:disabled:bg-[#0B1726] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="evt-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              الموعد والتاريخ
            </label>
            <input
              id="evt-date"
              type="text"
              value={newDateLabel}
              onChange={(e) => onChangeDateLabel(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="15 ديسمبر 2026 · 10:00 ص"
            />
          </div>

          <div>
            <label htmlFor="evt-loc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              المكان
            </label>
            <input
              id="evt-loc"
              type="text"
              value={newLocation}
              onChange={(e) => onChangeLocation(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="مدرج الكلية"
            />
          </div>

          <div>
            <label htmlFor="evt-cap" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              السعة الاستيعابية
            </label>
            <input
              id="evt-cap"
              type="number"
              min={1}
              max={5000}
              value={newCapacity}
              onChange={(e) => onChangeCapacity(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3.5 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          {editingEvent && (
            <div>
              <label htmlFor="evt-status" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                حالة الفعالية
              </label>
              <select
                id="evt-status"
                value={newStatus}
                onChange={(e) => onChangeStatus(e.target.value as AcademicEvent['status'])}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3 py-2 text-sm bg-white dark:bg-[#102238]"
              >
                <option value="upcoming">قادمة</option>
                <option value="ongoing">جارية الآن</option>
                <option value="completed">مكتملة</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="evt-term" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              الفصل / الدورة الأكاديمية
            </label>
            <input
              id="evt-term"
              type="text"
              value={newTermLabel}
              onChange={(e) => onChangeTermLabel(e.target.value)}
              placeholder="خريف 2026 / 2027"
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="evt-desc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
              تفاصيل النشاط
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              value={newDesc}
              onChange={(e) => onChangeDesc(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="وصف أهداف الفعالية والفئة المستهدفة..."
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <Users className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>فريق إدارة الفعالية واللجنة المؤقتة (اختياري)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="evt-director" className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                مدير / مشرف الفعالية
              </label>
              <select
                id="evt-director"
                value={newDirectorUid}
                onChange={(e) => onChangeDirectorUid(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3 py-2 text-xs bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="">بدون مدير مخصص (إشراف اللجنة فقط)</option>
                {teamCandidates.map((cand) => (
                  <option key={cand.uid} value={cand.uid}>
                    {cand.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="evt-tf" className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                ربط بلجنة مؤقتة / فريق عمل
              </label>
              <select
                id="evt-tf"
                value={newTaskForceId}
                onChange={(e) => onChangeTaskForceId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3 py-2 text-xs bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="">بدون ربط بفريق مؤقت</option>
                {taskForces.map((tf) => (
                  <option key={tf.id} value={tf.id}>
                    {tf.title} ({tf.committeeName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {teamCandidates.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                المنظمون المشاركون في التحضير والإدارة ({newOrganizerUids.length})
              </div>
              <div className="max-h-28 overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-[#F8FAFC] dark:bg-[#102238]">
                {teamCandidates.map((cand) => (
                  <label
                    key={cand.uid}
                    className="flex items-center gap-2 text-xs text-[#0F172A] dark:text-[#E2E8F0] cursor-pointer px-1.5 py-1 rounded hover:bg-white dark:hover:bg-[#0E1C2F]"
                  >
                    <input
                      type="checkbox"
                      checked={newOrganizerUids.includes(cand.uid)}
                      onChange={() => toggleOrganizer(cand.uid)}
                      className="rounded border-[#CBD5E1]"
                    />
                    <span className="truncate">{cand.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <CalendarPlus className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <span>جلسات / أيام الفعالية (اختياري للتحضير المتعدد — {newSessions.length})</span>
          </div>

          {newSessions.length > 0 && (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg">
              {newSessions.map((sess, idx) => (
                <div key={sess.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {idx + 1}. {sess.title}
                    </span>
                    {sess.dateLabel && (
                      <span className="text-[#475569] dark:text-[#94A3B8] mr-2">
                        ({sess.dateLabel})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeSessions(newSessions.filter((s) => s.id !== sess.id))}
                    className="text-[#B91C1C] dark:text-[#FCA5A5] hover:opacity-80"
                    aria-label={`حذف جلسة ${sess.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={draftSessionTitle}
              onChange={(e) => setDraftSessionTitle(e.target.value)}
              placeholder="عنوان الجلسة (مثال: اليوم الأول)"
              className="sm:col-span-5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={draftSessionDate}
              onChange={(e) => setDraftSessionDate(e.target.value)}
              placeholder="التوقيت (اختياري)"
              className="sm:col-span-4 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={handleAddSession}
              className="sm:col-span-3 rounded-lg bg-[#0F172A] dark:bg-[#1E3A5F] text-white px-3 py-2 text-xs font-semibold hover:bg-[#1E293B]"
            >
              + إضافة جلسة
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#244166] text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg itsu-btn-growth-gradient text-xs font-semibold"
          >
            {editingEvent ? 'حفظ التعديلات' : 'حفظ ونشر'}
          </button>
        </div>
      </form>
    </div>
  );
}
