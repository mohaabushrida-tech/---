/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: SignageStudioSection
 */
import { Building2, Eye, Layers, RotateCcw, Save } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  clearSignageDraft,
  loadSignageDraft,
  saveSignageDraft,
} from '../../utils/media/mediaCertificateWorkflow';
import type { PrintFormatId } from '../../utils/media/printSystem';
import { ExtraSignagePanels } from './ExtraSignagePanels';
import {
  SIGNAGE_STYLE_PRESETS,
  SignageOptionalMediaControls,
  type SignageDesignStyle,
} from './SignageStagePrimitives';
import { StageHallSignagePanels } from './StageHallSignagePanels';
import {
  AcrylicDoorPlatePanel,
  StandsWayfindingPanels,
} from './StandsWayfindingPanels';

type SignageFilter = 'all' | 'stage_hall' | 'stands_wayfinding' | 'tables_badges';
type SignageViewMode = 'staged' | 'press';

interface SignageStudioSectionProps {
  onPrintElement?: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void>;
  readOnlyShowcase?: boolean;
}

export function SignageStudioSection({
  onPrintElement,
  readOnlyShowcase = false,
}: SignageStudioSectionProps) {
  const uid = useId().replace(/:/g, '');
  const initialDraftRef = useRef(readOnlyShowcase ? null : loadSignageDraft());
  const hasMountedRef = useRef(false);
  const [signageFilter, setSignageFilter] = useState<SignageFilter>('all');
  const [viewMode, setViewMode] = useState<SignageViewMode>('staged');
  const [showGuides, setShowGuides] = useState(!readOnlyShowcase);
  const [designStyle, setDesignStyle] = useState<SignageDesignStyle>(
    () => initialDraftRef.current?.designStyle ?? 'navy_formal'
  );
  const [sponsorLogoUrl, setSponsorLogoUrl] = useState(
    () => initialDraftRef.current?.sponsorLogoUrl ?? ''
  );
  const [backdropPhotoUrl, setBackdropPhotoUrl] = useState(
    () => initialDraftRef.current?.backdropPhotoUrl ?? ''
  );
  const [backdropOpacity, setBackdropOpacity] = useState(
    () => initialDraftRef.current?.backdropOpacity ?? 62
  );
  const [draftSavedLabel, setDraftSavedLabel] = useState<string | null>(
    () => (initialDraftRef.current ? 'تم استعادة الإعدادات المحفوظة محلياً' : null)
  );

  useEffect(() => {
    if (readOnlyShowcase) return;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      const ok = saveSignageDraft({
        designStyle,
        sponsorLogoUrl,
        backdropPhotoUrl,
        backdropOpacity,
      });
      if (ok) {
        setDraftSavedLabel('تم حفظ الإعدادات محلياً');
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [readOnlyShowcase, designStyle, sponsorLogoUrl, backdropPhotoUrl, backdropOpacity]);

  const handleResetSignageDraft = () => {
    clearSignageDraft();
    setDesignStyle('navy_formal');
    setSponsorLogoUrl('');
    setBackdropPhotoUrl('');
    setBackdropOpacity(62);
    setDraftSavedLabel(null);
  };

  const isStaged = viewMode === 'staged';
  const showCropMarks = showGuides && !isStaged;

  return (
    <div className="space-y-6">
      {/* Unified Control & Style Header */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              9 قوالب ميدانية · 3 أنماط تصميم · حدود القص والأمان للمطبعة
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              اللافتات والمسرح والاستاندات وشارات الفعاليات
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              بدّل بين الأنماط اللونية وأضف شعار راعٍ أو صورة خلفية عند الحاجة، مع ضبط تلقائي للعناوين الطويلة وإظهار خطوط القص والأمان (Bleed &amp; Safe Zone) للمطبعة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
            <div className="flex flex-wrap sm:inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] w-full sm:w-auto gap-1 sm:gap-0">
              <button
                type="button"
                onClick={() => setViewMode('staged')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  viewMode === 'staged'
                    ? 'bg-white dark:bg-[#162D4C] text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>معاينة في الموقع</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('press')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  viewMode === 'press'
                    ? 'bg-white dark:bg-[#162D4C] text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                <span>قالب الطباعة والقص</span>
              </button>
            </div>

            {!readOnlyShowcase && viewMode === 'press' && (
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  showGuides
                    ? 'bg-[#F0F9FF] dark:bg-[#0284C7]/20 text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7]'
                    : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showGuides ? 'خطوط القص مفعلة' : 'إظهار خطوط القص'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Style Presets + Optional Media Row */}
        {!readOnlyShowcase && (
          <div className="space-y-3 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  نمط التصميم:
                </span>
                {SIGNAGE_STYLE_PRESETS.map((st) => {
                  const active = st.id === designStyle;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setDesignStyle(st.id)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                          : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#E2E8F0] dark:border-[#203959]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-white/40 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${st.bgStart} 50%, ${st.accent} 50%)`,
                        }}
                        aria-hidden="true"
                      />
                      <span>{st.label}</span>
                    </button>
                  );
                })}
              </div>

              {(draftSavedLabel ||
                designStyle !== 'navy_formal' ||
                sponsorLogoUrl ||
                backdropPhotoUrl ||
                backdropOpacity !== 62) && (
                <div className="flex items-center gap-2 text-[11px]">
                  {draftSavedLabel && (
                    <span className="inline-flex items-center gap-1 text-[#047857] dark:text-[#34D399] font-medium">
                      <Save className="w-3 h-3" aria-hidden="true" />
                      <span>{draftSavedLabel}</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleResetSignageDraft}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>إعادة ضبط الإعدادات</span>
                  </button>
                </div>
              )}
            </div>

            <SignageOptionalMediaControls
              sponsorLogoUrl={sponsorLogoUrl}
              onSponsorLogoChange={setSponsorLogoUrl}
              backdropPhotoUrl={backdropPhotoUrl}
              onBackdropPhotoChange={setBackdropPhotoUrl}
              backdropOpacity={backdropOpacity}
              onBackdropOpacityChange={setBackdropOpacity}
            />
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
          {[
            { id: 'all' as SignageFilter, label: 'الكل (9)' },
            { id: 'stage_hall' as SignageFilter, label: 'المسرح والقاعات والمداخل (4)' },
            { id: 'stands_wayfinding' as SignageFilter, label: 'الاستاندات والأبواب والتوجيه (3)' },
            { id: 'tables_badges' as SignageFilter, label: 'بطاقات الطاولة والشارات (2)' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSignageFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                signageFilter === f.id
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                  : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {(signageFilter === 'all' ||
        signageFilter === 'stage_hall' ||
        signageFilter === 'stands_wayfinding') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            className={
              signageFilter === 'stands_wayfinding'
                ? 'lg:col-span-6 space-y-6'
                : 'lg:col-span-7 space-y-6'
            }
          >
            {(signageFilter === 'all' || signageFilter === 'stage_hall') && (
              <StageHallSignagePanels
                uid={uid}
                isStaged={isStaged}
                showCropMarks={showCropMarks}
                readOnlyShowcase={readOnlyShowcase}
                designStyle={designStyle}
                sponsorLogoUrl={sponsorLogoUrl}
                backdropPhotoUrl={backdropPhotoUrl}
                backdropOpacity={backdropOpacity}
                onPrintElement={onPrintElement}
              />
            )}

            {(signageFilter === 'all' || signageFilter === 'stands_wayfinding') && (
              <AcrylicDoorPlatePanel
                uid={uid}
                isStaged={isStaged}
                showCropMarks={showCropMarks}
                readOnlyShowcase={readOnlyShowcase}
                onPrintElement={onPrintElement}
              />
            )}
          </div>

          {(signageFilter === 'all' || signageFilter === 'stands_wayfinding') && (
            <div
              className={
                signageFilter === 'stands_wayfinding'
                  ? 'lg:col-span-6 space-y-6'
                  : 'lg:col-span-5 space-y-6'
              }
            >
              <StandsWayfindingPanels
                uid={uid}
                isStaged={isStaged}
                showCropMarks={showCropMarks}
                readOnlyShowcase={readOnlyShowcase}
                onPrintElement={onPrintElement}
              />
            </div>
          )}
        </div>
      )}

      {(signageFilter === 'all' || signageFilter === 'tables_badges') && (
        <ExtraSignagePanels
          uid={uid}
          isStaged={isStaged}
          showCropMarks={showCropMarks}
          readOnlyShowcase={readOnlyShowcase}
          designStyle={designStyle}
          sponsorLogoUrl={sponsorLogoUrl}
          backdropPhotoUrl={backdropPhotoUrl}
          backdropOpacity={backdropOpacity}
          onPrintElement={onPrintElement}
        />
      )}
    </div>
  );
}
