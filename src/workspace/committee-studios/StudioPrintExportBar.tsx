/**
 * مساحة فريق الاتحاد · أدوات اللجان التخصصية
 * أبرز الصادرات: PrintDocumentSection، StudioPrintExportBar
 */
import { Download, FileSpreadsheet, FileText, Send } from 'lucide-react';
import { downloadCsvFile } from '../../utils/committees/studioCore';
import { useToast } from '../../core/ui/ToastProvider';

export interface PrintDocumentSection {
  heading?: string;
  paragraphs?: string[];
  table?: {
    headers: string[];
    rows: (string | number)[][];
  };
}

interface StudioPrintExportBarProps {
  documentTitle?: string;
  committeeLabel?: string;
  verificationCode?: string;
  sections?: PrintDocumentSection[];
  csvFilename?: string;
  csvHeaders?: string[];
  csvRows?: unknown[][];
  onExportPng?: () => void;
  pngLabel?: string;
  onOpenRequest?: () => void;
  requestLabel?: string;
  onOpenOfficialTemplates?: () => void;
  accentHex?: string;
}

/**
 * Operational export toolbar for committee workspaces.
 * Official A4 letters, minutes, and decrees are issued exclusively from
 * "القوالب الإدارية" using the Union's approved letterhead.
 */
export function StudioPrintExportBar({
  csvFilename,
  csvHeaders,
  csvRows,
  onExportPng,
  pngLabel = 'تصدير PNG',
  onOpenRequest,
  requestLabel = 'طلب من لجنة أخرى',
  onOpenOfficialTemplates,
}: StudioPrintExportBarProps) {
  const toast = useToast();

  const handleCsv = () => {
    if (!csvFilename || !csvHeaders || !csvRows) return;
    downloadCsvFile(csvFilename, csvHeaders, csvRows);
    toast.success('تم تصدير الجدول', 'الملف جاهز للفتح في Excel باللغة العربية.');
  };

  const hasAnyAction = Boolean(
    (csvFilename && csvHeaders && csvRows) ||
      onExportPng ||
      onOpenRequest ||
      onOpenOfficialTemplates
  );

  if (!hasAnyAction) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {csvFilename && csvHeaders && csvRows && (
        <button
          type="button"
          onClick={handleCsv}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1728] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] whitespace-nowrap"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تصدير Excel</span>
        </button>
      )}

      {onExportPng && (
        <button
          type="button"
          onClick={onExportPng}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1728] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{pngLabel}</span>
        </button>
      )}

      {onOpenOfficialTemplates && (
        <button
          type="button"
          onClick={onOpenOfficialTemplates}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF] dark:bg-[#0B2238] text-[#0369A1] dark:text-[#38BDF8] text-xs font-semibold hover:bg-[#E0F2FE] dark:hover:bg-[#133254] whitespace-nowrap"
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>القوالب الإدارية</span>
        </button>
      )}

      {onOpenRequest && (
        <button
          type="button"
          onClick={onOpenRequest}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{requestLabel}</span>
        </button>
      )}
    </div>
  );
}
