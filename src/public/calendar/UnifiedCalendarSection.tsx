/**
 * بوابة الطلبة العامة · التقويم الموحّد
 * أبرز الصادرات: UnifiedCalendarSection
 */
import {
  BookOpen,
  Calendar as CalendarIcon,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock3,
  List,
  MapPin,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AcademicEvent, CouncilTask, Initiative, NavSection, UserRole } from '../../types/itsu';
import { hasMinRole } from '../../utils/rbac/rbacPermissions';
import { filterVisibleTasksForUser } from '../../utils/committees/taskWorkflow';
import {
  ARABIC_MONTH_NAMES,
  ARABIC_WEEKDAYS_SAT_FIRST,
  buildMonthCalendarGrid,
  buildUnifiedCalendarItems,
  downloadCalendarIcs,
  extractCalendarCommittees,
  formatArabicDayHeading,
  groupCalendarItemsByDate,
  toDateKey,
  type UnifiedCalendarItem,
  type UnifiedCalendarItemKind,
} from '../../utils/activities/portalCalendar';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';

interface UnifiedCalendarSectionProps {
  events: AcademicEvent[];
  initiatives: Initiative[];
  tasks: CouncilTask[];
  isApprovedMember: boolean;
  userUid?: string | null;
  userRole?: UserRole;
  userCommitteeId?: string;
  onNavigate: (section: NavSection) => void;
  onOpenTask?: (taskId: string) => void;
}

type CalendarViewMode = 'grid' | 'agenda';

const KIND_META: Record<
  UnifiedCalendarItemKind,
  { label: string; dotClass: string; badgeClass: string; Icon: typeof CalendarIcon }
> = {
  event: {
    label: 'فعالية',
    dotClass: 'bg-[#0284C7] dark:bg-[#38BDF8]',
    badgeClass: 'text-[#0369A1] dark:text-[#38BDF8]',
    Icon: CalendarIcon,
  },
  initiative: {
    label: 'مبادرة / دورة',
    dotClass: 'bg-[#059669] dark:bg-[#34D399]',
    badgeClass: 'text-[#047857] dark:text-[#34D399]',
    Icon: BookOpen,
  },
  task: {
    label: 'مهمة مجلس',
    dotClass: 'bg-[#D97706] dark:bg-[#FBBF24]',
    badgeClass: 'text-[#B45309] dark:text-[#FBBF24]',
    Icon: CheckSquare,
  },
};

export function UnifiedCalendarSection({
  events,
  initiatives,
  tasks,
  isApprovedMember,
  userUid = null,
  userRole = 'student',
  userCommitteeId,
  onNavigate,
  onOpenTask,
}: UnifiedCalendarSectionProps) {
  const now = new Date();
  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());

  const [viewMode, setViewMode] = useState<CalendarViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'agenda' : 'grid'
  );
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(todayKey);
  const [showEvents, setShowEvents] = useState(true);
  const [showInitiatives, setShowInitiatives] = useState(true);
  const [showTasks, setShowTasks] = useState(isApprovedMember);
  const [committeeFilter, setCommitteeFilter] = useState<string>('all');
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const scopedTasks = useMemo(
    () =>
      filterVisibleTasksForUser({
        tasks,
        uid: userUid,
        role: userRole,
        committeeId: userCommitteeId,
        isApprovedMember,
      }),
    [tasks, userUid, userRole, userCommitteeId, isApprovedMember]
  );

  const taskScopeHint = useMemo(() => {
    if (!isApprovedMember) return null;
    if (hasMinRole(userRole, 'executive')) return 'نطاق المهام: جميع مهام الاتحاد';
    if (hasMinRole(userRole, 'committee_deputy')) return 'نطاق المهام: لجنتك والمهام المسندة إليك';
    return 'نطاق المهام: مهامك المسندة إليك فقط';
  }, [isApprovedMember, userRole]);

  const universeItems = useMemo(
    () =>
      buildUnifiedCalendarItems({
        events,
        initiatives,
        tasks: scopedTasks,
        includeTasks: isApprovedMember,
      }),
    [events, initiatives, scopedTasks, isApprovedMember]
  );

  const committeeOptions = useMemo(
    () => extractCalendarCommittees(universeItems),
    [universeItems]
  );

  const typeCounts = useMemo(() => {
    const matchesCommittee = (item: UnifiedCalendarItem) =>
      committeeFilter === 'all' ||
      (item.committeeId || item.committeeName) === committeeFilter;
    let eventCount = 0;
    let initiativeCount = 0;
    let taskCount = 0;
    for (const item of universeItems) {
      if (!matchesCommittee(item)) continue;
      if (item.kind === 'event') eventCount += 1;
      else if (item.kind === 'initiative') initiativeCount += 1;
      else taskCount += 1;
    }
    return { eventCount, initiativeCount, taskCount };
  }, [universeItems, committeeFilter]);

  const allItems = useMemo(
    () =>
      universeItems.filter((item) => {
        if (item.kind === 'event' && !showEvents) return false;
        if (item.kind === 'initiative' && !showInitiatives) return false;
        if (item.kind === 'task' && (!isApprovedMember || !showTasks)) return false;
        if (
          committeeFilter !== 'all' &&
          (item.committeeId || item.committeeName) !== committeeFilter
        ) {
          return false;
        }
        return true;
      }),
    [universeItems, showEvents, showInitiatives, showTasks, isApprovedMember, committeeFilter]
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedCalendarItem[]>();
    for (const item of allItems) {
      if (!item.dateKey) continue;
      const list = map.get(item.dateKey) ?? [];
      list.push(item);
      map.set(item.dateKey, list);
    }
    return map;
  }, [allItems]);

  const undatedItems = useMemo(() => allItems.filter((item) => !item.dateKey), [allItems]);

  const monthPrefix = `${String(viewYear).padStart(4, '0')}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthItems = useMemo(
    () => allItems.filter((item) => item.dateKey?.startsWith(monthPrefix)),
    [allItems, monthPrefix]
  );

  const monthAgendaGroups = useMemo(
    () => groupCalendarItemsByDate(monthItems),
    [monthItems]
  );

  const activeDayItems = useMemo(
    () => (selectedDayKey ? itemsByDate.get(selectedDayKey) ?? [] : monthItems),
    [selectedDayKey, itemsByDate, monthItems]
  );

  const gridCells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const hasActiveFilters =
    !showEvents ||
    !showInitiatives ||
    (isApprovedMember && !showTasks) ||
    committeeFilter !== 'all';

  const resetFilters = () => {
    setShowEvents(true);
    setShowInitiatives(true);
    if (isApprovedMember) setShowTasks(true);
    setCommitteeFilter('all');
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDayKey(null);
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDayKey(null);
  };

  const openItem = (item: UnifiedCalendarItem) => {
    if (item.kind === 'event') onNavigate('events');
    else if (item.kind === 'initiative') onNavigate('initiatives');
    else if (item.kind === 'task') {
      if (onOpenTask) onOpenTask(item.id);
      else onNavigate('tasks');
    }
  };

  const handleExportMonth = () => {
    const label = `${ARABIC_MONTH_NAMES[viewMonth]} ${viewYear}`;
    const ok = downloadCalendarIcs(
      monthItems,
      `itsu-calendar-${monthPrefix}`,
      `تقويم الاتحاد — ${label}`
    );
    if (ok) {
      setExportFeedback(`تم تصدير ${monthItems.length} موعد من ${label}`);
      window.setTimeout(() => setExportFeedback(null), 2600);
    }
  };

  const handleExportSingle = (item: UnifiedCalendarItem) => {
    const ok = downloadCalendarIcs([item], `itsu-${item.kind}-${item.id}`, item.title);
    if (ok) {
      setExportFeedback(`تم حفظ «${item.title}»`);
      window.setTimeout(() => setExportFeedback(null), 2200);
    }
  };

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="calendar"
        icon={CalendarIcon}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const t = new Date();
                setViewYear(t.getFullYear());
                setViewMonth(t.getMonth());
                setSelectedDayKey(toDateKey(t.getFullYear(), t.getMonth(), t.getDate()));
              }}
              className="min-h-[40px] px-3.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white/90 dark:bg-[#0E1C2F] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={handleExportMonth}
              disabled={monthItems.length === 0}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-white/95 dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-xs font-bold text-[#0369A1] dark:text-[#7DD3FC] disabled:opacity-50"
            >
              {exportFeedback ? (
                <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              ) : (
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {exportFeedback ?? `تصدير الشهر (${monthItems.length})`}
              </span>
            </button>
          </div>
        }
      />

      {/* Clean Filter & View Toolbar */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Month Switcher */}
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="الشهر السابق"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] min-w-[140px] text-center font-mono-tabular">
              {ARABIC_MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="الشهر التالي"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* View Mode Switcher */}
          <div
            role="group"
            aria-label="نمط عرض التقويم"
            className="flex lg:inline-flex items-center p-1 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B192C] w-full lg:w-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode('agenda')}
              aria-pressed={viewMode === 'agenda'}
              className={`min-h-[38px] flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg text-xs font-bold transition-colors ${
                viewMode === 'agenda'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>قائمة الأعمال</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`min-h-[38px] flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg text-xs font-bold transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              <span>شبكة الشهر</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#1E3A5F] flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Type Filters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-2 min-h-[38px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
              <input
                type="checkbox"
                checked={showEvents}
                onChange={(e) => setShowEvents(e.target.checked)}
              />
              <span className="w-2 h-2 rounded-full bg-[#0284C7]" aria-hidden="true" />
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">الفعاليات</span>
              <span className="font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                ({typeCounts.eventCount})
              </span>
            </label>
            <label className="inline-flex items-center gap-2 min-h-[38px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
              <input
                type="checkbox"
                checked={showInitiatives}
                onChange={(e) => setShowInitiatives(e.target.checked)}
              />
              <span className="w-2 h-2 rounded-full bg-[#059669]" aria-hidden="true" />
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                المبادرات والدورات
              </span>
              <span className="font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                ({typeCounts.initiativeCount})
              </span>
            </label>
            {isApprovedMember && (
              <label className="inline-flex items-center gap-2 min-h-[38px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                <input
                  type="checkbox"
                  checked={showTasks}
                  onChange={(e) => setShowTasks(e.target.checked)}
                />
                <span className="w-2 h-2 rounded-full bg-[#D97706]" aria-hidden="true" />
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  مواعيد المهام
                </span>
                <span className="font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                  ({typeCounts.taskCount})
                </span>
              </label>
            )}
          </div>

          {/* Committee Filter + Reset */}
          <div className="flex flex-wrap items-center gap-2 text-xs w-full md:w-auto">
            <select
              aria-label="تصفية حسب اللجنة"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="min-h-[38px] flex-1 md:flex-none md:min-w-[160px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 text-xs font-medium"
            >
              <option value="all">جميع اللجان</option>
              {committeeOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[38px] px-2.5 text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:underline whitespace-nowrap"
              >
                مسح الفلاتر
              </button>
            )}
          </div>
        </div>

        {taskScopeHint && (
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] pt-1">
            {taskScopeHint}
          </p>
        )}
      </div>

      {/* Agenda View (mobile-first list grouped by date) */}
      {viewMode === 'agenda' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-4">
            {monthAgendaGroups.length === 0 ? (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center space-y-2">
                <CalendarIcon className="w-8 h-8 mx-auto text-[#94A3B8]" aria-hidden="true" />
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  لا توجد مواعيد مجدولة في {ARABIC_MONTH_NAMES[viewMonth]} {viewYear}
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  جرّب التنقل إلى شهر آخر أو تعديل فلاتر النوع واللجنة أعلاه.
                </p>
              </div>
            ) : (
              monthAgendaGroups.map((group) => {
                const isTodayGroup = group.dateKey === todayKey;
                return (
                  <section
                    key={group.dateKey}
                    className={`bg-white dark:bg-[#0E1C2F] border rounded-xl overflow-hidden ${
                      isTodayGroup
                        ? 'border-[#0284C7] dark:border-[#38BDF8]'
                        : 'border-[#E2E8F0] dark:border-[#203959]'
                    }`}
                  >
                    <header
                      className={`px-4 py-3 border-b flex items-center justify-between gap-2 text-xs ${
                        isTodayGroup
                          ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border-[#BAE6FD] dark:border-[#1E496D] text-[#0369A1] dark:text-[#7DD3FC]'
                          : 'bg-[#F8FAFC] dark:bg-[#0B192C] border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#E2E8F0]'
                      }`}
                    >
                      <h2 className="font-display font-bold">
                        {formatArabicDayHeading(group.dateKey, todayKey)}
                      </h2>
                      <span className="font-mono-tabular text-[11px] opacity-80">
                        {group.items.length} {group.items.length === 1 ? 'موعد' : 'مواعيد'}
                      </span>
                    </header>

                    <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                      {group.items.map((item) => {
                        const meta = KIND_META[item.kind];
                        const Icon = meta.Icon;
                        return (
                          <li
                            key={`${item.kind}-${item.id}`}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => openItem(item)}
                              className="flex-1 text-right space-y-1 min-w-0 hover:opacity-85 transition-opacity"
                            >
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className={`inline-flex items-center gap-1 font-bold ${meta.badgeClass}`}>
                                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>{meta.label}</span>
                                </span>
                                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#475569]">·</span>
                                <span className="text-[#64748B] dark:text-[#94A3B8]">
                                  {item.statusLabel}
                                </span>
                              </div>
                              <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                {item.title}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono-tabular">
                                <span>{item.committeeName}</span>
                                <span aria-hidden="true">·</span>
                                <span>{item.dateLabel}</span>
                                {item.location && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-0.5">
                                      <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      <span>{item.location}</span>
                                    </span>
                                  </>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleExportSingle(item)}
                                aria-label={`حفظ ${item.title} في التقويم`}
                                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E496D] bg-[#F0F9FF] dark:bg-[#0C263B] text-[11px] font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:bg-[#E0F2FE] dark:hover:bg-[#123552] whitespace-nowrap"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>حفظ .ics</span>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })
            )}
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                ملخص {ARABIC_MONTH_NAMES[viewMonth]} {viewYear}
              </div>
              <div className="text-xs text-[#475569] dark:text-[#CBD5E1] font-mono-tabular">
                إجمالي المواعيد المجدولة:{' '}
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{monthItems.length}</strong>
              </div>
              <button
                type="button"
                onClick={handleExportMonth}
                disabled={monthItems.length === 0}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E496D] bg-[#F0F9FF] dark:bg-[#0C263B] text-xs font-bold text-[#0369A1] dark:text-[#7DD3FC] disabled:opacity-50"
              >
                <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                <span>تصدير جميع مواعيد الشهر (.ics)</span>
              </button>
            </div>

            {undatedItems.length > 0 && (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <Clock3 className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>أنشطة بمواعيد مرنة أو قريبة ({undatedItems.length})</span>
                </div>
                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] text-xs">
                  {undatedItems.slice(0, 8).map((item) => (
                    <li key={`undated-ag-${item.kind}-${item.id}`} className="py-2">
                      <button
                        type="button"
                        onClick={() => openItem(item)}
                        className="w-full text-right space-y-0.5 hover:text-[#0369A1] dark:hover:text-[#38BDF8]"
                      >
                        <div className="font-semibold truncate">{item.title}</div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {KIND_META[item.kind].label} · {item.committeeName} ·{' '}
                          {item.dateLabel || 'يُحدد لاحقاً'}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* Month Grid + Selected Day Side Panel */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-hidden">
            <div className="grid grid-cols-7 border-b border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B192C]">
              {ARABIC_WEEKDAYS_SAT_FIRST.map((dayName) => (
                <div
                  key={dayName}
                  className="py-2.5 text-center text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]"
                >
                  {dayName}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-x-reverse divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {gridCells.map((cell) => {
                const cellItems = itemsByDate.get(cell.dateKey) ?? [];
                const isSelected = selectedDayKey === cell.dateKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.dateKey)}
                    aria-label={`${cell.dateKey} (${cellItems.length} عناصر)`}
                    className={`min-h-[60px] sm:min-h-[76px] p-1.5 sm:p-2 text-right flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#E0F2FE] dark:bg-[#0C2E4A]'
                        : cell.inCurrentMonth
                          ? 'hover:bg-[#F8FAFC] dark:hover:bg-[#10243E]'
                          : 'bg-[#F8FAFC]/60 dark:bg-[#0A1626] opacity-50'
                    }`}
                  >
                    <span
                      className={`font-mono-tabular text-[11px] font-bold inline-flex items-center justify-center w-6 h-6 rounded-md ${
                        cell.isToday
                          ? 'bg-[#0284C7] text-white'
                          : 'text-[#0F172A] dark:text-[#E2E8F0]'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {cellItems.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {cellItems.slice(0, 4).map((item) => (
                          <span
                            key={`${item.kind}-${item.id}`}
                            className={`w-2 h-2 rounded-full ${KIND_META[item.kind].dotClass}`}
                            title={item.title}
                          />
                        ))}
                        {cellItems.length > 4 && (
                          <span className="font-mono-tabular text-[10px] text-[#475569] dark:text-[#94A3B8]">
                            +{cellItems.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {selectedDayKey
                    ? formatArabicDayHeading(selectedDayKey, todayKey)
                    : `جدول ${ARABIC_MONTH_NAMES[viewMonth]}`}
                </h2>
                {selectedDayKey && (
                  <button
                    type="button"
                    onClick={() => setSelectedDayKey(null)}
                    className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                  >
                    عرض الشهر
                  </button>
                )}
              </div>

              {activeDayItems.length === 0 ? (
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-4 leading-relaxed">
                  لا توجد فعاليات أو مواعيد مجدولة في هذا التاريخ. اختر يوماً آخر أو استعرض الأنشطة المفتوحة.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {activeDayItems.map((item) => {
                    const meta = KIND_META[item.kind];
                    const Icon = meta.Icon;
                    return (
                      <li
                        key={`${item.kind}-${item.id}`}
                        className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3 space-y-2 hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => openItem(item)}
                          className="w-full text-right space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className={`inline-flex items-center gap-1 font-bold ${meta.badgeClass}`}>
                              <Icon className="w-3 h-3" aria-hidden="true" />
                              <span>{meta.label}</span>
                            </span>
                            <span className="text-[#64748B] dark:text-[#94A3B8]">
                              {item.statusLabel}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
                            {item.committeeName} · {item.dateLabel}
                          </div>
                        </button>
                        <div className="pt-1.5 border-t border-[#F1F5F9] dark:border-[#1E3A5F] flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => handleExportSingle(item)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:underline"
                          >
                            <CalendarPlus className="w-3 h-3" aria-hidden="true" />
                            <span>أضف للتقويم (.ics)</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {undatedItems.length > 0 && (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <Clock3 className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>أنشطة بمواعيد مرنة أو قريبة ({undatedItems.length})</span>
                </div>
                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] text-xs">
                  {undatedItems.slice(0, 8).map((item) => (
                    <li key={`undated-${item.kind}-${item.id}`} className="py-2">
                      <button
                        type="button"
                        onClick={() => openItem(item)}
                        className="w-full text-right space-y-0.5 hover:text-[#0369A1] dark:hover:text-[#38BDF8]"
                      >
                        <div className="font-semibold truncate">{item.title}</div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {KIND_META[item.kind].label} · {item.dateLabel || 'يُحدد لاحقاً'}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
