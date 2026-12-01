import {
  Bell,
  BookOpen,
  Calendar,
  Camera,
  CheckSquare,
  Compass,
  FileText,
  Home,
  IdCard,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NavSection } from '../types/itsu';
import { ItsuMark } from './ItsuBrand';
import { PWAInstallButton } from './PWAInstallButton';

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
}

const PUBLIC_NAV_ITEMS: { id: NavSection; label: string; Icon: typeof Home }[] = [
  { id: 'overview', label: 'الرئيسية', Icon: Home },
  { id: 'news', label: 'الأخبار', Icon: Newspaper },
  { id: 'events', label: 'الفعاليات', Icon: Calendar },
  { id: 'initiatives', label: 'المبادرات', Icon: BookOpen },
  { id: 'guide', label: 'دليل الاتحاد', Icon: Compass },
  { id: 'forum', label: 'المنتدى', Icon: MessageSquare },
  { id: 'membership', label: 'طلب العضوية', Icon: IdCard },
];

const APPROVED_MEMBER_TOP_NAV_ITEMS: {
  id: NavSection;
  label: string;
  Icon: typeof Home;
}[] = [
  { id: 'overview', label: 'الرئيسية', Icon: Home },
  { id: 'news', label: 'الأخبار', Icon: Newspaper },
  { id: 'events', label: 'الفعاليات', Icon: Calendar },
  { id: 'guide', label: 'دليل الاتحاد', Icon: Compass },
  { id: 'forum', label: 'المنتدى', Icon: MessageSquare },
  { id: 'membership', label: 'بطاقتي', Icon: IdCard },
];

const SUPPORT_MOBILE_ITEM: { id: NavSection; label: string; Icon: typeof Home } = {
  id: 'support',
  label: 'الشكاوى والدعم',
  Icon: ShieldAlert,
};

const WORKSPACE_NAV_ITEMS: {
  id: NavSection;
  label: string;
  Icon: typeof CheckSquare;
}[] = [
  { id: 'initiatives', label: 'المبادرات والدورات', Icon: BookOpen },
  { id: 'tasks', label: 'مهام المجلس', Icon: CheckSquare },
  { id: 'media_admin', label: 'معرض الإعلام', Icon: Camera },
  { id: 'official_templates', label: 'الأوراق والقوالب', Icon: FileText },
  { id: 'dashboard', label: 'لوحة الإدارة', Icon: LayoutDashboard },
];

export function TopBar({
  activeSection,
  onNavigate,
  isSignedIn,
  isApprovedMember,
  hasInitiativeNotifications = false,
  visibleSections,
  userEmail,
  userName,
  userRoleLabel,
  pendingMembershipsCount = 0,
  academicSessionStudentId = null,
  unreadNotificationsCount,
  visibleNotificationsCount = 0,
  onOpenNotifications,
  onSignIn,
  onSignOut,
  authLoading,
  brandName = 'اتحاد الطلبة',
  institutionSubtitle = 'كلية تقنية المعلومات',
  brandCode = 'ITSU',
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = isApprovedMember
    ? APPROVED_MEMBER_TOP_NAV_ITEMS.filter((item) => visibleSections.includes(item.id))
    : PUBLIC_NAV_ITEMS.filter((item) => visibleSections.includes(item.id));

  const mobileMainItems = visibleSections.includes('support')
    ? [...navItems, SUPPORT_MOBILE_ITEM]
    : navItems;

  const mobileWorkspaceItems = isApprovedMember
    ? WORKSPACE_NAV_ITEMS.filter((item) => visibleSections.includes(item.id))
    : [];

  const canOpenNotificationsDrawer =
    isApprovedMember ||
    (isSignedIn && hasInitiativeNotifications) ||
    visibleNotificationsCount > 0;

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-[70px] flex items-center justify-between gap-6">
          {/* Zone 1: Single-Line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="flex items-center gap-2.5 text-[#0F172A] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0284C7] rounded-md"
            aria-label="العودة إلى الصفحة الرئيسية لاتحاد طلبة كلية تقنية المعلومات"
          >
            <ItsuMark theme="dark" size={30} />
            <span className="font-display text-lg font-extrabold tracking-tight whitespace-nowrap">
              {brandName}
            </span>
          </button>

          {/* Zone 2: Clean Typographic Navigation */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative h-[70px] inline-flex items-center text-sm whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#0284C7] ${
                    isActive
                      ? 'text-[#0F172A] font-bold'
                      : 'text-[#475569] font-medium hover:text-[#0F172A]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 right-0 left-0 h-[2px] bg-[#0284C7]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Slide-Over Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:inline-flex">
              <PWAInstallButton />
            </div>
            {!isApprovedMember && canOpenNotificationsDrawer && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0369A1] hover:border-[#0284C7] transition-colors whitespace-nowrap shrink-0"
                aria-label="عرض الإعلانات والتنبيهات"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{hasInitiativeNotifications ? 'إشعارات المبادرة' : 'الإعلانات'}</span>
                <span className="font-mono-tabular">
                  ({hasInitiativeNotifications ? unreadNotificationsCount : visibleNotificationsCount})
                </span>
              </button>
            )}
            {userEmail ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authLoading}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                aria-label={`تسجيل الخروج من حساب ${userName || userEmail}`}
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-semibold hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{authLoading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#0F172A] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] transition-colors"
              aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileOpen}
              aria-controls="itsu-mobile-slideover"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-semibold sm:hidden">القائمة</span>
            </button>
          </div>
        </div>
      </header>

      {/* Right-Anchored Mobile Slide-Over Navigation Drawer */}
      <div
        id="itsu-mobile-slideover"
        role="dialog"
        aria-modal="true"
        aria-label="قائمة التنقل الرئيسية"
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />

        <aside
          className={`fixed top-0 right-0 bottom-0 w-[min(320px,86vw)] bg-white border-l border-[#E2E8F0] shadow-2xl flex flex-col transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="px-5 h-[70px] border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <ItsuMark theme="dark" size={30} />
              <div>
                <div className="font-display text-sm font-extrabold text-[#0F172A]">
                  {brandName}
                </div>
                <div className="text-[11px] text-[#475569]">
                  {institutionSubtitle} · {brandCode}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] border border-[#E2E8F0] transition-colors"
              aria-label="إغلاق القائمة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
            {(userEmail || academicSessionStudentId) && (
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <div className="text-[13px] font-bold text-[#0F172A] truncate">
                  {userEmail ? userName || userEmail : `رقم القيد: ${academicSessionStudentId}`}
                </div>
                <div className="text-xs text-[#0369A1] font-semibold">
                  {userEmail
                    ? userRoleLabel || (isApprovedMember ? 'عضو معتمد' : 'طلب قيد المتابعة')
                    : 'جلسة دخول بالرقم الأكاديمي'}
                </div>
                {userEmail && (
                  <div className="font-mono-tabular text-[11px] text-[#475569] truncate" dir="ltr">
                    {userEmail}
                  </div>
                )}
              </div>
            )}

            <nav className="space-y-1" aria-label="روابط البوابة">
              <div className="px-2 pb-1.5 text-xs font-semibold text-[#475569]">
                التنقل الرئيسي
              </div>
              {mobileMainItems.map(({ id, label, Icon }) => {
                const isActive = activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNav(id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F0F9FF] text-[#0369A1] border border-[#BAE6FD] font-bold'
                        : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] border border-transparent'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#0284C7]' : 'text-[#475569]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>

            {mobileWorkspaceItems.length > 0 && (
              <nav className="space-y-1 pt-4 border-t border-[#E2E8F0]" aria-label="مساحة المجلس">
                <div className="px-2 pb-1.5 text-xs font-semibold text-[#0369A1]">
                  مساحة المجلس والإدارة
                </div>
                {mobileWorkspaceItems.map(({ id, label, Icon }) => {
                  const isActive = activeSection === id;
                  const showPendingBadge = id === 'dashboard' && pendingMembershipsCount > 0;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNav(id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#0284C7] text-white font-semibold'
                          : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </span>
                      {showPendingBadge && (
                        <span
                          className={`font-mono-tabular px-1.5 py-0.5 rounded text-[11px] font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-[#0284C7] text-white'
                          }`}
                        >
                          {pendingMembershipsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {canOpenNotificationsDrawer && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenNotifications();
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0284C7] text-sm font-medium text-[#0F172A] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <span>
                    {isApprovedMember
                      ? 'التنبيهات الفورية'
                      : hasInitiativeNotifications
                        ? 'إشعارات المبادرة'
                        : 'الإعلانات الطلابية'}
                  </span>
                </span>
                <span className="font-mono-tabular text-xs font-bold text-[#0369A1]">
                  {isApprovedMember || hasInitiativeNotifications
                    ? unreadNotificationsCount
                    : visibleNotificationsCount}
                </span>
              </button>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] shrink-0 space-y-2.5">
            <PWAInstallButton compact />
            <button
              type="button"
              disabled={authLoading}
              onClick={() => {
                setMobileOpen(false);
                if (userEmail) onSignOut();
                else onSignIn();
              }}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-white text-sm font-semibold transition-colors disabled:opacity-60 ${
                userEmail
                  ? 'bg-[#0F172A] hover:bg-[#1E293B]'
                  : 'bg-[#0284C7] hover:bg-[#0369A1]'
              }`}
            >
              {userEmail ? (
                <>
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>تسجيل الخروج</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{authLoading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
