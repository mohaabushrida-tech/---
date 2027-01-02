/**
 * الأساس المشترك · الهيكل والتنقل العام
 * الوظيفة: تذييل الموقع — تذييل متدرج مضغوط في الرئيسية وشريط رفيع أنيق في الصفحات الداخلية (والوضع الخفيف يعمل تلقائياً حسب استجابة الجهاز).
 * أبرز الصادرات: PortalFooter
 */
import type { BrandIdentityConfig, NavSection } from '../../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../../utils/media/cardVerification';
import { ItsuMark } from '../ui/ItsuBrand';
import { PWAInstallButton } from './PWAInstallButton';

interface PortalFooterProps {
  activeSection?: NavSection;
  usePrimaryFooter: boolean;
  footerSummary: string;
  brandIdentity?: BrandIdentityConfig;
  canViewShowcase?: boolean;
  onNavigate?: (section: NavSection) => void;
}

const WORKSPACE_SECTIONS = new Set<NavSection>([
  'tasks',
  'committee_hub',
  'committees_admin',
  'media_admin',
  'media_studio',
  'studio_tech',
  'studio_academic',
  'studio_activities',
  'studio_pr',
  'official_templates',
  'dashboard',
]);

const FOOTER_QUICK_LINKS: { label: string; section: NavSection }[] = [
  { label: 'الأخبار والبيانات', section: 'news' },
  { label: 'الفعاليات والأنشطة', section: 'events' },
  { label: 'المبادرات والدورات', section: 'initiatives' },
  { label: 'بنك المقررات', section: 'resources' },
];

const FOOTER_PORTAL_LINKS: { label: string; section: NavSection }[] = [
  { label: 'دليل الاتحاد والتحقق', section: 'guide' },
  { label: 'العضوية والبطاقة', section: 'membership' },
  { label: 'الشكاوى والدعم السري', section: 'support' },
  { label: 'بوابة هيئة التدريس', section: 'faculty' },
  { label: 'التقويم الموحّد', section: 'calendar' },
  { label: 'حصاد الفصل الدراسي', section: 'showcase' },
];

export function PortalFooter({
  activeSection = 'overview',
  usePrimaryFooter,
  footerSummary,
  brandIdentity,
  canViewShowcase = false,
  onNavigate,
}: PortalFooterProps) {
  const visiblePortalLinks = FOOTER_PORTAL_LINKS.filter(
    (link) => link.section !== 'showcase' || canViewShowcase
  );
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
      <footer className="mt-8 border-t border-[#E2E8F0] dark:border-[#203959] bg-white/75 dark:bg-[#0C192C]/75 pb-[env(safe-area-inset-bottom)] print:hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <span>مساحة فريق اتحاد طلبة كلية تقنية المعلومات · جامعة سبها</span>
          <span dir="ltr" className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
            {resolvedEmail}
          </span>
        </div>
      </footer>
    );
  }

  // Inner public pages: sleek slim brand bar without redundant nav buttons
  if (activeSection !== 'overview') {
    return (
      <footer className="mt-10 border-t border-[#0284C7]/20 dark:border-[#203959] bg-gradient-to-l from-[#EEF7FF]/90 via-white/85 to-[#ECFDF5]/90 dark:from-[#0C2138]/92 dark:via-[#0E1C2F]/92 dark:to-[#0A2925]/92 backdrop-blur-xs pb-[env(safe-area-inset-bottom)] print:hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] font-medium text-[#475569] dark:text-[#94A3B8]">
          <div className="flex items-center gap-2 text-center sm:text-right">
            <ItsuMark theme="dark" size={20} />
            <span>
              اتحاد طلبة كلية تقنية المعلومات — جامعة سبها © {new Date().getFullYear()}
            </span>
          </div>
          <div className="font-mono-tabular flex items-center gap-2 text-[#0369A1] dark:text-[#38BDF8]">
            <span dir="ltr">{resolvedEmail}</span>
            <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#64748B]">·</span>
            <span dir="ltr">{resolvedDomain}</span>
          </div>
        </div>
      </footer>
    );
  }

  // Home page: full gradient brand footer, compact 2-column grid on mobile
  return (
    <footer
      className={`mt-10 sm:mt-14 border-t pb-[env(safe-area-inset-bottom)] print:hidden ${
        usePrimaryFooter
          ? 'itsu-gradient-bg border-white/15'
          : 'itsu-panel-tinted border-[#C8DFEF] itsu-neutral-text'
      }`}
    >
      <div className="h-[3px] w-full itsu-identity-ribbon" aria-hidden="true" />
      <div
        className={`max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-9 space-y-5 sm:space-y-8 text-xs ${
          usePrimaryFooter ? 'itsu-primary-muted' : 'itsu-neutral-text'
        }`}
      >
        <div className="grid grid-cols-2 md:grid-cols-12 gap-5 sm:gap-7">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-5 space-y-2.5 sm:space-y-3">
            <div className="flex items-center gap-2.5">
              <ItsuMark
                theme={usePrimaryFooter ? 'light' : 'dark'}
                size={28}
              />
              <div>
                <div className={`font-display text-sm font-extrabold ${usePrimaryFooter ? 'text-white' : 'itsu-primary-text'}`}>
                  {brandIdentity?.unionName || 'اتحاد طلبة كلية تقنية المعلومات'}
                </div>
                <div className="text-[11px] opacity-85">
                  {brandIdentity?.institutionLabel || 'كلية تقنية المعلومات'} · {brandIdentity?.universityLabel || 'جامعة سبها'}
                </div>
              </div>
            </div>
            <p className="leading-relaxed opacity-90 max-w-sm text-[11.5px] sm:text-xs">
              {footerSummary}
            </p>
            <div className="pt-0.5 flex flex-wrap items-center gap-2">
              <PWAInstallButton compact />
            </div>
          </div>

          {/* Academic & Activities Links */}
          <div className="col-span-1 md:col-span-3 space-y-2">
            <div className={`font-display text-xs font-extrabold ${usePrimaryFooter ? 'text-white' : 'itsu-primary-text'}`}>
              الأقسام الطلابية
            </div>
            <ul className="space-y-1.5 sm:space-y-2">
              {FOOTER_QUICK_LINKS.map((item) => (
                <li key={item.section}>
                  <button
                    type="button"
                    onClick={() => onNavigate?.(item.section)}
                    className={`text-right hover:underline transition-opacity opacity-85 hover:opacity-100 ${
                      usePrimaryFooter ? 'text-white' : 'itsu-primary-text'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Portal Services Links */}
          <div className="col-span-1 md:col-span-4 space-y-2">
            <div className={`font-display text-xs font-extrabold ${usePrimaryFooter ? 'text-white' : 'itsu-primary-text'}`}>
              الخدمات الرسمية
            </div>
            <ul className="space-y-1.5 sm:space-y-2">
              {visiblePortalLinks.map((item) => (
                <li key={item.section}>
                  <button
                    type="button"
                    onClick={() => onNavigate?.(item.section)}
                    className={`text-right hover:underline transition-opacity opacity-85 hover:opacity-100 ${
                      usePrimaryFooter ? 'text-white' : 'itsu-primary-text'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Compact Contact Strip on Mobile / Inline Desktop */}
          <div className="col-span-2 md:col-span-12 pt-1 font-mono-tabular flex flex-wrap items-center justify-center md:justify-start gap-2 text-[11px] opacity-90">
            <span dir="ltr">{resolvedEmail}</span>
            <span aria-hidden="true">·</span>
            <span dir="ltr">{resolvedDomain}</span>
          </div>
        </div>

        <div
          className={`pt-3.5 sm:pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2 text-center text-[11px] sm:text-[11.5px] font-medium ${
            usePrimaryFooter ? 'border-white/15 opacity-90' : 'itsu-border-theme itsu-neutral-text'
          }`}
        >
          <span>
            جميع الحقوق محفوظة © {new Date().getFullYear()} · اتحاد طلبة كلية تقنية المعلومات — جامعة سبها
          </span>
          <span>تصميم وتطوير: محمد أبوشريدة</span>
        </div>
      </div>
    </footer>
  );
}
