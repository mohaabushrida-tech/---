import { Bell, CheckCheck, X } from 'lucide-react';
import type { NotificationItem } from '../types/itsu';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  readIds: string[];
  canMarkRead?: boolean;
  onMarkAllRead: () => void;
}

export function NotificationsDrawer({
  isOpen,
  onClose,
  notifications,
  readIds,
  canMarkRead = true,
  onMarkAllRead,
}: NotificationsDrawerProps) {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#0F172A]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-drawer-title"
      onClick={onClose}
    >
      <div
        className="itsu-sheet-enter w-full sm:max-w-md bg-white h-[85dvh] sm:h-full rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-r border-[#E2E8F0] flex flex-col pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mt-2.5 sm:hidden shrink-0" aria-hidden="true" />
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
            <h2 id="notifications-drawer-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
              التنبيهات الفورية للطلبة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
            aria-label="إغلاق لوحة التنبيهات"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-2.5 sm:py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2 text-xs text-[#475569] shrink-0">
          <span className="tabular-nums">
            {canMarkRead
              ? `إجمالي التنبيهات: ${notifications.length} · غير مقروءة: ${unreadCount}`
              : `إجمالي الإعلانات والتنبيهات العامة: ${notifications.length}`}
          </span>
          {canMarkRead && unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2 text-[#0369A1] font-medium hover:underline whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#475569]">
              لا توجد تنبيهات منشورة حالياً.
            </div>
          ) : (
            notifications.map((item) => {
              const isRead = readIds.includes(item.id);
              const dateText = item.createdAt ? item.createdAt.slice(0, 10) : '';
              return (
                <article
                  key={item.id}
                  className={`p-5 transition-colors ${isRead ? 'bg-white' : 'bg-[#F8FAFC]'}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569] mb-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={item.isUrgent ? 'text-[#B91C1C] font-semibold' : 'text-[#0369A1] font-medium'}>
                        {item.isUrgent
                          ? 'عاجل'
                          : item.targetAudience === 'initiative_participants'
                            ? 'إشعار مبادرة'
                            : item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.targetAudience === 'initiative_participants' && item.initiativeTitle
                          ? item.initiativeTitle
                          : item.authorName}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[11px]">{dateText}</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {item.body}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
