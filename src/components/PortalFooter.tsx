import type { BrandIdentityConfig, NavSection } from '../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../utils/cardVerification';

interface PortalFooterProps {
  activeSection?: NavSection;
  usePrimaryFooter: boolean;
  footerSummary: string;
  brandIdentity?: BrandIdentityConfig;
}

const WORKSPACE_SECTIONS = new Set<NavSection>([
  'tasks',
  'committees_admin',
  'media_admin',
  'media_studio',
  'official_templates',
  'dashboard',
]);

export function PortalFooter({
  activeSection = 'overview',
  usePrimaryFooter,
  footerSummary,
  brandIdentity,
}: PortalFooterProps) {
  const resolvedEmail = brandIdentity?.officialEmail || 'itsu@fit.sebhau.edu.ly';
  const resolvedDomain =
    brandIdentity?.officialDomain &&
    !['it.sebhau.edu.ly/itsu', 'union.institution.edu'].includes(
      brandIdentity.officialDomain.trim()
    )
      ? brandIdentity.officialDomain
      : OFFICIAL_PORTAL_DISPLAY;

  if (WORKSPACE_SECTIONS.has(activeSection)) {
    return (
      <footer className="mt-8 border-t border-[#E2E8F0] dark:border-[#203959] bg-white/70 dark:bg-[#0C192C]/70">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <span>
            منصة العمل التنفيذية — اتحاد طلبة كلية تقنية المعلومات · جامعة سبها
          </span>
          <span dir="ltr" className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
            {resolvedEmail}
          </span>
        </div>
      </footer>
    );
  }

  if (activeSection !== 'overview') {
    return (
      <footer className="mt-10 border-t border-[#C8DFEF] dark:border-[#203959] bg-gradient-to-l from-[#EEF7FF]/80 via-white/70 to-[#ECFDF5]/80 dark:from-[#0C2138]/90 dark:via-[#0E1C2F]/90 dark:to-[#0A2925]/90 backdrop-blur-xs">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
          <span>
            اتحاد طلبة كلية تقنية المعلومات — جامعة سبها © {new Date().getFullYear()} · تصميم وتطوير: محمد أبوشريدة
          </span>
          <div className="font-mono-tabular flex flex-wrap items-center justify-center gap-2 text-[#0369A1] dark:text-[#38BDF8]">
            <span dir="ltr" className="inline-block">
              {resolvedEmail}
            </span>
            <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#64748B]">
              ·
            </span>
            <span dir="ltr" className="inline-block">
              {resolvedDomain}
            </span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={`mt-14 border-t ${
        usePrimaryFooter
          ? 'itsu-gradient-bg border-white/15'
          : 'itsu-panel-tinted border-[#C8DFEF] itsu-neutral-text'
      }`}
    >
      <div className="h-[3px] w-full itsu-identity-ribbon" aria-hidden="true" />
      <div
        className={`max-w-[1280px] mx-auto px-4 sm:px-8 py-7 flex flex-col gap-3 text-xs ${
          usePrimaryFooter ? 'itsu-primary-muted' : 'itsu-neutral-text'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-right">
          <div className={usePrimaryFooter ? 'font-medium text-inherit' : 'itsu-primary-text font-medium'}>
            {footerSummary}
          </div>
          <div className="font-mono-tabular flex flex-wrap items-center justify-center gap-2">
            <span dir="ltr" className="inline-block">
              {resolvedEmail}
            </span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="inline-block">
              {resolvedDomain}
            </span>
          </div>
        </div>
        <div
          className={`pt-3 border-t text-center text-xs font-medium ${
            usePrimaryFooter ? 'border-white/15 opacity-90' : 'itsu-border-theme itsu-neutral-text'
          }`}
        >
          جميع الحقوق محفوظة © {new Date().getFullYear()} · اتحاد طلبة كلية تقنية المعلومات — جامعة سبها · تصميم وتطوير: محمد أبوشريدة
        </div>
      </div>
    </footer>
  );
}
