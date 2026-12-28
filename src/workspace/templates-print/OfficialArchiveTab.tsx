/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: OfficialArchiveTab
 */
import { Archive, FileText, X } from 'lucide-react';
import { useState, type RefObject } from 'react';
import type { ArchiveDocument } from '../../types/itsu';
import { computePageLayoutBudget, paginateTextBody } from '../../utils/media/documentPagination';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { EmptyState } from '../../core/ui/EmptyState';
import { DocumentPagesStack, FixedDocumentSheet } from './FixedDocumentSheet';
import { ItsuLogo, QrCodeSvg } from '../../core/ui/ItsuBrand';
import {
  DocumentDimensionFrame,
  TemplatePrintToolbar,
  type PaperPresetState,
} from './TemplatePrintToolbar';
import type { OfficialTab, TemplateBrandMeta } from './templateTypes';

interface OfficialArchiveTabProps {
  activeTab: OfficialTab;
  canOfficialDocs: boolean;
  canPrintDocs?: boolean;
  archiveDocs: ArchiveDocument[];
  previewDoc: ArchiveDocument | null;
  setPreviewDoc: (doc: ArchiveDocument | null) => void;
  archivePreviewRef: RefObject<HTMLDivElement | null>;
  archivePaper: PaperPresetState;
  setArchivePaper: (v: PaperPresetState) => void;
  brand: TemplateBrandMeta;
  inkSaver?: boolean;
  onToggleInkSaver?: (next: boolean) => void;
  onOpenCalibration?: () => void;
  onNavigateTab: (tab: OfficialTab) => void;
  onPrintTemplate: (label: string, element: HTMLElement | null, paper: PaperPresetState) => Promise<void>;
}

export function OfficialArchiveTab({
  activeTab,
  canOfficialDocs,
  canPrintDocs = true,
  archiveDocs,
  previewDoc,
  setPreviewDoc,
  archivePreviewRef,
  archivePaper,
  setArchivePaper,
  brand,
  inkSaver = false,
  onToggleInkSaver,
  onOpenCalibration,
  onNavigateTab,
  onPrintTemplate,
}: OfficialArchiveTabProps) {
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

  if (!canOfficialDocs && !canPrintDocs) {
    return null;
  }

  const budget = computePageLayoutBudget(archivePaper.format, archivePaper.custom, {
    hasFirstPageIntroCard: true,
  });
  const archivePages = previewDoc
    ? paginateTextBody(
        previewDoc.summary,
        budget.maxCharsPerLine,
        budget.firstPageTextLines,
        budget.followingPageTextLines
      )
    : [];

  const renderArchiveSheets = (attachRef?: RefObject<HTMLDivElement | null>) =>
    previewDoc ? (
      <DocumentPagesStack stackRef={attachRef}>
        {archivePages.map((page) => (
          <FixedDocumentSheet
            key={page.pageNumber}
            paperState={archivePaper}
            pageNumber={page.pageNumber}
            totalPages={page.totalPages}
            inkSaver={inkSaver}
            bottomLeftText={`أمانة اتحاد الطلبة · ${brand.resolvedInstitution} (${brand.resolvedUnionCode})`}
            bottomRightText={previewDoc.refNumber}
            header={
              <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-4">
                <ItsuLogo
                  variant="horizontal"
                  theme="dark"
                  brandName={brand.resolvedUnionName}
                  institutionSubtitle={brand.resolvedInstitution}
                  brandCode={brand.resolvedUnionCode}
                  committeeSubtitle={previewDoc.committeeName}
                />
                <div className="flex items-center gap-3 text-left shrink-0">
                  <div className="text-xs text-[#475569] space-y-0.5">
                    <div className="font-mono-tabular font-semibold text-[#0F172A]">
                      {previewDoc.refNumber}
                    </div>
                    <div>{previewDoc.dateLabel}</div>
                  </div>
                  <QrCodeSvg value={`ITSU-ARC:${previewDoc.refNumber}`} size={44} />
                </div>
              </div>
            }
            footer={
              page.isLastPage ? (
                <div className="grid grid-cols-2 items-end gap-4 pt-4 border-t border-[#E2E8F0]">
                  <div className="text-xs text-[#475569] space-y-1">
                    <div className="font-bold text-[#0F172A]">أمانة اتحاد الطلبة</div>
                    <div>
                      {brand.resolvedInstitution} ({brand.resolvedUnionCode}) · {brand.resolvedUniversity}
                    </div>
                  </div>
                  <div className="h-12" aria-hidden="true" />
                </div>
              ) : undefined
            }
          >
            <div className="space-y-3">
              {page.isFirstPage ? (
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
                  <div className="text-xs text-[#0369A1] font-semibold mb-1">
                    {previewDoc.docType} · {previewDoc.committeeName}
                  </div>
                  <h3 id="official-doc-preview-title" className="font-display text-lg font-bold text-[#0F172A]">
                    الموضوع: {previewDoc.title}
                  </h3>
                </div>
              ) : (
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0369A1] flex items-center justify-between gap-2">
                  <span>تابع: {previewDoc.title}</span>
                  <span className="font-mono-tabular text-[#475569]">{previewDoc.refNumber}</span>
                </div>
              )}
              <p className="whitespace-pre-line text-sm text-[#0F172A] leading-loose">
                {page.content}
              </p>
            </div>
          </FixedDocumentSheet>
        ))}
      </DocumentPagesStack>
    ) : null;

  return (
    <>
      {activeTab === 'archive' && (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            الأرشيف السحابي للمراسلات والمحاضر والتوثيق
          </h2>
          {archiveDocs.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="الأرشيف السحابي فارغ حالياً"
              description="تُحفظ هنا المراسلات والقرارات والمحاضر وطلبات الميزانية وكشوف الحضور وتقارير الفعاليات بعد حفظها من القوالب."
              actionLabel={canOfficialDocs ? 'إعداد تقرير توثيق فعالية' : undefined}
              onAction={canOfficialDocs ? () => onNavigateTab('quick_doc') : undefined}
              secondaryActionLabel={canOfficialDocs ? 'إعداد محضر اجتماع' : undefined}
              onSecondaryAction={canOfficialDocs ? () => onNavigateTab('minutes') : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {archiveDocs.map((docItem) => (
                <article
                  key={docItem.id}
                  className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8] mb-2">
                      <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] font-semibold">
                        {docItem.refNumber}
                      </span>
                      <span>{docItem.docType}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                      {docItem.title}
                    </h3>
                    <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{docItem.summary}</p>
                  </div>
                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between text-xs">
                    <span className="text-[#475569] dark:text-[#94A3B8]">{docItem.dateLabel}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(docItem)}
                      className="inline-flex items-center gap-1 text-[#0369A1] dark:text-[#38BDF8] font-semibold hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>معاينة الترويسة A4</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 dark:bg-black/70"
          role="dialog"
          aria-modal="true"
          aria-labelledby="official-doc-preview-title"
        >
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl max-w-3xl w-full p-5 sm:p-7 space-y-5 shadow-xl max-h-[92vh] overflow-y-auto">
            <DocumentDimensionFrame
              paperState={archivePaper}
              pageCount={archivePages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
            >
              {renderArchiveSheets(archivePreviewRef)}
            </DocumentDimensionFrame>

            <div className="print:hidden space-y-3 pt-4 border-t border-[#E2E8F0] dark:border-[#203959]">
              {canPrintDocs ? (
                <TemplatePrintToolbar
                  value={archivePaper}
                  defaultFormat="a4-portrait"
                  compact
                  inkSaver={inkSaver}
                  onToggleInkSaver={onToggleInkSaver}
                  onOpenFullPreview={() => setFullPreviewOpen(true)}
                  onOpenCalibration={onOpenCalibration}
                  onChange={setArchivePaper}
                  onPrint={() =>
                    void onPrintTemplate(
                      `الوثيقة المؤرشفة (${previewDoc.refNumber})`,
                      archivePreviewRef.current,
                      archivePaper
                    )
                  }
                />
              ) : (
                <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1726] px-3.5 py-2.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  الوثيقة محفوظة في الأرشيف. الطباعة الرسمية متاحة لمن لديه تصريح «طباعة الوثائق الرسمية من الأرشيف».
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setFullPreviewOpen(false);
                    setPreviewDoc(null);
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>إغلاق</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {previewDoc && canPrintDocs && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={`الوثيقة المؤرشفة (${previewDoc.refNumber})`}
          paperState={archivePaper}
          pageCount={archivePages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(
              `الوثيقة المؤرشفة (${previewDoc.refNumber})`,
              archivePreviewRef.current,
              archivePaper
            )
          }
        >
          {renderArchiveSheets()}
        </DocumentPreviewModal>
      )}
    </>
  );
}
