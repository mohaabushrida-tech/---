/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: SectionVisualBanner
 */
import type { LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { HomeGradientBlendMode, NavSection } from '../../types/itsu';
import { resolveSectionVisualProfile } from '../../utils/portal/sectionTheme';

interface SectionVisualBannerProps {
  section: NavSection;
  icon: LucideIcon;
  blendMode?: HomeGradientBlendMode;
  kickerOverride?: string;
  titleOverride?: string;
  subtitleOverride?: string;
  rightSlot?: ReactNode;
  children?: ReactNode;
}

export function SectionVisualBanner({
  section,
  icon: Icon,
  blendMode = 'tri_brand',
  kickerOverride,
  titleOverride,
  subtitleOverride,
  rightSlot,
  children,
}: SectionVisualBannerProps) {
  const profile = resolveSectionVisualProfile(section, blendMode);
  const bannerCssVars = {
    '--itsu-banner-bg': profile.editorialGradientCss,
    '--itsu-banner-bg-dark': profile.darkEditorialGradientCss,
    '--itsu-banner-border': profile.softBorderColor,
    '--itsu-banner-border-dark': profile.darkSoftBorderColor,
  } as CSSProperties;

  if (profile.headerVariant === 'compact_workspace') {
    return (
      <header
        className="itsu-banner-workspace relative overflow-hidden rounded-xl border shadow-[0_3px_14px_rgba(2,132,199,0.07)]"
        style={bannerCssVars}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
          style={{ backgroundImage: profile.accentBarGradientCss }}
          aria-hidden="true"
        />
        <div className="relative px-4 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 max-w-3xl">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
              style={{ backgroundImage: profile.badgeGradientCss }}
              aria-hidden="true"
            >
              <Icon className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className={`text-[11px] font-bold ${profile.kickerTextClass}`}>
                {kickerOverride ?? profile.kicker}
              </div>
              <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                {titleOverride ?? profile.title}
              </h1>
              <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
                {subtitleOverride ?? profile.subtitle}
              </p>
            </div>
          </div>

          {rightSlot && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightSlot}</div>}
        </div>

        {children && (
          <div className="itsu-banner-subbar relative border-t px-4 py-3 sm:px-6">
            {children}
          </div>
        )}
      </header>
    );
  }

  if (profile.headerVariant === 'editorial_tint') {
    return (
      <header
        className="itsu-banner-editorial relative overflow-hidden rounded-xl sm:rounded-2xl border shadow-[0_6px_22px_rgba(2,132,199,0.08)]"
        style={bannerCssVars}
      >
        <div
          className="pointer-events-none absolute top-0 left-0 w-72 h-72 itsu-hex-grid-sky opacity-75"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1"
          style={{ backgroundImage: profile.accentBarGradientCss }}
          aria-hidden="true"
        />

        <div className="relative px-4 py-4 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-5">
          <div className="flex items-start gap-3 sm:gap-4 max-w-3xl">
            <div
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 text-white shadow-md"
              style={{ backgroundImage: profile.badgeGradientCss }}
              aria-hidden="true"
            >
              <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="space-y-1">
              <div className={`text-xs font-bold ${profile.kickerTextClass}`}>
                {kickerOverride ?? profile.kicker}
              </div>
              <h1 className="font-display text-xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] leading-tight">
                {titleOverride ?? profile.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
                {subtitleOverride ?? profile.subtitle}
              </p>
            </div>
          </div>

          {rightSlot && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightSlot}</div>}
        </div>

        {children && (
          <div className="itsu-banner-subbar relative border-t backdrop-blur-xs px-4 py-3 sm:px-7 sm:py-3.5">
            {children}
          </div>
        )}
      </header>
    );
  }

  return (
    <header
      className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-white/15 shadow-[0_8px_28px_rgba(15,23,42,0.14)] dark:shadow-[0_10px_32px_rgba(2,6,23,0.5)] text-white"
      style={{ backgroundImage: profile.gradientCss }}
    >
      {/* Subtle geometric hex accent mesh */}
      <div
        className="pointer-events-none absolute top-0 left-0 w-72 h-72 itsu-hex-grid opacity-60"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1"
        style={{ backgroundImage: profile.accentBarGradientCss }}
        aria-hidden="true"
      />

      <div className="relative px-4 py-4 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-5">
        <div className="flex items-start gap-3 sm:gap-4 max-w-3xl">
          <div
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl border border-white/25 flex items-center justify-center shrink-0 shadow-inner"
            style={{ backgroundImage: profile.badgeGradientCss }}
            aria-hidden="true"
          >
            <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </div>
          <div className="space-y-1">
            <div className={`text-xs font-semibold ${profile.kickerTextClass}`}>
              {kickerOverride ?? profile.kicker}
            </div>
            <h1 className="font-display text-xl sm:text-3xl font-extrabold text-white leading-tight">
              {titleOverride ?? profile.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#E2E8F0] leading-relaxed max-w-2xl">
              {subtitleOverride ?? profile.subtitle}
            </p>
          </div>
        </div>

        {rightSlot && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightSlot}</div>}
      </div>

      {children && (
        <div className="relative border-t border-white/15 bg-black/15 px-4 py-3 sm:px-7 sm:py-3.5">
          {children}
        </div>
      )}
    </header>
  );
}
