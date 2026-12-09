import { Check, Hexagon, ShieldCheck, Sparkles } from 'lucide-react';
import type {
  HomeCardRadiusStyle,
  HomeChromeStyle,
  HomeDisplaySystem,
  HomeGradientBlendMode,
  HomeThemePresetId,
} from '../../types/itsu';
import {
  HOME_DISPLAY_SYSTEMS,
  HOME_GRADIENT_PRESETS,
  HOME_THEME_PRESETS,
} from '../../utils/homeConfig';
import { SAFE_DEFAULT_BRAND, type ResolvedPreviewTokens } from './customizerTypes';

interface ThemeGradientTabProps {
  themePresetId: HomeThemePresetId;
  gradientBlendMode: HomeGradientBlendMode;
  displaySystem: HomeDisplaySystem;
  chromeStyle: HomeChromeStyle;
  cardRadius: HomeCardRadiusStyle;
  previewTokens: ResolvedPreviewTokens;
  contrastRatioPrimaryOnBg: number;
  onApplyPreset: (presetId: Exclude<HomeThemePresetId, 'custom'>) => void;
  onSelectGradientBlend: (mode: HomeGradientBlendMode) => void;
  onSelectDisplaySystem: (system: HomeDisplaySystem) => void;
  onSelectChromeStyle: (style: HomeChromeStyle) => void;
  onSelectCardRadius: (radius: HomeCardRadiusStyle) => void;
}

export function ThemeGradientTab({
  themePresetId,
  gradientBlendMode,
  displaySystem,
  chromeStyle,
  cardRadius,
  previewTokens,
  contrastRatioPrimaryOnBg,
  onApplyPreset,
  onSelectGradientBlend,
  onSelectDisplaySystem,
  onSelectChromeStyle,
  onSelectCardRadius,
}: ThemeGradientTabProps) {
  return (
    <>
      {/* Curated Portal Display System Selector */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] inline-flex items-center gap-1.5">
              <Hexagon className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <span>اختيار نظام العرض العام للموقع</span>
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              اختر الصيغة البصرية التي يظهر بها الاتحاد أمام الطلبة والزوار في البوابة الرئيسية ومعرض الصور.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-[#F0F9FF] border border-[#BAE6FD] text-[11px] font-bold text-[#0369A1]">
            {HOME_DISPLAY_SYSTEMS.find((s) => s.id === displaySystem)?.label.split(' (')[0]}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {HOME_DISPLAY_SYSTEMS.map((sys) => {
            const selected = displaySystem === sys.id;
            return (
              <button
                key={sys.id}
                type="button"
                onClick={() => onSelectDisplaySystem(sys.id)}
                aria-pressed={selected}
                className={`text-right rounded-xl border p-4 transition-colors space-y-2 ${
                  selected
                    ? 'border-[#0284C7] bg-[#F0F9FF] ring-1 ring-[#0284C7]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-xs sm:text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                    <span>{sys.label}</span>
                    {selected && <Check className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      selected
                        ? 'bg-[#0F172A] text-white'
                        : 'bg-white border border-[#E2E8F0] text-[#475569]'
                    }`}
                  >
                    {sys.badge}
                  </span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">{sys.description}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] font-semibold text-[#0369A1]">
                  {sys.highlights.map((item) => (
                    <span key={item} className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 60 / 30 / 10 Color Distribution Visualizer */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
              توزيع ألوان الهوية البصرية (60% محايد · 30% أساسي · 10% فرعي)
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              يتماشى الموقع بالكامل مع هذه النسب في الخلفية، الترويسة والتذييل، والأزرار.
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
              contrastRatioPrimaryOnBg >= 4.5
                ? 'bg-[#ECFDF5] text-[#047857]'
                : 'bg-[#FFFBEB] text-[#B45309]'
            }`}
          >
            تباين النصوص: {contrastRatioPrimaryOnBg.toFixed(1)}:1
          </span>
        </div>

        {/* Live 60/30/10 Ratio Bar */}
        <div className="h-9 rounded-lg overflow-hidden border border-[#CBD5E1] flex text-[11px] font-bold">
          <div
            className="w-[60%] flex items-center justify-center border-l border-[#E2E8F0]"
            style={{
              backgroundColor: previewTokens.bgHex,
              color: previewTokens.primaryHex,
            }}
          >
            60% محايد ({previewTokens.bgHex})
          </div>
          <div
            className="w-[30%] flex items-center justify-center"
            style={{
              backgroundColor: previewTokens.primaryHex,
              color: previewTokens.primaryContrastTextHex,
            }}
          >
            30% أساسي
          </div>
          <div
            className="w-[10%] flex items-center justify-center"
            style={{
              backgroundColor: previewTokens.interactiveHex,
              color: previewTokens.interactiveContrastTextHex,
            }}
          >
            10%
          </div>
        </div>

        {/* Unified Visual Identity Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {HOME_THEME_PRESETS.map((preset) => {
            const selected = themePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                aria-pressed={selected}
                className={`text-right rounded-xl border p-3 transition-colors flex items-start justify-between gap-2.5 ${
                  selected
                    ? 'border-[#0284C7] bg-[#F0F9FF] ring-1 ring-[#0284C7]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#94A3B8]'
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-display text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                    <span>{preset.label}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />}
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    {preset.description}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0 pt-0.5" aria-hidden="true">
                  <span
                    className="w-4 h-4 rounded-sm border border-[#CBD5E1]"
                    style={{ backgroundColor: preset.neutralColorHex }}
                  />
                  <span
                    className="w-4 h-4 rounded-sm border border-[#CBD5E1]"
                    style={{ backgroundColor: preset.primaryColorHex }}
                  />
                  <span
                    className="w-4 h-4 rounded-sm border border-[#CBD5E1]"
                    style={{ backgroundColor: preset.secondaryColorHex }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Multi-Color Gradient Blending Selector (Official PDF Palette) */}
        <div className="pt-3 border-t border-[#F1F5F9] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-xs sm:text-sm font-bold text-[#0F172A] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>نظام الدمج اللوني المتدرج (ضمن ألوان الهوية الرسمية)</span>
              </h4>
              <p className="text-[11px] text-[#475569] mt-0.5">
                اختر أسلوب مزج الكحلي والأزرق التقني والزمردي عبر الترحيب ومؤشرات الإنجاز والتذييل.
              </p>
            </div>
            <span className="font-mono-tabular text-[11px] font-bold text-[#0369A1]">
              #0F172A · #0284C7 · #10B981
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {HOME_GRADIENT_PRESETS.map((blend) => {
              const selected = gradientBlendMode === blend.id;
              return (
                <button
                  key={blend.id}
                  type="button"
                  onClick={() => onSelectGradientBlend(blend.id)}
                  aria-pressed={selected}
                  className={`text-right rounded-xl border p-3 transition-colors space-y-2 ${
                    selected
                      ? 'border-[#0284C7] bg-[#F0F9FF] ring-1 ring-[#0284C7]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#94A3B8]'
                  }`}
                >
                  <div
                    className="h-8 rounded-lg border border-white/25 px-2.5 flex items-center justify-between text-[10px] font-bold text-white"
                    style={{ backgroundImage: blend.swatchCss }}
                  >
                    <span className="truncate">{blend.label}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" aria-hidden="true" />}
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    {blend.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Live Applied Gradient Preview Strip */}
          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/60 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A]">
                معاينة المزج المطبق حالياً على الترويسة ومؤشرات التقدم
              </span>
              <span className="font-mono-tabular text-[11px] font-bold text-[#047857]">
                تباين آمن WCAG AA
              </span>
            </div>
            <div
              className="h-8 rounded-lg border border-white/25 px-3 flex items-center justify-between text-[11px] font-bold text-white"
              style={{ backgroundImage: previewTokens.heroGradientCss }}
            >
              <span>التدرج الرئيسي للواجهة</span>
              <span className="font-mono-tabular text-[#6EE7B7]">#10B981 · #0284C7 · #0F172A</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-white border border-[#E2E8F0]">
              <div
                className="h-full w-3/4 rounded-full"
                style={{ backgroundImage: previewTokens.accentBarGradientCss }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Header/Footer Chrome & Surface Radius + Brand Identity Metadata */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2.5">
          حضور الهوية في الشريط العلوي والتذييل والزوايا
        </h3>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#334155]">نمط الشريط العلوي والتذييل:</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'primary_footer',
                  title: 'ترويسة فاتحة + تذييل أساسي',
                  desc: 'التوزيع المتوازن 60/30/10 الافتراضي',
                },
                {
                  id: 'dual_primary',
                  title: 'ترويسة وتذييل بالتدرج الرسمي',
                  desc: 'حضور قوي للهوية في أعلى وأسفل الموقع',
                },
                {
                  id: 'light_clean',
                  title: 'فاتح ناعم بالكامل',
                  desc: 'خلفية بيضاء هادئة في الأعلى والأسفل',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectChromeStyle(opt.id)}
                className={`p-3 rounded-xl border text-right transition-colors ${
                  chromeStyle === opt.id
                    ? 'border-[#0284C7] bg-[#F0F9FF] ring-1 ring-[#0284C7]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white'
                }`}
              >
                <div className="text-xs font-bold text-[#0F172A]">{opt.title}</div>
                <div className="text-[11px] text-[#475569] mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
          <div className="text-xs font-semibold text-[#334155]">انحناء زوايا البطاقات:</div>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: 'sharp', title: 'هندسي محدد', cls: 'rounded-md' },
                { id: 'balanced', title: 'متوازن (افتراضي)', cls: 'rounded-xl' },
                { id: 'soft', title: 'ناعم حديث', cls: 'rounded-2xl' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectCardRadius(r.id)}
                className={`p-2.5 border text-center text-xs font-bold transition-colors ${r.cls} ${
                  cardRadius === r.id
                    ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0369A1]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                }`}
              >
                {r.title}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#334155]">
            <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
            <span>
              الهوية المؤسسية المرتبطة:{' '}
              <strong className="text-[#0F172A]">
                {SAFE_DEFAULT_BRAND.unionName} ({SAFE_DEFAULT_BRAND.unionCode})
              </strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onApplyPreset('academic_sky');
              onSelectGradientBlend('tri_brand');
            }}
            className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-white text-[11px] font-semibold text-[#0F172A]"
          >
            ضبط الهوية والتدرج الرسمي لـ ITSU
          </button>
        </div>
      </section>
    </>
  );
}
