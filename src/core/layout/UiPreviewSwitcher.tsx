/**
 * الأساس المشترك · شريط معاينة أنماط العرض المؤقت (محلي فقط)
 * أبرز الصادرات: UiPreviewSwitcher
 */
import { Eye, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { useUiPreview } from '../../hooks/useUiPreview';
import { UI_PREVIEW_OPTIONS } from '../../utils/portal/uiPreview';

/**
 * Compact, collapsible local-only preview switcher so the user can compare
 * display styles side by side without affecting saved settings or other users.
 */
export function UiPreviewSwitcher() {
  const { previewStyle, setPreviewStyle } = useUiPreview();
  const [open, setOpen] = useState(false);

  const activeOption =
    UI_PREVIEW_OPTIONS.find((opt) => opt.id === previewStyle) ?? UI_PREVIEW_OPTIONS[0];

  return (
    <div
      className="fixed bottom-[70px] lg:bottom-5 left-3.5 lg:left-5 z-50 flex flex-col items-end gap-2 print:hidden"
      dir="rtl"
    >
      {open && (
        <div
          role="dialog"
          aria-label="تجربة أنماط عرض الواجهة"
          className="w-[min(310px,calc(100vw-28px))] rounded-2xl border border-[#CBD5E1] dark:border-[#254266] bg-white/95 dark:bg-[#0E1C2F]/95 backdrop-blur-md shadow-[0_14px_38px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_40px_rgba(2,6,23,0.58)] p-3.5 space-y-3 text-right"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-display text-xs font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                معاينة أنماط العرض (مؤقت)
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 leading-snug">
                تظهر في متصفحك فقط للتجربة والمقارنة ولا تغيّر الموقع للطلبة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق لوحة المعاينة"
              className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="اختيار أسلوب العرض">
            {UI_PREVIEW_OPTIONS.map((option) => {
              const isActive = option.id === previewStyle;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setPreviewStyle(option.id)}
                  className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-right transition-colors ${
                    isActive
                      ? 'border-[#0284C7] bg-[#E0F2FE] dark:bg-[#0D2E4C] text-[#0369A1] dark:text-[#7DD3FC]'
                      : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E] text-[#334155] dark:text-[#CBD5E1] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="text-xs font-bold leading-none">{option.label}</div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#475569] dark:text-[#94A3B8] leading-snug">
              {activeOption.hint}
            </span>
            {previewStyle !== 'current' && (
              <button
                type="button"
                onClick={() => setPreviewStyle('current')}
                className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:bg-[#E0F2FE]/60 dark:hover:bg-[#0D2E4C]"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>الحالي</span>
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="فتح أو إغلاق أداة تجربة أنماط الواجهة"
        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold shadow-[0_6px_18px_rgba(15,23,42,0.14)] backdrop-blur-md transition-colors ${
          previewStyle !== 'current'
            ? 'border-[#0284C7] bg-[#0F172A] text-white'
            : 'border-[#CBD5E1] dark:border-[#274467] bg-white/95 dark:bg-[#0E1C2F]/95 text-[#0F172A] dark:text-[#F1F5F9]'
        }`}
      >
        <Eye className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
        <span>
          {previewStyle === 'current' ? 'تجربة الواجهة' : `معاينة: ${activeOption.label}`}
        </span>
      </button>
    </div>
  );
}
