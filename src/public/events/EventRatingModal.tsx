/**
 * بوابة الطلبة العامة · الفعاليات المفتوحة
 * أبرز الصادرات: EventRatingModal
 */
import { X } from 'lucide-react';
import type { FormEvent } from 'react';
import type { AcademicEvent } from '../../types/itsu';

interface EventRatingModalProps {
  ratingTarget: AcademicEvent | null;
  ratingValue: number;
  feedbackText: string;
  submitting: boolean;
  onRatingValueChange: (val: number) => void;
  onFeedbackChange: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function EventRatingModal({
  ratingTarget,
  ratingValue,
  feedbackText,
  submitting,
  onRatingValueChange,
  onFeedbackChange,
  onClose,
  onSubmit,
}: EventRatingModalProps) {
  if (!ratingTarget) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45 dark:bg-[#020617]/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rating-modal-title"
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl sm:max-w-md w-full p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-5 shadow-xl"
      >
        <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
          <h3 id="rating-modal-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            تقييم الفعالية ومؤشر الرضا
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
            aria-label="إغلاق نافذة التقييم"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">{ratingTarget.title}</p>

        <div>
          <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-2">
            مستوى الرضا العام (من 1 إلى 5)
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onRatingValueChange(n)}
                className={`w-10 h-10 rounded-lg font-mono-tabular text-sm font-bold border transition-colors ${
                  ratingValue === n
                    ? 'itsu-btn-theme-gradient border-transparent text-white'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#244166] hover:border-[#CBD5E1] dark:hover:border-[#38BDF8]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="rating-feedback" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
            مقترحات أو ملاحظات التطوير (اختياري)
          </label>
          <textarea
            id="rating-feedback"
            rows={3}
            value={feedbackText}
            onChange={(e) => onFeedbackChange(e.target.value)}
            placeholder="اكتب رأيك حول المحتوى والتنظيم..."
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#244166] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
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
            إرسال التقييم
          </button>
        </div>
      </form>
    </div>
  );
}
