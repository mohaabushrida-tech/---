/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: DocumentPreviewModal
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Droplets,
  Eye,
  FileImage,
  Printer,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { computeResponsivePreviewScale, resolvePrintSettings } from '../../utils/media/printSystem';
import type { PaperPresetState } from './TemplatePrintToolbar';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  paperState: PaperPresetState;
  pageCount?: number;
  inkSaver?: boolean;
  onToggleInkSaver?: (next: boolean) => void;
  onPrint?: () => void;
  onDownloadPng?: () => void;
  pngButtonLabel?: string;
  children: ReactNode;
}

export function DocumentPreviewModal({
  isOpen,
  onClose,
  title,
  paperState,
  pageCount,
  inkSaver = false,
  onToggleInkSaver,
  onPrint,
  onDownloadPng,
  pngButtonLabel = 'تصدير صورة PNG',
  children,
}: DocumentPreviewModalProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(900);
  const [unscaledHeight, setUnscaledHeight] = useState(800);
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');

  const resolved = resolvePrintSettings(paperState.format, paperState.custom);
  const contentWidthMm = Math.max(40, resolved.widthMm - resolved.marginMm * 2);
  const contentHeightMm = Math.max(60, resolved.heightMm - resolved.marginMm * 2);
  // For CR80 card or DL envelope preview, give comfortable physical CSS pixels
  const physicalWidthPx =
    paperState.format === 'cr80-card'
      ? 520
      : Math.max(360, Math.round(contentWidthMm * 3.779527559));
  const previewPaddingPx =
    paperState.format === 'cr80-card' ? 0 : Math.round(14 + resolved.marginMm * 1.15);
  const previewMinHeightPx = Math.round(
    physicalWidthPx * (contentHeightMm / Math.max(1, contentWidthMm))
  );

  useEffect(() => {
    if (!isOpen) return;
    setZoomMode('fit');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const viewportEl = viewportRef.current;
    const sheetEl = sheetRef.current;
    if (!viewportEl) return;

    const measure = () => {
      const w = viewportEl.clientWidth;
      if (w > 0) setViewportWidth(Math.max(220, w - 24));
      if (sheetEl) {
        const h = sheetEl.scrollHeight || sheetEl.offsetHeight;
        if (h > 0) setUnscaledHeight(h);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewportEl);
    if (sheetEl) ro.observe(sheetEl);
    return () => ro.disconnect();
  }, [isOpen, physicalWidthPx, children]);

  if (!isOpen || typeof document === 'undefined') return null;

  const fitScale = computeResponsivePreviewScale(viewportWidth, physicalWidthPx, 1.05);
  const activeScale = zoomMode === 'fit' ? fitScale : zoomMode;
  const scaledWidth = Math.round(physicalWidthPx * activeScale);
  const scaledHeight = Math.round(unscaledHeight * activeScale);

  const handleStepZoom = (delta: number) => {
    const current = zoomMode === 'fit' ? fitScale : zoomMode;
    const next = Math.min(1.5, Math.max(0.28, Math.round((current + delta) * 100) / 100));
    setZoomMode(next);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col overflow-hidden print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`معاينة ${title}`}
      data-testid="document-preview-modal"
    >
      {/* Top Toolbar */}
      <div className="shrink-0 bg-[#0F172A] border-b border-slate-700/80 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0284C7]/20 border border-[#38BDF8]/40 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">{title}</h3>
            <p className="text-[11px] text-slate-200 tabular-nums truncate">
              {resolved.paperName} ·{' '}
              <span className="font-mono-tabular" dir="ltr">
                {resolved.dimensionsLabel}
              </span>
              {typeof pageCount === 'number' && pageCount > 0
                ? ` · ${
                    pageCount === 1
                      ? 'صفحة واحدة'
                      : pageCount === 2
                        ? 'صفحتان'
                        : `${pageCount} صفحات`
                  }`
                : ''}
            </p>
          </div>
        </div>

        {/* Zoom + Ink Saver + Export Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 overflow-hidden text-[11px]">
            <button
              type="button"
              onClick={() => handleStepZoom(-0.12)}
              className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center px-2 py-1.5 text-slate-200 hover:bg-slate-800"
              aria-label="تصغير المعاينة"
              title="تصغير"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`min-h-[34px] px-2.5 py-1.5 font-semibold transition-colors ${
                zoomMode === 'fit'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
              title="ملاءمة عرض الشاشة بالكامل"
            >
              ملاءمة ({Math.round(activeScale * 100)}%)
            </button>
            <button
              type="button"
              onClick={() => setZoomMode(1)}
              className={`min-h-[34px] px-2.5 py-1.5 font-mono-tabular font-semibold transition-colors ${
                zoomMode === 1
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
              title="الحجم الكامل 100%"
            >
              100%
            </button>
            <button
              type="button"
              onClick={() => handleStepZoom(0.12)}
              className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center px-2 py-1.5 text-slate-200 hover:bg-slate-800"
              aria-label="تكبير المعاينة"
              title="تكبير"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {onToggleInkSaver && (
            <button
              type="button"
              onClick={() => onToggleInkSaver(!inkSaver)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                inkSaver
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
              title="تبديل وضع توفير الحبر الأبيض والأسود"
            >
              <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
              <span>توفير الحبر</span>
            </button>
          )}

          {onDownloadPng && (
            <button
              type="button"
              onClick={onDownloadPng}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#047857] hover:bg-[#059669] text-white text-[11px] font-semibold"
            >
              <FileImage className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{pngButtonLabel}</span>
            </button>
          )}

          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة / تصدير PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold"
            aria-label="إغلاق المعاينة"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">إغلاق</span>
          </button>
        </div>
      </div>

      {/* Scrollable Safe Sheet Stage */}
      <div
        ref={viewportRef}
        className="flex-1 overflow-auto p-3 sm:p-6 flex justify-center items-start"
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
            ref={sheetRef}
            dir="rtl"
            className={inkSaver ? 'itsu-ink-saver-preview' : ''}
            style={{
              width: `${physicalWidthPx}px`,
              position: 'absolute',
              top: 0,
              left: 0,
              transform: `scale(${activeScale})`,
              transformOrigin: 'top left',
              ['--itsu-preview-pad' as string]: `${previewPaddingPx}px`,
              ['--itsu-preview-min-h' as string]: `${previewMinHeightPx}px`,
              ['--itsu-body-scale' as string]: `${resolved.scalePercent}%`,
            }}
          >
            {children}
          </div>
        </div>
      </div>

      {/* Mobile Hint Footer */}
      <div className="shrink-0 bg-slate-900/95 border-t border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-200">
        <span>
          معاينة مطابقة تماماً لأبعاد الورق المطبوعة (
          <span className="font-mono-tabular" dir="ltr">
            {resolved.dimensionsLabel}
          </span>
          ) دون قص أو التواء على شاشات الهاتف.
        </span>
        {zoomMode !== 'fit' && (
          <button
            type="button"
            onClick={() => setZoomMode('fit')}
            className="inline-flex items-center gap-1 min-h-[32px] px-1.5 text-[#38BDF8] font-semibold"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>إعادة ملاءمة الشاشة</span>
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
