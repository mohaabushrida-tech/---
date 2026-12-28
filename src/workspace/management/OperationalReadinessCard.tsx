/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: OperationalReadinessCard
 */
import { Activity, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type {
  AcademicEvent,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilTask,
  Initiative,
  UnionSettings,
  UserProfile,
} from '../../types/itsu';
import {
  buildArchiveDownloadFilename,
  buildUnionArchiveSnapshot,
} from '../../utils/management/archiveExport';

interface HealthStatusPayload {
  ok: boolean;
  firebaseConfigured: boolean;
  appCheckConfigured: boolean;
  emailTransport: 'smtp' | 'resend' | 'none';
  checkedAt?: string;
}

interface OperationalReadinessCardProps {
  unionSettings?: UnionSettings;
  committees: Committee[];
  initiatives: Initiative[];
  events: AcademicEvent[];
  tasks: CouncilTask[];
  budgetEntries: BudgetEntry[];
  auditLogs: AuditLogEntry[];
  allUsers: UserProfile[];
  onFeedback: (msg: string) => void;
}

export function OperationalReadinessCard({
  unionSettings,
  committees,
  initiatives,
  events,
  tasks,
  budgetEntries,
  auditLogs,
  allUsers,
  onFeedback,
}: OperationalReadinessCardProps) {
  const [health, setHealth] = useState<HealthStatusPayload | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const runHealthCheck = useCallback(async () => {
    setChecking(true);
    setCheckError(null);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as HealthStatusPayload;
      setHealth(data);
    } catch {
      setCheckError('تعذر الوصول إلى نقطة فحص الخادم (/api/health) حالياً.');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void runHealthCheck();
  }, [runHealthCheck]);

  const handleExportArchive = () => {
    if (!unionSettings) return;
    const exportedAt = new Date().toISOString();
    const snapshot = buildUnionArchiveSnapshot({
      unionSettings,
      committees,
      initiatives,
      events,
      tasks,
      budgetEntries,
      auditLogs,
      allUsers,
      exportedAt,
    });

    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildArchiveDownloadFilename(exportedAt);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    onFeedback(
      `تم تصدير أرشيف الدورات والبيانات المؤسسية (${snapshot.summary.committeesCount} لجان، ${snapshot.summary.tasksCount} مهمة، ${snapshot.summary.eventsCount} فعالية) دون أي بيانات شخصية.`
    );
  };

  const emailLabel =
    health?.emailTransport === 'smtp'
      ? 'مفعّل (SMTP)'
      : health?.emailTransport === 'resend'
        ? 'مفعّل (Resend)'
        : 'غير مضبوط بعد';

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
        <div className="flex items-center gap-2.5">
          <Activity className="w-5 h-5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              الاستعداد التشغيلي والنسخ الاحتياطي المؤسسي
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              مراقبة جاهزية الخادم والتكاملات السحابية، وتصدير أرشيف العمل المؤسسي لتسليم الدورات.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void runHealthCheck()}
          disabled={checking}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8] disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{checking ? 'جارٍ الفحص...' : 'تحديث الفحص'}</span>
        </button>
      </div>

      {checkError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] text-xs text-[#92400E] dark:text-[#FDE68A]"
        >
          {checkError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] space-y-1">
          <div className="text-xs text-[#475569] dark:text-[#94A3B8]">حالة الخادم والواجهة</div>
          <div
            className={`text-sm font-bold ${
              health?.ok ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            {health?.ok ? 'متصل ويعمل بكفاءة' : checking ? 'جارٍ التحقق...' : 'غير متصل'}
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] space-y-1">
          <div className="text-xs text-[#475569] dark:text-[#94A3B8]">قاعدة البيانات والمصادقة</div>
          <div
            className={`text-sm font-bold ${
              health?.firebaseConfigured
                ? 'text-[#047857] dark:text-[#34D399]'
                : 'text-[#B45309] dark:text-[#FBBF24]'
            }`}
          >
            {health ? (health.firebaseConfigured ? 'مهيأة بالكامل' : 'تحتاج إعداد') : '—'}
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] space-y-1">
          <div className="text-xs text-[#475569] dark:text-[#94A3B8]">حماية App Check</div>
          <div
            className={`text-sm font-bold ${
              health?.appCheckConfigured
                ? 'text-[#047857] dark:text-[#34D399]'
                : 'text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            {health ? (health.appCheckConfigured ? 'مفعّل' : 'وضع التوافق العام') : '—'}
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] space-y-1">
          <div className="text-xs text-[#475569] dark:text-[#94A3B8]">البريد الآلي للعضويات</div>
          <div
            className={`text-sm font-bold ${
              health?.emailTransport && health.emailTransport !== 'none'
                ? 'text-[#047857] dark:text-[#34D399]'
                : 'text-[#B45309] dark:text-[#FBBF24]'
            }`}
          >
            {health ? emailLabel : '—'}
          </div>
        </div>
      </div>

      {unionSettings && (
        <div className="p-4 rounded-xl bg-[#F0F9FF]/70 dark:bg-[#0C263B]/70 border border-[#BAE6FD] dark:border-[#1E496D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <ShieldCheck className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>نسخة احتياطية أرشيفية خالية من البيانات الشخصية (JSON)</span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              تشمل اللجان، المبادرات، الفعاليات، المهام، الميزانية، وسجل التدقيق دون أي بريد أو هاتف أو مفاتيح سرية.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportArchive}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0369A1] text-white text-xs font-semibold hover:bg-[#075985] whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>تصدير أرشيف الدورات (JSON)</span>
          </button>
        </div>
      )}
    </section>
  );
}
