/**
 * الأساس المشترك · الهيكل والتنقل العام
 * أبرز الصادرات: NotificationsDrawer
 */
import { Bell, BellRing, CheckCheck, ChevronLeft, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import type { NotificationItem } from '../../types/itsu';
import {
  filterNotificationsByTab,
  formatRelativeArabicTime,
  getNotificationActionLabel,
  getNotificationScopeLabel,
  type NotificationFilterTab,
} from '../../utils/communications/notificationEvents';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  readIds: string[];
  canMarkRead?: boolean;
  onMarkAllRead: () => void;
  onMarkOneRead?: (id: string) => void;
  onOpenNotification?: (item: NotificationItem) => void;
  onOpenLinkedTask?: (taskId: string) => void;
}

function getToneAccent(item: NotificationItem): {
  labelColor: string;
  unreadBg: string;
  dotColor: string;
} {
  if (item.isUrgent && item.eventTone !== 'positive' && item.eventTone !== 'info') {
    return {
      labelColor: 'text-[#B91C1C] dark:text-[#FCA5A5]',
      unreadBg: 'bg-[#FEF2F2]/70 dark:bg-[#2A141A]',
      dotColor: 'bg-[#DC2626]',
    };
  }
  switch (item.eventTone) {
    case 'positive':
      return {
        labelColor: 'text-[#047857] dark:text-[#34D399]',
        unreadBg: 'bg-[#ECFDF5]/65 dark:bg-[#0D2824]',
        dotColor: 'bg-[#059669]',
      };
    case 'warning':
      return {
        labelColor: 'text-[#B45309] dark:text-[#FBBF24]',
        unreadBg: 'bg-[#FFFBEB]/70 dark:bg-[#2A2010]',
        dotColor: 'bg-[#D97706]',
      };
    case 'danger':
      return {
        labelColor: 'text-[#B91C1C] dark:text-[#FCA5A5]',
        unreadBg: 'bg-[#FEF2F2]/70 dark:bg-[#2A141A]',
        dotColor: 'bg-[#DC2626]',
      };
    default:
      return {
        labelColor: 'text-[#0369A1] dark:text-[#38BDF8]',
        unreadBg: 'bg-[#F0F9FF]/75 dark:bg-[#11263F]',
        dotColor: 'bg-[#0284C7]',
      };
  }
}

function getAudienceText(item: NotificationItem): string {
  return getNotificationScopeLabel(item);
}

export function NotificationsDrawer({
  isOpen,
  onClose,
  notifications,
  readIds,
  canMarkRead = true,
  onMarkAllRead,
  onMarkOneRead,
  onOpenNotification,
  onOpenLinkedTask,
}: NotificationsDrawerProps) {
  const browserSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(
    () => (browserSupported ? window.Notification.permission : 'unsupported')
  );
  const [requestingPermission, setRequestingPermission] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationFilterTab>('all');
  const drawerPanelRef = useRef<HTMLDivElement>(null);

  useAccessibleDialog(isOpen, drawerPanelRef, onClose);

  const liveAdminCount = useMemo(
    () => notifications.filter((n) => Boolean(n.isLiveAdminAlert)).length,
    [notifications]
  );
  const unreadPersistentCount = useMemo(
    () => notifications.filter((n) => !n.isLiveAdminAlert && !readIds.includes(n.id)).length,
    [notifications, readIds]
  );
  const totalBadgeCount = unreadPersistentCount + liveAdminCount;

  const filterTabs = useMemo<{ id: NotificationFilterTab; label: string; count?: number }[]>(() => {
    const tabs: { id: NotificationFilterTab; label: string; count?: number }[] = [
      { id: 'all', label: 'الكل', count: notifications.length },
      { id: 'unread', label: 'غير مقروء', count: totalBadgeCount },
    ];
    if (liveAdminCount > 0) {
      tabs.push({ id: 'admin_inbox', label: 'وارد الإدارة', count: liveAdminCount });
    }
    const personalCount = notifications.filter(
      (n) => !n.isLiveAdminAlert && n.targetAudience === 'user_direct'
    ).length;
    tabs.push(
      { id: 'personal', label: 'خاص بي', count: personalCount > 0 ? personalCount : undefined },
      { id: 'tasks', label: 'المهام' },
      { id: 'committee', label: 'لجنتي' },
      { id: 'general', label: 'عام' }
    );
    return tabs;
  }, [notifications, totalBadgeCount, liveAdminCount]);

  const effectiveTab: NotificationFilterTab =
    activeTab === 'admin_inbox' && liveAdminCount === 0 ? 'all' : activeTab;

  const filteredItems = useMemo(
    () => filterNotificationsByTab(notifications, readIds, effectiveTab),
    [notifications, readIds, effectiveTab]
  );

  if (!isOpen) return null;

  const handleEnableBrowserAlerts = async () => {
    if (!browserSupported) return;
    setRequestingPermission(true);
    try {
      const result = await window.Notification.requestPermission();
      setBrowserPermission(result);
    } catch {
      // Ignore permission rejection/error
    } finally {
      setRequestingPermission(false);
    }
  };

  const handleSelectItem = (item: NotificationItem) => {
    if (!item.isLiveAdminAlert && !readIds.includes(item.id) && onMarkOneRead) {
      onMarkOneRead(item.id);
    }
    if (onOpenNotification) {
      onOpenNotification(item);
      return;
    }
    if (item.linkedTaskId && onOpenLinkedTask) {
      onOpenLinkedTask(item.linkedTaskId);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#0F172A]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-drawer-title"
      onClick={onClose}
    >
      <div
        ref={drawerPanelRef}
        tabIndex={-1}
        className="itsu-sheet-enter w-full sm:max-w-[480px] bg-white dark:bg-[#0E1C2F] h-[88dvh] sm:h-full rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-r border-[#E2E8F0] dark:border-[#203959] flex flex-col pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-2xl focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto mt-2.5 sm:hidden shrink-0"
          aria-hidden="true"
        />

        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <h2
              id="notifications-drawer-title"
              className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate"
            >
              الإشعارات والتنبيهات
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#162840]"
            aria-label="إغلاق لوحة التنبيهات"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-2.5 bg-[#F8FAFC] dark:bg-[#102238] border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8] shrink-0">
          <span className="font-mono-tabular">
            {totalBadgeCount > 0
              ? `جديد: ${totalBadgeCount} · الإجمالي: ${notifications.length}`
              : notifications.length > 0
                ? `جميع الإشعارات مقروءة (${notifications.length})`
                : 'لا توجد إشعارات حالياً'}
          </span>
          {canMarkRead && unreadPersistentCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2 text-[#0369A1] dark:text-[#38BDF8] font-semibold hover:underline whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>تعليم الكل كمقروء</span>
            </button>
          )}
        </div>

        {/* Interactive Filter Bar */}
        <div
          className="px-4 sm:px-5 py-2.5 border-b border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center gap-1.5 shrink-0 bg-white dark:bg-[#0E1C2F]"
          role="tablist"
          aria-label="تصفية الإشعارات"
        >
          {filterTabs.map((tab) => {
            const active = effectiveTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0284C7] text-white dark:bg-[#38BDF8] dark:text-[#07111F]'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#162840]'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span className="font-mono-tabular mr-1 opacity-85">({tab.count})</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Web Notification API Permission Bar */}
        {browserSupported && browserPermission !== 'granted' && (
          <div className="px-5 sm:px-6 py-2.5 bg-white dark:bg-[#0E1C2F] border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1] min-w-0">
              <BellRing className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {browserPermission === 'denied'
                  ? 'إذن التنبيهات محظور في إعدادات المتصفح.'
                  : 'فعّل تنبيهات المتصفح لتصلك القرارات والتكليفات فوراً.'}
              </span>
            </div>
            {browserPermission === 'default' && (
              <button
                type="button"
                disabled={requestingPermission}
                onClick={() => void handleEnableBrowserAlerts()}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {requestingPermission ? '...' : 'تفعيل'}
              </button>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#203959]">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center space-y-2 text-sm text-[#475569] dark:text-[#94A3B8]">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                لا توجد إشعارات ضمن هذا التصنيف
              </div>
              <p className="text-xs leading-relaxed">
                ستظهر هنا تلقائياً قرارات العضوية، إصدار وتسليم البطاقات، تحديثات الشكاوى، تغييرات الرتب، والتكليفات.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isRead = !item.isLiveAdminAlert && readIds.includes(item.id);
              const tone = getToneAccent(item);
              const actionLabel = getNotificationActionLabel(item);
              const timeLabel = formatRelativeArabicTime(item.createdAt);
              const audienceText = getAudienceText(item);

              return (
                <article
                  key={item.id}
                  onClick={() => {
                    if (!isRead && !item.isLiveAdminAlert && onMarkOneRead) {
                      onMarkOneRead(item.id);
                    }
                  }}
                  className={`p-4 sm:p-5 transition-colors cursor-pointer ${
                    isRead
                      ? 'bg-white dark:bg-[#0E1C2F] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]/50'
                      : `${tone.unreadBg} hover:opacity-95`
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      {!isRead && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${tone.dotColor}`}
                          aria-label="غير مقروء"
                        />
                      )}
                      <span className={`font-semibold ${tone.labelColor}`}>
                        {item.isUrgent ? `${item.category} · عاجل` : item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{audienceText}</span>
                    </div>
                    <span className="font-mono-tabular text-[11px] shrink-0" title={item.createdAt}>
                      {timeLabel}
                    </span>
                  </div>

                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {item.body}
                  </p>

                  {actionLabel && (
                    <div className="pt-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectItem(item);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors whitespace-nowrap"
                      >
                        <span>{actionLabel}</span>
                        <ChevronLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                      {!isRead && !item.isLiveAdminAlert && (
                        <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          اضغط للتعليم كمقروء
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
