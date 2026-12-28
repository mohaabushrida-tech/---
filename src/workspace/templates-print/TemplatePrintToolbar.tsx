/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: PaperPresetState، TemplatePrintToolbar، DocumentDimensionFrame
 */
import {
  AlertTriangle,
  Droplets,
  Eye,
  Maximize2,
  Printer,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
} from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  OFFICIAL_PAPER_FORMATS,
  PRINT_FORMAT_SPECS,
  computeResponsivePreviewScale,
  resolvePrintSettings,
  type CustomPrintDimensions,
  type PrintFormatId,
} from '../../utils/media/printSystem';

export interface PaperPresetState {
  format: PrintFormatId;
  custom: CustomPrintDimensions;
}

interface TemplatePrintToolbarProps {
  value: PaperPresetState;
  defaultFormat: PrintFormatId;
  onChange: (next: PaperPresetState) => void;
  onPrint?: () => void;
  printButtonLabel?: string;
  compact?: boolean;
  showOrientationQuickSwitch?: boolean;
  inkSaver?: boolean;
  onToggleInkSaver?: (next: boolean) => void;
  onOpenFullPreview?: () => void;
  onOpenCalibration?: () => void;
}

export function TemplatePrintToolbar({
  value,
  defaultFormat,
  onChange,
  onPrint,
  printButtonLabel,
  compact = false,
  showOrientationQuickSwitch = false,
  inkSaver = false,
  onToggleInkSaver,
  onOpenFullPreview,
  onOpenCalibration,
}: TemplatePrintToolbarProps) {
  const resolved = resolvePrintSettings(value.format, value.custom);
  const spec = PRINT_FORMAT_SPECS[value.format];

  const handleFormatChange = (nextFormat: PrintFormatId) => {
    const nextSpec = PRINT_FORMAT_SPECS[nextFormat];
    onChange({
      format: nextFormat,
      custom: {
        widthMm: nextFormat === 'custom-mm' ? resolved.widthMm : nextSpec.widthMm,
        heightMm: nextFormat === 'custom-mm' ? resolved.heightMm : nextSpec.heightMm,
        marginMm: nextSpec.defaultMarginMm,
        scalePercent: value.custom.scalePercent ?? 100,
      },
    });
  };

  const handleReset = () => {
    const defSpec = PRINT_FORMAT_SPECS[defaultFormat];
    onChange({
      format: defaultFormat,
      custom: {
        widthMm: defSpec.widthMm,
        heightMm: defSpec.heightMm,
        marginMm: defSpec.defaultMarginMm,
        scalePercent: 100,
      },
    });
  };

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#CBD5E1] dark:border-[#203959] rounded-xl p-3.5 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          <div>
            <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9] block">
              إعدادات مقاس الورق وأبعاد القالب ({resolved.shortName})
            </span>
            <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
              الورقة المختارة: <strong className="text-[#0369A1] dark:text-[#38BDF8]">{resolved.paperName}</strong> ·{' '}
              <span className="font-mono-tabular">{resolved.dimensionsLabel}</span> · هامش{' '}
              <span className="font-mono-tabular">{resolved.marginMm} مم</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {showOrientationQuickSwitch && (
            <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] overflow-hidden">
              <button
                type="button"
                onClick={() => handleFormatChange('a4-landscape')}
                className={`px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  resolved.orientation === 'landscape'
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                أفقي
              </button>
              <button
                type="button"
                onClick={() => handleFormatChange('a4-portrait')}
                className={`px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  resolved.orientation === 'portrait'
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                عمودي
              </button>
            </div>
          )}

          {onToggleInkSaver && (
            <button
              type="button"
              onClick={() => onToggleInkSaver(!inkSaver)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                inkSaver
                  ? 'bg-[#047857] border-[#047857] text-white'
                  : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[#475569] dark:text-[#CBD5E1]'
              }`}
              title="طباعة موفرة للحبر بالأبيض والأسود الواضح"
            >
              <Droplets className="w-3 h-3" aria-hidden="true" />
              <span>توفير الحبر</span>
            </button>
          )}

          {onOpenCalibration && (
            <button
              type="button"
              onClick={onOpenCalibration}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              title="فحص دقة الطابعة بالمسطرة (100 مم)"
            >
              <Ruler className="w-3 h-3" aria-hidden="true" />
              <span>معايرة</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            title="استعادة المقاس الافتراضي"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>افتراضي</span>
          </button>

          {onOpenFullPreview && (
            <button
              type="button"
              onClick={onOpenFullPreview}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#047857] hover:bg-[#059669] text-white text-[11px] font-semibold"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>معاينة كاملة</span>
            </button>
          )}

          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-[11px] font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{printButtonLabel ?? `طباعة ${resolved.shortName}`}</span>
            </button>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-2 ${compact ? 'sm:grid-cols-4' : 'sm:grid-cols-5'} gap-2`}>
        <div className="col-span-2">
          <label
            htmlFor={`paper-select-${defaultFormat}`}
            className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
          >
            اسم الورق والمقاس المعياري
          </label>
          <select
            id={`paper-select-${defaultFormat}`}
            value={value.format}
            onChange={(e) => handleFormatChange(e.target.value as PrintFormatId)}
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {OFFICIAL_PAPER_FORMATS.map((fmt) => {
              const s = PRINT_FORMAT_SPECS[fmt];
              return (
                <option key={fmt} value={fmt}>
                  {s.label} ({s.dimensionsLabel})
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
            العرض (مم)
          </label>
          <input
            type="number"
            min={50}
            max={1200}
            step={1}
            value={Math.round(resolved.widthMm)}
            aria-label="عرض الورقة بالمليمتر"
            onChange={(e) =>
              onChange({
                format: 'custom-mm',
                custom: {
                  ...value.custom,
                  widthMm: Number(e.target.value) || spec.widthMm,
                  heightMm: resolved.heightMm,
                  marginMm: resolved.marginMm,
                  scalePercent: resolved.scalePercent,
                },
              })
            }
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs font-mono-tabular text-center"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
            الارتفاع (مم)
          </label>
          <input
            type="number"
            min={50}
            max={1200}
            step={1}
            value={Math.round(resolved.heightMm)}
            aria-label="ارتفاع الورقة بالمليمتر"
            onChange={(e) =>
              onChange({
                format: 'custom-mm',
                custom: {
                  ...value.custom,
                  widthMm: resolved.widthMm,
                  heightMm: Number(e.target.value) || spec.heightMm,
                  marginMm: resolved.marginMm,
                  scalePercent: resolved.scalePercent,
                },
              })
            }
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs font-mono-tabular text-center"
          />
        </div>

        <div className={compact ? 'col-span-2 sm:col-span-4 grid grid-cols-2 gap-2' : 'col-span-2 sm:col-span-1 grid grid-cols-2 sm:grid-cols-1 gap-2'}>
          <div>
            <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
              الهامش ({resolved.marginMm} مم) · المقياس ({resolved.scalePercent}%)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={0}
                max={45}
                value={resolved.marginMm}
                aria-label="هامش الصفحة بالمليمتر"
                onChange={(e) =>
                  onChange({
                    ...value,
                    custom: {
                      ...value.custom,
                      marginMm: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1.5 text-xs font-mono-tabular text-center"
                title="الهامش بالمليمتر"
              />
              <input
                type="number"
                min={60}
                max={130}
                step={5}
                value={resolved.scalePercent}
                aria-label="نسبة مقياس المحتوى"
                onChange={(e) =>
                  onChange({
                    ...value,
                    custom: {
                      ...value.custom,
                      scalePercent: Number(e.target.value) || 100,
                    },
                  })
                }
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1.5 text-xs font-mono-tabular text-center"
                title="نسبة التكبير/التصغير (%)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DocumentDimensionFrameProps {
  paperState: PaperPresetState;
  pageCount?: number;
  inkSaver?: boolean;
  onOpenFullPreview?: () => void;
  onAutoReduceScale?: () => void;
  children: ReactNode;
}

export function DocumentDimensionFrame({
  paperState,
  pageCount,
  inkSaver = false,
  onOpenFullPreview,
  onAutoReduceScale,
  children,
}: DocumentDimensionFrameProps) {
  const outerContainerRef = useRef<HTMLDivElement | null>(null);
  const innerSheetRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(660);
  const [unscaledHeight, setUnscaledHeight] = useState(900);
  const [overflowPages, setOverflowPages] = useState<number[]>([]);

  const resolved = resolvePrintSettings(paperState.format, paperState.custom);
  const isPortrait = resolved.heightMm > resolved.widthMm;
  const targetMaxDesktopPx = isPortrait
    ? Math.min(680, Math.max(380, Math.round((resolved.widthMm / 210) * 600)))
    : Math.min(920, Math.max(460, Math.round((resolved.widthMm / 210) * 600)));

  const contentWidthMm = Math.max(40, resolved.widthMm - resolved.marginMm * 2);
  const contentHeightMm = Math.max(60, resolved.heightMm - resolved.marginMm * 2);
  const physicalPrintableWidthPx = Math.round(contentWidthMm * 3.779527559);
  const previewMinHeightPx = Math.round(
    physicalPrintableWidthPx * (contentHeightMm / Math.max(1, contentWidthMm))
  );
  const previewPaddingPx = Math.round(14 + resolved.marginMm * 1.15);

  const effectiveAvailWidth = Math.min(containerWidth, targetMaxDesktopPx);
  const previewScale = computeResponsivePreviewScale(
    effectiveAvailWidth,
    physicalPrintableWidthPx,
    1.15
  );

  useLayoutEffect(() => {
    const outerEl = outerContainerRef.current;
    const innerEl = innerSheetRef.current;
    if (!outerEl || !innerEl) return;

    const updateMetrics = () => {
      const w = outerEl.clientWidth;
      if (w > 0) setContainerWidth(w);
      const h = innerEl.scrollHeight || innerEl.offsetHeight;
      if (h > 0) setUnscaledHeight(h);

      // Real DOM overflow check across fixed page bodies
      const bodies = innerEl.querySelectorAll<HTMLElement>('[data-overflow-check="1"]');
      const nextOverflow: number[] = [];
      bodies.forEach((bodyEl, idx) => {
        if (bodyEl.scrollHeight > bodyEl.clientHeight + 6) {
          const pNum = Number(bodyEl.dataset.pageNum) || idx + 1;
          nextOverflow.push(pNum);
        }
      });
      setOverflowPages((prev) => {
        if (prev.length === nextOverflow.length && prev.every((v, i) => v === nextOverflow[i])) {
          return prev;
        }
        return nextOverflow;
      });
    };

    updateMetrics();
    const ro = new ResizeObserver(updateMetrics);
    ro.observe(outerEl);
    ro.observe(innerEl);
    return () => ro.disconnect();
  }, [physicalPrintableWidthPx, resolved.scalePercent, children]);

  const scaledWidth = Math.round(physicalPrintableWidthPx * previewScale);
  const scaledHeight = Math.round(unscaledHeight * previewScale);

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span className="font-semibold truncate">{resolved.paperName}</span>
          {typeof pageCount === 'number' && pageCount > 0 && (
            <span className="tabular-nums font-bold text-[#38BDF8] shrink-0">
              · {pageCount === 1 ? 'صفحة واحدة' : pageCount === 2 ? 'صفحتان' : `${pageCount} صفحات ثابتة`}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 tabular-nums text-[#CBD5E1]">
          <span className="font-mono-tabular" dir="ltr">{resolved.dimensionsLabel}</span>
          <span className="hidden sm:inline">هامش {resolved.marginMm} مم</span>
          <span>مقياس {resolved.scalePercent}%</span>
          <span className="text-[#10B981] font-semibold">عرض {Math.round(previewScale * 100)}%</span>
          {onOpenFullPreview && (
            <button
              type="button"
              onClick={onOpenFullPreview}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0284C7] hover:bg-[#0369A1] text-white font-sans font-bold text-[10.5px]"
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>تكبير المعاينة</span>
            </button>
          )}
        </div>
      </div>

      {overflowPages.length > 0 && (
        <div
          role="alert"
          className="print:hidden flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>
              تنبيه: المحتوى في الصفحة ({overflowPages.join('، ')}) أطول قليلاً من الحدود الثابتة وقد ينقص سطر في الطباعة.
            </span>
          </div>
          {onAutoReduceScale && (
            <button
              type="button"
              onClick={onAutoReduceScale}
              className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shrink-0"
            >
              ملاءمة تلقائية (-5% مقياس)
            </button>
          )}
        </div>
      )}

      {/* Responsive transform scaler: never breaks CSS media queries or overflows phones */}
      <div
        ref={outerContainerRef}
        className="w-full flex justify-center overflow-hidden"
        data-testid="document-preview-viewport"
      >
        <div
          className="relative shrink-0"
          dir="ltr"
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
          }}
        >
          <div
            ref={innerSheetRef}
            dir="rtl"
            className={`itsu-preview-scaler ${inkSaver ? 'itsu-ink-saver-preview' : ''}`}
            style={{
              width: `${physicalPrintableWidthPx}px`,
              position: 'absolute',
              top: 0,
              left: 0,
              transform: `scale(${previewScale})`,
              transformOrigin: 'top left',
              ['--itsu-preview-pad' as string]: `${previewPaddingPx}px`,
              ['--itsu-preview-min-h' as string]: `${previewMinHeightPx}px`,
              ['--itsu-page-aspect' as string]: `${resolved.widthMm} / ${resolved.heightMm}`,
              ['--itsu-body-scale' as string]: `${resolved.scalePercent}%`,
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

