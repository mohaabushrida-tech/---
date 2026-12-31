/**
 * الأساس المشترك · الهيكل والتنقل العام
 * الوظيفة: نافذة اختيار أسلوب عرض البوابة (كلاسيكي / زجاجي حي) تظهر مرة واحدة عند أول دخول للموقع.
 * أبرز الصادرات: VisualStylePromptModal
 */
import { Check, Layers, Sparkles, X } from 'lucide-react';
import { useRef } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import type { VisualStyle } from '../../utils/portal/visualStyle';

interface VisualStylePromptModalProps {
  open: boolean;
  selectedStyle: VisualStyle;
  onSelectStyle: (style: VisualStyle) => void;
  onConfirm: () => void;
}

export function VisualStylePromptModal({
  open,
  selectedStyle,
  onSelectStyle,
  onConfirm,
}: VisualStylePromptModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(open, panelRef, onConfirm);

  if (!open) return null;

  const isClassic = selectedStyle === 'classic';
  const isGlass = selectedStyle === 'honor_glass';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#07111F]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="itsu-visual-style-title"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="itsu-sheet-enter itsu-glass-sheet w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0 focus:outline-none"
      >
        <div className="px-5 pt-4 pb-3 border-b border-[#E2E8F0] dark:border-[#203959] flex items-start justify-between gap-3">
          <div className="space-y-1 text-right">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تجربة عرض مخصصة · مرة واحدة فقط</span>
            </div>
            <h2
              id="itsu-visual-style-title"
              className="font-display text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              اختر أسلوب عرض البوابة
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              تقدر تغيّر اختيارك في أي وقت من قائمة <strong>«المزيد»</strong> في الأعلى.
            </p>
          </div>
          <button
            type="button"
            onClick={onConfirm}
            aria-label="إغلاق واعتماد الأسلوب الحالي"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Classic Style Option */}
            <button
              type="button"
              onClick={() => onSelectStyle('classic')}
              aria-pressed={isClassic}
              className={`group text-right rounded-2xl border p-3.5 space-y-3 transition-all ${
                isClassic
                  ? 'border-[#0284C7] dark:border-[#38BDF8] ring-2 ring-[#0284C7]/25 dark:ring-[#38BDF8]/30 bg-[#F0F9FF]/75 dark:bg-[#0D2842]/75'
                  : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] hover:border-[#0284C7]/60'
              }`}
            >
              {/* Mini preview — classic flat-bar gradient aesthetic */}
              <div
                aria-hidden="true"
                className="relative h-24 rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#244166] bg-gradient-to-br from-[#F2F7FB] via-[#E8F3FC] to-[#E7FAF2] dark:from-[#09182D] dark:via-[#07111F] dark:to-[#071A1E] p-2.5 flex flex-col justify-between"
              >
                <div className="h-3.5 rounded-md bg-white/95 dark:bg-[#0E1C2F] border border-[#D4E3EF] dark:border-[#203959] px-1.5 flex items-center justify-between">
                  <span className="w-8 h-1.5 rounded-full bg-[#0284C7]/70" />
                  <span className="w-3 h-1.5 rounded-full bg-[#10B981]/70" />
                </div>
                <div className="h-8 rounded-lg bg-gradient-to-l from-[#047857] via-[#0369A1] to-[#0F172A] flex items-center justify-end px-2">
                  <span className="w-12 h-2 rounded-full bg-white/85" />
                </div>
                <div className="-mx-2.5 -mb-2.5 h-4 bg-white dark:bg-[#0C192C] border-t border-[#CBD5E1] dark:border-[#203959] flex items-center justify-around px-3">
                  <span className="w-4 h-1 rounded-full bg-[#0284C7]" />
                  <span className="w-3 h-1 rounded-full bg-[#94A3B8]/60" />
                  <span className="w-3 h-1 rounded-full bg-[#94A3B8]/60" />
                </div>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    <Layers className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>كلاسيكي</span>
                  </div>
                  <p className="text-[11.5px] text-[#475569] dark:text-[#94A3B8] leading-snug">
                    تدرجات هادئة ووقار رسمي مريح مع شريط سفلي تقليدي.
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    isClassic
                      ? 'bg-[#0284C7] border-[#0284C7] text-white'
                      : 'border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                  aria-hidden="true"
                >
                  {isClassic && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
              </div>
            </button>

            {/* Honor Tinted Glass Option */}
            <button
              type="button"
              onClick={() => onSelectStyle('honor_glass')}
              aria-pressed={isGlass}
              className={`group text-right rounded-2xl border p-3.5 space-y-3 transition-all ${
                isGlass
                  ? 'border-[#0284C7] dark:border-[#38BDF8] ring-2 ring-[#0284C7]/25 dark:ring-[#38BDF8]/30 bg-gradient-to-b from-[#FFFFFF]/95 via-[#E8F5FF]/85 to-[#E5F9F1]/85 dark:from-[#123154]/85 dark:via-[#0D2742]/80 dark:to-[#0A302E]/80 shadow-md'
                  : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] hover:border-[#0284C7]/60'
              }`}
            >
              {/* Mini preview — Honor tinted frosted glass + floating capsule bar */}
              <div
                aria-hidden="true"
                className="relative h-24 rounded-xl overflow-hidden border border-white/80 dark:border-[#38BDF8]/30 bg-gradient-to-br from-[#BFE4FF] via-[#DCEFFF] to-[#BCEFD9] dark:from-[#0C2F56] dark:via-[#081F38] dark:to-[#093632] p-2.5 flex flex-col justify-between"
              >
                <div className="h-3.5 rounded-lg bg-gradient-to-b from-white/95 to-white/60 dark:from-[#BAE6FD]/35 dark:to-[#0E2B4A]/70 border border-white/90 dark:border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] px-1.5 flex items-center justify-between">
                  <span className="w-8 h-1.5 rounded-full bg-[#0284C7]" />
                  <span className="w-3 h-1.5 rounded-full bg-[#10B981]" />
                </div>
                <div className="h-8 rounded-xl bg-gradient-to-b from-[#38BDF8]/90 via-[#0369A1]/95 to-[#047857]/95 border border-white/50 shadow-[inset_0_2px_0_rgba(255,255,255,0.65),0_4px_10px_rgba(2,132,199,0.28)] flex items-center justify-end px-2.5">
                  <span className="w-12 h-2 rounded-full bg-white/90 shadow-xs" />
                </div>
                {/* Floating capsule bottom dock preview */}
                <div className="mx-3 h-4 rounded-full bg-gradient-to-b from-white/92 to-[#D6F0FF]/78 dark:from-[#BAE6FD]/30 dark:to-[#0B2D44]/85 border border-white/95 dark:border-[#7DD3FC]/35 shadow-[0_3px_8px_rgba(2,132,199,0.22)] flex items-center justify-around px-2">
                  <span className="w-5 h-2 rounded-full bg-gradient-to-b from-white to-[#7DD3FC]/80 border border-[#0284C7]/25" />
                  <span className="w-2.5 h-1 rounded-full bg-[#475569]/45 dark:bg-white/40" />
                  <span className="w-2.5 h-1 rounded-full bg-[#475569]/45 dark:bg-white/40" />
                </div>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    <Sparkles className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                    <span>زجاجي حي</span>
                  </div>
                  <p className="text-[11.5px] text-[#475569] dark:text-[#94A3B8] leading-snug">
                    زجاج مدموج بالألوان مع إضاءة نازلة وشريط عائم ولمس مرن.
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    isGlass
                      ? 'bg-[#047857] border-[#047857] text-white'
                      : 'border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                  aria-hidden="true"
                >
                  {isGlass && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={onConfirm}
            className="w-full min-h-[46px] rounded-xl itsu-btn-theme text-sm font-bold flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>
              {isGlass ? 'اعتماد الزجاج الحي والمتابعة' : 'اعتماد العرض الكلاسيكي والمتابعة'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
