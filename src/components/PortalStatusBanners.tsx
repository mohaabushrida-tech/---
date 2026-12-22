import {
  Bell,
  Clock3,
  IdCard,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import type {
  MediaStudioTab,
  NavSection,
  NotificationItem,
  UserProfile,
  UserRole,
} from '../types/itsu';
import type {
  DashboardNavGroupId,
  DashboardSubTab,
} from '../utils/rbac';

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
  visibleSections?: NavSection[];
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
  onOpenQuickJump?: () => void;
}

export function PortalStatusBanners({
  isSignedIn,
  isApprovedAccess,
  academicSessionStudentId,
  academicSessionPassesCount,
  hasInitiativeNotifications,
  visibleNotificationsCount,
  userProfile,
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

  return (
    <>
      {!isSignedIn && academicSessionStudentId && (
        <div className="bg-gradient-to-l from-[#EEF7FF]/90 via-white/95 to-[#ECFDF5]/90 dark:from-[#0C2138]/95 dark:via-[#0E1C2F]/95 dark:to-[#0A2925]/95 border-b border-[#D4E3EF] dark:border-[#203959]">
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
        <div className="bg-gradient-to-l from-[#EEF7FF]/90 via-white/95 to-[#ECFDF5]/90 dark:from-[#0C2138]/95 dark:via-[#0E1C2F]/95 dark:to-[#0A2925]/95 border-b border-[#D4E3EF] dark:border-[#203959]">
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
          <div className="itsu-surface-card border rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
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
