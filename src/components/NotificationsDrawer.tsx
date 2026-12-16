import { Bell, BellRing, CheckCheck, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import type { NotificationItem } from '../types/itsu';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  readIds: string[];
  canMarkRead?: boolean;
  onMarkAllRead: () => void;
  onOpenLinkedTask?: (taskId: string) => void;
}

function getAudienceBadge(item: NotificationItem): { label: string; className: string } {
  switch (item.targetAudience) {
    case 'user_direct':
      return { label: 'موجّه إليك', className: 'text-[#047857] dark:text-[#34D399]' };
    case 'members_only':
      return { label: 'أعضاء الاتحاد', className: 'text-[#047857] dark:text-[#34D399]' };
    case 'council_only':
      return { label: 'أعضاء المجلس', className: 'text-[#7C3AED] dark:text-[#C4B5FD]' };
    case 'committee_members':
      return { label: 'أعضاء اللجنة', className: 'text-[#0284C7] dark:text-[#38BDF8]' };
    case 'event_attendees':
      return { label: 'مسجلو الفعالية', className: 'text-[#047857] dark:text-[#34D399]' };
    case 'initiative_participants':
      return { label: 'مشاركو المبادرة', className: 'text-[#0369A1] dark:text-[#38BDF8]' };
    case 'all_students':
    default:
      return { label: 'عام للطلبة', className: 'text-[#475569] dark:text-[#94A3B8]' };
  }
}

export function NotificationsDrawer({
  isOpen,
  onClose,
  notifications,
  readIds,
  canMarkRead = true,
  onMarkAllRead,
  onOpenLinkedTask,
}: NotificationsDrawerProps) {
  const browserSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(
    () => (browserSupported ? window.Notification.permission : 'unsupported')
  );
  const [requestingPermission, setRequestingPermission] = useState(false);
  const drawerPanelRef = useRef<HTMLDivElement>(null);

  useAccessibleDialog(isOpen, drawerPanelRef, onClose);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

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
        className="itsu-sheet-enter w-full sm:max-w-md bg-white dark:bg-[#0E1C2F] h-[85dvh] sm:h-full rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-r border-[#E2E8F0] dark:border-[#203959] flex flex-col pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-2xl focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto mt-2.5 sm:hidden shrink-0" aria-hidden="true" />
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <h2 id="notifications-drawer-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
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

        <div className="px-5 sm:px-6 py-2.5 sm:py-3 bg-[#F8FAFC] dark:bg-[#102238] border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8] shrink-0">
          <span className="tabular-nums">
            {notifications.length === 0
              ? 'لا توجد تنبيهات حالياً'
              : unreadCount > 0
                ? `إجمالي التنبيهات: ${notifications.length} · غير مقروءة: ${unreadCount}`
                : `إجمالي التنبيهات: ${notifications.length} · جميعها مقروء`}
          </span>
          {canMarkRead && notifications.length > 0 && (
            unreadCount > 0 ? (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-2 text-[#0369A1] dark:text-[#38BDF8] font-medium hover:underline whitespace-nowrap"
              >
                <CheckCheck className="w-4 h-4" aria-hidden="true" />
                <span>تحديث كمقروء</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#047857] dark:text-[#34D399] font-semibold whitespace-nowrap">
                <CheckCheck className="w-4 h-4" aria-hidden="true" />
                <span>تُقرأ تلقائياً عند الفتح</span>
              </span>
            )
          )}
        </div>

        {/* Web Notification API Permission Bar */}
        {browserSupported && (
          <div className="px-5 sm:px-6 py-2.5 bg-white dark:bg-[#0E1C2F] border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1] min-w-0">
              <BellRing className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {browserPermission === 'granted'
                  ? 'تنبيهات المتصفح الفورية مفعّلة على هذا الجهاز.'
                  : browserPermission === 'denied'
                    ? 'إذن التنبيهات محظور في المتصفح (يمكن تفعيله من إعدادات الموقع).'
                    : 'فعّل تنبيهات المتصفح لتصلك الإشعارات الجديدة فوراً.'}
              </span>
            </div>
            {browserPermission === 'default' && (
              <button
                type="button"
                disabled={requestingPermission}
                onClick={() => void handleEnableBrowserAlerts()}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {requestingPermission ? 'جارٍ التفعيل...' : 'تفعيل التنبيهات'}
              </button>
            )}
            {browserPermission === 'granted' && (
              <span className="text-[#047857] dark:text-[#34D399] font-semibold whitespace-nowrap shrink-0">مفعّل</span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#203959]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center space-y-2 text-sm text-[#475569] dark:text-[#94A3B8]">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">لا توجد إشعارات أو تنبيهات حالياً</div>
              <p className="text-xs leading-relaxed">
                تظهر هنا التنبيهات الخاصة بأعضاء الاتحاد والمجلس أو المشاركين في الدورات والمبادرات، بينما تُنشر الأخبار والبيانات العامة لجميع الطلبة في قسم «الأخبار».
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isRead = readIds.includes(item.id);
              const dateText = item.createdAt ? item.createdAt.slice(0, 10) : '';
              const audienceBadge = getAudienceBadge(item);
              return (
                <article
                  key={item.id}
                  className={`p-5 transition-colors ${isRead ? 'bg-white dark:bg-[#0E1C2F]' : 'bg-[#F8FAFC] dark:bg-[#13253E]'}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8] mb-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={item.isUrgent ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold' : 'text-[#0369A1] dark:text-[#38BDF8] font-medium'}>
                        {item.isUrgent ? 'عاجل' : item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${audienceBadge.className}`}>
                        {audienceBadge.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.targetAudience === 'initiative_participants' && item.initiativeTitle
                          ? item.initiativeTitle
                          : item.targetAudience === 'committee_members' && item.committeeName
                            ? item.committeeName
                            : item.targetAudience === 'event_attendees' && item.eventTitle
                              ? item.eventTitle
                              : item.authorName}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[11px]">{dateText}</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {item.body}
                  </p>
                  {item.linkedTaskId && onOpenLinkedTask && (
                    <div className="pt-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenLinkedTask(item.linkedTaskId!)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0284C7]/40 dark:border-[#38BDF8]/40 bg-[#F0F9FF] dark:bg-[#0C263B] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:border-[#0284C7] whitespace-nowrap"
                      >
                        فتح المهمة
                      </button>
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
