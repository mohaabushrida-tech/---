import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import type {
  HomeMediaLayout,
  HomeSectionHeadingOverride,
  HomeSectionKey,
} from '../../types/itsu';
import { HOME_SECTION_META } from '../../utils/homeConfig';

interface SectionsDensityTabProps {
  hideEmptyPublicSections: boolean;
  visibleSections: Record<HomeSectionKey, boolean>;
  sectionOrder: HomeSectionKey[];
  sectionHeadings: Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>>;
  expandedHeadingKey: HomeSectionKey | null;
  mediaLayout: HomeMediaLayout;
  newsLimit: number;
  eventsLimit: number;
  committeesLimit: number;
  mediaLimit: number;
  showCommitteeSupervisor: boolean;
  onChangeHideEmpty: (hide: boolean) => void;
  onToggleHeadingKey: (key: HomeSectionKey) => void;
  onMoveSection: (key: HomeSectionKey, dir: 'up' | 'down') => void;
  onToggleSectionVisibility: (key: HomeSectionKey) => void;
  onUpdateSectionHeading: (key: HomeSectionKey, patch: Partial<HomeSectionHeadingOverride>) => void;
  onChangeMediaLayout: (layout: HomeMediaLayout) => void;
  onChangeNewsLimit: (limit: number) => void;
  onChangeEventsLimit: (limit: number) => void;
  onChangeCommitteesLimit: (limit: number) => void;
  onChangeMediaLimit: (limit: number) => void;
  onChangeShowCommitteeSupervisor: (show: boolean) => void;
}

export function SectionsDensityTab({
  hideEmptyPublicSections,
  visibleSections,
  sectionOrder,
  sectionHeadings,
  expandedHeadingKey,
  mediaLayout,
  newsLimit,
  eventsLimit,
  committeesLimit,
  mediaLimit,
  showCommitteeSupervisor,
  onChangeHideEmpty,
  onToggleHeadingKey,
  onMoveSection,
  onToggleSectionVisibility,
  onUpdateSectionHeading,
  onChangeMediaLayout,
  onChangeNewsLimit,
  onChangeEventsLimit,
  onChangeCommitteesLimit,
  onChangeMediaLimit,
  onChangeShowCommitteeSupervisor,
}: SectionsDensityTabProps) {
  return (
    <>
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="border-b border-[#E2E8F0] pb-3">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
            ترتيب الأقسام وإخفاؤها وتعديل عناوينها
          </h3>
          <p className="text-xs text-[#475569] mt-0.5">
            رتّب الأقسام أو غيّر عناوينها الرئيسية حسب أولويات الاتحاد.
          </p>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={hideEmptyPublicSections}
            onChange={(e) => onChangeHideEmpty(e.target.checked)}
            className="mt-0.5 rounded border-[#10B981]"
          />
          <div>
            <div className="font-bold text-[#065F46]">
              إخفاء الأقسام الفارغة تلقائياً عن الطلبة والزوار
            </div>
            <div className="text-[11px] text-[#047857] mt-0.5">
              يمنع ظهور مربعات فارغة كبيرة عندما لا يتوفر محتوى منشور بعد.
            </div>
          </div>
        </label>

        <div className="space-y-2.5">
          {sectionOrder.map((key, index) => {
            const meta = HOME_SECTION_META[key];
            const visible = visibleSections[key];
            const customHeading = sectionHeadings[key];
            const isHeadingOpen = expandedHeadingKey === key;

            return (
              <div
                key={key}
                className={`rounded-xl border p-3 transition-colors space-y-2.5 ${
                  visible
                    ? 'border-[#E2E8F0] bg-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-[11px] font-bold text-[#64748B]">
                        0{index + 1}
                      </span>
                      <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A]">
                        {customHeading?.title?.trim() || meta.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#475569] truncate">{meta.description}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleHeadingKey(key)}
                      className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-[11px] font-semibold text-[#334155]"
                    >
                      <span>العنوان</span>
                      {isHeadingOpen ? (
                        <ChevronUp className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3 h-3" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMoveSection(key, 'up')}
                      aria-label={`تحريك قسم ${meta.label} للأعلى`}
                      className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] disabled:opacity-35 flex items-center justify-center text-[#334155]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sectionOrder.length - 1}
                      onClick={() => onMoveSection(key, 'down')}
                      aria-label={`تحريك قسم ${meta.label} للأسفل`}
                      className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] disabled:opacity-35 flex items-center justify-center text-[#334155]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSectionVisibility(key)}
                      aria-pressed={visible}
                      className={`min-w-[78px] h-8 inline-flex items-center justify-center gap-1 px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                        visible
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                          : 'bg-white border-[#CBD5E1] text-[#64748B]'
                      }`}
                    >
                      {visible ? (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>ظاهر</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>مخفي</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isHeadingOpen && (
                  <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                        السطر التمهيدي فوق العنوان
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={customHeading?.kicker ?? ''}
                        placeholder={meta.defaultKicker}
                        onChange={(e) => onUpdateSectionHeading(key, { kicker: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                        عنوان القسم
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={customHeading?.title ?? ''}
                        placeholder={meta.defaultTitle}
                        onChange={(e) => onUpdateSectionHeading(key, { title: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2.5">
          كثافة العرض وتخطيط معرض الصور واللجان
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="space-y-1 text-xs font-semibold text-[#334155]">
            <span>عدد الأخبار</span>
            <select
              value={newsLimit}
              onChange={(e) => onChangeNewsLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
            >
              {[1, 2, 3, 4, 6].map((n) => (
                <option key={n} value={n}>
                  {n} أخبار
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-[#334155]">
            <span>عدد الفعاليات</span>
            <select
              value={eventsLimit}
              onChange={(e) => onChangeEventsLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
            >
              {[1, 2, 3, 4, 6].map((n) => (
                <option key={n} value={n}>
                  {n} فعاليات
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-[#334155]">
            <span>عدد اللجان</span>
            <select
              value={committeesLimit}
              onChange={(e) => onChangeCommitteesLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
            >
              <option value={3}>3 لجان</option>
              <option value={6}>6 لجان</option>
              <option value={12}>جميع اللجان (حتى 12)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-[#334155]">
            <span>صور المعرض</span>
            <select
              value={mediaLimit}
              onChange={(e) => onChangeMediaLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
            >
              {[3, 5, 6, 9].map((n) => (
                <option key={n} value={n}>
                  {n} صور
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
          <div className="text-xs font-semibold text-[#334155]">نمط عرض معرض الصور:</div>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: 'editorial', title: 'صورة غلاف رئيسية + شبكة' },
                { id: 'grid', title: 'شبكة ثنائية متساوية' },
                { id: 'compact', title: 'شبكة ثلاثية مدمجة' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMediaLayout(m.id)}
                className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-colors ${
                  mediaLayout === m.id
                    ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0369A1]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                }`}
              >
                {m.title}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2.5 pt-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={showCommitteeSupervisor}
            onChange={(e) => onChangeShowCommitteeSupervisor(e.target.checked)}
            className="rounded border-[#94A3B8]"
          />
          <span>عرض اسم المشرف / المنسق في بطاقات اللجان (عند إخفائه يعرض الهدف السنوي)</span>
        </label>
      </section>
    </>
  );
}
