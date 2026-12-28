/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: PrintableAttendanceModal
 */
import { Download, Droplets, Printer, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ActivitySession } from '../../types/itsu';
import {
  computeParticipantAttendanceStats,
  isSessionAttended,
} from '../../utils/activities/activityGovernance';
import {
  formatActivityMultiSessionCsv,
  type MultiSessionAttendanceParticipant,
} from '../../utils/activities/attendanceSheet';
import { computePageLayoutBudget, paginateTableRows } from '../../utils/media/documentPagination';
import { PRINT_FORMAT_SPECS, triggerDownloadBlob, triggerIsolatedPrint } from '../../utils/media/printSystem';
import { DocumentPagesStack, FixedDocumentSheet } from './FixedDocumentSheet';
import { DocumentDimensionFrame, type PaperPresetState } from './TemplatePrintToolbar';

interface PrintableAttendanceModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  committeeName?: string;
  dateLabel?: string;
  location?: string;
  directorName?: string;
  sessions: ActivitySession[];
  participants: MultiSessionAttendanceParticipant[];
  onClose: () => void;
}

export function PrintableAttendanceModal({
  open,
  title,
  subtitle,
  committeeName,
  dateLabel,
  location,
  directorName,
  sessions,
  participants,
  onClose,
}: PrintableAttendanceModalProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [inkSaver, setInkSaver] = useState(false);
  if (!open) return null;

  const validSessions = sessions.filter((s) => Boolean(s?.id && s?.title?.trim()));
  const printFormat = validSessions.length >= 4 ? 'a4-landscape' : 'a4-portrait';
  const paperSpec = PRINT_FORMAT_SPECS[printFormat];
  const paperState: PaperPresetState = {
    format: printFormat,
    custom: {
      widthMm: paperSpec.widthMm,
      heightMm: paperSpec.heightMm,
      marginMm: paperSpec.defaultMarginMm,
      scalePercent: 100,
    },
  };
  const budget = computePageLayoutBudget(printFormat, paperState.custom, { compactRows: true });
  const participantPages = paginateTableRows(
    participants,
    budget.firstPageTableRows,
    budget.followingPageTableRows,
    { lastPageReserveRows: 2 }
  );

  const handleDownloadCsv = () => {
    const csv = formatActivityMultiSessionCsv({
      title,
      subtitle,
      committeeName,
      dateLabel,
      sessions: validSessions,
      participants,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const safeName = title.replace(/[^\u0600-\u06FFa-zA-Z0-9-_]+/g, '_').slice(0, 40) || 'attendance';
    triggerDownloadBlob(`attendance_${safeName}.csv`, blob);
  };

  const handlePrint = () => {
    triggerIsolatedPrint(sheetRef.current, printFormat, paperState.custom, { inkSaver });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/55 dark:bg-[#020617]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="printable-attendance-title"
      onClick={onClose}
    >
      <div
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl max-w-4xl w-full max-h-[90dvh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-[#E2E8F0] dark:border-[#203959] shrink-0">
          <div>
            <h3
              id="printable-attendance-title"
              className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              كشف الحضور الرسمي القابل للطباعة والتصدير
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {title} · {participants.length} مشارك
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInkSaver((prev) => !prev)}
              aria-pressed={inkSaver}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                inkSaver
                  ? 'bg-[#047857] text-white border-[#047857]'
                  : 'border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
              <span>توفير الحبر</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7]"
            >
              <Download className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              <span>تصدير CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg itsu-btn-sovereign-gradient text-white text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة الكشف الرسمي</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
              aria-label="إغلاق المعاينة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-6 overflow-y-auto bg-[#F8FAFC] dark:bg-[#091524]">
          <div dir="rtl" className="max-w-3xl mx-auto">
            <DocumentDimensionFrame
              paperState={paperState}
              pageCount={participantPages.length}
              inkSaver={inkSaver}
            >
              <DocumentPagesStack stackRef={sheetRef}>
                {participantPages.map((page) => (
                  <FixedDocumentSheet
                    key={page.pageNumber}
                    paperState={paperState}
                    pageNumber={page.pageNumber}
                    totalPages={page.totalPages}
                    inkSaver={inkSaver}
                    showSealSlot
                    bottomLeftText={`اعتماد مشرف النشاط / رئيس اللجنة: ${directorName || '..............................'}`}
                    bottomRightText={`تاريخ الاستخراج: ${new Date().toISOString().slice(0, 10)}`}
                    header={
                      <div className="flex items-start justify-between gap-4 border-b-2 border-[#0F172A] pb-3.5">
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-[#0369A1]">
                            اتحاد طلبة كلية تقنية المعلومات · جامعة سبها
                          </div>
                          <h4 className="font-display text-lg font-extrabold text-[#0F172A]">
                            كشف حضور رسمي: {title}
                            {!page.isFirstPage ? ' (تابع)' : ''}
                          </h4>
                          {subtitle && <div className="text-xs text-[#475569]">{subtitle}</div>}
                        </div>
                        <div className="text-xs space-y-0.5 text-left font-mono-tabular text-[#334155] shrink-0">
                          {committeeName && <div>اللجنة: {committeeName}</div>}
                          {dateLabel && <div>التاريخ: {dateLabel}</div>}
                          {location && <div>المقر: {location}</div>}
                          {directorName && <div>المدير / المشرف: {directorName}</div>}
                        </div>
                      </div>
                    }
                  >
                    {participants.length === 0 ? (
                      <div className="py-10 text-center text-sm text-[#475569]">
                        لا توجد سجلات مشاركين متاحة للطباعة حالياً.
                      </div>
                    ) : (
                      <div className="overflow-hidden border border-[#CBD5E1] rounded-md">
                        <table className="w-full text-right text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#F1F5F9] text-[#0F172A]">
                              <th className="border border-[#CBD5E1] py-2 px-2.5 font-bold">#</th>
                              <th className="border border-[#CBD5E1] py-2 px-2.5 font-bold">الاسم الكامل</th>
                              <th className="border border-[#CBD5E1] py-2 px-2.5 font-bold">القيد الجامعي</th>
                              <th className="border border-[#CBD5E1] py-2 px-2.5 font-bold">البطاقة / التواصل</th>
                              {validSessions.length > 0 ? (
                                validSessions.map((s) => (
                                  <th key={s.id} className="border border-[#CBD5E1] py-2 px-2 font-bold text-center">
                                    <div>{s.title}</div>
                                    {s.dateLabel && (
                                      <div className="text-[10px] font-normal text-[#475569]">
                                        {s.dateLabel}
                                      </div>
                                    )}
                                  </th>
                                ))
                              ) : (
                                <th className="border border-[#CBD5E1] py-2 px-2.5 font-bold text-center">الحالة</th>
                              )}
                              <th className="border border-[#CBD5E1] py-2 px-2.5 font-bold text-center">
                                الإجمالي والنسبة
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {page.rows.map((p, idx) => {
                              const stats = computeParticipantAttendanceStats(
                                { attended: p.attended, attendanceBySession: p.attendanceBySession },
                                validSessions
                              );
                              return (
                                <tr key={`${p.name}-${p.academicId ?? page.startIndex + idx}`} className="even:bg-[#F8FAFC]">
                                  <td className="border border-[#CBD5E1] py-1.5 px-2.5 font-mono-tabular">
                                    {page.startIndex + idx + 1}
                                  </td>
                                  <td className="border border-[#CBD5E1] py-1.5 px-2.5 font-semibold">
                                    {p.name}
                                  </td>
                                  <td className="border border-[#CBD5E1] py-1.5 px-2.5 font-mono-tabular">
                                    {p.academicId || '—'}
                                  </td>
                                  <td className="border border-[#CBD5E1] py-1.5 px-2.5 font-mono-tabular">
                                    {p.cardCode || p.contact || '—'}
                                  </td>
                                  {validSessions.length > 0 ? (
                                    validSessions.map((s) => {
                                      const present = isSessionAttended(
                                        { attended: p.attended, attendanceBySession: p.attendanceBySession },
                                        s.id
                                      );
                                      return (
                                        <td
                                          key={s.id}
                                          className={`border border-[#CBD5E1] py-1.5 px-2 text-center font-semibold ${
                                            present ? 'text-[#047857]' : 'text-[#94A3B8]'
                                          }`}
                                        >
                                          {present ? 'حاضر' : '—'}
                                        </td>
                                      );
                                    })
                                  ) : (
                                    <td
                                      className={`border border-[#CBD5E1] py-1.5 px-2.5 text-center font-semibold ${
                                        stats.overallAttended ? 'text-[#047857]' : 'text-[#94A3B8]'
                                      }`}
                                    >
                                      {stats.overallAttended ? 'حاضر' : 'غائب'}
                                    </td>
                                  )}
                                  <td className="border border-[#CBD5E1] py-1.5 px-2.5 text-center font-mono-tabular font-bold">
                                    {stats.attendedSessionsCount}/{stats.totalSessionsCount} ({stats.ratePercent}%)
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </FixedDocumentSheet>
                ))}
              </DocumentPagesStack>
            </DocumentDimensionFrame>
          </div>
        </div>
      </div>
    </div>
  );
}
