import {
  BarChart3,
  BellPlus,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Paintbrush,
  Shield,
  Users,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DASHBOARD_TAB_META,
  type DashboardNavGroupId,
  type DashboardSubTab,
} from '../utils/rbac';

const GROUP_ICONS: Record<DashboardNavGroupId, typeof BarChart3> = {
  reports: BarChart3,
  operations: Users,
  leadership: Shield,
};

const TAB_ICONS: Record<DashboardSubTab, typeof BarChart3> = {
  analytics: BarChart3,
  budget: Wallet,
  audit: ClipboardList,
  memberships: CheckCircle2,
  committees: Building2,
  broadcast: BellPlus,
  cards_print: CreditCard,
  appearance: Paintbrush,
  rbac: Shield,
  union_plan: FileSpreadsheet,
};

export interface VisibleDashboardGroup {
  id: DashboardNavGroupId;
  label: string;
  hint: string;
  items: DashboardSubTab[];
}

interface AdminDashboardRibbonProps {
  visibleGroups: VisibleDashboardGroup[];
  activeSubTab: DashboardSubTab;
  onSelectSubTab: (tab: DashboardSubTab) => void;
  pendingMembershipsCount?: number;
}

export function AdminDashboardRibbon({
  visibleGroups,
  activeSubTab,
  onSelectSubTab,
  pendingMembershipsCount = 0,
}: AdminDashboardRibbonProps) {
  const [openGroup, setOpenGroup] = useState<DashboardNavGroupId | null>(null);

  // Close Tier 2 gracefully if user role changes and openGroup is no longer visible
  const resolvedOpenGroup =
    openGroup && visibleGroups.some((g) => g.id === openGroup) ? openGroup : null;

  const activeGroupId =
    visibleGroups.find((g) => g.items.includes(activeSubTab))?.id ??
    visibleGroups[0]?.id ??
    null;

  const expandedGroupData = resolvedOpenGroup
    ? visibleGroups.find((g) => g.id === resolvedOpenGroup) ?? null
    : null;

  useEffect(() => {
    if (!resolvedOpenGroup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenGroup(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resolvedOpenGroup]);

  if (visibleGroups.length === 0) {
    return null;
  }

  return (
    <nav
      id="itsu-admin-ribbon"
      aria-label="شريط أقسام لوحة الإدارة"
      className="sticky top-[56px] lg:top-[70px] z-30 bg-white dark:bg-[#0B1626] border-b border-[#CBD5E1] dark:border-[#203959] shadow-[0_2px_6px_rgba(15,23,42,0.04)] dark:shadow-none print:hidden"
    >
      {/* Tier 1: Primary Categories directly flush beneath TopBar */}
      <div className="max-w-[1280px] mx-auto px-2 sm:px-8">
        <div
          className="grid gap-1 sm:gap-2 py-1.5"
          style={{
            gridTemplateColumns: `repeat(${visibleGroups.length}, minmax(0, 1fr))`,
          }}
        >
          {visibleGroups.map((group) => {
            const GroupIcon = GROUP_ICONS[group.id];
            const isExpanded = resolvedOpenGroup === group.id;
            const containsActive = activeGroupId === group.id;
            const activeSubMeta = containsActive ? DASHBOARD_TAB_META[activeSubTab] : null;
            const showGroupBadge =
              group.id === 'operations' && pendingMembershipsCount > 0;

            return (
              <button
                key={group.id}
                type="button"
                aria-expanded={isExpanded}
                aria-controls={`admin-ribbon-tier2-${group.id}`}
                onClick={() =>
                  setOpenGroup((prev) => (prev === group.id ? null : group.id))
                }
                className={`min-h-[42px] px-2 sm:px-3.5 py-1.5 rounded-lg flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold transition-colors border ${
                  isExpanded
                    ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-xs'
                    : containsActive
                      ? 'bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8] border-[#BAE6FD] dark:border-[#1E496D]'
                      : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#334155] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:border-[#94A3B8] dark:hover:border-[#38BDF8]/50 hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <GroupIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {group.label}
                  {activeSubMeta && !isExpanded ? (
                    <span className="hidden md:inline font-medium opacity-80">
                      {' · '}
                      {activeSubMeta.label}
                    </span>
                  ) : null}
                </span>
                {showGroupBadge && (
                  <span
                    className={`font-mono-tabular px-1.5 py-0.5 rounded text-[10px] leading-none shrink-0 ${
                      isExpanded
                        ? 'bg-white text-[#0284C7]'
                        : 'bg-[#0284C7] text-white'
                    }`}
                  >
                    {pendingMembershipsCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Tier 2: Flush Sub-Options Ribbon appearing directly underneath on group click */}
      {expandedGroupData && (
        <div
          id={`admin-ribbon-tier2-${expandedGroupData.id}`}
          className="bg-[#F8FAFC] dark:bg-[#0E1C2F] border-t border-[#E2E8F0] dark:border-[#203959]"
        >
          <div className="max-w-[1280px] mx-auto px-2 sm:px-8 py-1.5 flex items-center gap-1.5 sm:gap-2 overflow-x-auto itsu-hide-scrollbar sm:flex-wrap">
            {expandedGroupData.items.map((tabId) => {
              const Icon = TAB_ICONS[tabId];
              const meta = DASHBOARD_TAB_META[tabId];
              const isSelected = activeSubTab === tabId;
              const showBadge =
                tabId === 'memberships' && pendingMembershipsCount > 0;

              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => onSelectSubTab(tabId)}
                  aria-pressed={isSelected}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7] shadow-xs'
                      : 'bg-white dark:bg-[#102238] text-[#334155] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7] dark:hover:border-[#38BDF8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-[#38BDF8] dark:text-white' : 'text-[#0284C7] dark:text-[#38BDF8]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                  {showBadge && (
                    <span
                      className={`font-mono-tabular px-1.5 py-0.5 rounded text-[10px] leading-none ${
                        isSelected
                          ? 'bg-[#0284C7] dark:bg-white dark:text-[#0284C7] text-white'
                          : 'bg-[#0284C7] text-white'
                      }`}
                    >
                      {pendingMembershipsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
