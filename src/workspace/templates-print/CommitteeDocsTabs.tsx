/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: CommitteeDocsTabs
 */
import { Archive, CalendarCheck2, Download, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Suspense, type FormEvent, type RefObject } from 'react';
import type { AcademicEvent, Committee } from '../../types/itsu';
import type { AttendanceSheetRow } from '../../utils/activities/attendanceSheet';
import {
  computePageLayoutBudget,
  estimateTextPaginationStats,
  paginateTableRows,
  paginateTextBody,
} from '../../utils/media/documentPagination';
import { lazyWithRetry } from '../../utils/core/lazyWithRetry';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { DocumentPagesStack, FixedDocumentSheet } from './FixedDocumentSheet';
import { ItsuLogo, QrCodeSvg } from '../../core/ui/ItsuBrand';
import type { QrScanOutcome } from '../../core/ui/QrAttendanceScanner';
import {
  DocumentDimensionFrame,
  TemplatePrintToolbar,
  type PaperPresetState,
} from './TemplatePrintToolbar';
import type { OfficialTab, TemplateBrandMeta } from './templateTypes';

const QrAttendanceScanner = lazyWithRetry(() =>
  import('../../core/ui/QrAttendanceScanner').then((m) => ({ default: m.QrAttendanceScanner }))
);

interface CommitteeDocsTabsProps {
  activeTab: OfficialTab;
  canCommitteeDocs: boolean;
  canOfficialDocs: boolean;
  submitting: boolean;
  docQrPayload: string;
  brand: TemplateBrandMeta;
  committees: Committee[];
  events?: AcademicEvent[];
  inkSaver: boolean;
  onToggleInkSaver: (next: boolean) => void;
  watermarkText: string;
  showSealSlot: boolean;
  mobileViewMode: 'edit' | 'preview';
  fullPreviewOpen: boolean;
  setFullPreviewOpen: (open: boolean) => void;
  onOpenCalibration: () => void;
  onPrintTemplate: (label: string, element: HTMLElement | null, paper: PaperPresetState) => Promise<void>;
  // Invitation
  invitationRef: RefObject<HTMLDivElement | null>;
  invPaper: PaperPresetState;
  setInvPaper: (v: PaperPresetState) => void;
  invBadge: string;
  setInvBadge: (v: string) => void;
  invOrganizers: string;
  setInvOrganizers: (v: string) => void;
  invTarget: string;
  setInvTarget: (v: string) => void;
  invTitle: string;
  setInvTitle: (v: string) => void;
  invDateLine: string;
  setInvDateLine: (v: string) => void;
  invVenue: string;
  setInvVenue: (v: string) => void;
  invDetails: string;
  setInvDetails: (v: string) => void;
  // Attendance
  attendanceRef: RefObject<HTMLDivElement | null>;
  attPaper: PaperPresetState;
  setAttPaper: (v: PaperPresetState) => void;
  attRef: string;
  setAttRef: (v: string) => void;
  attDate: string;
  setAttDate: (v: string) => void;
  attTitle: string;
  setAttTitle: (v: string) => void;
  attSupervisor: string;
  setAttSupervisor: (v: string) => void;
  attRows: AttendanceSheetRow[];
  attIsSample: boolean;
  onScanAttendanceQr: (rawPayload: string) => Promise<QrScanOutcome>;
  onAddAttendanceRow: () => void;
  onUpdateAttendanceRow: (
    id: string,
    patch: Partial<Pick<AttendanceSheetRow, 'name' | 'academicId' | 'unit' | 'status'>>
  ) => void;
  onRemoveAttendanceRow: (id: string) => void;
  onResetAttendanceRows: () => void;
  onDownloadAttendanceCsv: () => void;
  onSaveAttendanceToArchive: () => Promise<void>;
  // Quick Doc
  quickDocRef: RefObject<HTMLDivElement | null>;
  qdPaper: PaperPresetState;
  setQdPaper: (v: PaperPresetState) => void;
  qdRef: string;
  onChangeQdRef: (val: string) => void;
  qdTitle: string;
  setQdTitle: (v: string) => void;
  qdCommittee: string;
  setQdCommittee: (v: string) => void;
  qdDate: string;
  setQdDate: (v: string) => void;
  qdAttendance: string;
  setQdAttendance: (v: string) => void;
  qdRating: string;
  setQdRating: (v: string) => void;
  qdPlanNotes: string;
  setQdPlanNotes: (v: string) => void;
  onQuickDocSubmit: (e: FormEvent) => Promise<void>;
}

export function CommitteeDocsTabs({
  activeTab,
  canCommitteeDocs,
  canOfficialDocs,
  submitting,
  docQrPayload,
  brand,
  committees,
  events = [],
  inkSaver,
  onToggleInkSaver,
  watermarkText,
  showSealSlot,
  mobileViewMode,
  fullPreviewOpen,
  setFullPreviewOpen,
  onOpenCalibration,
  onPrintTemplate,
  invitationRef,
  invPaper,
  setInvPaper,
  invBadge,
  setInvBadge,
  invOrganizers,
  setInvOrganizers,
  invTarget,
  setInvTarget,
  invTitle,
  setInvTitle,
  invDateLine,
  setInvDateLine,
  invVenue,
  setInvVenue,
  invDetails,
  setInvDetails,
  attendanceRef,
  attPaper,
  setAttPaper,
  attRef,
  setAttRef,
  attDate,
  setAttDate,
  attTitle,
  setAttTitle,
  attSupervisor,
  setAttSupervisor,
  attRows,
  attIsSample,
  onScanAttendanceQr,
  onAddAttendanceRow,
  onUpdateAttendanceRow,
  onRemoveAttendanceRow,
  onResetAttendanceRows,
  onDownloadAttendanceCsv,
  onSaveAttendanceToArchive,
  quickDocRef,
  qdPaper,
  setQdPaper,
  qdRef,
  onChangeQdRef,
  qdTitle,
  setQdTitle,
  qdCommittee,
  setQdCommittee,
  qdDate,
  setQdDate,
  qdAttendance,
  setQdAttendance,
  qdRating,
  setQdRating,
  qdPlanNotes,
  setQdPlanNotes,
  onQuickDocSubmit,
}: CommitteeDocsTabsProps) {
  if (!canCommitteeDocs) {
    return null;
  }

  const reducePaperScale = (paper: PaperPresetState, setPaper: (v: PaperPresetState) => void) => {
    setPaper({
      ...paper,
      custom: {
        ...paper.custom,
        scalePercent: Math.max(70, (paper.custom.scalePercent ?? 100) - 5),
      },
    });
  };

  // Paginated Event Invitation
  const invBudget = computePageLayoutBudget(invPaper.format, invPaper.custom, {
    hasFirstPageIntroCard: true,
  });
  const invFirstLines = Math.max(4, invBudget.firstPageTextLines - 4);
  const invStats = estimateTextPaginationStats(
    invDetails,
    invBudget.maxCharsPerLine,
    invFirstLines,
    invBudget.followingPageTextLines
  );
  const invPages = paginateTextBody(
    invDetails,
    invBudget.maxCharsPerLine,
    invFirstLines,
    invBudget.followingPageTextLines
  );

  // Paginated Attendance Roster (repeated table header & footer per sheet + reserved space for sign-off)
  const attBudget = computePageLayoutBudget(attPaper.format, attPaper.custom, {
    hasFirstPageIntroCard: false,
    compactRows: true,
  });
  const attPages = paginateTableRows(
    attRows,
    attBudget.firstPageTableRows,
    attBudget.followingPageTableRows,
    { lastPageReserveRows: 2 }
  );

  // Paginated 3-Minute Quick Event Doc
  const qdBudget = computePageLayoutBudget(qdPaper.format, qdPaper.custom, {
    hasFirstPageIntroCard: true,
  });
  const qdNotesSource =
    qdPlanNotes.trim() ||
    'أبرز محاور التنفيذ، المخرجات العلمية، ونتائج التقييم تُعرض هنا جاهزة للاعتماد والطباعة.';
  const qdFirstLines = Math.max(5, qdBudget.firstPageTextLines - 4);
  const qdStats = estimateTextPaginationStats(
    qdNotesSource,
    qdBudget.maxCharsPerLine,
    qdFirstLines,
    qdBudget.followingPageTextLines
  );
  const qdPages = paginateTextBody(
    qdNotesSource,
    qdBudget.maxCharsPerLine,
    qdFirstLines,
    qdBudget.followingPageTextLines
  );

  const handleApplyEventToInvitation = (eventId: string) => {
    const ev = events.find((item) => item.id === eventId);
    if (!ev) return;
    setInvTitle(ev.title);
    setInvDateLine(ev.dateLabel);
    setInvVenue(ev.location || invVenue);
    setInvOrganizers(ev.committeeName || invOrganizers);
    if (ev.description?.trim()) {
      setInvDetails(ev.description.trim());
    }
  };

  const handleApplyEventToAttendance = (eventId: string) => {
    const ev = events.find((item) => item.id === eventId);
    if (!ev) return;
    setAttTitle(ev.title);
    setAttDate(ev.dateLabel);
    if (ev.committeeName) {
      setAttSupervisor(`منسق ${ev.committeeName}`);
    }
  };

  const handleApplyEventToQuickDoc = (eventId: string) => {
    const ev = events.find((item) => item.id === eventId);
    if (!ev) return;
    setQdTitle(ev.title);
    setQdDate(ev.dateLabel);
    if (ev.committeeName) setQdCommittee(ev.committeeName);
    if (ev.description?.trim()) setQdPlanNotes(ev.description.trim());
  };

  const renderInvitationSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {invPages.map((page) => (
        <FixedDocumentSheet
          key={page.pageNumber}
          paperState={invPaper}
          pageNumber={page.pageNumber}
          totalPages={page.totalPages}
          variant="framed"
          watermarkText={watermarkText}
          showSealSlot={showSealSlot}
          inkSaver={inkSaver}
          bottomLeftText={`${brand.resolvedUnionName} · ${invOrganizers}`}
          bottomRightText={brand.resolvedUniversity}
          header={
            <div className="flex items-center justify-between border-b-2 border-[#0284C7] pb-3.5">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brand.resolvedUnionName}
                institutionSubtitle={brand.resolvedInstitution}
                brandCode={brand.resolvedUnionCode}
                committeeSubtitle={invOrganizers}
              />
              <span className="px-3 py-1 rounded bg-[#047857] text-white text-[11px] font-bold shrink-0">
                {invBadge}
              </span>
            </div>
          }
          footer={
            page.isLastPage ? (
              <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#E2E8F0]">
                <div className="text-xs text-[#475569] space-y-0.5">
                  <div className="font-bold text-[#0F172A]">{brand.resolvedUnionName}</div>
                  <div>{brand.resolvedUniversity} · {invOrganizers}</div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-[10px] text-[#64748B] text-left">
                    <div className="font-semibold text-[#0F172A]">تأكيد الحضور</div>
                    <div>امسح الرمز ضوئياً</div>
                  </div>
                  <QrCodeSvg value={docQrPayload} size={44} />
                </div>
              </div>
            ) : undefined
          }
        >
          <div className="space-y-3">
            {page.isFirstPage ? (
              <>
                <div className="space-y-1.5 pt-1">
                  <div className="text-xs font-semibold text-[#0369A1]">{invTarget}</div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A] leading-snug">
                    {invTitle}
                  </h3>
                </div>
                <p className="whitespace-pre-line text-sm text-[#334155] leading-relaxed">
                  {page.content}
                </p>
                <div className="grid grid-cols-2 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 text-xs">
                  <div>
                    <div className="font-bold text-[#0F172A] mb-0.5">التاريخ والتوقيت</div>
                    <div className="text-[#475569]">{invDateLine}</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#0F172A] mb-0.5">القاعة والموقع</div>
                    <div className="text-[#475569]">{invVenue}</div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0369A1]">
                  تابع تفاصيل الدعوة: {invTitle}
                </div>
                <p className="whitespace-pre-line text-sm text-[#334155] leading-relaxed">
                  {page.content}
                </p>
              </>
            )}
          </div>
        </FixedDocumentSheet>
      ))}
    </DocumentPagesStack>
  );

  const renderAttendanceSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {attPages.map((page) => (
        <FixedDocumentSheet
          key={page.pageNumber}
          paperState={attPaper}
          pageNumber={page.pageNumber}
          totalPages={page.totalPages}
          watermarkText={watermarkText}
          showSealSlot={showSealSlot}
          inkSaver={inkSaver}
          bottomLeftText={`${brand.resolvedUnionName} · كشف الحضور الرسمي`}
          bottomRightText={attRef}
          header={
            <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-3.5">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brand.resolvedUnionName}
                institutionSubtitle={brand.resolvedInstitution}
                brandCode={brand.resolvedUnionCode}
                committeeSubtitle="كشف الحضور الرسمي"
              />
              <div className="flex items-center gap-3 text-left text-xs text-[#475569] shrink-0">
                <div>
                  <div className="font-mono-tabular font-bold text-[#0F172A]">{attRef}</div>
                  <div>{attDate}</div>
                </div>
                <QrCodeSvg value={docQrPayload} size={42} />
              </div>
            </div>
          }
          footer={
            page.isLastPage ? (
              <div className="grid grid-cols-2 items-end gap-4 pt-3 border-t border-[#E2E8F0] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">اعتماد {attSupervisor}</div>
                  <div className="h-7 border-b border-dashed border-[#CBD5E1] w-44" />
                </div>
                <div className="h-10" aria-hidden="true" />
              </div>
            ) : undefined
          }
        >
          <div className="space-y-3">
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold text-[#0F172A]">
                {attTitle}
                {!page.isFirstPage ? ' (تابع)' : ''}
              </h3>
              <div className="flex items-center gap-2.5 text-[11px]">
                <span className="font-mono-tabular text-[#475569]">
                  الإجمالي: <strong className="text-[#0F172A]">{attRows.length}</strong>
                </span>
                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                <span className="text-[#0369A1] font-semibold">الإشراف: {attSupervisor}</span>
              </div>
            </div>

            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <table className="w-full text-right text-xs border-collapse">
                <thead className="bg-[#0F172A] text-white">
                  <tr>
                    <th className="py-2 px-2 font-semibold w-8">#</th>
                    <th className="py-2 px-2.5 font-semibold">الاسم الكامل</th>
                    <th className="py-2 px-2.5 font-semibold">الرقم الجامعي</th>
                    <th className="py-2 px-2.5 font-semibold">الصفة / اللجنة</th>
                    <th className="py-2 px-2.5 font-semibold">الحالة</th>
                    <th className="py-2 px-2.5 font-semibold w-24">التوقيع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {page.rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 px-4 text-center text-xs text-[#64748B]">
                        لا توجد أسماء مسجلة بعد — مرّر بطاقات QR أمام الكاميرا لتعبئة الجدول تلقائياً.
                      </td>
                    </tr>
                  ) : (
                    page.rows.map((row, idx) => (
                      <tr key={row.id}>
                        <td className="py-2 px-2 font-mono-tabular text-[#475569]">
                          {page.startIndex + idx + 1}
                        </td>
                        <td className="py-2 px-2.5 font-semibold text-[#0F172A]">{row.name}</td>
                        <td className="py-2 px-2.5 font-mono-tabular text-[#475569]">{row.academicId}</td>
                        <td className="py-2 px-2.5 text-[#475569]">{row.unit}</td>
                        <td className="py-2 px-2.5 font-semibold text-[#047857]">
                          {row.status}
                          {row.scannedAt ? (
                            <span className="block text-[10px] font-mono-tabular font-normal text-[#64748B]">
                              {row.scannedAt}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2 px-2.5 border-r border-[#E2E8F0]" />
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </FixedDocumentSheet>
      ))}
    </DocumentPagesStack>
  );

  const renderQuickDocSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {qdPages.map((page) => (
        <FixedDocumentSheet
          key={page.pageNumber}
          paperState={qdPaper}
          pageNumber={page.pageNumber}
          totalPages={page.totalPages}
          watermarkText={watermarkText}
          showSealSlot={showSealSlot}
          inkSaver={inkSaver}
          bottomLeftText={`${brand.resolvedUnionName} · ${qdCommittee}`}
          bottomRightText={qdRef}
          header={
            <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-3.5">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brand.resolvedUnionName}
                institutionSubtitle={brand.resolvedInstitution}
                brandCode={brand.resolvedUnionCode}
                committeeSubtitle="تقرير توثيق فعالية"
              />
              <div className="flex items-center gap-3 text-left shrink-0">
                <div className="text-xs text-[#475569] space-y-0.5">
                  <div className="font-mono-tabular font-bold text-[#0F172A]">{qdRef}</div>
                  <div>{qdDate}</div>
                </div>
                <QrCodeSvg value={docQrPayload || `ITSU-EVT:${qdRef}:${qdDate}`} size={44} />
              </div>
            </div>
          }
          footer={
            page.isLastPage ? (
              <div className="grid grid-cols-2 items-end gap-4 pt-4 border-t border-[#E2E8F0] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">توقيع منسق / رئيس اللجنة</div>
                  <div className="text-[#475569]">{qdCommittee}</div>
                  <div className="h-8 border-b border-dashed border-[#CBD5E1] w-48" />
                </div>
                <div className="h-12" aria-hidden="true" />
              </div>
            ) : undefined
          }
        >
          <div className="space-y-3">
            {page.isFirstPage ? (
              <>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CommitteeMarker committeeName={qdCommittee} compact />
                    <span className="text-xs font-semibold text-[#047857]">{qdDate}</span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                    {qdTitle.trim() || 'عنوان الفعالية / الورشة التدريبية'}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-[#E2E8F0] bg-white">
                    <div className="text-[#475569] mb-1">عدد الحضور الرقمي الموثق</div>
                    <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A]">
                      {qdAttendance || '0'} طالب وطالبة
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#E2E8F0] bg-white">
                    <div className="text-[#475569] mb-1">متوسط رضا وتقييم المشاركين</div>
                    <div className="font-mono-tabular text-lg font-extrabold text-[#047857]">
                      {qdRating || '—'} / 5
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0369A1]">
                تابع ملخص توثيق فعالية: {qdTitle.trim() || 'الفعالية'}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#0369A1]">
                ملخص التنفيذ والمخرجات {!page.isFirstPage ? '(تابع)' : ''}
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 text-[13.5px] text-[#1E293B] whitespace-pre-line leading-loose">
                {page.content}
              </div>
            </div>
          </div>
        </FixedDocumentSheet>
      ))}
    </DocumentPagesStack>
  );

  const editPaneClass = mobileViewMode === 'preview' ? 'hidden lg:block' : 'block';
  const previewPaneClass = mobileViewMode === 'edit' ? 'hidden lg:block' : 'block';

  return (
    <>
      {/* TAB 3C: Event Invitation / Official Circular */}
      {activeTab === 'invitation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={`lg:col-span-5 ${editPaneClass} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              بطاقة دعوة وتعميم فعالية رسمية
            </h2>

            {events.length > 0 && (
              <div className="rounded-lg border border-[#BAE6FD] dark:border-[#0284C7]/40 bg-[#F0F9FF] dark:bg-[#0C4A6E]/25 p-3 space-y-1.5">
                <label htmlFor="inv-prefill-event" className="flex items-center gap-1.5 text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                  <CalendarCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تعبئة سريعة من فعالية مسجلة</span>
                </label>
                <select
                  id="inv-prefill-event"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handleApplyEventToInvitation(e.target.value);
                  }}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs"
                >
                  <option value="">اختر فعالية لتعبئة الحقول تلقائياً...</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({ev.dateLabel})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="inv-badge" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  التصنيف العلوي
                </label>
                <input
                  id="inv-badge"
                  type="text"
                  value={invBadge}
                  onChange={(e) => setInvBadge(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label htmlFor="inv-org" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  الجهة المنظمة
                </label>
                <input
                  id="inv-org"
                  type="text"
                  value={invOrganizers}
                  onChange={(e) => setInvOrganizers(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="inv-target" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                الفئة المدعوة
              </label>
              <input
                id="inv-target"
                type="text"
                value={invTarget}
                onChange={(e) => setInvTarget(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="inv-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                عنوان الفعالية / الملتقى
              </label>
              <input
                id="inv-title"
                type="text"
                value={invTitle}
                onChange={(e) => setInvTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="inv-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                الموعد والتوقيت
              </label>
              <input
                id="inv-date"
                type="text"
                value={invDateLine}
                onChange={(e) => setInvDateLine(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="inv-venue" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                المكان والقاعة
              </label>
              <input
                id="inv-venue"
                type="text"
                value={invVenue}
                onChange={(e) => setInvVenue(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="inv-details" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  محاور الفعالية ومحتوى الدعوة
                </label>
                <span className="font-mono-tabular text-[10.5px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                  ~{invStats.lineCount} سطر · {invStats.pageCount === 1 ? 'صفحة واحدة' : `${invStats.pageCount} صفحات`}
                </span>
              </div>
              <textarea
                id="inv-details"
                rows={4}
                value={invDetails}
                onChange={(e) => setInvDetails(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <TemplatePrintToolbar
              value={invPaper}
              defaultFormat="a5-portrait"
              compact
              inkSaver={inkSaver}
              onToggleInkSaver={onToggleInkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onOpenCalibration={onOpenCalibration}
              onChange={setInvPaper}
              onPrint={() =>
                void onPrintTemplate(
                  `بطاقة الدعوة (${invTitle})`,
                  invitationRef.current,
                  invPaper
                )
              }
            />
          </div>

          <div className={`lg:col-span-7 ${previewPaneClass}`}>
            <DocumentDimensionFrame
              paperState={invPaper}
              pageCount={invPages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onAutoReduceScale={() => reducePaperScale(invPaper, setInvPaper)}
            >
              {renderInvitationSheets(invitationRef)}
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 3D: Signable Official Attendance & Participation Sheet */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={`lg:col-span-5 ${editPaneClass} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              إعداد كشف الحضور وتوثيق المشاركين بالكاميرا
            </h2>

            {events.length > 0 && (
              <div className="rounded-lg border border-[#BAE6FD] dark:border-[#0284C7]/40 bg-[#F0F9FF] dark:bg-[#0C4A6E]/25 p-3 space-y-1.5">
                <label htmlFor="att-prefill-event" className="flex items-center gap-1.5 text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                  <CalendarCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تعبئة سريعة من فعالية مسجلة</span>
                </label>
                <select
                  id="att-prefill-event"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handleApplyEventToAttendance(e.target.value);
                  }}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs"
                >
                  <option value="">اختر فعالية لربط الكشف بها...</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({ev.dateLabel})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Suspense
              fallback={
                <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] text-xs text-center text-[#64748B]">
                  جارٍ تجهيز ماسح QR...
                </div>
              }
            >
              <QrAttendanceScanner
                title="ملء كشف الحضور بالكاميرا (تشغيل متواصل)"
                subtitle="شغّل الكاميرا ومرّر البطاقات تباعاً؛ كل رمز QR يُقرأ يرجع تلقائياً لبيانات البطاقة ويزيد صفاً جديداً في الكشف دون إطفاء الكاميرا."
                placeholder="ITSU-2026-... أو ITSU-INI:... أو رقم القيد"
                submitLabel="إضافة للكشف"
                cameraHint="الكاميرا تبقى شغّالة بشكل متواصل — مرّر البطاقة التالية مباشرة لإضافتها تلقائياً."
                continuousMode
                onScanCode={onScanAttendanceQr}
              />
            </Suspense>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="att-ref" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  الرقم الإشاري
                </label>
                <input
                  id="att-ref"
                  type="text"
                  value={attRef}
                  onChange={(e) => setAttRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="att-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  التاريخ
                </label>
                <input
                  id="att-date"
                  type="text"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="att-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                عنوان النشاط أو الجلسة
              </label>
              <input
                id="att-title"
                type="text"
                value={attTitle}
                onChange={(e) => setAttTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="att-sup" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                مشرف الكشف / مقرر اللجنة
              </label>
              <input
                id="att-sup"
                type="text"
                value={attSupervisor}
                onChange={(e) => setAttSupervisor(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] font-mono-tabular">
                  {attIsSample
                    ? `معاينة مبدئية (${attRows.length} أمثلة)`
                    : `قائمة الحضور المسجلة (${attRows.length})`}
                </span>
                <div className="flex items-center gap-3">
                  {attRows.length > 0 && (
                    <button
                      type="button"
                      onClick={onResetAttendanceRows}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] hover:underline whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{attIsSample ? 'تفريغ الأمثلة' : 'تصفير الكشف'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onAddAttendanceRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إضافة يدوية</span>
                  </button>
                </div>
              </div>

              {attRows.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-center text-xs text-[#475569] dark:text-[#CBD5E1]">
                  الكشف فارغ حالياً — شغّل الكاميرا بالأعلى ومرّر بطاقات الطلبة لإضافة كل بطاقة في صف جديد تلقائياً.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {attRows.map((row, index) => (
                    <div
                      key={row.id}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] grid grid-cols-12 gap-1.5 items-center text-xs"
                    >
                      <span className="col-span-1 text-center font-mono-tabular text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                        {index + 1}
                      </span>
                      <input
                        type="text"
                        value={row.name}
                        aria-label="اسم المشارك"
                        onChange={(e) => onUpdateAttendanceRow(row.id, { name: e.target.value })}
                        className="col-span-4 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1"
                      />
                      <input
                        type="text"
                        value={row.academicId}
                        aria-label="الرقم الأكاديمي"
                        onChange={(e) => onUpdateAttendanceRow(row.id, { academicId: e.target.value })}
                        className="col-span-3 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1 font-mono-tabular text-center"
                      />
                      <input
                        type="text"
                        value={row.unit}
                        aria-label="الصفة أو المرحلة"
                        onChange={(e) => onUpdateAttendanceRow(row.id, { unit: e.target.value })}
                        className="col-span-3 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveAttendanceRow(row.id)}
                        aria-label={`حذف ${row.name}`}
                        className="col-span-1 flex justify-center text-[#B91C1C] dark:text-[#F87171] hover:text-[#991B1B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                disabled={attRows.length === 0}
                onClick={onDownloadAttendanceCsv}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:border-[#0284C7] hover:text-[#0369A1] dark:hover:text-[#38BDF8] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>تصدير CSV ({attRows.length})</span>
              </button>

              {canOfficialDocs && (
                <button
                  type="button"
                  disabled={submitting || attRows.length === 0}
                  onClick={() => void onSaveAttendanceToArchive()}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>حفظ كشف الحضور في الأرشيف الرسمي</span>
                </button>
              )}
            </div>

            {!canOfficialDocs && (
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                يمكنك طباعة كشف الحضور بصيغة A4 أو تصديره مباشرة كملف CSV؛ الحفظ في الأرشيف السحابي مخصص للرئاسة والمخوّل له.
              </p>
            )}

            <TemplatePrintToolbar
              value={attPaper}
              defaultFormat="a4-portrait"
              compact
              inkSaver={inkSaver}
              onToggleInkSaver={onToggleInkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onOpenCalibration={onOpenCalibration}
              onChange={setAttPaper}
              onPrint={() =>
                void onPrintTemplate(
                  `كشف الحضور (${attRef})`,
                  attendanceRef.current,
                  attPaper
                )
              }
            />
          </div>

          <div className={`lg:col-span-7 ${previewPaneClass}`}>
            <DocumentDimensionFrame
              paperState={attPaper}
              pageCount={attPages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onAutoReduceScale={() => reducePaperScale(attPaper, setAttPaper)}
            >
              {renderAttendanceSheets(attendanceRef)}
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 7: 3-Minute Rapid Event Documentation */}
      {activeTab === 'quick_doc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className={`lg:col-span-5 ${editPaneClass} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6`}>
            <form onSubmit={onQuickDocSubmit} className="space-y-4">
              <div className="border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  تقرير توثيق فعالية
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
                  توثيق فوري بعد انتهاء النشاط يتضمن عدد الحضور وملخص الخطة للطباعة A4 أو الحفظ السحابي.
                </p>
              </div>

              {events.length > 0 && (
                <div className="rounded-lg border border-[#BAE6FD] dark:border-[#0284C7]/40 bg-[#F0F9FF] dark:bg-[#0C4A6E]/25 p-3 space-y-1.5">
                  <label htmlFor="qd-prefill-event" className="flex items-center gap-1.5 text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                    <CalendarCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>استيراد بيانات فعالية مسجلة</span>
                  </label>
                  <select
                    id="qd-prefill-event"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleApplyEventToQuickDoc(e.target.value);
                    }}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs"
                  >
                    <option value="">اختر فعالية لتعبئة التوثيق تلقائياً...</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title} ({ev.dateLabel})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="qd-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                    اسم الفعالية / النشاط
                  </label>
                  <input
                    id="qd-title"
                    type="text"
                    value={qdTitle}
                    onChange={(e) => setQdTitle(e.target.value)}
                    placeholder="مثال: ورشة عمل Git & GitHub"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="qd-ref" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                    الرقم الإشاري
                  </label>
                  <input
                    id="qd-ref"
                    type="text"
                    value={qdRef}
                    onChange={(e) => onChangeQdRef(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="qd-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                    تاريخ التنفيذ
                  </label>
                  <input
                    id="qd-date"
                    type="text"
                    value={qdDate}
                    onChange={(e) => setQdDate(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="qd-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                    اللجنة المنفذة
                  </label>
                  <select
                    id="qd-comm"
                    value={qdCommittee}
                    onChange={(e) => setQdCommittee(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    {committees.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="qd-att" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                    عدد الحضور الرقمي
                  </label>
                  <input
                    id="qd-att"
                    type="number"
                    min={1}
                    value={qdAttendance}
                    onChange={(e) => setQdAttendance(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="qd-rat" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                    متوسط التقييم (من 5)
                  </label>
                  <input
                    id="qd-rat"
                    type="text"
                    value={qdRating}
                    onChange={(e) => setQdRating(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="qd-notes" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      ملخص بطاقة الخطة والتنفيذ
                    </label>
                    <span className="font-mono-tabular text-[10.5px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                      ~{qdStats.lineCount} سطر · {qdStats.pageCount === 1 ? 'صفحة واحدة' : `${qdStats.pageCount} صفحات`}
                    </span>
                  </div>
                  <textarea
                    id="qd-notes"
                    rows={5}
                    value={qdPlanNotes}
                    onChange={(e) => setQdPlanNotes(e.target.value)}
                    placeholder="أبرز المخرجات، التوصيات، والمشاركون الرئيسيون..."
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
              </div>

              {canOfficialDocs ? (
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 transition-colors"
                >
                  <Archive className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ التوثيق في الأرشيف الرسمي'}</span>
                </button>
              ) : (
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  الطباعة المباشرة متاحة للجنة عبر شريط الطباعة أدناه؛ الأرشفة السحابية النهائية تقتصر على رئيس الاتحاد والمخوّل له.
                </p>
              )}

              <TemplatePrintToolbar
                value={qdPaper}
                defaultFormat="a4-portrait"
                compact
                inkSaver={inkSaver}
                onToggleInkSaver={onToggleInkSaver}
                onOpenFullPreview={() => setFullPreviewOpen(true)}
                onOpenCalibration={onOpenCalibration}
                onChange={setQdPaper}
                onPrint={() =>
                  void onPrintTemplate(
                    `بطاقة توثيق فعالية (${qdRef})`,
                    quickDocRef.current,
                    qdPaper
                  )
                }
              />
            </form>
          </section>

          <div className={`lg:col-span-7 ${previewPaneClass}`}>
            <DocumentDimensionFrame
              paperState={qdPaper}
              pageCount={qdPages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onAutoReduceScale={() => reducePaperScale(qdPaper, setQdPaper)}
            >
              {renderQuickDocSheets(quickDocRef)}
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* Fullscreen distortion-free preview modals for Committee Tabs */}
      {activeTab === 'invitation' && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={`بطاقة الدعوة (${invTitle})`}
          paperState={invPaper}
          pageCount={invPages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(`بطاقة الدعوة (${invTitle})`, invitationRef.current, invPaper)
          }
        >
          {renderInvitationSheets()}
        </DocumentPreviewModal>
      )}

      {activeTab === 'attendance' && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={`كشف الحضور الرسمي (${attRef})`}
          paperState={attPaper}
          pageCount={attPages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(`كشف الحضور (${attRef})`, attendanceRef.current, attPaper)
          }
        >
          {renderAttendanceSheets()}
        </DocumentPreviewModal>
      )}

      {activeTab === 'quick_doc' && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={`توثيق فعالية (${qdRef})`}
          paperState={qdPaper}
          pageCount={qdPages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(`بطاقة توثيق فعالية (${qdRef})`, quickDocRef.current, qdPaper)
          }
        >
          {renderQuickDocSheets()}
        </DocumentPreviewModal>
      )}
    </>
  );
}
