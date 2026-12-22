import {
  Award,
  BarChart3,
  BellPlus,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Inbox,
  MonitorPlay,
  Paintbrush,
  Palette,
  Search,
  Shield,
  Users,
  Wallet,
  Shirt,
  Signpost,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useMotionPreference } from '../hooks/useMotionPreference';
import type { Committee, MediaStudioTab, NavSection, StudioId, UserRole } from '../types/itsu';
import {
  DASHBOARD_TAB_META,
  MEDIA_STUDIO_TAB_META,
  type DashboardNavGroupId,
  type DashboardSubTab,
  getRoleLabel,
} from '../utils/rbac';
import { canUseAdvancedStudioTools, STUDIO_REGISTRY } from '../utils/studioCore';
import { getCommitteeFriendlyLabel, getVisibleStudioSubTools } from '../utils/studioNav';
import { CommitteeEmblem } from './CommitteeEmblem';
import type { WorkspaceTabItem } from './PortalStatusBanners';

const SIDEBAR_COLLAPSE_KEY = 'itsu_member_sidebar_collapsed';

const GROUP_ICONS: Record<DashboardNavGroupId, LucideIcon> = {
  reports: BarChart3,
  operations: Users,
  leadership: Shield,
};

const SUBTAB_ICONS: Record<DashboardSubTab, LucideIcon> = {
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

const MEDIA_ICONS: Record<MediaStudioTab, LucideIcon> = {
  gallery: Camera,
  appearance: Paintbrush,
  certificates: Award,
  social_slides: MonitorPlay,
  signage: Signpost,
  apparel: Shirt,
  identity_kit: Palette,
};

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

interface MemberSidebarProps {
  activeSection: NavSection;
  visibleSections: NavSection[];
  userRole: UserRole;
  userCommitteeId?: string;
  memberUid?: string | null;
  committees?: Committee[];
  workspaceTabs: WorkspaceTabItem[];
  visibleDashboardGroups: {
    id: DashboardNavGroupId;
    label: string;
    hint: string;
    items: DashboardSubTab[];
  }[];
  activeDashboardSubTab: DashboardSubTab;
  pendingMembershipsCount: number;
  visibleMediaStudioTabs: MediaStudioTab[];
  activeMediaStudioTab: MediaStudioTab;
  activeStudioTabs?: Partial<Record<Exclude<StudioId, 'media'>, string>>;
  onNavigate: (section: NavSection) => void;
  onSelectDashboardTool: (tab: DashboardSubTab) => void;
  onSelectMediaStudioTool: (tab: MediaStudioTab) => void;
  onSelectStudioTool?: (studioId: Exclude<StudioId, 'media'>, tabId: string) => void;
  onOpenQuickJump: () => void;
}

export function MemberSidebar({
  activeSection,
  visibleSections,
  userRole,
  userCommitteeId,
  memberUid = null,
  committees = [],
  workspaceTabs,
  visibleDashboardGroups,
  activeDashboardSubTab,
  pendingMembershipsCount,
  visibleMediaStudioTabs,
  activeMediaStudioTab,
  activeStudioTabs = {},
  onNavigate,
  onSelectDashboardTool,
  onSelectMediaStudioTool,
  onSelectStudioTool,
  onOpenQuickJump,
}: MemberSidebarProps) {
  const { isLiteMode } = useMotionPreference();
  const [collapsed, setCollapsed] = useState<boolean>(() => readInitialCollapsed());
  const [expandedStudioId, setExpandedStudioId] = useState<StudioId | null>(null);
  const [openDashboardGroup, setOpenDashboardGroup] = useState<DashboardNavGroupId | null>(null);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Unified list of ALL 6 studios (Media Studio included equally inside the same list!)
  const permittedStudios = STUDIO_REGISTRY.filter((studio) => {
    if (studio.id === 'media') {
      return visibleSections.includes('media_studio') || visibleSections.includes('media_admin') || visibleMediaStudioTabs.length > 0;
    }
    return visibleSections.includes(studio.section);
  });

  const isMediaActive = activeSection === 'media_studio' || activeSection === 'media_admin';

  return (
    <aside
      aria-label="الشريط الجانبي لمساحة العمل"
      className={`hidden lg:flex flex-col shrink-0 sticky top-[71px] self-start h-[calc(100vh-71px)] border-l border-[#D4E3EF] dark:border-[#203959] bg-white/80 dark:bg-[#0B1726]/85 itsu-glass-surface transition-[width] duration-200 print:hidden ${
        collapsed ? 'w-[72px]' : 'w-[264px]'
      }`}
    >
      {/* Top Sidebar Bar: Quick Search + Collapse Toggle */}
      <div className="p-3 border-b border-[#E2E8F0]/80 dark:border-[#203959]/80 flex items-center gap-2">
        {!collapsed ? (
          <button
            type="button"
            onClick={onOpenQuickJump}
            className="flex-1 min-h-[38px] inline-flex items-center justify-between gap-2 px-3 rounded-lg border border-[#CBD5E1]/90 dark:border-[#203959] bg-[#F8FAFC]/90 dark:bg-[#102238] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:border-[#0284C7] hover:text-[#0F172A] dark:hover:text-white transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span className="truncate">بحث سريع...</span>
            </span>
            <kbd className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-[#1A314D] border border-[#E2E8F0] dark:border-[#294364] text-[#64748B] dark:text-[#94A3B8]">
              Ctrl+K
            </kbd>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenQuickJump}
            title="بحث سريع (Ctrl+K)"
            aria-label="بحث سريع"
            className="mx-auto min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1]/90 dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[#0284C7] dark:text-[#38BDF8] hover:border-[#0284C7] transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={toggleCollapsed}
          title={collapsed ? 'توسيع الشريط الجانبي' : 'طي الشريط الجانبي'}
          aria-label={collapsed ? 'توسيع الشريط الجانبي' : 'طي الشريط الجانبي'}
          className="min-h-[38px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#EEF4FA] dark:hover:bg-[#13263E] hover:text-[#0F172A] dark:hover:text-white transition-colors shrink-0"
        >
          {collapsed ? (
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Scrollable Navigation Body */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-5">
        {/* Group 1: Daily Workspace */}
        {workspaceTabs.length > 0 && (
          <nav className="space-y-1" aria-label="مساحة العمل اليومية">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                مساحة عملي اليومية
              </div>
            )}
            {workspaceTabs.map(({ id, label, Icon, badge }) => {
              const isActive = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  title={collapsed ? label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-full min-h-[40px] flex items-center gap-2.5 rounded-lg text-[13px] transition-colors ${
                    collapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } ${
                    isActive
                      ? 'bg-[#EEF6FF] dark:bg-[#0D2842] text-[#0F172A] dark:text-[#F8FAFC] font-bold'
                      : 'text-[#475569] dark:text-[#CBD5E1] font-medium hover:bg-[#F1F5F9]/80 dark:hover:bg-[#13263E] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {isActive &&
                    (isLiteMode ? (
                      <span
                        className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-l-full itsu-accent-bar"
                        aria-hidden="true"
                      />
                    ) : (
                      <motion.span
                        layoutId="itsu-sidebar-active-rail"
                        transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                        className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-l-full itsu-accent-bar"
                        aria-hidden="true"
                      />
                    ))}
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                      aria-hidden="true"
                    />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </span>
                  {!collapsed && badge && (
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded-md bg-[#0284C7] text-white text-[10px] font-bold leading-none shrink-0">
                      {badge}
                    </span>
                  )}
                  {collapsed && badge && (
                    <span
                      className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-[#0284C7]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Group 2: Unified Permitted Committee Tools (All 6 share the exact same expandable arrow) */}
        {permittedStudios.length > 0 && (
          <nav
            className="space-y-1 pt-4 border-t border-[#E2E8F0]/80 dark:border-[#203959]/80"
            aria-label="أدوات اللجان المتاحة لك"
          >
            {!collapsed && (
              <div className="px-2.5 pb-1 flex items-center justify-between text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                <span>{permittedStudios.length === 1 ? 'أدوات لجنتي' : 'أدوات اللجان'}</span>
                {permittedStudios.length > 1 && (
                  <span className="font-mono-tabular text-[10px] opacity-80">{permittedStudios.length}</span>
                )}
              </div>
            )}
            {permittedStudios.map((studio) => {
              const isMedia = studio.id === 'media';
              const isSelected = isMedia ? isMediaActive : activeSection === studio.section;
              const friendlyLabel = getCommitteeFriendlyLabel(studio.id);
              const genericSubTools =
                studio.id === 'media'
                  ? []
                  : getVisibleStudioSubTools({
                      studioId: studio.id,
                      isAdvanced: canUseAdvancedStudioTools({
                        studioId: studio.id,
                        role: userRole,
                        userCommitteeId,
                      }),
                      memberUid,
                      memberToolAccess: committees.find((c) => c.id === studio.id)?.memberToolAccess,
                    });
              const hasSubTools =
                studio.id === 'media'
                  ? visibleMediaStudioTabs.length > 0
                  : genericSubTools.length > 0;
              const isExpanded =
                !collapsed &&
                hasSubTools &&
                (expandedStudioId === studio.id ||
                  (expandedStudioId === null && (isSelected || permittedStudios.length === 1)));
              const activeGenericTab =
                studio.id === 'media'
                  ? undefined
                  : activeStudioTabs[studio.id] ?? genericSubTools[0]?.id;

              return (
                <div key={studio.id} className="space-y-0.5">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (isMedia && visibleMediaStudioTabs.length > 0) {
                          onSelectMediaStudioTool(activeMediaStudioTab);
                        } else {
                          onNavigate(studio.section);
                        }
                        setExpandedStudioId(studio.id);
                      }}
                      title={collapsed ? friendlyLabel : undefined}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`relative flex-1 min-h-[40px] flex items-center gap-2.5 rounded-lg text-[13px] transition-colors ${
                        collapsed ? 'justify-center px-2' : 'px-2.5 text-right'
                      } ${
                        isSelected
                          ? 'bg-[#EEF6FF] dark:bg-[#0D2842] text-[#0F172A] dark:text-[#F8FAFC] font-bold'
                          : 'text-[#334155] dark:text-[#CBD5E1] font-medium hover:bg-[#F1F5F9]/80 dark:hover:bg-[#13263E] hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      {isSelected &&
                        (isLiteMode ? (
                          <span
                            className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-l-full itsu-accent-bar"
                            aria-hidden="true"
                          />
                        ) : (
                          <motion.span
                            layoutId="itsu-sidebar-active-rail"
                            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                            className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-l-full itsu-accent-bar"
                            aria-hidden="true"
                          />
                        ))}
                      <CommitteeEmblem
                        committeeId={studio.id}
                        committeeName={friendlyLabel}
                        size={24}
                      />
                      {!collapsed && (
                        <span className="truncate flex-1">{friendlyLabel}</span>
                      )}
                    </button>

                    {!collapsed && hasSubTools && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStudioId((prev) =>
                            prev === studio.id || (prev === null && isExpanded) ? null : studio.id
                          )
                        }
                        aria-expanded={isExpanded}
                        aria-label={`إظهار أو إخفاء ${friendlyLabel}`}
                        className="min-h-[36px] min-w-[28px] inline-flex items-center justify-center rounded-md text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#13263E]"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="mr-6 pr-2.5 py-1 border-r border-[#CBD5E1] dark:border-[#203959] space-y-0.5">
                      {isMedia
                        ? visibleMediaStudioTabs.map((tabId) => {
                            const SubIcon = MEDIA_ICONS[tabId];
                            const meta = MEDIA_STUDIO_TAB_META[tabId];
                            const isSubActive = isMediaActive && activeMediaStudioTab === tabId;
                            return (
                              <button
                                key={tabId}
                                type="button"
                                onClick={() => onSelectMediaStudioTool(tabId)}
                                className={`w-full min-h-[34px] flex items-center gap-2 px-2.5 py-1 rounded-md text-xs transition-colors text-right ${
                                  isSubActive
                                    ? 'bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0369A1] dark:text-[#38BDF8] font-bold'
                                    : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#13263E] hover:text-[#0F172A] dark:hover:text-white'
                                }`}
                              >
                                <SubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{meta.label}</span>
                              </button>
                            );
                          })
                        : genericSubTools.map((tool) => {
                            const isSubActive = isSelected && activeGenericTab === tool.id;
                            return (
                              <button
                                key={tool.id}
                                type="button"
                                onClick={() => {
                                  if (onSelectStudioTool) {
                                    onSelectStudioTool(studio.id as Exclude<StudioId, 'media'>, tool.id);
                                  } else {
                                    onNavigate(studio.section);
                                  }
                                }}
                                className={`w-full min-h-[34px] flex items-center gap-2 px-2.5 py-1 rounded-md text-xs transition-colors text-right ${
                                  isSubActive
                                    ? 'bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0369A1] dark:text-[#38BDF8] font-bold'
                                    : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#13263E] hover:text-[#0F172A] dark:hover:text-white'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    isSubActive ? 'bg-[#0284C7] dark:bg-[#38BDF8]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
                                  }`}
                                  aria-hidden="true"
                                />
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

        {/* Group 3: Executive Leadership & Admin */}
        {visibleDashboardGroups.length > 0 && (
          <nav
            className="space-y-1.5 pt-4 border-t border-[#E2E8F0]/80 dark:border-[#203959]/80"
            aria-label="القيادة والإدارة"
          >
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                القيادة والإدارة
              </div>
            )}
            {visibleDashboardGroups.map((group) => {
              const GroupIcon = GROUP_ICONS[group.id];
              const containsActive =
                activeSection === 'dashboard' && group.items.includes(activeDashboardSubTab);
              const isExpanded =
                !collapsed &&
                (openDashboardGroup === group.id ||
                  (openDashboardGroup === null && containsActive));
              const showBadge = group.id === 'operations' && pendingMembershipsCount > 0;

              return (
                <div key={group.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (collapsed) {
                        onSelectDashboardTool(group.items[0]);
                      } else {
                        setOpenDashboardGroup((prev) => (prev === group.id ? null : group.id));
                      }
                    }}
                    title={collapsed ? group.label : undefined}
                    aria-expanded={!collapsed ? isExpanded : undefined}
                    className={`relative w-full min-h-[40px] flex items-center gap-2 rounded-lg text-[13px] transition-colors ${
                      collapsed ? 'justify-center px-2' : 'justify-between px-3'
                    } ${
                      containsActive
                        ? 'bg-[#EEF6FF] dark:bg-[#0D2842] text-[#0369A1] dark:text-[#38BDF8] font-bold'
                        : 'text-[#334155] dark:text-[#CBD5E1] font-medium hover:bg-[#F1F5F9]/80 dark:hover:bg-[#13263E] hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <GroupIcon className="w-4 h-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{group.label}</span>}
                    </span>
                    {!collapsed && (
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {showBadge && (
                          <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#0284C7] text-white text-[10px] font-bold leading-none">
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
                    )}
                    {collapsed && showBadge && (
                      <span
                        className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-[#0284C7]"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mr-5 pr-2.5 py-1 border-r border-[#CBD5E1] dark:border-[#203959] space-y-0.5">
                      {group.items.map((tabId) => {
                        const SubIcon = SUBTAB_ICONS[tabId];
                        const meta = DASHBOARD_TAB_META[tabId];
                        const isSubActive =
                          activeSection === 'dashboard' && activeDashboardSubTab === tabId;
                        const showSubBadge =
                          tabId === 'memberships' && pendingMembershipsCount > 0;
                        return (
                          <button
                            key={tabId}
                            type="button"
                            onClick={() => onSelectDashboardTool(tabId)}
                            className={`w-full min-h-[34px] flex items-center justify-between gap-2 px-2.5 py-1 rounded-md text-xs transition-colors text-right ${
                              isSubActive
                                ? 'bg-[#0284C7] text-white font-bold'
                                : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#13263E] hover:text-[#0F172A] dark:hover:text-white'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 truncate">
                              <SubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{meta.label}</span>
                            </span>
                            {showSubBadge && (
                              <span
                                className={`font-mono-tabular px-1.5 py-0.5 rounded text-[10px] font-bold leading-none ${
                                  isSubActive ? 'bg-white text-[#0284C7]' : 'bg-[#0284C7] text-white'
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
          </nav>
        )}
      </div>

      {/* Sidebar Footer: Role Summary */}
      <div className="p-3 border-t border-[#E2E8F0]/80 dark:border-[#203959]/80 bg-[#F8FAFC]/70 dark:bg-[#081221]/60">
        {collapsed ? (
          <div
            title={`الصلاحية: ${getRoleLabel(userRole)}`}
            className="w-9 h-9 mx-auto rounded-lg bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0369A1] dark:text-[#38BDF8] flex items-center justify-center"
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#64748B] dark:text-[#94A3B8]">مستوى الصلاحية</span>
            <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {getRoleLabel(userRole)}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
