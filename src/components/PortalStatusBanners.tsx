import {
  Award,
  BarChart3,
  Bell,
  BellPlus,
  Camera,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  CreditCard,
  FileSpreadsheet,
  IdCard,
  Inbox,
  MonitorPlay,
  Paintbrush,
  Palette,
  Shield,
  Shirt,
  Signpost,
  Users,
  Wallet,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import type {
  MediaStudioTab,
  NavSection,
  NotificationItem,
  UserProfile,
  UserRole,
} from '../types/itsu';
import { resolveNextMenuIndex } from '../utils/menuKeyboard';
import {
  DASHBOARD_TAB_META,
  MEDIA_STUDIO_TAB_META,
  type DashboardNavGroupId,
  type DashboardSubTab,
  getRoleLabel,
} from '../utils/rbac';

const DESKTOP_GROUP_ICONS: Record<DashboardNavGroupId, LucideIcon> = {
  reports: BarChart3,
  operations: Users,
  leadership: Shield,
};

const DESKTOP_SUBTAB_ICONS: Record<DashboardSubTab, LucideIcon> = {
  inbox: Inbox,
  analytics: BarChart3,
  budget: Wallet,
  audit: ClipboardList,
  memberships: CheckCircle2,
  broadcast: BellPlus,
  cards_print: CreditCard,
  rbac: Shield,
  union_plan: FileSpreadsheet,
};

const DESKTOP_MEDIA_ICONS: Record<MediaStudioTab, LucideIcon> = {
  gallery: Camera,
  appearance: Paintbrush,
  certificates: Award,
  social_slides: MonitorPlay,
  signage: Signpost,
  apparel: Shirt,
  identity_kit: Palette,
};

type DesktopDropdownId = DashboardNavGroupId | 'media_studio';

export interface WorkspaceTabItem {
  id: NavSection;
  label: string;
  Icon: LucideIcon;
  badge?: number;
}

interface PortalStatusBannersProps {
  isSignedIn: boolean;
  isApprovedAccess: boolean;
  academicSessionStudentId: string | null;
  academicSessionPassesCount: number;
  hasInitiativeNotifications: boolean;
  visibleNotificationsCount: number;
  userProfile: UserProfile | null;
  userRole: UserRole;
  activeSection: NavSection;
  workspaceTabs: WorkspaceTabItem[];
  visibleDashboardGroups?: {
    id: DashboardNavGroupId;
    label: string;
    hint: string;
    items: DashboardSubTab[];
  }[];
  activeDashboardSubTab?: DashboardSubTab;
  pendingMembershipsCount?: number;
  onSelectDashboardTool?: (tab: DashboardSubTab) => void;
  visibleMediaStudioTabs?: MediaStudioTab[];
  activeMediaStudioTab?: MediaStudioTab;
  onSelectMediaStudioTool?: (tab: MediaStudioTab) => void;
  liveToast: NotificationItem | null;
  authNotice: string | null;
  roleSyncError: string | null;
  roleSyncRetrying: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenNotifications: () => void;
  onAcademicIdSignOut: () => void;
  onDismissLiveToast: () => void;
  onDismissAuthNotice: () => void;
  onRetryRoleSync: () => Promise<void>;
}

export function PortalStatusBanners({
  isSignedIn,
  isApprovedAccess,
  academicSessionStudentId,
  academicSessionPassesCount,
  hasInitiativeNotifications,
  visibleNotificationsCount,
  userProfile,
  userRole,
  activeSection,
  workspaceTabs,
  visibleDashboardGroups = [],
  activeDashboardSubTab,
  pendingMembershipsCount = 0,
  onSelectDashboardTool,
  visibleMediaStudioTabs = [],
  activeMediaStudioTab,
  onSelectMediaStudioTool,
  liveToast,
  authNotice,
  roleSyncError,
  roleSyncRetrying,
  onNavigate,
  onOpenNotifications,
  onAcademicIdSignOut,
  onDismissLiveToast,
  onDismissAuthNotice,
  onRetryRoleSync,
}: PortalStatusBannersProps) {
  const isOnline = useOnlineStatus();
  const [openDesktopGroup, setOpenDesktopGroup] = useState<DesktopDropdownId | null>(null);
  const dropdownBarRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Partial<Record<DesktopDropdownId, HTMLButtonElement | null>>>({});
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openDesktopGroup) return;
    const activeGroup = openDesktopGroup;
    const rafId = window.requestAnimationFrame(() => {
      const firstItem = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
      firstItem?.focus();
    });

    const onPointerDown = (e: MouseEvent) => {
      if (dropdownBarRef.current && !dropdownBarRef.current.contains(e.target as Node)) {
        setOpenDesktopGroup(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpenDesktopGroup(null);
        triggerRefs.current[activeGroup]?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openDesktopGroup]);

  const handleMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []
    );
    if (items.length === 0) return;
    const activeEl = document.activeElement as HTMLButtonElement | null;
    const currentIndex = activeEl ? items.indexOf(activeEl) : -1;
    const nextIndex = resolveNextMenuIndex(currentIndex, e.key, items.length);
    if (nextIndex !== null) {
      e.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  return (
    <>
      {!isSignedIn && academicSessionStudentId && (
        <div className="bg-gradient-to-l from-[#EEF7FF]/90 via-white/95 to-[#ECFDF5]/90 dark:from-[#0C2138]/95 dark:via-[#0E1C2F]/95 dark:to-[#0A2925]/95 backdrop-blur-sm border-b border-[#D4E3EF] dark:border-[#203959]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5F9]">
              <IdCard className="w-4 h-4 text-[#047857] dark:text-[#34D399] shrink-0" aria-hidden="true" />
              <span>
                دخول بالرقم الأكاديمي:{' '}
                <strong className="font-mono-tabular">{academicSessionStudentId}</strong>
                {academicSessionPassesCount > 0
                  ? ` · ${academicSessionPassesCount} مبادرة مسجلة`
                  : ' · لا توجد طلبات مسجلة لهذا الرقم حالياً'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {hasInitiativeNotifications && (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-[#0369A1] dark:text-[#38BDF8] font-semibold hover:underline"
                >
                  <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إشعارات المبادرة ({visibleNotificationsCount})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('initiatives')}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg itsu-btn-growth-gradient font-semibold"
              >
                نافذة المبادرات وبطاقاتي
              </button>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="min-h-[40px] px-3 py-1.5 rounded-lg itsu-btn-surface-tint font-medium"
              >
                الشكاوى
              </button>
              <button
                type="button"
                onClick={onAcademicIdSignOut}
                className="min-h-[40px] px-2.5 text-[#475569] dark:text-[#CBD5E1] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] font-medium"
              >
                خروج الرقم الأكاديمي
              </button>
            </div>
          </div>
        </div>
      )}

      {isSignedIn && !isApprovedAccess && (
        <div className="bg-gradient-to-l from-[#EEF7FF]/90 via-white/95 to-[#ECFDF5]/90 dark:from-[#0C2138]/95 dark:via-[#0E1C2F]/95 dark:to-[#0A2925]/95 backdrop-blur-sm border-b border-[#D4E3EF] dark:border-[#203959]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5F9]">
              <Clock3 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span>
                {hasInitiativeNotifications
                  ? 'حساب مشارك في مبادرة نشطة — يقتصر دخولك على نافذة المبادرة وإشعاراتها فقط حتى انتهائها.'
                  : userProfile?.membershipStatus === 'suspended'
                    ? 'حالة العضوية موقوفة — يرجى مراجعة الأمانة العامة أو إرسال استفسار في الشكاوى.'
                    : userProfile?.membershipStatus === 'pending'
                      ? 'طلب عضويتك قيد المراجعة — ستصدر بطاقتك الرقمية وتُتاح المزايا الكاملة فور اعتماد الطلب.'
                      : 'يمكنك التقديم في المبادرات والدورات المفتوحة أو استكمال استمارة عضوية الاتحاد للمراجعة.'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {hasInitiativeNotifications && (
                <button
                  type="button"
                  onClick={() => onNavigate('initiatives')}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg itsu-btn-growth-gradient font-semibold whitespace-nowrap"
                >
                  نافذة المبادرة وبطاقتي
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('membership')}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg itsu-btn-sovereign-gradient font-semibold whitespace-nowrap"
              >
                {userProfile ? 'متابعة حالة الطلب' : 'تقديم استمارة العضوية'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="min-h-[40px] px-2.5 text-[#0369A1] dark:text-[#38BDF8] font-medium hover:underline whitespace-nowrap"
              >
                الشكاوى والدعم
              </button>
            </div>
          </div>
        </div>
      )}

      {isSignedIn && isApprovedAccess && (
        <div
          ref={dropdownBarRef}
          className="hidden lg:block relative z-30 bg-gradient-to-l from-[#EEF7FF]/88 via-white/94 to-[#ECFDF5]/88 dark:from-[#0C2138]/95 dark:via-[#0E1C2F]/95 dark:to-[#0A2925]/95 backdrop-blur-sm border-b border-[#D4E3EF] dark:border-[#203959]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 min-h-[46px] flex items-center justify-between gap-4">
            <div className="flex items-center flex-wrap gap-x-5 gap-y-1">
              {workspaceTabs.length > 0 ? (
                workspaceTabs.map(({ id, label, Icon, badge }) => {
                  const isActive = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setOpenDesktopGroup(null);
                        onNavigate(id);
                      }}
                      className={`relative h-11 inline-flex items-center gap-1.5 text-xs whitespace-nowrap transition-colors ${
                        isActive
                          ? 'text-[#0F172A] dark:text-[#F8FAFC] font-bold'
                          : 'text-[#475569] dark:text-[#94A3B8] font-medium hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 ${isActive ? 'text-[#0284C7] dark:text-[#38BDF8]' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                      {badge && (
                        <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#0284C7] text-white text-[11px] leading-none">
                          {badge}
                        </span>
                      )}
                      {isActive && (
                        <span
                          className="absolute bottom-0 right-0 left-0 h-[2px] itsu-gradient-bar"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })
              ) : (
                <span className="text-xs text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                  عضو معتمد · كلية تقنية المعلومات
                </span>
              )}

              {visibleMediaStudioTabs.length > 0 && (
                <div className="relative">
                  <button
                    ref={(el) => {
                      triggerRefs.current.media_studio = el;
                    }}
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={openDesktopGroup === 'media_studio'}
                    onClick={() =>
                      setOpenDesktopGroup((prev) =>
                        prev === 'media_studio' ? null : 'media_studio'
                      )
                    }
                    className={`min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors ${
                      openDesktopGroup === 'media_studio' || activeSection === 'media_studio'
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                        : 'bg-white/85 dark:bg-[#102238] text-[#334155] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:border-[#7C3AED] dark:hover:border-[#A78BFA]'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>استوديو الإعلام</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        openDesktopGroup === 'media_studio' ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {openDesktopGroup === 'media_studio' && (
                    <div
                      ref={menuRef}
                      role="menu"
                      aria-label="استوديو الإعلام"
                      onKeyDown={handleMenuKeyDown}
                      className="absolute right-0 top-full mt-1.5 w-64 rounded-xl border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] shadow-xl p-1.5 space-y-0.5 z-50"
                    >
                      <div className="px-2.5 py-1 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        المعرض، تخصيص الواجهة، الهوية، والشهادات
                      </div>
                      {visibleMediaStudioTabs.map((tabId) => {
                        const SubIcon = DESKTOP_MEDIA_ICONS[tabId];
                        const meta = MEDIA_STUDIO_TAB_META[tabId];
                        const isSelected =
                          activeSection === 'media_studio' && activeMediaStudioTab === tabId;
                        return (
                          <button
                            key={tabId}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onSelectMediaStudioTool?.(tabId);
                              setOpenDesktopGroup(null);
                            }}
                            className={`w-full min-h-[40px] flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-right transition-colors ${
                              isSelected
                                ? 'bg-[#F5F3FF] dark:bg-[#231942] text-[#6D28D9] dark:text-[#C4B5FD]'
                                : 'text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]'
                            }`}
                          >
                            <SubIcon
                              className="w-3.5 h-3.5 shrink-0 text-[#7C3AED] dark:text-[#A78BFA]"
                              aria-hidden="true"
                            />
                            <span className="truncate">{meta.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {visibleDashboardGroups.length > 0 && (
                <div className="flex items-center gap-1.5 border-r border-[#CBD5E1] dark:border-[#203959] pr-3">
                  {visibleDashboardGroups.map((group) => {
                    const GroupIcon = DESKTOP_GROUP_ICONS[group.id];
                    const isOpen = openDesktopGroup === group.id;
                    const containsActive =
                      activeSection === 'dashboard' &&
                      Boolean(activeDashboardSubTab && group.items.includes(activeDashboardSubTab));
                    const showBadge =
                      group.id === 'operations' && pendingMembershipsCount > 0;

                    return (
                      <div key={group.id} className="relative">
                        <button
                          ref={(el) => {
                            triggerRefs.current[group.id] = el;
                          }}
                          type="button"
                          aria-haspopup="menu"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setOpenDesktopGroup((prev) => (prev === group.id ? null : group.id))
                          }
                          className={`min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors ${
                            isOpen || containsActive
                              ? 'bg-[#0284C7] text-white border-[#0284C7]'
                              : 'bg-white/85 dark:bg-[#102238] text-[#334155] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                          }`}
                        >
                          <GroupIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{group.label}</span>
                          {showBadge && (
                            <span
                              className={`font-mono-tabular px-1.5 py-0.5 rounded text-[11px] leading-none ${
                                isOpen || containsActive
                                  ? 'bg-white text-[#0284C7]'
                                  : 'bg-[#0284C7] text-white'
                              }`}
                            >
                              {pendingMembershipsCount}
                            </span>
                          )}
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {isOpen && (
                          <div
                            ref={menuRef}
                            role="menu"
                            aria-label={group.label}
                            onKeyDown={handleMenuKeyDown}
                            className="absolute right-0 top-full mt-1.5 w-64 rounded-xl border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] shadow-xl p-1.5 space-y-0.5 z-50"
                          >
                            <div className="px-2.5 py-1 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                              {group.hint}
                            </div>
                            {group.items.map((tabId) => {
                              const SubIcon = DESKTOP_SUBTAB_ICONS[tabId];
                              const meta = DASHBOARD_TAB_META[tabId];
                              const isSelected =
                                activeSection === 'dashboard' && activeDashboardSubTab === tabId;
                              const showSubBadge =
                                tabId === 'memberships' && pendingMembershipsCount > 0;
                              return (
                                <button
                                  key={tabId}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    onSelectDashboardTool?.(tabId);
                                    setOpenDesktopGroup(null);
                                  }}
                                  className={`w-full min-h-[40px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-right transition-colors ${
                                    isSelected
                                      ? 'bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8]'
                                      : 'text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-2 truncate">
                                    <SubIcon
                                      className="w-3.5 h-3.5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate">{meta.label}</span>
                                  </span>
                                  {showSubBadge && (
                                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#0284C7] text-white text-[11px] leading-none">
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
            </div>

            <div className="text-xs text-[#475569] dark:text-[#94A3B8] shrink-0 whitespace-nowrap">
              الصلاحية: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{getRoleLabel(userRole)}</strong>
            </div>
          </div>
        </div>
      )}

      {((isSignedIn && isApprovedAccess) || hasInitiativeNotifications) && liveToast && (
        <div role="status" className="max-w-[1280px] mx-auto w-full px-4 sm:px-8 pt-3.5">
          <div className="itsu-gradient-bg rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
              <span className="font-semibold truncate">
                تنبيه فوري جديد: {liveToast.title}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onOpenNotifications();
                  onDismissLiveToast();
                }}
                className="min-h-[40px] px-2 text-[#7DD3FC] hover:underline font-semibold whitespace-nowrap"
              >
                عرض التفاصيل
              </button>
              <button
                type="button"
                onClick={onDismissLiveToast}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/10"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {authNotice && (
        <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-8 pt-3.5">
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={onDismissAuthNotice}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] shrink-0"
              aria-label="إغلاق إشعار الحساب"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {!isOnline && (
        <div role="status" aria-live="polite" className="max-w-[1280px] mx-auto w-full px-4 sm:px-8 pt-3.5">
          <div className="bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] rounded-lg px-4 py-2.5 flex items-center gap-3 text-xs text-[#92400E] dark:text-[#FDE68A]">
            <WifiOff className="w-4 h-4 shrink-0 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
            <span className="leading-relaxed font-medium">
              أنت تتصفح حالياً دون اتصال بالإنترنت من النسخة المحفوظة — تتطلب عمليات إرسال النماذج والاعتمادات استعادة الاتصال.
            </span>
          </div>
        </div>
      )}

      {isSignedIn && roleSyncError && (
        <div role="alert" className="max-w-[1280px] mx-auto w-full px-4 sm:px-8 pt-3.5">
          <div className="bg-[#FEF2F2] dark:bg-[#3A1219] border border-[#FECACA] dark:border-[#7F1D1D] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
            <div className="space-y-0.5 min-w-0">
              <div className="font-bold">تعذر استكمال مزامنة الصلاحيات والإعدادات مع الخادم</div>
              <div className="text-[#B91C1C] dark:text-[#FECACA]">{roleSyncError}</div>
            </div>
            <button
              type="button"
              disabled={roleSyncRetrying}
              onClick={() => void onRetryRoleSync()}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#991B1B] text-white font-semibold hover:bg-[#7F1D1D] disabled:opacity-50 whitespace-nowrap"
            >
              {roleSyncRetrying ? 'جارٍ إعادة المزامنة...' : 'إعادة مزامنة الصلاحيات والإعدادات'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
