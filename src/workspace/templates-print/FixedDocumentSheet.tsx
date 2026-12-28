/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: DocumentPagesStack، FixedDocumentSheet
 */
import type { ReactNode, RefObject } from 'react';
import { resolvePrintSettings } from '../../utils/media/printSystem';
import type { PaperPresetState } from './TemplatePrintToolbar';

interface DocumentPagesStackProps {
  stackRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  children: ReactNode;
}

export function DocumentPagesStack({
  stackRef,
  className = '',
  children,
}: DocumentPagesStackProps) {
  return (
    <div
      ref={stackRef}
      data-testid="print-pages-stack"
      className={`itsu-print-pages-stack flex flex-col gap-5 ${className}`.trim()}
    >
      {children}
    </div>
  );
}

interface FixedDocumentSheetProps {
  paperState?: PaperPresetState;
  pageNumber: number;
  totalPages: number;
  header: ReactNode;
  footer?: ReactNode;
  bottomLeftText?: ReactNode;
  bottomRightText?: ReactNode;
  variant?: 'standard' | 'framed';
  watermarkText?: string;
  showSealSlot?: boolean;
  inkSaver?: boolean;
  children: ReactNode;
}

export function FixedDocumentSheet({
  paperState,
  pageNumber,
  totalPages,
  header,
  footer,
  bottomLeftText,
  bottomRightText,
  variant = 'standard',
  watermarkText,
  showSealSlot = false,
  inkSaver = false,
  children,
}: FixedDocumentSheetProps) {
  const resolved = paperState
    ? resolvePrintSettings(paperState.format, paperState.custom)
    : resolvePrintSettings('a4-portrait');
  const contentWidthMm = Math.max(40, resolved.widthMm - resolved.marginMm * 2);
  const contentHeightMm = Math.max(60, resolved.heightMm - resolved.marginMm * 2);
  const isLastPage = pageNumber >= totalPages;

  return (
    <>
      {totalPages > 1 && (
        <div
          className="print:hidden flex items-center justify-between gap-2 px-2.5 py-1 rounded-md bg-[#E2E8F0]/80 dark:bg-[#102238] text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]"
          data-testid={`page-indicator-${pageNumber}`}
        >
          <span>
            ورقة {pageNumber} من {totalPages}
          </span>
          <span className="text-[10px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
            {resolved.paperName} · قالب ثابت كامل
          </span>
        </div>
      )}

      <div
        data-testid={`fixed-doc-page-${pageNumber}`}
        data-page-number={pageNumber}
        data-total-pages={totalPages}
        data-is-last-page={isLastPage ? 'true' : 'false'}
        className={`itsu-fixed-page itsu-keep-light itsu-keep-print-frame relative overflow-hidden bg-white ${
          variant === 'framed'
            ? 'border-2 border-[#0F172A]'
            : 'border border-[#CBD5E1]'
        } ${inkSaver ? 'itsu-ink-saver-preview' : ''} rounded-xl flex flex-col justify-between gap-3`}
        style={{
          aspectRatio: `${contentWidthMm} / ${contentHeightMm}`,
          padding: 'var(--itsu-preview-pad, 30px)',
        }}
      >
        {watermarkText?.trim() && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            <span className="-rotate-24 text-5xl font-black tracking-widest text-[#0F172A]/[0.055] whitespace-nowrap">
              {watermarkText.trim()}
            </span>
          </div>
        )}

        <div className="shrink-0 relative z-10">{header}</div>

        <div
          data-overflow-check="1"
          data-page-num={pageNumber}
          className="itsu-fixed-page-body flex-1 min-h-0 overflow-hidden flex flex-col gap-3 relative z-10"
          style={{ fontSize: `${resolved.scalePercent}%` }}
        >
          {children}
        </div>

        <div className="shrink-0 space-y-2.5 pt-2 relative z-10">
          {footer && (
            <div className="flex items-end justify-between gap-4">
              <div className="flex-1 min-w-0">{footer}</div>
              {showSealSlot && isLastPage && (
                <div className="shrink-0 w-24 h-24 rounded-full border-2 border-dashed border-[#0284C7]/60 flex flex-col items-center justify-center text-center p-1.5 text-[9.5px] font-bold text-[#0369A1]/80">
                  <span>ختم</span>
                  <span>واعتماد الاتحاد</span>
                </div>
              )}
            </div>
          )}
          {!footer && showSealSlot && isLastPage && (
            <div className="flex justify-end">
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#0284C7]/60 flex flex-col items-center justify-center text-center p-1.5 text-[9.5px] font-bold text-[#0369A1]/80">
                <span>ختم</span>
                <span>واعتماد الاتحاد</span>
              </div>
            </div>
          )}
          <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-[10.5px] text-[#64748B]">
            <div className="truncate">{bottomLeftText}</div>
            <div className="flex items-center gap-2 font-mono-tabular shrink-0">
              {bottomRightText && <span>{bottomRightText}</span>}
              {bottomRightText && <span aria-hidden="true">·</span>}
              <span className="font-semibold text-[#0F172A]">
                صفحة {pageNumber} من {totalPages}
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
