/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: DashboardInboxTab
 */
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  CreditCard,
  Inbox,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { NavSection } from '../../types/itsu';
import {
  computeInboxToneCounts,
  filterInboxItemsByTone,
  getTopPriorityInboxItem,
  type InboxToneFilter,
} from '../../utils/management/dashboardWorkflow';
import {
  formatRelativeArabicTime,
  type AdminInboxItem,
} from '../../utils/communications/notificationEvents';
import type { DashboardSubTab } from '../../utils/rbac/rbac';

interface DashboardInboxTabProps {
  items: AdminInboxItem[];
  onNavigateSection: (section: NavSection) => void;
  onSelectSubTab: (tab: DashboardSubTab) => void;
  availableTabs: DashboardSubTab[];
}

function getInboxVisuals(item: AdminInboxItem): {
  Icon: typeof Inbox;
  dotColor: string;
  countColor: string;
  accentText: string;
} {
  if (item.kind === 'committee_requests') {
    return item.tone === 'danger'
      ? {
          Icon: ArrowLeftRight,
          dotColor: 'bg-[#DC2626]',
          countColor: 'text-[#B91C1C] dark:text-[#FCA5A5]',
          accentText: 'عاجل',
        }
      : {
          Icon: ArrowLeftRight,
          dotColor: 'bg-[#D97706]',
          countColor: 'text-[#B45309] dark:text-[#FBBF24]',
          accentText: 'بانتظار الإجراء',
        };
  }
  if (item.tone === 'danger') {
    return {
      Icon: item.kind === 'open_support' ? ShieldAlert : Clock3,
      dotColor: 'bg-[#DC2626]',
      countColor: 'text-[#B91C1C] dark:text-[#FCA5A5]',
      accentText: 'عاجل',
    };
  }
  if (item.tone === 'warning') {
    return {
      Icon:
        item.kind === 'pending_memberships'
          ? UserCheck
          : item.kind === 'lost_cards'
            ? CreditCard
            : Clock3,
      dotColor: 'bg-[#D97706]',
      countColor: 'text-[#B45309] dark:text-[#FBBF24]',
      accentText: 'بانتظار الإجراء',
    };
  }
  return {
    Icon: item.kind === 'undelivered_cards' ? CreditCard : CheckCircle2,
    dotColor: 'bg-[#0284C7]',
    countColor: 'text-[#0369A1] dark:text-[#38BDF8]',
    accentText: 'متابعة',
  };
}

export function DashboardInboxTab({
  items,
  onNavigateSection,
  onSelectSubTab,
  availableTabs,
}: DashboardInboxTabProps) {
  const [toneFilter, setToneFilter] = useState<InboxToneFilter>('all');

  const totalPendingCount = useMemo(
    () => items.reduce((sum, item) => sum + item.count, 0),
    [items]
  );
  const toneCounts = useMemo(() => computeInboxToneCounts(items), [items]);
  const visibleItems = useMemo(
    () => filterInboxItemsByTone(items, toneFilter),
    [items, toneFilter]
  );
  const topPriorityItem = useMemo(() => getTopPriorityInboxItem(items), [items]);

  const handleOpenItem = (item: AdminInboxItem) => {
    if (item.actionSection === 'dashboard' && item.actionSubTab) {
      onSelectSubTab(item.actionSubTab as DashboardSubTab);
      return;
    }
    onNavigateSection(item.actionSection);
  };

  const filterChips: { id: InboxToneFilter; label: string; count: number }[] = [
    { id: 'all', label: 'الكل', count: toneCounts.all },
    { id: 'danger', label: 'عاجل', count: toneCounts.danger },
    { id: 'warning', label: 'بانتظار الإجراء', count: toneCounts.warning },
    { id: 'info', label: 'متابعة', count: toneCounts.info },
  ];

  return (
    <div className="space-y-5">
      {topPriorityItem && toneFilter === 'all' && (
        <section
          aria-label="أهم إجراء تبدأ به"
          className={`rounded-xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            topPriorityItem.tone === 'danger'
              ? 'border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#311419]'
              : 'border-[#FCD34D] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#33220B]'
          }`}
        >
          <div className="space-y-0.5 min-w-0">
            <div
              className={`text-[11px] font-bold ${
                topPriorityItem.tone === 'danger'
                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  : 'text-[#B45309] dark:text-[#FDE68A]'
              }`}
            >
              أهم إجراء تبدأ به الآن
            </div>
            <div className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              {topPriorityItem.title}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleOpenItem(topPriorityItem)}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-bold whitespace-nowrap shrink-0 self-start sm:self-center transition-opacity hover:opacity-90 ${
              topPriorityItem.tone === 'danger' ? 'bg-[#B91C1C]' : 'bg-[#B45309]'
            }`}
          >
            <span>{topPriorityItem.actionLabel}</span>
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Live Action Queue Summary — Flat Single-Elevation Surface */}
      <section className="itsu-surface-card border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#203959] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                صندوق اليوم
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                كل ما ينتظر قرارك أو متابعتك الفورية في مكان واحد دون التنقل بين عدة تبويبات.
              </p>
            </div>
            <div className="font-mono-tabular text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {totalPendingCount > 0 ? `${totalPendingCount} بند معلق` : 'لا توجد بنود معلقة'}
            </div>
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="تصفية صندوق اليوم">
              {filterChips.map((chip) => {
                const active = toneFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setToneFilter(chip.id)}
                    className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                        : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7]'
                    }`}
                  >
                    <span>{chip.label}</span>
                    <span className="font-mono-tabular opacity-85">({chip.count})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <div className="font-display text-sm font-bold text-[#047857] dark:text-[#34D399]">
              كل شيء محدّث حالياً
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
              لا توجد طلبات عضوية أو شكاوى مفتوحة أو طلبات تعاون أو بطاقات بانتظار التسليم أو مهام للمراجعة ضمن نطاق صلاحياتك الآن.
            </p>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="px-6 py-8 text-center space-y-2.5">
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              لا توجد بنود ضمن هذا التصنيف حالياً.
            </p>
            <button
              type="button"
              onClick={() => setToneFilter('all')}
              className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7]"
            >
              عرض الكل ({items.length})
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
            {visibleItems.map((item) => {
              const visuals = getInboxVisuals(item);
              const Icon = visuals.Icon;
              const timeLabel = formatRelativeArabicTime(item.latestAt);

              return (
                <div
                  key={item.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#102238]/60 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 w-9 h-9 rounded-lg bg-[#F1F5F9] dark:bg-[#13253E] flex items-center justify-center shrink-0 text-[#0F172A] dark:text-[#F1F5F9]">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${visuals.dotColor}`} aria-hidden="true" />
                        <span className={`font-semibold ${visuals.countColor}`}>
                          {visuals.accentText}
                        </span>
                        {timeLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{timeLabel}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>{item.actionLabel}</span>
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quiet Quick Access Row — Daily Operations Only */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-bold text-[#64748B] dark:text-[#94A3B8] px-1">
          وصول سريع للأعمال اليومية
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {availableTabs.includes('memberships') && (
            <button
              type="button"
              onClick={() => onSelectSubTab('memberships')}
              className="text-right p-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors space-y-1 min-h-[76px]"
            >
              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                العضويات وتكليف اللجان
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                قبول الطلبات وتنسيب الأعضاء للجان.
              </div>
            </button>
          )}
          {availableTabs.includes('cards_print') && (
            <button
              type="button"
              onClick={() => onSelectSubTab('cards_print')}
              className="text-right p-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors space-y-1 min-h-[76px]"
            >
              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                البطاقات والطباعة
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                طباعة البطاقات البلاستيكية وتوثيق التسليم.
              </div>
            </button>
          )}
          {availableTabs.includes('broadcast') && (
            <button
              type="button"
              onClick={() => onSelectSubTab('broadcast')}
              className="text-right p-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors space-y-1 min-h-[76px]"
            >
              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                بث التنبيهات
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                إرسال إعلان أو تعميم فوري للطلبة أو الأعضاء.
              </div>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
