/**
 * الأساس المشترك · الهيكل والتنقل العام
 * أبرز الصادرات: WorkspaceTabItem، PortalStatusBanners
 */
import {
  Bell,
  Clock3,
  IdCard,
  LogOut,
  MailWarning,
  RefreshCw,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOnlineStatus } from '../../hooks/usePWAInstall';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import type {
  MediaStudioTab,
  NavSection,
  NotificationItem,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import type {
  DashboardNavGroupId,
  DashboardSubTab,
} from '../../utils/rbac/rbac';

export interface WorkspaceTabItem {
  id: NavSection;
  label: string;
  Icon: LucideIcon;
  badge?: number;
}

interface PortalStatusBannersProps {
  isSignedIn: boolean;
  isApprovedAccess: boolean;
  requiresEmailVerification?: boolean;
  userEmail?: string | null;
  onResendVerificationEmail?: () => Promise<void>;
  onRefreshVerification?: () => Promise<boolean>;
  onSignOut?: () => void | Promise<void>;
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

const VERIFY_RESEND_COOLDOWN_SECONDS = 60;

export function PortalStatusBanners({
  isSignedIn,
  isApprovedAccess,
  requiresEmailVerification = false,
  userEmail,
  onResendVerificationEmail,
  onRefreshVerification,
  onSignOut,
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
  const [verifyBusy, setVerifyBusy] = useState<'resend' | 'check' | null>(null);
  const [verifyCooldown, setVerifyCooldown] = useState(0);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    if (verifyCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setVerifyCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [verifyCooldown]);

  useEffect(() => {
    if (!requiresEmailVerification) {
      setVerifyFeedback(null);
      setVerifyError(null);
      setVerifyCooldown(0);
    }
  }, [requiresEmailVerification]);

  const handleResendVerification = async () => {
    if (!onResendVerificationEmail || verifyCooldown > 0 || verifyBusy) return;
    setVerifyBusy('resend');
    setVerifyError(null);
    setVerifyFeedback(null);
    try {
      await onResendVerificationEmail();
      setVerifyCooldown(VERIFY_RESEND_COOLDOWN_SECONDS);
      setVerifyFeedback(
        'تم إرسال رابط التفعيل إلى بريدك الإلكتروني. تفقد صندوق الوارد أو مجلد الرسائل غير المرغوب فيها ثم اضغط «تم التفعيل، تحقق الآن».'
      );
    } catch (err) {
      setVerifyError(
        formatFirestoreUiError(err, 'تعذر إرسال رابط التفعيل حالياً؛ يرجى المحاولة بعد قليل.')
      );
    } finally {
      setVerifyBusy(null);
    }
  };

  const handleCheckVerification = async () => {
    if (!onRefreshVerification || verifyBusy) return;
    setVerifyBusy('check');
    setVerifyError(null);
    setVerifyFeedback(null);
    try {
      const verified = await onRefreshVerification();
      if (verified) {
        setVerifyFeedback('تم تأكيد بريدك الإلكتروني بنجاح! أصبحت أدوات حسابك جاهزة الآن.');
      } else {
        setVerifyFeedback(
          'لم يُسجّل التفعيل بعد. افتح الرابط المرسل إلى بريدك الإلكتروني ثم اضغط «تم التفعيل، تحقق الآن» مرة أخرى.'
        );
      }
    } catch (err) {
      setVerifyError(
        formatFirestoreUiError(err, 'تعذر التحقق من حالة البريد الإلكتروني حالياً.')
      );
    } finally {
      setVerifyBusy(null);
    }
  };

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

      {isSignedIn && requiresEmailVerification && (
        <section
          role="region"
          aria-label="تأكيد البريد الإلكتروني مطلوب"
          className="bg-[#FFFBEB] dark:bg-[#2A1F0A] border-b border-[#FDE68A] dark:border-[#78350F]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-[#92400E] dark:text-[#FDE68A]">
                <MailWarning className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0" aria-hidden="true" />
                <span>أكّد بريدك الإلكتروني لتفعيل أدوات العضوية</span>
              </div>
              <p className="text-xs leading-relaxed text-[#78350F] dark:text-[#FDE68A]/90 max-w-3xl">
                يمكنك متابعة تصفح الأخبار والفعاليات والمبادرات والمصادر الآن، بينما تبقى أدوات العضوية المحمية متوقفة مؤقتاً حتى تأكيد البريد الإلكتروني{' '}
                {userEmail ? (
                  <strong dir="ltr" className="font-mono-tabular inline-block text-[#451A03] dark:text-white">
                    {userEmail}
                  </strong>
                ) : (
                  'المسجل في حسابك'
                )}
                .
              </p>
              {verifyFeedback && (
                <p role="status" className="text-xs font-semibold text-[#047857] dark:text-[#6EE7B7]">
                  {verifyFeedback}
                </p>
              )}
              {verifyError && (
                <p role="alert" className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                  {verifyError}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {onRefreshVerification && (
                <button
                  type="button"
                  disabled={verifyBusy !== null}
                  onClick={() => void handleCheckVerification()}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${verifyBusy === 'check' ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{verifyBusy === 'check' ? 'جارٍ التحقق...' : 'تم التفعيل، تحقق الآن'}</span>
                </button>
              )}
              {onResendVerificationEmail && (
                <button
                  type="button"
                  disabled={verifyBusy !== null || verifyCooldown > 0}
                  onClick={() => void handleResendVerification()}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-white dark:bg-[#102238] border border-[#D97706]/40 dark:border-[#B45309] text-[#92400E] dark:text-[#FDE68A] text-xs font-semibold hover:bg-[#FEF3C7] dark:hover:bg-[#3A2B0E] disabled:opacity-60 whitespace-nowrap font-mono-tabular transition-colors"
                >
                  {verifyBusy === 'resend'
                    ? 'جارٍ الإرسال...'
                    : verifyCooldown > 0
                      ? `أعد الإرسال بعد ${verifyCooldown} ث`
                      : 'أعد إرسال رابط التفعيل'}
                </button>
              )}
              {onSignOut && (
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold text-[#78350F] dark:text-[#FDE68A] hover:bg-[#FEF3C7]/70 dark:hover:bg-white/10 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تسجيل الخروج</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {isSignedIn && !requiresEmailVerification && !isApprovedAccess && (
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
