import type { BrandIdentityConfig } from '../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../utils/cardVerification';

interface PortalFooterProps {
  usePrimaryFooter: boolean;
  footerSummary: string;
  brandIdentity?: BrandIdentityConfig;
}

export function PortalFooter({
  usePrimaryFooter,
  footerSummary,
  brandIdentity,
}: PortalFooterProps) {
  return (
    <footer
      className={`mt-14 border-t ${
        usePrimaryFooter
          ? 'itsu-gradient-bg border-white/15'
          : 'itsu-surface-card itsu-border-theme itsu-neutral-text'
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
              {brandIdentity?.officialEmail || 'itsu@fit.sebhau.edu.ly'}
            </span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="inline-block">
              {brandIdentity?.officialDomain &&
              !['it.sebhau.edu.ly/itsu', 'union.institution.edu'].includes(
                brandIdentity.officialDomain.trim()
              )
                ? brandIdentity.officialDomain
                : OFFICIAL_PORTAL_DISPLAY}
            </span>
          </div>
        </div>
        <div
          className={`pt-3 border-t text-center text-[11px] font-medium ${
            usePrimaryFooter ? 'border-white/15 opacity-80' : 'itsu-border-theme itsu-neutral-text'
          }`}
        >
          جميع الحقوق محفوظة © {new Date().getFullYear()} · اتحاد طلبة كلية تقنية المعلومات — جامعة سبها
        </div>
      </div>
    </footer>
  );
}
