import type { ReactNode, RefObject } from 'react';
import { resolvePrintSettings } from '../utils/printSystem';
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
          className="print:hidden flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-[#E2E8F0]/70 dark:bg-[#102238] text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]"
          data-testid={`page-indicator-${pageNumber}`}
        >
          <span>
            ورقة {pageNumber} من {totalPages}
          </span>
          <span className="font-mono-tabular text-[10px] text-[#0369A1] dark:text-[#38BDF8]">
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
        } rounded-xl flex flex-col justify-between gap-3`}
        style={{
          aspectRatio: `${contentWidthMm} / ${contentHeightMm}`,
          padding: 'var(--itsu-preview-pad, 30px)',
        }}
      >
        <div className="shrink-0">{header}</div>

        <div
          className="itsu-fixed-page-body flex-1 min-h-0 overflow-hidden flex flex-col gap-3"
          style={{ fontSize: `${resolved.scalePercent}%` }}
        >
          {children}
        </div>

        <div className="shrink-0 space-y-2.5 pt-2">
          {footer}
          <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#64748B]">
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
