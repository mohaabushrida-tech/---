import {
  BookOpen,
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock3,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AcademicEvent, CouncilTask, Initiative, NavSection } from '../types/itsu';
import {
  ARABIC_MONTH_NAMES,
  ARABIC_WEEKDAYS_SAT_FIRST,
  buildMonthCalendarGrid,
  buildUnifiedCalendarItems,
  toDateKey,
  type UnifiedCalendarItemKind,
} from '../utils/portalCalendar';
import { SectionVisualBanner } from './SectionVisualBanner';

interface UnifiedCalendarSectionProps {
  events: AcademicEvent[];
  initiatives: Initiative[];
  tasks: CouncilTask[];
  isApprovedMember: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenTask?: (taskId: string) => void;
}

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
  onNavigate,
  onOpenTask,
}: UnifiedCalendarSectionProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(
    toDateKey(now.getFullYear(), now.getMonth(), now.getDate())
  );
  const [showEvents, setShowEvents] = useState(true);
  const [showInitiatives, setShowInitiatives] = useState(true);
  const [showTasks, setShowTasks] = useState(isApprovedMember);

  const allItems = useMemo(
    () =>
      buildUnifiedCalendarItems({
        events: showEvents ? events : [],
        initiatives: showInitiatives ? initiatives : [],
        tasks: isApprovedMember && showTasks ? tasks : [],
        includeTasks: isApprovedMember && showTasks,
      }),
    [events, initiatives, tasks, isApprovedMember, showEvents, showInitiatives, showTasks]
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, typeof allItems>();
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

  const activeDayItems = useMemo(
    () => (selectedDayKey ? itemsByDate.get(selectedDayKey) ?? [] : monthItems),
    [selectedDayKey, itemsByDate, monthItems]
  );

  const gridCells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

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

  const openItem = (item: (typeof allItems)[number]) => {
    if (item.kind === 'event') onNavigate('events');
    else if (item.kind === 'initiative') onNavigate('initiatives');
    else if (item.kind === 'task') {
      if (onOpenTask) onOpenTask(item.id);
      else onNavigate('tasks');
    }
  };

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="calendar"
        icon={CalendarIcon}
        rightSlot={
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
        }
      />

      {/* Clean Filter Strip */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-2 min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] cursor-pointer">
            <input
              type="checkbox"
              checked={showEvents}
              onChange={(e) => setShowEvents(e.target.checked)}
            />
            <span className="w-2 h-2 rounded-full bg-[#0284C7]" aria-hidden="true" />
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">الفعاليات</span>
          </label>
          <label className="inline-flex items-center gap-2 min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] cursor-pointer">
            <input
              type="checkbox"
              checked={showInitiatives}
              onChange={(e) => setShowInitiatives(e.target.checked)}
            />
            <span className="w-2 h-2 rounded-full bg-[#059669]" aria-hidden="true" />
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">المبادرات والدورات</span>
          </label>
          {isApprovedMember && (
            <label className="inline-flex items-center gap-2 min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] cursor-pointer">
              <input
                type="checkbox"
                checked={showTasks}
                onChange={(e) => setShowTasks(e.target.checked)}
              />
              <span className="w-2 h-2 rounded-full bg-[#D97706]" aria-hidden="true" />
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">مواعيد المهام</span>
            </label>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="الشهر السابق"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] min-w-[120px] text-center font-mono-tabular">
            {ARABIC_MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="الشهر التالي"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Month Grid + Selected Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B192C]">
            {ARABIC_WEEKDAYS_SAT_FIRST.map((dayName) => (
              <div
                key={dayName}
                className="py-2.5 text-center text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]"
              >
                {dayName.slice(0, 3) === 'الأ' ? dayName : dayName}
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

        {/* Agenda Side Panel */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {selectedDayKey
                  ? `مواعيد يوم ${selectedDayKey}`
                  : `جدول ${ARABIC_MONTH_NAMES[viewMonth]}`}
              </h2>
              {selectedDayKey && (
                <button
                  type="button"
                  onClick={() => setSelectedDayKey(null)}
                  className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
                >
                  عرض الشهر كاملاً
                </button>
              )}
            </div>

            {activeDayItems.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-4 leading-relaxed">
                لا توجد فعاليات أو مواعيد مجدولة في هذا التاريخ. اختر يوماً آخر أو استعرض الأنشطة المفتوحة.
              </p>
            ) : (
              <ul className="space-y-2">
                {activeDayItems.map((item) => {
                  const meta = KIND_META[item.kind];
                  const Icon = meta.Icon;
                  return (
                    <li key={`${item.kind}-${item.id}`}>
                      <button
                        type="button"
                        onClick={() => openItem(item)}
                        className="w-full text-right rounded-lg border border-[#E2E8F0] dark:border-[#203959] p-3 hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className={`inline-flex items-center gap-1 font-bold ${meta.badgeClass}`}>
                            <Icon className="w-3 h-3" aria-hidden="true" />
                            <span>{meta.label}</span>
                          </span>
                          <span className="text-[#64748B] dark:text-[#94A3B8]">{item.statusLabel}</span>
                        </div>
                        <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
                          {item.committeeName} · {item.dateLabel}
                        </div>
                      </button>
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
    </div>
  );
}
