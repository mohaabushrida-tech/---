import { X } from 'lucide-react';
import type { FormEvent } from 'react';
import type { AcademicEvent, Committee, EventCategory } from '../../types/itsu';

interface EventEditorModalProps {
  open: boolean;
  editingEvent: AcademicEvent | null;
  committees: Committee[];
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
  onChangeTitle: (val: string) => void;
  onChangeCategory: (val: EventCategory) => void;
  onChangeCommitteeId: (val: string) => void;
  onChangeDateLabel: (val: string) => void;
  onChangeLocation: (val: string) => void;
  onChangeCapacity: (val: string) => void;
  onChangeStatus: (val: AcademicEvent['status']) => void;
  onChangeTermLabel: (val: string) => void;
  onChangeDesc: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function EventEditorModal({
  open,
  editingEvent,
  committees,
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
  onChangeTitle,
  onChangeCategory,
  onChangeCommitteeId,
  onChangeDateLabel,
  onChangeLocation,
  onChangeCapacity,
  onChangeStatus,
  onChangeTermLabel,
  onChangeDesc,
  onClose,
  onSubmit,
}: EventEditorModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-event-title"
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl sm:max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl"
      >
        <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
          <h3 id="create-event-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
            {editingEvent ? 'تعديل بيانات الفعالية' : 'نشر نشاط أو فعالية أكاديمية'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {formError && (
          <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="evt-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              عنوان الفعالية
            </label>
            <input
              id="evt-title"
              type="text"
              value={newTitle}
              onChange={(e) => onChangeTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="مثال: ورشة أساسيات الذكاء الاصطناعي"
            />
          </div>

          <div>
            <label htmlFor="evt-cat" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              التصنيف
            </label>
            <select
              id="evt-cat"
              value={newCategory}
              onChange={(e) => onChangeCategory(e.target.value as EventCategory)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              <option value="ورشة تقنية">ورشة تقنية</option>
              <option value="ندوة أكاديمية">ندوة أكاديمية</option>
              <option value="مسابقة برمجية">مسابقة برمجية</option>
              <option value="إعلان رسمي">إعلان رسمي</option>
            </select>
          </div>

          <div>
            <label htmlFor="evt-comm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              اللجنة المنظمة
            </label>
            <select
              id="evt-comm"
              value={scopedCommitteeId ?? newCommitteeId}
              disabled={Boolean(scopedCommitteeId)}
              onChange={(e) => onChangeCommitteeId(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white disabled:bg-[#F8FAFC] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="evt-date" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              الموعد والتاريخ
            </label>
            <input
              id="evt-date"
              type="text"
              value={newDateLabel}
              onChange={(e) => onChangeDateLabel(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="15 ديسمبر 2026 · 10:00 ص"
            />
          </div>

          <div>
            <label htmlFor="evt-loc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              المكان
            </label>
            <input
              id="evt-loc"
              type="text"
              value={newLocation}
              onChange={(e) => onChangeLocation(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="مدرج الكلية"
            />
          </div>

          <div>
            <label htmlFor="evt-cap" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              السعة الاستيعابية
            </label>
            <input
              id="evt-cap"
              type="number"
              min={1}
              max={5000}
              value={newCapacity}
              onChange={(e) => onChangeCapacity(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          {editingEvent && (
            <div>
              <label htmlFor="evt-status" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                حالة الفعالية
              </label>
              <select
                id="evt-status"
                value={newStatus}
                onChange={(e) => onChangeStatus(e.target.value as AcademicEvent['status'])}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
              >
                <option value="upcoming">قادمة</option>
                <option value="ongoing">جارية الآن</option>
                <option value="completed">مكتملة</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="evt-term" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              الفصل / الدورة الأكاديمية
            </label>
            <input
              id="evt-term"
              type="text"
              value={newTermLabel}
              onChange={(e) => onChangeTermLabel(e.target.value)}
              placeholder="خريف 2026 / 2027"
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="evt-desc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              تفاصيل النشاط
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              value={newDesc}
              onChange={(e) => onChangeDesc(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              placeholder="وصف أهداف الفعالية والفئة المستهدفة..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
          >
            {editingEvent ? 'حفظ التعديلات' : 'حفظ ونشر'}
          </button>
        </div>
      </form>
    </div>
  );
}
