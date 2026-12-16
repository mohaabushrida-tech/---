import { Maximize2, Printer, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  OFFICIAL_PAPER_FORMATS,
  PRINT_FORMAT_SPECS,
  resolvePrintSettings,
  type CustomPrintDimensions,
  type PrintFormatId,
} from '../utils/printSystem';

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
}

export function TemplatePrintToolbar({
  value,
  defaultFormat,
  onChange,
  onPrint,
  printButtonLabel,
  compact = false,
  showOrientationQuickSwitch = false,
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
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            title="استعادة المقاس الافتراضي"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>افتراضي</span>
          </button>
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
  children: ReactNode;
}

export function DocumentDimensionFrame({
  paperState,
  pageCount,
  children,
}: DocumentDimensionFrameProps) {
  const resolved = resolvePrintSettings(paperState.format, paperState.custom);
  const isPortrait = resolved.heightMm > resolved.widthMm;
  // Lock proportional preview width so A4 Portrait (210x297) and A4 Landscape (297x210) match true paper geometry
  const maxPreviewWidthPx = isPortrait
    ? Math.min(660, Math.max(380, Math.round((resolved.widthMm / 210) * 600)))
    : Math.min(920, Math.max(460, Math.round((resolved.widthMm / 210) * 600)));
  const contentWidthMm = Math.max(40, resolved.widthMm - resolved.marginMm * 2);
  const contentHeightMm = Math.max(60, resolved.heightMm - resolved.marginMm * 2);
  const physicalPrintableWidthPx = Math.round(contentWidthMm * 3.779527559);
  const previewZoom = Math.min(1.25, Math.max(0.45, maxPreviewWidthPx / Math.max(1, physicalPrintableWidthPx)));
  const previewMinHeightPx = Math.round(
    physicalPrintableWidthPx * (contentHeightMm / Math.max(1, contentWidthMm))
  );
  const previewPaddingPx = Math.round(14 + resolved.marginMm * 1.15);

  return (
    <div className="space-y-2">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-[11px]">
        <div className="flex items-center gap-2">
          <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
          <span className="font-semibold">{resolved.paperName}</span>
          {typeof pageCount === 'number' && pageCount > 0 && (
            <span className="font-mono-tabular text-[#38BDF8]">
              · {pageCount === 1 ? 'صفحة واحدة (قالب ثابت)' : `${pageCount} صفحات بقالب ثابت`}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono-tabular text-[#CBD5E1]">
          <span>{resolved.dimensionsLabel}</span>
          <span>هامش {resolved.marginMm} مم</span>
          <span>مقياس {resolved.scalePercent}%</span>
          <span className="text-[#10B981]">ملء كامل الصفحة 100%</span>
        </div>
      </div>
      <div
        className="mx-auto max-w-full overflow-x-auto transition-all duration-200"
        style={{ maxWidth: `${maxPreviewWidthPx}px` }}
      >
        <div
          className="itsu-preview-scaler transition-all duration-200"
          style={{
            width: `${physicalPrintableWidthPx}px`,
            zoom: previewZoom,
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
  );
}
