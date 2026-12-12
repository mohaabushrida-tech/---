import { Building2, Eye, Layers } from 'lucide-react';
import { useId, useState } from 'react';
import type { PrintFormatId } from '../utils/printSystem';
import { StageHallSignagePanels } from './studio/StageHallSignagePanels';
import {
  AcrylicDoorPlatePanel,
  StandsWayfindingPanels,
} from './studio/StandsWayfindingPanels';

type SignageFilter = 'all' | 'stage_hall' | 'stands_wayfinding';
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
  const [signageFilter, setSignageFilter] = useState<SignageFilter>('all');
  const [viewMode, setViewMode] = useState<SignageViewMode>('staged');
  const [showGuides, setShowGuides] = useState(!readOnlyShowcase);

  const isStaged = viewMode === 'staged';
  const showCropMarks = showGuides && !isStaged;

  return (
    <div className="space-y-6">
      {/* Control & View Mode Header */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              اللافتات المعمارية والبنرات المطبوعة · 7 قوالب ميدانية واقعية
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              منظومة اللافتات والمسرح والاستاندات والتوجيه الميداني
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              معاينة تركيبية واقعية داخل قاعة المسرح وبهو الكلية على حوامل الألمنيوم والأكريليك، مع الحفاظ على ملف التصدير المطبعي الصافي بأبعاده الحقيقية.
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
                <span>معاينة واقعية في الموقع</span>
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
                <span>{showGuides ? 'خطوط القص مفعلة' : 'خطوط القص والأمان'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
          {[
            { id: 'all' as SignageFilter, label: 'الكل (7 قوالب)' },
            { id: 'stage_hall' as SignageFilter, label: 'المسرح والقاعات والمداخل (4)' },
            { id: 'stands_wayfinding' as SignageFilter, label: 'الاستاندات والأبواب والتوجيه (3)' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSignageFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors ${
                signageFilter === f.id
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                  : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={signageFilter === 'stands_wayfinding' ? 'lg:col-span-6 space-y-6' : 'lg:col-span-7 space-y-6'}>
          {(signageFilter === 'all' || signageFilter === 'stage_hall') && (
            <StageHallSignagePanels
              uid={uid}
              isStaged={isStaged}
              showCropMarks={showCropMarks}
              readOnlyShowcase={readOnlyShowcase}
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
          <div className={signageFilter === 'stands_wayfinding' ? 'lg:col-span-6 space-y-6' : 'lg:col-span-5 space-y-6'}>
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
    </div>
  );
}
