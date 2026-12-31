/**
 * الأساس المشترك · الهيكل والتنقل العام
 * الوظيفة: الشريط العلوي للموقع، قائمة «المزيد»، ودرج التنقل على الجوال.
 * أبرز الصادرات: TopBar
 */
import {
  Bell,
  ChevronDown,
  IdCard,
  Layers,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import { useMotionPreference } from '../../hooks/useMotionPreference';
import type { Committee, HomeChromeStyle, MediaStudioTab, NavSection, StudioId, UserRole } from '../../types/itsu';
import type { ColorMode } from '../../utils/portal/colorMode';
import type { VisualStyle } from '../../utils/portal/visualStyle';
import {
  DASHBOARD_TAB_META,
  MEDIA_STUDIO_TAB_META,
  type DashboardNavGroupId,
  type DashboardSubTab,
  getMobileBottomNavSections,
} from '../../utils/rbac/rbac';
import { canUseAdvancedStudioTools, STUDIO_BY_SECTION } from '../../utils/committees/studioCore';
import { getCommitteeFriendlyLabel, getVisibleStudioSubTools } from '../../utils/committees/studioNav';
import { ItsuMark } from '../ui/ItsuBrand';
import { ScrollProgressHairline } from '../ui/MotionPrimitives';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ADMIN_GROUP_ICONS,
  ADMIN_SUBTAB_ICONS,
  APPROVED_MEMBER_TOP_NAV_ITEMS,
  MEDIA_SUBTAB_ICONS,
  PUBLIC_NAV_ITEMS,
  SECONDARY_NAV_GROUPS,
  SECONDARY_PUBLIC_NAV_ITEMS,
  STANDALONE_STUDIO_NAV_ITEMS,
  STUDIO_SUBTOOL_ICONS,
  WORKSPACE_NAV_ITEMS,
  MOBILE_SECTION_ICONS,
} from './topBarConfig';

interface TopBarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  isSignedIn: boolean;
  isApprovedMember: boolean;
  hasInitiativeNotifications?: boolean;
  visibleSections: NavSection[];
  userEmail: string | null;
  userName: string | null;
  userRoleLabel?: string;
  pendingMembershipsCount?: number;
  academicSessionStudentId?: string | null;
  unreadNotificationsCount: number;
  visibleNotificationsCount?: number;
  onOpenNotifications: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  authLoading: boolean;
  brandName?: string;
  institutionSubtitle?: string;
  brandCode?: string;
  chromeStyle?: HomeChromeStyle;
  colorMode?: ColorMode;
  onToggleColorMode?: () => void;
  visualStyle?: VisualStyle;
  onChangeVisualStyle?: (style: VisualStyle) => void;
  visibleDashboardGroups?: {
    id: DashboardNavGroupId;
    label: string;
    hint: string;
    items: DashboardSubTab[];
  }[];
  activeDashboardSubTab?: DashboardSubTab;
  onSelectDashboardTool?: (tab: DashboardSubTab) => void;
  visibleMediaStudioTabs?: MediaStudioTab[];
  activeMediaStudioTab?: MediaStudioTab;
  onSelectMediaStudioTool?: (tab: MediaStudioTab) => void;
  userRole?: UserRole;
  userCommitteeId?: string;
  memberUid?: string | null;
  committees?: Committee[];
  activeStudioTabs?: Partial<Record<Exclude<StudioId, 'media'>, string>>;
  onSelectStudioTool?: (studioId: Exclude<StudioId, 'media'>, tabId: string) => void;
  onOpenQuickJump?: () => void;
}

export function TopBar({
  activeSection,
  onNavigate,
  isSignedIn: _isSignedIn,
  isApprovedMember,
  hasInitiativeNotifications = false,
  visibleSections,
  userEmail,
  userName,
  userRoleLabel,
  pendingMembershipsCount = 0,
  academicSessionStudentId = null,
  unreadNotificationsCount,
  visibleNotificationsCount: _visibleNotificationsCount = 0,
  onOpenNotifications,
  onSignIn,
  onSignOut,
  authLoading,
  brandName = 'اتحاد طلبة تقنية المعلومات',
  institutionSubtitle = 'كلية تقنية المعلومات',
  brandCode = 'ITSU',
  chromeStyle = 'primary_footer',
  colorMode = 'light',
  onToggleColorMode,
  visualStyle = 'classic',
  onChangeVisualStyle,
  visibleDashboardGroups = [],
  activeDashboardSubTab,
  onSelectDashboardTool,
  visibleMediaStudioTabs = [],
  activeMediaStudioTab,
  onSelectMediaStudioTool,
  userRole = 'student',
  userCommitteeId,
  memberUid = null,
  committees = [],
  activeStudioTabs = {},
  onSelectStudioTool,
  onOpenQuickJump,
}: TopBarProps) {
  const { isLiteMode } = useMotionPreference();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [openDrawerAdminGroup, setOpenDrawerAdminGroup] = useState<
    DashboardNavGroupId | StudioId | null
  >(null);
  const drawerPanelRef = useRef<HTMLElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const isPrimaryHeader = chromeStyle === 'dual_primary';

  const resolvedDesktopBrand =
    brandName.trim() === 'اتحاد الطلبة' || !brandName.trim()
      ? 'اتحاد طلبة تقنية المعلومات'
      : brandName.trim();
  const resolvedMobileBrand = resolvedDesktopBrand.includes('تقنية المعلومات')
    ? 'اتحاد تقنية المعلومات'
    : resolvedDesktopBrand;

  const navItems = isApprovedMember
    ? APPROVED_MEMBER_TOP_NAV_ITEMS.filter((item) => visibleSections.includes(item.id))
    : PUBLIC_NAV_ITEMS.filter((item) => visibleSections.includes(item.id));

  const secondaryNavItems = SECONDARY_PUBLIC_NAV_ITEMS.filter((item) =>
    visibleSections.includes(item.id)
  );
  const isSecondaryActive = secondaryNavItems.some((item) => item.id === activeSection);
  const hasDesktopMoreMenu =
    secondaryNavItems.length > 0 || Boolean(userEmail) || Boolean(onChangeVisualStyle);

  const bottomNavItems = getMobileBottomNavSections(visibleSections, isApprovedMember);
  const bottomNavIds = new Set(bottomNavItems.map((item) => item.id));

  const mobileMainItems = [...navItems, ...secondaryNavItems].filter(
    (item) => !bottomNavIds.has(item.id)
  );

  const mobileWorkspaceItems = isApprovedMember
    ? WORKSPACE_NAV_ITEMS.filter(
        (item) => visibleSections.includes(item.id) && !bottomNavIds.has(item.id)
      )
    : [];

  const visibleStandaloneStudios = isApprovedMember
    ? STANDALONE_STUDIO_NAV_ITEMS.filter((item) => {
        if (item.id === 'media_studio') {
          return (
            visibleSections.includes('media_studio') ||
            visibleSections.includes('media_admin') ||
            visibleMediaStudioTabs.length > 0
          );
        }
        return visibleSections.includes(item.id);
      })
    : [];

  const notificationBadgeCount = unreadNotificationsCount;
  const notificationButtonLabel = isApprovedMember
    ? 'التنبيهات'
    : hasInitiativeNotifications
      ? 'إشعارات المبادرة'
      : 'الإعلانات';

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
    setMoreMenuOpen(false);
  };

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreMenuOpen]);

  useAccessibleDialog(mobileOpen, drawerPanelRef, () => setMobileOpen(false));

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b itsu-border-theme shadow-[0_2px_10px_rgba(2,132,199,0.05)] dark:shadow-[0_4px_18px_rgba(2,6,23,0.45)] print:hidden ${
          isPrimaryHeader
            ? 'itsu-gradient-bg border-white/15'
            : 'bg-gradient-to-l from-[#EEF7FF]/92 via-white/95 to-[#ECFDF5]/92 dark:from-[#0C1A2E]/95 dark:via-[#0A1525]/96 dark:to-[#0A2022]/95 backdrop-blur-md itsu-primary-text'
        }`}
      >
        <div className="h-[3px] w-full itsu-identity-ribbon" aria-hidden="true" />
        <div className="max-w-[1360px] mx-auto px-3.5 xl:px-6 h-[56px] lg:h-[66px] flex items-center justify-between gap-2 xl:gap-4">
          {/* Zone 1: Clean Institutional Brand Lockup */}
          <button
            type="button"
            data-intro-target="brand"
            onClick={() => handleNav('overview')}
            className={`min-h-[44px] py-1 flex items-center gap-2 hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 rounded-md ${
              isPrimaryHeader ? 'text-inherit' : 'itsu-primary-text'
            }`}
            aria-label="العودة إلى الصفحة الرئيسية لاتحاد طلبة كلية تقنية المعلومات"
          >
            <span data-intro-target="brand-mark" className="inline-flex shrink-0">
              <ItsuMark theme={isPrimaryHeader || colorMode === 'dark' ? 'light' : 'dark'} size={28} />
            </span>
            <span
              data-intro-target="brand-code"
              className="sm:hidden font-display text-[14px] font-extrabold tracking-wide whitespace-nowrap"
            >
              {brandCode}
            </span>
            <span className="hidden sm:inline lg:hidden xl:inline font-display text-[15px] xl:text-[16px] font-extrabold tracking-tight whitespace-nowrap">
              {resolvedDesktopBrand}
            </span>
            <span className="hidden lg:inline xl:hidden font-display text-[14px] font-extrabold tracking-tight whitespace-nowrap">
              {resolvedMobileBrand}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2.5" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative h-[66px] min-w-[40px] px-2 inline-flex items-center justify-center text-[13px] xl:text-sm whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isPrimaryHeader
                      ? isActive
                        ? 'text-white font-bold'
                        : 'text-white/80 font-medium hover:text-white'
                      : isActive
                        ? 'itsu-primary-text font-bold'
                        : 'itsu-neutral-text font-medium hover:text-[var(--itsu-primary,#0F172A)]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive &&
                    (isLiteMode ? (
                      <span
                        className="absolute bottom-0 right-0 left-0 h-[2.5px] itsu-accent-bar"
                        aria-hidden="true"
                      />
                    ) : (
                      <motion.span
                        layoutId="itsu-nav-active-rail"
                        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                        className="absolute bottom-0 right-0 left-0 h-[2.5px] itsu-accent-bar"
                        aria-hidden="true"
                      />
                    ))}
                </button>
              );
            })}

            {hasDesktopMoreMenu && (
              <div ref={moreMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={moreMenuOpen}
                  onClick={() => setMoreMenuOpen((prev) => !prev)}
                  className={`relative h-[66px] min-w-[44px] px-2 inline-flex items-center justify-center gap-1 text-sm whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] rounded-md ${
                    isPrimaryHeader
                      ? isSecondaryActive || moreMenuOpen
                        ? 'text-white font-bold'
                        : 'text-white/80 font-medium hover:text-white'
                      : isSecondaryActive || moreMenuOpen
                        ? 'itsu-primary-text font-bold'
                        : 'itsu-neutral-text font-medium hover:text-[var(--itsu-primary,#0F172A)]'
                  }`}
                >
                  <span>المزيد</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      moreMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                  {isSecondaryActive &&
                    (isLiteMode ? (
                      <span
                        className="absolute bottom-0 right-0 left-0 h-[2.5px] itsu-accent-bar"
                        aria-hidden="true"
                      />
                    ) : (
                      <motion.span
                        layoutId="itsu-nav-active-rail"
                        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                        className="absolute bottom-0 right-0 left-0 h-[2.5px] itsu-accent-bar"
                        aria-hidden="true"
                      />
                    ))}
                </button>

                {moreMenuOpen && (
                  <div
                    role="menu"
                    aria-label="المزيد من الأقسام وخيارات الحساب"
                    className="itsu-glass-sheet absolute top-[calc(100%-6px)] left-0 w-80 rounded-2xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] shadow-xl p-2 z-50 space-y-2 text-right"
                  >
                    {SECONDARY_NAV_GROUPS.map((group, groupIdx) => {
                      const groupItems = secondaryNavItems.filter((item) => item.group === group.id);
                      if (groupItems.length === 0) return null;
                      return (
                        <div
                          key={group.id}
                          className={
                            groupIdx > 0
                              ? 'pt-2 border-t border-[#E2E8F0] dark:border-[#203959] space-y-0.5'
                              : 'space-y-0.5'
                          }
                        >
                          <div className="px-2.5 pb-1 text-[10.5px] font-bold text-[#64748B] dark:text-[#94A3B8] text-right">
                            {group.label}
                          </div>
                          {groupItems.map(({ id, label, description, Icon, tintClass }) => {
                            const isActive = activeSection === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                role="menuitem"
                                onClick={() => handleNav(id)}
                                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                                  isActive
                                    ? 'bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8]'
                                    : 'text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]'
                                }`}
                              >
                                <span
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                    tintClass || 'bg-[#F1F5F9] text-[#475569] dark:bg-[#1A314D] dark:text-[#CBD5E1]'
                                  }`}
                                  aria-hidden="true"
                                >
                                  <Icon className="w-4 h-4" />
                                </span>
                                <div className="flex-1 min-w-0 text-right">
                                  <div className="text-xs font-bold leading-snug">{label}</div>
                                  {description && (
                                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-snug mt-0.5 truncate">
                                      {description}
                                    </div>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}

                    {onChangeVisualStyle && (
                      <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#203959] space-y-1.5">
                        <div className="px-2.5 text-[10.5px] font-bold text-[#64748B] dark:text-[#94A3B8] text-right">
                          أسلوب الواجهة
                        </div>
                        <div className="px-1.5 pb-1 grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onChangeVisualStyle('classic')}
                            aria-pressed={visualStyle === 'classic'}
                            className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl border text-[11.5px] font-bold transition-colors ${
                              visualStyle === 'classic'
                                ? 'bg-[#0284C7] border-[#0284C7] text-white'
                                : 'border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#13263E] text-[#334155] dark:text-[#CBD5E1] hover:border-[#0284C7]'
                            }`}
                          >
                            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>كلاسيكي</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeVisualStyle('honor_glass')}
                            aria-pressed={visualStyle === 'honor_glass'}
                            className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl border text-[11.5px] font-bold transition-colors ${
                              visualStyle === 'honor_glass'
                                ? 'itsu-btn-theme border-transparent text-white'
                                : 'border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#13263E] text-[#334155] dark:text-[#CBD5E1] hover:border-[#0284C7]'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>زجاجي خفيف</span>
                          </button>
                        </div>
                      </div>
                    )}
                    {userEmail && (
                      <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#203959] space-y-1">
                        <div className="px-2.5 pb-0.5 text-[10.5px] font-bold text-[#64748B] dark:text-[#94A3B8] text-right">
                          حسابي
                        </div>
                        <div className="px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#13263E] text-right">
                          <div className="text-[11.5px] font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {userName || userEmail}
                          </div>
                          {userRoleLabel && (
                            <div className="text-[10.5px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                              {userRoleLabel}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={authLoading}
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onSignOut();
                          }}
                          className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-right text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219] transition-colors disabled:opacity-60"
                        >
                          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="flex-1 text-right">تسجيل الخروج</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Zone 3: Lightweight Actions (Search + Theme + Bell + Sign-In when guest + Mobile "المزيد" Menu) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenQuickJump && (
              <>
                <button
                  type="button"
                  onClick={onOpenQuickJump}
                  aria-label="بحث شامل في البوابة (Ctrl+K)"
                  className={`hidden xl:inline-flex items-center justify-between gap-2 min-h-[38px] w-36 2xl:w-44 px-2.5 rounded-lg border text-xs transition-colors shrink-0 ${
                    isPrimaryHeader
                      ? 'border-white/25 bg-white/10 text-white/85 hover:bg-white/15 hover:text-white'
                      : 'border-[#CBD5E1] dark:border-[#244062] bg-white/85 dark:bg-[#102238] text-[#475569] dark:text-[#94A3B8] hover:border-[#0284C7] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Search className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
                    <span className="truncate">بحث...</span>
                  </span>
                  <kbd
                    className={`font-mono-tabular text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                      isPrimaryHeader
                        ? 'bg-white/15 text-white/80'
                        : 'bg-[#F1F5F9] dark:bg-[#1A314D] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    Ctrl+K
                  </kbd>
                </button>
                <button
                  type="button"
                  onClick={onOpenQuickJump}
                  aria-label="بحث شامل في البوابة"
                  title="بحث سريع (Ctrl+K)"
                  className={`xl:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 ${
                    isPrimaryHeader
                      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                      : 'itsu-btn-surface-tint text-[#0369A1] dark:text-[#38BDF8]'
                  }`}
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}

            {onToggleColorMode && (
              <button
                type="button"
                onClick={onToggleColorMode}
                aria-pressed={colorMode === 'dark'}
                aria-label={colorMode === 'dark' ? 'التبديل إلى العرض النهاري' : 'التبديل إلى العرض الليلي'}
                title={colorMode === 'dark' ? 'العرض النهاري' : 'العرض الليلي'}
                className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 ${
                  isPrimaryHeader
                    ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                    : 'itsu-btn-surface-tint text-[#0F172A] dark:text-[#FCD34D]'
                }`}
              >
                {colorMode === 'dark' ? (
                  <Sun className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenNotifications}
              className={`relative min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 px-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isPrimaryHeader
                  ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  : 'itsu-btn-soft-theme itsu-accent-text'
              }`}
              aria-label={
                notificationBadgeCount > 0
                  ? `${notificationButtonLabel} (${notificationBadgeCount} غير مقروء)`
                  : notificationButtonLabel
              }
            >
              <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
              {notificationBadgeCount > 0 && (
                <>
                  <span
                    className="lg:hidden absolute top-1.5 right-1.5 w-2 h-2 rounded-full itsu-accent-bar"
                    aria-hidden="true"
                  />
                  <span
                    className={`hidden lg:inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full font-mono-tabular text-[11px] font-bold leading-none ${
                      isPrimaryHeader
                        ? 'bg-white text-[#0369A1]'
                        : 'bg-[#0284C7] text-white dark:bg-[#38BDF8] dark:text-[#07111F]'
                    }`}
                  >
                    {notificationBadgeCount}
                  </span>
                </>
              )}
            </button>

            {!userEmail && (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-4 rounded-lg itsu-btn-theme text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{authLoading ? '...' : 'دخول'}</span>
                <span className="hidden sm:inline">
                  {authLoading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`relative lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 ${
                isPrimaryHeader
                  ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  : 'itsu-primary-text itsu-btn-surface-tint'
              }`}
              aria-label={mobileOpen ? 'إغلاق قائمة المزيد' : 'المزيد وفتح القائمة'}
              aria-expanded={mobileOpen}
              aria-controls="itsu-mobile-slideover"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
              {pendingMembershipsCount > 0 && isApprovedMember && (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full itsu-accent-bar"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>
        <ScrollProgressHairline />
      </header>

      {/* Fixed Mobile Bottom Thumb Navigation Bar (Up to 5 primary student sections) */}
      <nav
        aria-label="شريط التنقل السريع للهاتف"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-gradient-to-t from-white/96 via-[#F5FAFF]/95 to-[#EEF9F5]/95 dark:from-[#0C192C]/96 dark:via-[#0E1C2F]/96 dark:to-[#0A2024]/95 backdrop-blur-md border-t border-[#C8DFEF] dark:border-[#203959] shadow-[0_-3px_14px_rgba(2,132,199,0.08)] dark:shadow-[0_-4px_16px_rgba(2,6,23,0.45)] pb-[env(safe-area-inset-bottom)] print:hidden"
      >
        <div
          className={`grid h-[58px] max-w-lg mx-auto ${
            bottomNavItems.length >= 5
              ? 'grid-cols-5'
              : bottomNavItems.length === 4
                ? 'grid-cols-4'
                : 'grid-cols-3'
          }`}
        >
          {bottomNavItems.map(({ id, label }) => {
            const Icon = MOBILE_SECTION_ICONS[id];
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'itsu-accent-text font-bold'
                    : 'text-[#475569] dark:text-[#94A3B8] font-medium hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {isActive &&
                  (isLiteMode ? (
                    <span
                      className="absolute top-0 inset-x-0 mx-auto w-7 h-[2.5px] rounded-b-full itsu-accent-bar"
                      aria-hidden="true"
                    />
                  ) : (
                    <motion.span
                      layoutId="itsu-mobile-active-rail"
                      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                      className="absolute top-0 inset-x-0 mx-auto w-7 h-[2.5px] rounded-b-full itsu-accent-bar"
                      aria-hidden="true"
                    />
                  ))}
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.3 : 1.85} aria-hidden="true" />
                <span className="text-[11px] leading-none tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Right-Anchored Mobile Slide-Over "المزيد" Drawer (Secondary sections, council tools & sign-out) */}
      <div
        id="itsu-mobile-slideover"
        role={mobileOpen ? 'dialog' : undefined}
        aria-modal={mobileOpen ? 'true' : undefined}
        aria-label="قائمة المزيد"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen || undefined}
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
        }`}
      >
        <div
          className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />

        <aside
          ref={drawerPanelRef}
          tabIndex={-1}
          className={`itsu-glass-sheet fixed top-0 right-0 bottom-0 w-[min(320px,86vw)] bg-white dark:bg-[#0E1C2F] border-l border-[#E2E8F0] dark:border-[#203959] shadow-2xl flex flex-col transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] pb-[env(safe-area-inset-bottom)] focus:outline-none ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="px-4 h-[56px] sm:h-[70px] border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <ItsuMark theme={colorMode === 'dark' ? 'light' : 'dark'} size={28} />
              <div className="min-w-0">
                <div className="font-display text-[13px] font-extrabold itsu-primary-text truncate">
                  {resolvedMobileBrand}
                </div>
                <div className="text-[11px] itsu-neutral-text truncate">
                  {institutionSubtitle} · {brandCode}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg itsu-neutral-text hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] hover:text-[var(--itsu-ink,#0F172A)] border itsu-border-theme transition-colors"
              aria-label="إغلاق قائمة المزيد"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
            {(userEmail || academicSessionStudentId) && (
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#13263E] border itsu-border-theme space-y-1">
                <div className="text-[13px] font-bold itsu-primary-text truncate">
                  {userEmail ? userName || userEmail : `رقم القيد: ${academicSessionStudentId}`}
                </div>
                <div className="text-xs itsu-accent-text font-semibold">
                  {userEmail
                    ? userRoleLabel || (isApprovedMember ? 'عضو معتمد' : 'طلب قيد المتابعة')
                    : 'جلسة دخول بالرقم الأكاديمي'}
                </div>
                {userEmail && (
                  <div className="font-mono-tabular text-[11px] itsu-neutral-text truncate" dir="ltr">
                    {userEmail}
                  </div>
                )}
              </div>
            )}

            {mobileMainItems.length > 0 && (
              <nav className="space-y-1" aria-label="الأقسام والخدمات">
                <div className="px-2 pb-1.5 text-xs font-semibold itsu-neutral-text">
                  الأقسام والخدمات الإضافية
                </div>
                {mobileMainItems.map(({ id, label, Icon }) => {
                  const isActive = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNav(id)}
                      className={`w-full min-h-[46px] flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'itsu-accent-soft border font-bold'
                          : 'itsu-neutral-text hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] hover:text-[var(--itsu-ink,#0F172A)] border border-transparent'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'itsu-accent-text' : 'itsu-neutral-text'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}

            {visibleStandaloneStudios.length > 0 && (
              <nav className="space-y-1 pt-4 border-t itsu-border-theme" aria-label="أدوات اللجان المتاحة لك">
                <div className="px-2 pb-1 flex items-center justify-between text-xs font-semibold itsu-accent-text">
                  <span>{visibleStandaloneStudios.length === 1 ? 'أدوات لجنتي' : 'أدوات اللجان'}</span>
                  {visibleStandaloneStudios.length > 1 && (
                    <span className="font-mono-tabular text-[11px] opacity-80">
                      {visibleStandaloneStudios.length}
                    </span>
                  )}
                </div>
                {visibleStandaloneStudios.map(({ id, studioId, Icon }) => {
                  const isMedia = studioId === 'media';
                  const friendlyLabel = getCommitteeFriendlyLabel(studioId);
                  const isActive = isMedia
                    ? activeSection === 'media_studio' || activeSection === 'media_admin'
                    : activeSection === id;
                  const genericSubTools = isMedia
                    ? []
                    : getVisibleStudioSubTools({
                        studioId,
                        isAdvanced: canUseAdvancedStudioTools({
                          studioId,
                          role: userRole,
                          userCommitteeId,
                        }),
                        memberUid,
                        memberToolAccess: committees.find((c) => c.id === studioId)?.memberToolAccess,
                      });
                  const hasSubTools = isMedia
                    ? visibleMediaStudioTabs.length > 0
                    : genericSubTools.length > 0;
                  const isExpanded =
                    hasSubTools &&
                    (openDrawerAdminGroup === studioId ||
                      (openDrawerAdminGroup === null && (isActive || visibleStandaloneStudios.length === 1)));
                  const activeGenericTab = isMedia
                    ? undefined
                    : activeStudioTabs[studioId] ?? genericSubTools[0]?.id;
                  const resolvedStudio = STUDIO_BY_SECTION[id];

                  return (
                    <div key={id} className="space-y-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (isMedia && visibleMediaStudioTabs.length > 0) {
                              onSelectMediaStudioTool?.(activeMediaStudioTab ?? visibleMediaStudioTabs[0]);
                              setMobileOpen(false);
                            } else {
                              handleNav(resolvedStudio?.section ?? id);
                            }
                          }}
                          className={`flex-1 min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                            isActive
                              ? 'itsu-accent-soft border font-bold'
                              : 'itsu-primary-text hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] border border-transparent'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 shrink-0 itsu-accent-text" aria-hidden="true" />
                            <span className="truncate">{friendlyLabel}</span>
                          </span>
                        </button>
                        {hasSubTools && (
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`عرض أو إخفاء ${friendlyLabel}`}
                            onClick={() =>
                              setOpenDrawerAdminGroup((prev) =>
                                prev === studioId || (prev === null && isExpanded) ? null : studioId
                              )
                            }
                            className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg border itsu-border-theme text-[#475569] dark:text-[#94A3B8]"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-150 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="mr-4 pr-2.5 py-1 border-r itsu-border-theme space-y-1">
                          {isMedia
                            ? visibleMediaStudioTabs.map((tabId) => {
                                const SubIcon = MEDIA_SUBTAB_ICONS[tabId];
                                const meta = MEDIA_STUDIO_TAB_META[tabId];
                                const isSubActive =
                                  isActive && activeMediaStudioTab === tabId;
                                return (
                                  <button
                                    key={tabId}
                                    type="button"
                                    onClick={() => {
                                      onSelectMediaStudioTool?.(tabId);
                                      setMobileOpen(false);
                                    }}
                                    className={`w-full min-h-[40px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                      isSubActive
                                        ? 'itsu-btn-theme'
                                        : 'itsu-neutral-text hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] hover:text-[var(--itsu-ink,#0F172A)]'
                                    }`}
                                  >
                                    <SubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{meta.label}</span>
                                  </button>
                                );
                              })
                            : genericSubTools.map((tool) => {
                                const isSubActive = isActive && activeGenericTab === tool.id;
                                const SubIcon =
                                  STUDIO_SUBTOOL_ICONS[studioId as Exclude<StudioId, 'media'>]?.[
                                    tool.id
                                  ];
                                return (
                                  <button
                                    key={tool.id}
                                    type="button"
                                    onClick={() => {
                                      onSelectStudioTool?.(studioId, tool.id);
                                      setMobileOpen(false);
                                    }}
                                    className={`w-full min-h-[40px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                      isSubActive
                                        ? 'itsu-btn-theme'
                                        : 'itsu-neutral-text hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] hover:text-[var(--itsu-ink,#0F172A)]'
                                    }`}
                                  >
                                    {SubIcon ? (
                                      <SubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    ) : (
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                          isSubActive ? 'bg-white' : 'bg-[#CBD5E1] dark:bg-[#334155]'
                                        }`}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="truncate">{tool.label}</span>
                                  </button>
                                );
                              })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            )}

            {(mobileWorkspaceItems.length > 0 || visibleDashboardGroups.length > 0) && (
              <nav className="space-y-1.5 pt-4 border-t itsu-border-theme" aria-label="مساحة المجلس والإدارة">
                <div className="px-2 pb-1 text-xs font-semibold itsu-accent-text">
                  مساحة المجلس والإدارة
                </div>
                {mobileWorkspaceItems.map(({ id, label, Icon }) => {
                  const isActive = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNav(id)}
                      className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'itsu-btn-theme font-semibold'
                          : 'itsu-primary-text hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </span>
                    </button>
                  );
                })}

                {visibleDashboardGroups.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    {visibleDashboardGroups.map((group) => {
                      const GroupIcon = ADMIN_GROUP_ICONS[group.id];
                      const containsActive =
                        activeSection === 'dashboard' &&
                        Boolean(activeDashboardSubTab && group.items.includes(activeDashboardSubTab));
                      const isExpanded =
                        openDrawerAdminGroup === group.id ||
                        (openDrawerAdminGroup === null && containsActive);
                      const showGroupBadge =
                        group.id === 'operations' && pendingMembershipsCount > 0;

                      return (
                        <div
                          key={group.id}
                          className="rounded-xl border itsu-border-theme bg-[#F8FAFC]/80 dark:bg-[#102238]/75 overflow-hidden"
                        >
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setOpenDrawerAdminGroup((prev) =>
                                prev === group.id ? null : group.id
                              )
                            }
                            className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2 text-xs font-bold transition-colors ${
                              containsActive
                                ? 'text-[#0369A1] dark:text-[#38BDF8]'
                                : 'itsu-primary-text hover:bg-white/60 dark:hover:bg-[#13263E]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <GroupIcon className="w-4 h-4 shrink-0 itsu-accent-text" aria-hidden="true" />
                              <span className="truncate">{group.label}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 shrink-0">
                              {showGroupBadge && (
                                <span className="font-mono-tabular px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#0284C7] text-white">
                                  {pendingMembershipsCount}
                                </span>
                              )}
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="px-2 pb-2 pt-0.5 space-y-1 border-t itsu-border-theme bg-white/75 dark:bg-[#0B1726]/70">
                              {group.items.map((tabId) => {
                                const SubIcon = ADMIN_SUBTAB_ICONS[tabId];
                                const meta = DASHBOARD_TAB_META[tabId];
                                const isSubActive =
                                  activeSection === 'dashboard' && activeDashboardSubTab === tabId;
                                const showSubBadge =
                                  tabId === 'memberships' && pendingMembershipsCount > 0;
                                return (
                                  <button
                                    key={tabId}
                                    type="button"
                                    onClick={() => {
                                      onSelectDashboardTool?.(tabId);
                                      setMobileOpen(false);
                                    }}
                                    className={`w-full min-h-[40px] flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                      isSubActive
                                        ? 'itsu-btn-theme'
                                        : 'itsu-neutral-text hover:bg-[#F8FAFC] dark:hover:bg-[#13263E] hover:text-[var(--itsu-ink,#0F172A)]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-2 truncate">
                                      <SubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span className="truncate">{meta.label}</span>
                                    </span>
                                    {showSubBadge && (
                                      <span
                                        className={`font-mono-tabular px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                          isSubActive ? 'bg-white/20 text-white' : 'bg-[#0284C7] text-white'
                                        }`}
                                      >
                                        {pendingMembershipsCount}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </nav>
            )}
          </div>

          {/* Drawer Footer — Sign Out lives cleanly inside "المزيد" */}
          <div className="p-4 border-t itsu-border-theme bg-[#F8FAFC]/85 dark:bg-[#0B1726]/70 shrink-0 space-y-2.5">
            {onChangeVisualStyle && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                  أسلوب الواجهة
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeVisualStyle('classic')}
                    aria-pressed={visualStyle === 'classic'}
                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors ${
                      visualStyle === 'classic'
                        ? 'bg-[#0284C7] border-[#0284C7] text-white'
                        : 'border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-[#334155] dark:text-[#CBD5E1]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>كلاسيكي</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeVisualStyle('honor_glass')}
                    aria-pressed={visualStyle === 'honor_glass'}
                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors ${
                      visualStyle === 'honor_glass'
                        ? 'itsu-btn-theme border-transparent text-white'
                        : 'border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-[#334155] dark:text-[#CBD5E1]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>زجاجي خفيف</span>
                  </button>
                </div>
              </div>
            )}
            <PWAInstallButton compact />
            {userEmail ? (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-60 border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A1219] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#4D1821]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('membership')}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors itsu-btn-theme"
              >
                <IdCard className="w-4 h-4" aria-hidden="true" />
                <span>تقديم طلب عضوية جديد</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
