/**
 * الأساس المشترك · الهيكل والتنقل العام
 * أبرز الصادرات: PortalFooter
 */
import { Zap, ZapOff } from 'lucide-react';
import { useMotionPreference } from '../../hooks/useMotionPreference';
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
  'studio_presidency',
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
  { label: 'العضوية والبطاقة الرقمية', section: 'membership' },
  { label: 'الشكاوى والمقترحات السرية', section: 'support' },
  { label: 'بوابة هيئة التدريس والاستفسارات', section: 'faculty' },
  { label: 'التقويم الموحّد', section: 'calendar' },
  { label: 'حصاد الفصل الدراسي', section: 'showcase' },
];

function LiteMotionToggle({ inverted = false }: { inverted?: boolean }) {
  const { isLiteMode, isManualLite, isLowEndDevice, toggleLiteMode } = useMotionPreference();
  const label = isLiteMode
    ? isLowEndDevice && !isManualLite
      ? 'الوضع الخفيف (تلقائي)'
      : 'الوضع الخفيف: مفعّل'
    : 'تفعيل الوضع الخفيف';

  return (
    <button
      type="button"
      onClick={toggleLiteMode}
      aria-pressed={isLiteMode}
      title="يخفّف الحركات والـ 3D لتوفير البطارية وتسريع الهواتف البطيئة"
      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
        inverted
          ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
          : 'border-[#CBD5E1] dark:border-[#244166] bg-white/80 dark:bg-[#0E1C2F] text-[#334155] dark:text-[#CBD5E1] hover:border-[#0284C7]'
      }`}
    >
      {isLiteMode ? (
        <ZapOff className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
      ) : (
        <Zap className="w-3.5 h-3.5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
}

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
      <footer className="mt-8 border-t border-[#E2E8F0] dark:border-[#203959] bg-white/75 dark:bg-[#0C192C]/75 print:hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
          <span>منصة العمل التنفيذية — اتحاد طلبة كلية تقنية المعلومات · جامعة سبها</span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <LiteMotionToggle />
            <span dir="ltr" className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
              {resolvedEmail}
            </span>
          </div>
        </div>
      </footer>
    );
  }

  if (activeSection !== 'overview') {
    const compactLinks = [...FOOTER_QUICK_LINKS, ...visiblePortalLinks].filter(
      (link) => link.section !== activeSection
    );
    return (
      <footer className="mt-10 border-t border-[#C8DFEF] dark:border-[#203959] bg-gradient-to-l from-[#EEF7FF]/80 via-white/70 to-[#ECFDF5]/80 dark:from-[#0C2138]/90 dark:via-[#0E1C2F]/90 dark:to-[#0A2925]/90 backdrop-blur-xs print:hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-4 space-y-3 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
          {onNavigate && (
            <nav
              aria-label="روابط سريعة للأقسام"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-3 border-b border-[#C8DFEF]/70 dark:border-[#203959]/80"
            >
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="min-h-[40px] px-1 rounded-md font-bold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
              >
                الرئيسية
              </button>
              {compactLinks.map((item) => (
                <button
                  key={item.section}
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="min-h-[40px] px-1 rounded-md hover:text-[#0284C7] dark:hover:text-[#38BDF8] hover:underline transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <span>
              اتحاد طلبة كلية تقنية المعلومات — جامعة سبها © {new Date().getFullYear()} · تصميم وتطوير: محمد أبوشريدة
            </span>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <LiteMotionToggle />
              <div className="font-mono-tabular flex flex-wrap items-center justify-center gap-2 text-[#0369A1] dark:text-[#38BDF8]">
                <span dir="ltr">{resolvedEmail}</span>
                <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#64748B]">·</span>
                <span dir="ltr">{resolvedDomain}</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={`mt-14 border-t print:hidden ${
        usePrimaryFooter
          ? 'itsu-gradient-bg border-white/15'
          : 'itsu-panel-tinted border-[#C8DFEF] itsu-neutral-text'
      }`}
    >
      <div className="h-[3px] w-full itsu-identity-ribbon" aria-hidden="true" />
      <div
        className={`max-w-[1280px] mx-auto px-4 sm:px-8 py-9 space-y-8 text-xs ${
          usePrimaryFooter ? 'itsu-primary-muted' : 'itsu-neutral-text'
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-7">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <ItsuMark
                theme={usePrimaryFooter ? 'light' : 'dark'}
                size={30}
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
            <p className="leading-relaxed opacity-90 max-w-sm">
              {footerSummary}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <LiteMotionToggle inverted={usePrimaryFooter} />
              <PWAInstallButton compact />
            </div>
          </div>

          {/* Academic & Activities Links */}
          <div className="md:col-span-3 space-y-2.5">
            <div className={`font-display text-xs font-extrabold ${usePrimaryFooter ? 'text-white' : 'itsu-primary-text'}`}>
              الأقسام الطلابية
            </div>
            <ul className="space-y-2">
              {FOOTER_QUICK_LINKS.map((item) => (
                <li key={item.section}>
                  <button
                    type="button"
                    onClick={() => onNavigate?.(item.section)}
                    className={`hover:underline transition-opacity opacity-85 hover:opacity-100 ${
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
          <div className="md:col-span-4 space-y-2.5">
            <div className={`font-display text-xs font-extrabold ${usePrimaryFooter ? 'text-white' : 'itsu-primary-text'}`}>
              الخدمات الرسمية والتواصل
            </div>
            <ul className="space-y-2">
              {visiblePortalLinks.map((item) => (
                <li key={item.section}>
                  <button
                    type="button"
                    onClick={() => onNavigate?.(item.section)}
                    className={`hover:underline transition-opacity opacity-85 hover:opacity-100 ${
                      usePrimaryFooter ? 'text-white' : 'itsu-primary-text'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
            <div className="pt-2 font-mono-tabular flex flex-wrap items-center gap-2 text-[11.5px] opacity-90">
              <span dir="ltr">{resolvedEmail}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr">{resolvedDomain}</span>
            </div>
          </div>
        </div>

        <div
          className={`pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-center text-[11.5px] font-medium ${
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
