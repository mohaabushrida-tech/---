/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: SectionsDensityTab
 */
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import type {
  HomeCardRadiusStyle,
  HomeDisplaySystem,
  HomeMediaLayout,
  HomeSectionHeadingOverride,
  HomeSectionKey,
} from '../../types/itsu';
import { HOME_DISPLAY_SYSTEMS, HOME_SECTION_META } from '../../utils/portal/homeConfig';

interface SectionsDensityTabProps {
  hideEmptyPublicSections: boolean;
  visibleSections: Record<HomeSectionKey, boolean>;
  sectionOrder: HomeSectionKey[];
  sectionHeadings: Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>>;
  expandedHeadingKey: HomeSectionKey | null;
  displaySystem: HomeDisplaySystem;
  cardRadius: HomeCardRadiusStyle;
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
  onSelectDisplaySystem: (system: HomeDisplaySystem) => void;
  onSelectCardRadius: (radius: HomeCardRadiusStyle) => void;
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
  displaySystem,
  cardRadius,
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
  onSelectDisplaySystem,
  onSelectCardRadius,
  onChangeMediaLayout,
  onChangeNewsLimit,
  onChangeEventsLimit,
  onChangeCommitteesLimit,
  onChangeMediaLimit,
  onChangeShowCommitteeSupervisor,
}: SectionsDensityTabProps) {
  return (
    <>
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            ترتيب الأقسام وإخفاؤها وتعديل عناوينها
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            رتّب الأقسام أو غيّر عناوينها الرئيسية حسب أولويات الاتحاد.
          </p>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0A2E25] border border-[#A7F3D0] dark:border-[#1B5E4B] text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={hideEmptyPublicSections}
            onChange={(e) => onChangeHideEmpty(e.target.checked)}
            className="mt-0.5 rounded border-[#10B981]"
          />
          <div>
            <div className="font-bold text-[#065F46] dark:text-[#6EE7B7]">
              إخفاء الأقسام الفارغة تلقائياً عن الطلبة والزوار
            </div>
            <div className="text-[11px] text-[#047857] dark:text-[#A7F3D0] mt-0.5">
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
                    ? 'border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102036]'
                    : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1726] opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                        0{index + 1}
                      </span>
                      <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {customHeading?.title?.trim() || meta.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">{meta.description}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleHeadingKey(key)}
                      className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E] hover:bg-white dark:hover:bg-[#18304E] text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]"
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
                      className="w-8 h-8 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#13263E] hover:bg-[#F8FAFC] dark:hover:bg-[#18304E] disabled:opacity-35 flex items-center justify-center text-[#334155] dark:text-[#CBD5E1]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sectionOrder.length - 1}
                      onClick={() => onMoveSection(key, 'down')}
                      aria-label={`تحريك قسم ${meta.label} للأسفل`}
                      className="w-8 h-8 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#13263E] hover:bg-[#F8FAFC] dark:hover:bg-[#18304E] disabled:opacity-35 flex items-center justify-center text-[#334155] dark:text-[#CBD5E1]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSectionVisibility(key)}
                      aria-pressed={visible}
                      className={`min-w-[78px] h-8 inline-flex items-center justify-center gap-1 px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                        visible
                          ? 'bg-[#ECFDF5] dark:bg-[#0A2E25] border-[#A7F3D0] dark:border-[#1B5E4B] text-[#047857] dark:text-[#6EE7B7]'
                          : 'bg-white dark:bg-[#13263E] border-[#CBD5E1] dark:border-[#203959] text-[#64748B] dark:text-[#94A3B8]'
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
                  <div className="pt-2 border-t border-[#F1F5F9] dark:border-[#203959] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                        السطر التمهيدي فوق العنوان
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={customHeading?.kicker ?? ''}
                        placeholder={meta.defaultKicker}
                        onChange={(e) => onUpdateSectionHeading(key, { kicker: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                        عنوان القسم
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={customHeading?.title ?? ''}
                        placeholder={meta.defaultTitle}
                        onChange={(e) => onUpdateSectionHeading(key, { title: e.target.value })}
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] border-b border-[#E2E8F0] dark:border-[#203959] pb-2.5">
          كثافة العرض وتخطيط معرض الصور واللجان
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
            <span>عدد الأخبار</span>
            <select
              value={newsLimit}
              onChange={(e) => onChangeNewsLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            >
              {[1, 2, 3, 4, 6].map((n) => (
                <option key={n} value={n}>
                  {n} أخبار
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
            <span>عدد الفعاليات</span>
            <select
              value={eventsLimit}
              onChange={(e) => onChangeEventsLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            >
              {[1, 2, 3, 4, 6].map((n) => (
                <option key={n} value={n}>
                  {n} فعاليات
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
            <span>عدد اللجان</span>
            <select
              value={committeesLimit}
              onChange={(e) => onChangeCommitteesLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            >
              <option value={3}>3 لجان</option>
              <option value={6}>6 لجان</option>
              <option value={12}>جميع اللجان (حتى 12)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
            <span>صور المعرض</span>
            <select
              value={mediaLimit}
              onChange={(e) => onChangeMediaLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            >
              {[3, 5, 6, 9].map((n) => (
                <option key={n} value={n}>
                  {n} صور
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#F1F5F9] dark:border-[#203959]">
          <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">نمط عرض معرض الصور:</div>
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
                    ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#7DD3FC]'
                    : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E] text-[#334155] dark:text-[#CBD5E1]'
                }`}
              >
                {m.title}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#F1F5F9] dark:border-[#203959]">
          <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">النمط البنيوي والنقوش للواجهة (بدون تغيير الألوان):</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {HOME_DISPLAY_SYSTEMS.map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => onSelectDisplaySystem(sys.id)}
                className={`p-2.5 rounded-xl border text-right transition-colors ${
                  displaySystem === sys.id
                    ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0C2A44] ring-1 ring-[#0284C7]'
                    : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E]'
                }`}
              >
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{sys.label}</div>
                <div className="text-[10px] text-[#0369A1] dark:text-[#38BDF8] mt-0.5 font-semibold">{sys.badge}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#F1F5F9] dark:border-[#203959]">
          <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">انحناء حواف البطاقات:</div>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: 'sharp', title: 'حواف هندسية حادة' },
                { id: 'balanced', title: 'انحناء متوازن (قياسي)' },
                { id: 'soft', title: 'انحناء ناعم' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectCardRadius(r.id)}
                className={`p-2 rounded-xl border text-center text-xs font-bold transition-colors ${
                  cardRadius === r.id
                    ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#7DD3FC]'
                    : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E] text-[#334155] dark:text-[#CBD5E1]'
                }`}
              >
                {r.title}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2.5 pt-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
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
