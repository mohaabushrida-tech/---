import { Download, FileSpreadsheet, Printer, Send } from 'lucide-react';
import QRCode from 'qrcode';
import { useState } from 'react';
import { downloadCsvFile } from '../../utils/studioCore';
import { useToast } from '../ToastProvider';

export interface PrintDocumentSection {
  heading?: string;
  paragraphs?: string[];
  table?: {
    headers: string[];
    rows: (string | number)[][];
  };
}

interface StudioPrintExportBarProps {
  documentTitle: string;
  committeeLabel: string;
  verificationCode?: string;
  sections: PrintDocumentSection[];
  csvFilename?: string;
  csvHeaders?: string[];
  csvRows?: unknown[][];
  onExportPng?: () => void;
  pngLabel?: string;
  onOpenRequest?: () => void;
  requestLabel?: string;
  accentHex?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function StudioPrintExportBar({
  documentTitle,
  committeeLabel,
  verificationCode,
  sections,
  csvFilename,
  csvHeaders,
  csvRows,
  onExportPng,
  pngLabel = 'تصدير PNG',
  onOpenRequest,
  requestLabel = 'طلب من لجنة أخرى',
  accentHex = '#0F172A',
}: StudioPrintExportBarProps) {
  const toast = useToast();
  const [printing, setPrinting] = useState(false);

  const handlePrintA4 = async () => {
    setPrinting(true);
    try {
      const code =
        verificationCode?.trim() ||
        `ITSU-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const qrDataUrl = await QRCode.toDataURL(`ITSU-VERIFY:${code}:${documentTitle}`, {
        width: 140,
        margin: 1,
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });
      const dateStr = new Date().toLocaleDateString('ar-LY', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      const bodyHtml = sections
        .map((sec) => {
          const h = sec.heading
            ? `<h2 style="font-size:14px;color:${escapeHtml(accentHex)};margin:18px 0 8px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">${escapeHtml(sec.heading)}</h2>`
            : '';
          const p = (sec.paragraphs ?? [])
            .map((line) => `<p style="font-size:12px;line-height:1.8;margin:4px 0;color:#1e293b;white-space:pre-line;">${escapeHtml(line)}</p>`)
            .join('');
          const t = sec.table
            ? `<table style="width:100%;border-collapse:collapse;margin:10px 0;font-size:11px;">
                <thead>
                  <tr>
                    ${sec.table.headers
                      .map(
                        (hd) =>
                          `<th style="border:1px solid #cbd5e1;background:#f1f5f9;padding:6px 8px;text-align:right;color:#0f172a;">${escapeHtml(hd)}</th>`
                      )
                      .join('')}
                  </tr>
                </thead>
                <tbody>
                  ${sec.table.rows
                    .map(
                      (row) =>
                        `<tr>${row
                          .map(
                            (cell) =>
                              `<td style="border:1px solid #cbd5e1;padding:6px 8px;color:#334155;">${escapeHtml(String(cell ?? ''))}</td>`
                          )
                          .join('')}</tr>`
                    )
                    .join('')}
                </tbody>
              </table>`
            : '';
          return `${h}${p}${t}`;
        })
        .join('');

      const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(documentTitle)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: 'Cairo', 'Tajawal', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; direction: rtl; }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid ${escapeHtml(accentHex)};padding-bottom:12px;margin-bottom:16px;">
    <div>
      <div style="font-size:11px;color:#475569;font-weight:bold;">اتحاد طلبة كلية تقنية المعلومات · ITSU</div>
      <h1 style="font-size:18px;margin:4px 0 2px;color:#0f172a;">${escapeHtml(documentTitle)}</h1>
      <div style="font-size:11px;color:#334155;">${escapeHtml(committeeLabel)} · ${escapeHtml(dateStr)}</div>
    </div>
    <div style="text-align:center;">
      <img src="${qrDataUrl}" alt="QR" style="width:68px;height:68px;border:1px solid #cbd5e1;padding:2px;background:#fff;" />
      <div style="font-size:9px;color:#475569;font-family:monospace;margin-top:2px;">${escapeHtml(code)}</div>
    </div>
  </div>
  ${bodyHtml}
  <div style="margin-top:28px;padding-top:10px;border-top:1px solid #cbd5e1;display:flex;justify-content:space-between;font-size:10px;color:#64748b;">
    <span>وثيقة صادرة إلكترونياً عبر بوابة ITSU</span>
    <span>رمز التحقق: ${escapeHtml(code)}</span>
  </div>
</body>
</html>`;

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow?.document;
      if (!doc) {
        document.body.removeChild(iframe);
        toast.error('تعذر تجهيز الطباعة', 'يرجى المحاولة من متصفح حديث.');
        return;
      }
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } finally {
          setTimeout(() => {
            if (document.body.contains(iframe)) document.body.removeChild(iframe);
          }, 1500);
        }
      }, 250);
    } catch {
      toast.error('تعذر إنشاء المستند', 'حاول مرة أخرى.');
    } finally {
      setPrinting(false);
    }
  };

  const handleCsv = () => {
    if (!csvFilename || !csvHeaders || !csvRows) return;
    downloadCsvFile(csvFilename, csvHeaders, csvRows);
    toast.success('تم تصدير الجدول', 'الملف جاهز للفتح في Excel باللغة العربية.');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void handlePrintA4()}
        disabled={printing}
        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1728] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] whitespace-nowrap disabled:opacity-50"
      >
        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{printing ? 'جارٍ التجهيز...' : 'طباعة A4 / PDF'}</span>
      </button>

      {csvFilename && csvHeaders && csvRows && (
        <button
          type="button"
          onClick={handleCsv}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1728] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] whitespace-nowrap"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تصدير CSV</span>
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
