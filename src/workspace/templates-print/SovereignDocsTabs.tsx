/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: SovereignDocsTabs
 */
import { Archive, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useState, type RefObject } from 'react';
import type { Committee } from '../../types/itsu';
import type { BudgetTemplateItem } from '../../utils/committees/committeeIdentity';
import {
  computePageLayoutBudget,
  estimateTextPaginationStats,
  expandTextToDisplayLines,
  paginateSections,
  paginateTableRows,
  paginateTextBody,
} from '../../utils/media/documentPagination';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { DocumentPagesStack, FixedDocumentSheet } from './FixedDocumentSheet';
import { ItsuLogo, QrCodeSvg } from '../../core/ui/ItsuBrand';
import {
  DocumentDimensionFrame,
  TemplatePrintToolbar,
  type PaperPresetState,
} from './TemplatePrintToolbar';
import type { OfficialTab, TemplateBrandMeta } from './templateTypes';

interface SovereignDocsTabsProps {
  activeTab: OfficialTab;
  canOfficialDocs: boolean;
  submitting: boolean;
  docQrPayload: string;
  brand: TemplateBrandMeta;
  committees: Committee[];
  inkSaver: boolean;
  onToggleInkSaver: (next: boolean) => void;
  watermarkText: string;
  showSealSlot: boolean;
  mobileViewMode: 'edit' | 'preview';
  fullPreviewOpen: boolean;
  setFullPreviewOpen: (open: boolean) => void;
  onOpenCalibration: () => void;
  onPrintTemplate: (label: string, element: HTMLElement | null, paper: PaperPresetState) => Promise<void>;
  // Letterhead
  letterheadRef: RefObject<HTMLDivElement | null>;
  lhPaper: PaperPresetState;
  setLhPaper: (v: PaperPresetState) => void;
  lhRef: string;
  setLhRef: (v: string) => void;
  lhDate: string;
  setLhDate: (v: string) => void;
  lhCommittee: string;
  setLhCommittee: (v: string) => void;
  lhRecipient: string;
  setLhRecipient: (v: string) => void;
  lhSubject: string;
  setLhSubject: (v: string) => void;
  lhBody: string;
  setLhBody: (v: string) => void;
  lhAttachments: string;
  setLhAttachments: (v: string) => void;
  lhCcList: string;
  setLhCcList: (v: string) => void;
  lhClosing: string;
  setLhClosing: (v: string) => void;
  // Minutes
  minutesRef: RefObject<HTMLDivElement | null>;
  minPaper: PaperPresetState;
  setMinPaper: (v: PaperPresetState) => void;
  minRef: string;
  setMinRef: (v: string) => void;
  minDate: string;
  setMinDate: (v: string) => void;
  minTitle: string;
  setMinTitle: (v: string) => void;
  minTime: string;
  setMinTime: (v: string) => void;
  minLocation: string;
  setMinLocation: (v: string) => void;
  minChair: string;
  onChangeMinChair: (val: string) => void;
  minSecretary: string;
  setMinSecretary: (v: string) => void;
  minAttendees: string;
  setMinAttendees: (v: string) => void;
  minDecisions: string;
  setMinDecisions: (v: string) => void;
  minNextActions: string;
  setMinNextActions: (v: string) => void;
  onSaveMinutes: () => Promise<void>;
  // Decision
  decisionRef: RefObject<HTMLDivElement | null>;
  decPaper: PaperPresetState;
  setDecPaper: (v: PaperPresetState) => void;
  decRef: string;
  setDecRef: (v: string) => void;
  decDate: string;
  setDecDate: (v: string) => void;
  decNumber: string;
  setDecNumber: (v: string) => void;
  decTitle: string;
  setDecTitle: (v: string) => void;
  decAssignee: string;
  setDecAssignee: (v: string) => void;
  decPreamble: string;
  setDecPreamble: (v: string) => void;
  decArticles: string;
  setDecArticles: (v: string) => void;
  onSaveDecision: () => Promise<void>;
  // Budget Request
  budgetRef: RefObject<HTMLDivElement | null>;
  bgPaper: PaperPresetState;
  setBgPaper: (v: PaperPresetState) => void;
  bgRef: string;
  setBgRef: (v: string) => void;
  bgDate: string;
  setBgDate: (v: string) => void;
  bgCommittee: string;
  setBgCommittee: (v: string) => void;
  bgActivityTitle: string;
  setBgActivityTitle: (v: string) => void;
  bgJustification: string;
  setBgJustification: (v: string) => void;
  bgItems: BudgetTemplateItem[];
  budgetTotal: number;
  onAddBudgetRow: () => void;
  onUpdateBudgetRow: (
    id: string,
    patch: Partial<Pick<BudgetTemplateItem, 'label' | 'quantity' | 'unitPrice'>>
  ) => void;
  onRemoveBudgetRow: (id: string) => void;
  onSaveBudget?: () => Promise<void>;
}

export function SovereignDocsTabs({
  activeTab,
  canOfficialDocs,
  submitting,
  docQrPayload,
  brand,
  committees,
  inkSaver,
  onToggleInkSaver,
  watermarkText,
  showSealSlot,
  mobileViewMode,
  fullPreviewOpen,
  setFullPreviewOpen,
  onOpenCalibration,
  onPrintTemplate,
  letterheadRef,
  lhPaper,
  setLhPaper,
  lhRef,
  setLhRef,
  lhDate,
  setLhDate,
  lhCommittee,
  setLhCommittee,
  lhRecipient,
  setLhRecipient,
  lhSubject,
  setLhSubject,
  lhBody,
  setLhBody,
  lhAttachments,
  setLhAttachments,
  lhCcList,
  setLhCcList,
  lhClosing,
  setLhClosing,
  minutesRef,
  minPaper,
  setMinPaper,
  minRef,
  setMinRef,
  minDate,
  setMinDate,
  minTitle,
  setMinTitle,
  minTime,
  setMinTime,
  minLocation,
  setMinLocation,
  minChair,
  onChangeMinChair,
  minSecretary,
  setMinSecretary,
  minAttendees,
  setMinAttendees,
  minDecisions,
  setMinDecisions,
  minNextActions,
  setMinNextActions,
  onSaveMinutes,
  decisionRef,
  decPaper,
  setDecPaper,
  decRef,
  setDecRef,
  decDate,
  setDecDate,
  decNumber,
  setDecNumber,
  decTitle,
  setDecTitle,
  decAssignee,
  setDecAssignee,
  decPreamble,
  setDecPreamble,
  decArticles,
  setDecArticles,
  onSaveDecision,
  budgetRef,
  bgPaper,
  setBgPaper,
  bgRef,
  setBgRef,
  bgDate,
  setBgDate,
  bgCommittee,
  setBgCommittee,
  bgActivityTitle,
  setBgActivityTitle,
  bgJustification,
  setBgJustification,
  bgItems,
  budgetTotal,
  onAddBudgetRow,
  onUpdateBudgetRow,
  onRemoveBudgetRow,
  onSaveBudget,
}: SovereignDocsTabsProps) {
  const [lhBlankMode, setLhBlankMode] = useState(false);

  if (!canOfficialDocs) {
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

  // 1. Paginated Letterhead pages
  const lhBudget = computePageLayoutBudget(lhPaper.format, lhPaper.custom, {
    hasFirstPageIntroCard: true,
  });
  const lhEffectiveFirstLines = Math.max(
    4,
    lhBudget.firstPageTextLines - (lhAttachments.trim() || lhCcList.trim() ? 3 : 1)
  );
  const lhBodyStats = estimateTextPaginationStats(
    lhBody,
    lhBudget.maxCharsPerLine,
    lhEffectiveFirstLines,
    lhBudget.followingPageTextLines
  );
  const lhPages = lhBlankMode
    ? [{ pageNumber: 1, totalPages: 1, isFirstPage: true, isLastPage: true, content: '' }]
    : paginateTextBody(
        lhBody,
        lhBudget.maxCharsPerLine,
        lhEffectiveFirstLines,
        lhBudget.followingPageTextLines
      );

  // 2. Paginated Meeting Minutes pages
  const minBudget = computePageLayoutBudget(minPaper.format, minPaper.custom, {
    hasFirstPageIntroCard: true,
  });
  const minPages = paginateSections(
    [
      { id: 'att', title: 'أولاً: السادة الحضور', text: minAttendees },
      { id: 'dec', title: 'ثانياً: جدول الأعمال والقرارات المعتمدة', text: minDecisions },
      ...(minNextActions.trim()
        ? [{ id: 'next', title: 'ثالثاً: التوصيات وتكليفات المتابعة', text: minNextActions, variant: 'emerald' as const }]
        : []),
    ],
    minBudget.maxCharsPerLine,
    minBudget.firstPageTextLines,
    minBudget.followingPageTextLines
  );

  // 3. Paginated Administrative Decision pages
  const decBudget = computePageLayoutBudget(decPaper.format, decPaper.custom, {
    hasFirstPageIntroCard: true,
  });
  const decPages = paginateSections(
    [
      ...(decPreamble.trim()
        ? [{ id: 'pre', title: undefined, text: decPreamble, variant: 'default' as const }]
        : []),
      { id: 'art', title: 'نص المواد المعتمدة', text: decArticles, variant: 'highlight' as const },
    ],
    decBudget.maxCharsPerLine,
    decBudget.firstPageTextLines,
    decBudget.followingPageTextLines
  );

  // 4. Paginated Budget Request table pages (reserve rows on final page for totals + 3-col signatures)
  const bgBudget = computePageLayoutBudget(bgPaper.format, bgPaper.custom, {
    hasFirstPageIntroCard: true,
    compactRows: true,
  });
  const justificationLines = expandTextToDisplayLines(
    bgJustification,
    bgBudget.maxCharsPerLine
  ).length;
  const bgFirstPageRows = Math.max(2, bgBudget.firstPageTableRows - Math.max(0, justificationLines - 2));
  const bgPages = paginateTableRows(bgItems, bgFirstPageRows, bgBudget.followingPageTableRows, {
    lastPageReserveRows: 2,
  });

  const renderLetterheadSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {lhPages.map((page) => (
        <FixedDocumentSheet
          key={page.pageNumber}
          paperState={lhPaper}
          pageNumber={page.pageNumber}
          totalPages={page.totalPages}
          watermarkText={watermarkText}
          showSealSlot={showSealSlot}
          inkSaver={inkSaver}
          bottomLeftText={`${brand.resolvedUnionName} · ${brand.resolvedUniversity} · مبنى الأنشطة الطلابية`}
          bottomRightText={`${brand.resolvedEmail} · ${lhRef}`}
          header={
            <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-4">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brand.resolvedUnionName}
                institutionSubtitle={brand.resolvedInstitution}
                brandCode={brand.resolvedUnionCode}
                committeeSubtitle={lhCommittee}
              />
              <div className="flex items-center gap-3 text-left shrink-0">
                <div className="text-xs text-[#475569] space-y-1">
                  <div className="font-mono-tabular font-semibold text-[#0F172A]">{lhRef}</div>
                  <div>{lhDate}</div>
                </div>
                <QrCodeSvg value={docQrPayload} size={46} />
              </div>
            </div>
          }
          footer={
            !lhBlankMode && page.isLastPage ? (
              <div className="grid grid-cols-2 items-end gap-4 pt-4 border-t border-[#E2E8F0]">
                <div className="text-xs text-[#475569] space-y-1">
                  <div className="font-bold text-[#0F172A]">توقيع رئيس اتحاد الطلبة</div>
                  <div>{brand.resolvedUnionName} · {lhCommittee}</div>
                  <div className="h-9 border-b border-dashed border-[#CBD5E1] w-48" />
                </div>
                <div className="h-12" aria-hidden="true" />
              </div>
            ) : undefined
          }
        >
          {!lhBlankMode ? (
            <div className="space-y-3 text-sm text-[#0F172A]">
              {page.isFirstPage ? (
                <>
                  <div className="font-bold">{lhRecipient}</div>
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-2.5 font-semibold">
                    الموضوع: {lhSubject}
                  </div>
                </>
              ) : (
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0369A1] flex items-center justify-between gap-2">
                  <span>تابع: {lhSubject}</span>
                  <span className="font-mono-tabular text-[#475569]">{lhRef}</span>
                </div>
              )}
              <p className="whitespace-pre-line leading-loose text-[#1E293B] text-[13.5px]">
                {page.content}
              </p>
              {page.isLastPage && lhClosing.trim() && (
                <div className="pt-2 text-[13px] font-semibold text-[#0F172A] text-center">
                  {lhClosing.trim()}
                </div>
              )}
              {page.isLastPage && (lhAttachments.trim() || lhCcList.trim()) && (
                <div className="mt-2 pt-2.5 border-t border-dashed border-[#CBD5E1] grid grid-cols-2 gap-3 text-[11px] text-[#475569]">
                  {lhAttachments.trim() ? (
                    <div>
                      <span className="font-bold text-[#0F172A]">المرفقات: </span>
                      <span>{lhAttachments.trim()}</span>
                    </div>
                  ) : (
                    <div />
                  )}
                  {lhCcList.trim() ? (
                    <div>
                      <span className="font-bold text-[#0F172A]">نسخة إلى: </span>
                      <span>{lhCcList.trim()}</span>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1" aria-hidden="true" />
          )}
        </FixedDocumentSheet>
      ))}
    </DocumentPagesStack>
  );

  const renderMinutesSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {minPages.map((page) => (
        <FixedDocumentSheet
          key={page.pageNumber}
          paperState={minPaper}
          pageNumber={page.pageNumber}
          totalPages={page.totalPages}
          watermarkText={watermarkText}
          showSealSlot={showSealSlot}
          inkSaver={inkSaver}
          bottomLeftText={`${brand.resolvedUnionName} · أمانة سر المجلس`}
          bottomRightText={minRef}
          header={
            <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-3.5">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brand.resolvedUnionName}
                institutionSubtitle={brand.resolvedInstitution}
                brandCode={brand.resolvedUnionCode}
                committeeSubtitle="محضر اجتماع رسمي معتمد"
              />
              <div className="flex items-center gap-3 text-left shrink-0">
                <div className="text-xs text-[#475569] space-y-0.5">
                  <div className="font-mono-tabular font-bold text-[#0F172A]">{minRef}</div>
                  <div>{minDate}</div>
                </div>
                <QrCodeSvg value={docQrPayload} size={44} />
              </div>
            </div>
          }
          footer={
            page.isLastPage ? (
              <div className="grid grid-cols-3 items-end gap-4 pt-4 border-t border-[#E2E8F0] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">توقيع رئيس الجلسة</div>
                  <div className="text-[#475569]">{minChair}</div>
                  <div className="h-8 border-b border-dashed border-[#CBD5E1]" />
                </div>
                <div className="h-12" aria-hidden="true" />
                <div className="space-y-1 text-left">
                  <div className="font-bold text-[#0F172A]">توقيع مقرر الجلسة</div>
                  <div className="text-[#475569]">{minSecretary}</div>
                  <div className="h-8 border-b border-dashed border-[#CBD5E1]" />
                </div>
              </div>
            ) : undefined
          }
        >
          <div className="space-y-3">
            {page.isFirstPage ? (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 space-y-1.5">
                <h3 className="font-display text-base font-extrabold text-[#0F172A]">
                  {minTitle}
                </h3>
                <div className="grid grid-cols-2 gap-1.5 text-xs text-[#475569]">
                  <div><strong>التوقيت:</strong> {minTime}</div>
                  <div><strong>المكان:</strong> {minLocation}</div>
                  <div><strong>رئيس الجلسة:</strong> {minChair}</div>
                  <div><strong>مقرر الجلسة:</strong> {minSecretary}</div>
                </div>
              </div>
            ) : (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0369A1] flex items-center justify-between gap-2">
                <span>تابع محضر اجتماع: {minTitle}</span>
                <span className="font-mono-tabular text-[#475569]">{minRef}</span>
              </div>
            )}

            {page.content.map((sec) => (
              <div key={sec.id} className="space-y-1 text-xs">
                {sec.title && (
                  <div
                    className={`font-bold ${
                      sec.variant === 'emerald' ? 'text-[#047857]' : 'text-[#0369A1]'
                    }`}
                  >
                    {sec.title}{' '}
                    {sec.continuationLabel ? (
                      <span className="text-[11px] font-normal text-[#64748B]">
                        {sec.continuationLabel}
                      </span>
                    ) : null}
                  </div>
                )}
                <p
                  className={`whitespace-pre-line leading-relaxed rounded-lg p-3 ${
                    sec.variant === 'emerald'
                      ? 'text-[#1E293B] bg-[#ECFDF5]/40 border border-[#A7F3D0]'
                      : 'text-[#0F172A] bg-white border border-[#E2E8F0]'
                  }`}
                >
                  {sec.text}
                </p>
              </div>
            ))}
          </div>
        </FixedDocumentSheet>
      ))}
    </DocumentPagesStack>
  );

  const renderDecisionSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {decPages.map((page) => (
        <FixedDocumentSheet
          key={page.pageNumber}
          paperState={decPaper}
          pageNumber={page.pageNumber}
          totalPages={page.totalPages}
          watermarkText={watermarkText}
          showSealSlot={showSealSlot}
          inkSaver={inkSaver}
          bottomLeftText={`${brand.resolvedUnionName} · أمانة القرارات الإدارية`}
          bottomRightText={decRef}
          header={
            <div className="flex items-start justify-between border-b-2 border-[#0F172A] pb-3.5">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brand.resolvedUnionName}
                institutionSubtitle={brand.resolvedInstitution}
                brandCode={brand.resolvedUnionCode}
                committeeSubtitle="أمانة الرئاسة · القرارات الإدارية"
              />
              <div className="flex items-center gap-3 text-left shrink-0">
                <div className="text-xs text-[#475569] space-y-0.5">
                  <div className="font-mono-tabular font-bold text-[#0F172A]">{decRef}</div>
                  <div>{decDate}</div>
                </div>
                <QrCodeSvg value={docQrPayload} size={44} />
              </div>
            </div>
          }
          footer={
            page.isLastPage ? (
              <div className="grid grid-cols-2 items-end gap-4 pt-4 border-t border-[#E2E8F0] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">اعتماد وتوقيع رئيس اتحاد الطلبة</div>
                  <div className="text-[#475569]">{brand.resolvedUnionName} · {brand.resolvedInstitution}</div>
                  <div className="h-9 border-b border-dashed border-[#CBD5E1] w-48" />
                </div>
                <div className="h-12" aria-hidden="true" />
              </div>
            ) : undefined
          }
        >
          <div className="space-y-3">
            {page.isFirstPage ? (
              <div className="text-center space-y-1.5 py-2 border-b border-[#E2E8F0]">
                <span className="inline-block px-3 py-1 rounded bg-[#0F172A] text-white text-xs font-bold">
                  {decNumber}
                </span>
                <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                  بشأن: {decTitle}
                </h3>
                <div className="text-xs text-[#0369A1] font-semibold">
                  الجهة المكلفة: {decAssignee}
                </div>
              </div>
            ) : (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0F172A] flex items-center justify-between gap-2">
                <span>تابع {decNumber} — {decTitle}</span>
                <span className="font-mono-tabular text-[#475569]">{decRef}</span>
              </div>
            )}

            {page.content.map((sec) =>
              sec.variant === 'highlight' ? (
                <div key={sec.id} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 space-y-1.5">
                  {sec.title && (
                    <div className="text-xs font-bold text-[#047857]">
                      {sec.title}{' '}
                      {sec.continuationLabel ? (
                        <span className="text-[11px] font-normal text-[#64748B]">
                          {sec.continuationLabel}
                        </span>
                      ) : null}
                    </div>
                  )}
                  <p className="whitespace-pre-line text-[13.5px] text-[#0F172A] leading-loose font-medium">
                    {sec.text}
                  </p>
                </div>
              ) : (
                <p key={sec.id} className="whitespace-pre-line text-[13.5px] text-[#1E293B] leading-loose">
                  {sec.text}
                </p>
              )
            )}
          </div>
        </FixedDocumentSheet>
      ))}
    </DocumentPagesStack>
  );

  const renderBudgetSheets = (attachRef?: RefObject<HTMLDivElement | null>) => (
    <DocumentPagesStack stackRef={attachRef}>
      {bgPages.map((page) => (
        <FixedDocumentSheet
          key={page.pageNumber}
          paperState={bgPaper}
          pageNumber={page.pageNumber}
          totalPages={page.totalPages}
          watermarkText={watermarkText}
          showSealSlot={showSealSlot}
          inkSaver={inkSaver}
          bottomLeftText={`${brand.resolvedUnionName} · الأمانة المالية`}
          bottomRightText={bgRef}
          header={
            <div className="flex items-start justify-between border-b-2 border-[#0284C7] pb-3.5">
              <ItsuLogo
                variant="horizontal"
                theme="dark"
                brandName={brand.resolvedUnionName}
                institutionSubtitle={brand.resolvedInstitution}
                brandCode={brand.resolvedUnionCode}
                committeeSubtitle="طلب اعتماد ميزانية / سلفة مالية لنشاط"
              />
              <div className="flex items-center gap-3 text-left shrink-0">
                <div className="text-xs text-[#475569] space-y-0.5">
                  <div className="font-mono-tabular font-bold text-[#0F172A]">{bgRef}</div>
                  <div>{bgDate}</div>
                </div>
                <QrCodeSvg value={docQrPayload} size={44} />
              </div>
            </div>
          }
          footer={
            page.isLastPage ? (
              <div className="grid grid-cols-3 items-end gap-4 pt-4 border-t border-[#E2E8F0] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">رئيس اللجنة الطالبة</div>
                  <div className="text-[#475569]">{bgCommittee}</div>
                  <div className="h-8 border-b border-dashed border-[#CBD5E1]" />
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A]">اعتماد رئيس الاتحاد</div>
                  <div className="text-[#475569]">المكتب التنفيذي والرئاسة</div>
                  <div className="h-8 border-b border-dashed border-[#CBD5E1]" />
                </div>
                <div className="h-12" aria-hidden="true" />
              </div>
            ) : undefined
          }
        >
          <div className="space-y-3">
            {page.isFirstPage ? (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CommitteeMarker committeeName={bgCommittee} compact />
                  <span className="font-mono-tabular font-semibold text-[#475569]">{bgDate}</span>
                </div>
                <div className="font-display text-base font-extrabold text-[#0F172A]">
                  النشاط: {bgActivityTitle}
                </div>
                <p className="text-[#475569] leading-relaxed">{bgJustification}</p>
              </div>
            ) : (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0369A1] flex items-center justify-between gap-2">
                <span>تابع بنود ميزانية: {bgActivityTitle}</span>
                <span className="font-mono-tabular text-[#475569]">{bgRef}</span>
              </div>
            )}

            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <table className="w-full text-right text-xs border-collapse">
                <thead className="bg-[#0F172A] text-white">
                  <tr>
                    <th className="py-2 px-3 font-semibold">#</th>
                    <th className="py-2 px-3 font-semibold">بيان البند والمستلزمات</th>
                    <th className="py-2 px-3 font-semibold">الكمية</th>
                    <th className="py-2 px-3 font-semibold">سعر الوحدة</th>
                    <th className="py-2 px-3 font-semibold">الإجمالي الفرعي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {page.rows.map((item, idx) => {
                    const sub = (item.quantity || 0) * (item.unitPrice || 0);
                    return (
                      <tr key={item.id}>
                        <td className="py-2 px-3 font-mono-tabular text-[#475569]">
                          {page.startIndex + idx + 1}
                        </td>
                        <td className="py-2 px-3 font-semibold text-[#0F172A]">{item.label}</td>
                        <td className="py-2 px-3 font-mono-tabular text-[#475569]">
                          {item.quantity}
                        </td>
                        <td className="py-2 px-3 font-mono-tabular text-[#475569]">
                          {item.unitPrice.toFixed(2)} د.ل
                        </td>
                        <td className="py-2 px-3 font-mono-tabular font-bold text-[#0F172A]">
                          {sub.toFixed(2)} د.ل
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {page.isLastPage && (
                  <tfoot>
                    <tr className="bg-[#ECFDF5]/70 border-t-2 border-[#A7F3D0]">
                      <td colSpan={4} className="py-2.5 px-4 font-bold text-[#0F172A]">
                        الإجمالي الكلي المطلوب اعتماده
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-sm font-extrabold text-[#047857]">
                        {budgetTotal.toFixed(2)} د.ل
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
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
      {/* TAB 1: Official Letterhead Builder */}
      {activeTab === 'letterhead' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={`lg:col-span-5 ${editPaneClass} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              حقول المراسلة الرسمية
            </h2>

            <div className="rounded-lg border border-[#BAE6FD] dark:border-[#0284C7]/40 bg-[#F0F9FF] dark:bg-[#0C4A6E]/25 p-3 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <FilePlus2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">طباعة ورقة رسمية فارغة</div>
                  <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                    تُطبع الترويسة العلوية والتذييل فقط بكامل ارتفاع الورقة بدون نص داخلي.
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lhBlankMode}
                onClick={() => setLhBlankMode((prev) => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors shrink-0 ${
                  lhBlankMode
                    ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                    : 'bg-white dark:bg-[#102238] text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7] dark:border-[#38BDF8]/60 hover:bg-[#E0F2FE] dark:hover:bg-[#132B47]'
                }`}
              >
                {lhBlankMode ? 'ورقة فارغة (مُفعّل)' : 'تفعيل الورقة الفارغة'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lh-ref" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                  الرقم الإشاري
                </label>
                <input
                  id="lh-ref"
                  type="text"
                  value={lhRef}
                  onChange={(e) => setLhRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <div>
                <label htmlFor="lh-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                  التاريخ
                </label>
                <input
                  id="lh-date"
                  type="text"
                  value={lhDate}
                  onChange={(e) => setLhDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
            </div>
            <div>
              <label htmlFor="lh-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                الجهة الصادرة (الشعار الفرعي للجنة)
              </label>
              <input
                id="lh-comm"
                type="text"
                value={lhCommittee}
                onChange={(e) => setLhCommittee(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>
            {!lhBlankMode ? (
              <>
                <div>
                  <label htmlFor="lh-rec" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                    المرسل إليه
                  </label>
                  <input
                    id="lh-rec"
                    type="text"
                    value={lhRecipient}
                    onChange={(e) => setLhRecipient(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="lh-subj" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1.5">
                    الموضوع
                  </label>
                  <input
                    id="lh-subj"
                    type="text"
                    value={lhSubject}
                    onChange={(e) => setLhSubject(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="lh-body" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      نص المراسلة الرسمية
                    </label>
                    <span className="font-mono-tabular text-[10.5px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                      ~{lhBodyStats.lineCount} سطر · {lhBodyStats.pageCount === 1 ? 'صفحة واحدة' : `${lhBodyStats.pageCount} صفحات`}
                    </span>
                  </div>
                  <textarea
                    id="lh-body"
                    rows={7}
                    value={lhBody}
                    onChange={(e) => setLhBody(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="lh-closing" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                    الختام الرسمي للرسالة
                  </label>
                  <input
                    id="lh-closing"
                    type="text"
                    value={lhClosing}
                    onChange={(e) => setLhClosing(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="lh-att" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                      المرفقات (اختياري)
                    </label>
                    <input
                      id="lh-att"
                      type="text"
                      value={lhAttachments}
                      onChange={(e) => setLhAttachments(e.target.value)}
                      placeholder="جدول الأعمال + الميزانية..."
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="lh-cc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                      نسخة إلى (اختياري)
                    </label>
                    <input
                      id="lh-cc"
                      type="text"
                      value={lhCcList}
                      onChange={(e) => setLhCcList(e.target.value)}
                      placeholder="العميد / الملف العام..."
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] p-4 text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                الورقة الآن مضبوطة كقرطاسية رسمية فارغة بكامل مقاس الصفحة؛ يمكنك ضبط المقاس أدناه ثم
                الطباعة مباشرة لتجهيز أوراق مطبوعة جاهزة للكتابة أو التوقيع.
              </div>
            )}
            <TemplatePrintToolbar
              value={lhPaper}
              defaultFormat="a4-portrait"
              compact
              inkSaver={inkSaver}
              onToggleInkSaver={onToggleInkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onOpenCalibration={onOpenCalibration}
              onChange={setLhPaper}
              printButtonLabel={lhBlankMode ? 'طباعة الورقة الفارغة' : undefined}
              onPrint={() =>
                void onPrintTemplate(
                  lhBlankMode ? `ورقة رسمية فارغة (${lhRef})` : `المراسلة الرسمية (${lhRef})`,
                  letterheadRef.current,
                  lhPaper
                )
              }
            />
          </div>

          <div className={`lg:col-span-7 ${previewPaneClass}`}>
            <DocumentDimensionFrame
              paperState={lhPaper}
              pageCount={lhPages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onAutoReduceScale={() => reducePaperScale(lhPaper, setLhPaper)}
            >
              {renderLetterheadSheets(letterheadRef)}
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 2: Official Meeting Minutes A4 */}
      {activeTab === 'minutes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={`lg:col-span-5 ${editPaneClass} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              حقول محضر الاجتماع الرسمي
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="min-ref" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  الرقم الإشاري للمحضر
                </label>
                <input
                  id="min-ref"
                  type="text"
                  value={minRef}
                  onChange={(e) => setMinRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="min-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  تاريخ الاجتماع
                </label>
                <input
                  id="min-date"
                  type="text"
                  value={minDate}
                  onChange={(e) => setMinDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="min-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                عنوان / موضوع الجلسة
              </label>
              <input
                id="min-title"
                type="text"
                value={minTitle}
                onChange={(e) => setMinTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="min-time" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  التوقيت
                </label>
                <input
                  id="min-time"
                  type="text"
                  value={minTime}
                  onChange={(e) => setMinTime(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="min-loc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  المكان
                </label>
                <input
                  id="min-loc"
                  type="text"
                  value={minLocation}
                  onChange={(e) => setMinLocation(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="min-chair" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  رئيس الجلسة
                </label>
                <input
                  id="min-chair"
                  type="text"
                  value={minChair}
                  onChange={(e) => onChangeMinChair(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="min-sec" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  مقرر الجلسة
                </label>
                <input
                  id="min-sec"
                  type="text"
                  value={minSecretary}
                  onChange={(e) => setMinSecretary(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="min-att" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                الحضور والمشاركون
              </label>
              <textarea
                id="min-att"
                rows={3}
                value={minAttendees}
                onChange={(e) => setMinAttendees(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="min-dec" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                بنود النقاش والقرارات المعتمدة
              </label>
              <textarea
                id="min-dec"
                rows={4}
                value={minDecisions}
                onChange={(e) => setMinDecisions(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="min-next" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                التوصيات ومتابعة التنفيذ
              </label>
              <textarea
                id="min-next"
                rows={2}
                value={minNextActions}
                onChange={(e) => setMinNextActions(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <TemplatePrintToolbar
              value={minPaper}
              defaultFormat="a4-portrait"
              compact
              inkSaver={inkSaver}
              onToggleInkSaver={onToggleInkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onOpenCalibration={onOpenCalibration}
              onChange={setMinPaper}
              onPrint={() =>
                void onPrintTemplate(
                  `محضر اجتماع (${minRef})`,
                  minutesRef.current,
                  minPaper
                )
              }
            />

            <button
              type="button"
              disabled={submitting}
              onClick={() => void onSaveMinutes()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
            >
              <Archive className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ المحضر في الأرشيف'}</span>
            </button>
          </div>

          <div className={`lg:col-span-7 ${previewPaneClass}`}>
            <DocumentDimensionFrame
              paperState={minPaper}
              pageCount={minPages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onAutoReduceScale={() => reducePaperScale(minPaper, setMinPaper)}
            >
              {renderMinutesSheets(minutesRef)}
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 3B: Administrative Decision / Official Assignment */}
      {activeTab === 'decision' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={`lg:col-span-5 ${editPaneClass} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              إصدار قرار إداري أو تكليف رسمي
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dec-ref" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  الرقم الإشاري
                </label>
                <input
                  id="dec-ref"
                  type="text"
                  value={decRef}
                  onChange={(e) => setDecRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="dec-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  تاريخ الصدور
                </label>
                <input
                  id="dec-date"
                  type="text"
                  value={decDate}
                  onChange={(e) => setDecDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="dec-num" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                رقم وتصنيف القرار
              </label>
              <input
                id="dec-num"
                type="text"
                value={decNumber}
                onChange={(e) => setDecNumber(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label htmlFor="dec-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                موضوع القرار / التكليف
              </label>
              <input
                id="dec-title"
                type="text"
                value={decTitle}
                onChange={(e) => setDecTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="dec-assignee" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                الجهة أو العضو المكلف بالتنفيذ
              </label>
              <input
                id="dec-assignee"
                type="text"
                value={decAssignee}
                onChange={(e) => setDecAssignee(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="dec-pre" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                الديباجة والاستناد التنظيمي
              </label>
              <textarea
                id="dec-pre"
                rows={3}
                value={decPreamble}
                onChange={(e) => setDecPreamble(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="dec-art" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                مواد القرار التنفيذية
              </label>
              <textarea
                id="dec-art"
                rows={4}
                value={decArticles}
                onChange={(e) => setDecArticles(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <TemplatePrintToolbar
              value={decPaper}
              defaultFormat="a4-portrait"
              compact
              inkSaver={inkSaver}
              onToggleInkSaver={onToggleInkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onOpenCalibration={onOpenCalibration}
              onChange={setDecPaper}
              onPrint={() =>
                void onPrintTemplate(
                  `${decNumber} (${decRef})`,
                  decisionRef.current,
                  decPaper
                )
              }
            />

            <button
              type="button"
              disabled={submitting}
              onClick={() => void onSaveDecision()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
            >
              <Archive className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ القرار في الأرشيف'}</span>
            </button>
          </div>

          <div className={`lg:col-span-7 ${previewPaneClass}`}>
            <DocumentDimensionFrame
              paperState={decPaper}
              pageCount={decPages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onAutoReduceScale={() => reducePaperScale(decPaper, setDecPaper)}
            >
              {renderDecisionSheets(decisionRef)}
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* TAB 4: Activity Budget / Advance Request A4 */}
      {activeTab === 'budget_request' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={`lg:col-span-5 ${editPaneClass} bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4`}>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
              استمارة طلب اعتماد ميزانية / سلفة نشاط
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bg-ref" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  الرقم الإشاري
                </label>
                <input
                  id="bg-ref"
                  type="text"
                  value={bgRef}
                  onChange={(e) => setBgRef(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="bg-date" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                  تاريخ الطلب
                </label>
                <input
                  id="bg-date"
                  type="text"
                  value={bgDate}
                  onChange={(e) => setBgDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bg-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                اللجنة الطالبة للمخصص
              </label>
              <select
                id="bg-comm"
                value={bgCommittee}
                onChange={(e) => setBgCommittee(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9]"
              >
                {committees.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bg-act" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                اسم النشاط أو المشروع
              </label>
              <input
                id="bg-act"
                type="text"
                value={bgActivityTitle}
                onChange={(e) => setBgActivityTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="bg-just" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                المبررات والأهداف التنفيذية
              </label>
              <textarea
                id="bg-just"
                rows={2}
                value={bgJustification}
                onChange={(e) => setBgJustification(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  بنود التكلفة التقديرية ({bgItems.length})
                </span>
                <button
                  type="button"
                  onClick={onAddBudgetRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إضافة بند</span>
                </button>
              </div>

              <div className="space-y-2">
                {bgItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] grid grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      value={item.label}
                      aria-label="وصف البند"
                      onChange={(e) => onUpdateBudgetRow(item.id, { label: e.target.value })}
                      className="col-span-6 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      aria-label="الكمية"
                      onChange={(e) =>
                        onUpdateBudgetRow(item.id, { quantity: Number(e.target.value) || 0 })
                      }
                      className="col-span-2 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1 text-xs font-mono-tabular text-center"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={item.unitPrice}
                      aria-label="سعر الوحدة"
                      onChange={(e) =>
                        onUpdateBudgetRow(item.id, { unitPrice: Number(e.target.value) || 0 })
                      }
                      className="col-span-3 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1 text-xs font-mono-tabular text-center"
                    />
                    <button
                      type="button"
                      disabled={bgItems.length <= 1}
                      onClick={() => onRemoveBudgetRow(item.id)}
                      aria-label={`حذف ${item.label}`}
                      className="col-span-1 flex justify-center text-[#B91C1C] dark:text-[#F87171] disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                <span>الإجمالي المطلوب اعتماده:</span>
                <span className="font-mono-tabular text-sm text-[#047857] dark:text-[#34D399]">
                  {budgetTotal.toFixed(2)} د.ل
                </span>
              </div>
            </div>

            <TemplatePrintToolbar
              value={bgPaper}
              defaultFormat="a4-portrait"
              compact
              inkSaver={inkSaver}
              onToggleInkSaver={onToggleInkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onOpenCalibration={onOpenCalibration}
              onChange={setBgPaper}
              onPrint={() =>
                void onPrintTemplate(
                  `طلب اعتماد ميزانية (${bgRef})`,
                  budgetRef.current,
                  bgPaper
                )
              }
            />

            {onSaveBudget && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void onSaveBudget()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
              >
                <Archive className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ طلب الميزانية في الأرشيف'}</span>
              </button>
            )}
          </div>

          <div className={`lg:col-span-7 ${previewPaneClass}`}>
            <DocumentDimensionFrame
              paperState={bgPaper}
              pageCount={bgPages.length}
              inkSaver={inkSaver}
              onOpenFullPreview={() => setFullPreviewOpen(true)}
              onAutoReduceScale={() => reducePaperScale(bgPaper, setBgPaper)}
            >
              {renderBudgetSheets(budgetRef)}
            </DocumentDimensionFrame>
          </div>
        </div>
      )}

      {/* Fullscreen distortion-free preview modal */}
      {activeTab === 'letterhead' && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={lhBlankMode ? `ورقة رسمية فارغة (${lhRef})` : `المراسلة الرسمية (${lhRef})`}
          paperState={lhPaper}
          pageCount={lhPages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(
              lhBlankMode ? `ورقة رسمية فارغة (${lhRef})` : `المراسلة الرسمية (${lhRef})`,
              letterheadRef.current,
              lhPaper
            )
          }
        >
          {renderLetterheadSheets()}
        </DocumentPreviewModal>
      )}

      {activeTab === 'minutes' && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={`محضر اجتماع رسمي (${minRef})`}
          paperState={minPaper}
          pageCount={minPages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(`محضر اجتماع (${minRef})`, minutesRef.current, minPaper)
          }
        >
          {renderMinutesSheets()}
        </DocumentPreviewModal>
      )}

      {activeTab === 'decision' && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={`${decNumber} (${decRef})`}
          paperState={decPaper}
          pageCount={decPages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(`${decNumber} (${decRef})`, decisionRef.current, decPaper)
          }
        >
          {renderDecisionSheets()}
        </DocumentPreviewModal>
      )}

      {activeTab === 'budget_request' && (
        <DocumentPreviewModal
          isOpen={fullPreviewOpen}
          onClose={() => setFullPreviewOpen(false)}
          title={`طلب اعتماد ميزانية (${bgRef})`}
          paperState={bgPaper}
          pageCount={bgPages.length}
          inkSaver={inkSaver}
          onToggleInkSaver={onToggleInkSaver}
          onPrint={() =>
            void onPrintTemplate(`طلب اعتماد ميزانية (${bgRef})`, budgetRef.current, bgPaper)
          }
        >
          {renderBudgetSheets()}
        </DocumentPreviewModal>
      )}
    </>
  );
}
