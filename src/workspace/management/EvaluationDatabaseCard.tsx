/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: EvaluationDatabaseCard
 */
import { Database, Trash2, UploadCloud } from 'lucide-react';
import { useState } from 'react';
import {
  EVALUATION_DATASET_IDS,
  purgeEvaluationDatabaseRecords,
  seedEvaluationDatabaseRecords,
} from '../../core/services/domain/evaluationSeedService';
import type { Committee } from '../../types/itsu';
import { useConfirm } from '../../core/ui/ConfirmDialog';

interface EvaluationDatabaseCardProps {
  actorUid: string | null;
  actorName?: string | null;
  committees: Committee[];
  onFeedback: (msg: string) => void;
}

const TOTAL_RECORDS = Object.values(EVALUATION_DATASET_IDS).reduce(
  (sum, ids) => sum + ids.length,
  0
);

export function EvaluationDatabaseCard({
  actorUid,
  actorName,
  committees,
  onFeedback,
}: EvaluationDatabaseCardProps) {
  const confirm = useConfirm();
  const [busy, setBusy] = useState<'seed' | 'purge' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summaryMsg, setSummaryMsg] = useState<string | null>(null);

  const handleSeed = async () => {
    if (!actorUid) {
      setErrorMsg('يجب تسجيل الدخول بحساب رئيس الاتحاد لإضافة السجلات في قاعدة البيانات.');
      return;
    }
    const ok = await confirm({
      title: 'إضافة بيانات تقييم تجريبية في قاعدة البيانات',
      message: `سيتم إنشاء ${TOTAL_RECORDS} سجلاً تجريبياً حقيقياً في Firestore (أخبار بالحالات الأربع، فعاليات، مبادرات، مصادر أكاديمية، مهام، فرق عمل، ملفات أعضاء، ميزانية، وأرشيف) بمعرّفات خاصة (eval_demo_*) يسهل حذفها لاحقاً بضغطة واحدة دون المساس بأي بيانات حقيقية.`,
      confirmLabel: 'تعبئة قاعدة البيانات الآن',
    });
    if (!ok) return;

    setBusy('seed');
    setErrorMsg(null);
    setSummaryMsg(null);
    try {
      const res = await seedEvaluationDatabaseRecords({
        actorUid,
        actorName: actorName?.trim() || 'رئيس الاتحاد',
        committees,
      });
      const msg = `تمت إضافة ${res.created} سجلاً جديداً في قاعدة البيانات${res.skipped > 0 ? ` · وتخطي ${res.skipped} سجلاً موجوداً مسبقاً` : ''}${res.failed.length > 0 ? ` · وتعذر حفظ ${res.failed.length} سجلاً` : ''}.`;
      setSummaryMsg(msg);
      if (res.failed.length > 0) {
        setErrorMsg(
          `أول خطأ: ${res.failed[0].collection}/${res.failed[0].id} — ${res.failed[0].message}`
        );
      } else {
        onFeedback(msg);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذرت تعبئة البيانات التجريبية.');
    } finally {
      setBusy(null);
    }
  };

  const handlePurge = async () => {
    if (!actorUid) return;
    const ok = await confirm({
      title: 'حذف بيانات التقييم التجريبية فقط',
      message:
        'سيتم حذف السجلات التي تحمل معرّف التقييم (eval_demo_*) فقط من قاعدة البيانات. لن تتأثر أي أخبار أو مهام أو فعاليات أو أعضاء حقيقيين.',
      confirmLabel: 'حذف السجلات التجريبية',
      tone: 'danger',
    });
    if (!ok) return;

    setBusy('purge');
    setErrorMsg(null);
    setSummaryMsg(null);
    try {
      const res = await purgeEvaluationDatabaseRecords();
      const msg = `تم حذف ${res.deleted} سجلاً تجريبياً من قاعدة البيانات${res.skipped > 0 ? ` · (${res.skipped} غير موجود مسبقاً)` : ''}${res.failed.length > 0 ? ` · وتعذر حذف ${res.failed.length}` : ''}.`;
      setSummaryMsg(msg);
      if (res.failed.length > 0) {
        setErrorMsg(
          `أول خطأ: ${res.failed[0].collection}/${res.failed[0].id} — ${res.failed[0].message}`
        );
      } else {
        onFeedback(msg);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حذف البيانات التجريبية.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
        <div className="flex items-start gap-2.5">
          <Database
            className="w-5 h-5 text-[#0369A1] dark:text-[#38BDF8] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              بيانات التقييم التجريبية في قاعدة البيانات
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              تكتب مباشرةً إلى Firestore ضمن صلاحياتك دون وضع أي بيانات وهمية في ملفات الكود،
              وتحمل جميعها بادئة <span className="font-mono-tabular">eval_demo_</span> لسهولة الحذف.
            </p>
          </div>
        </div>
      </div>

      <div className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed font-mono-tabular">
        أخبار: {EVALUATION_DATASET_IDS.news_posts.length} (منشور · مسودة · مجدول · مؤرشف) ·
        فعاليات: {EVALUATION_DATASET_IDS.events.length} · مبادرات:{' '}
        {EVALUATION_DATASET_IDS.initiatives.length} · مصادر:{' '}
        {EVALUATION_DATASET_IDS.committee_resources.length} · مهام:{' '}
        {EVALUATION_DATASET_IDS.tasks.length} · فرق عمل:{' '}
        {EVALUATION_DATASET_IDS.task_forces.length} · أعضاء مجلس:{' '}
        {EVALUATION_DATASET_IDS.council_profiles.length} · ميزانية:{' '}
        {EVALUATION_DATASET_IDS.budget_entries.length} · أرشيف:{' '}
        {EVALUATION_DATASET_IDS.archive_docs.length}
      </div>

      {summaryMsg && (
        <div
          role="status"
          className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2A22] border border-[#A7F3D0] dark:border-[#065F46] text-xs font-medium text-[#065F46] dark:text-[#6EE7B7]"
        >
          {summaryMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2F1419] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#991B1B] dark:text-[#FCA5A5]"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => void handleSeed()}
          disabled={busy !== null}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg itsu-btn-sovereign-gradient text-xs font-bold disabled:opacity-50"
        >
          <UploadCloud className="w-4 h-4" aria-hidden="true" />
          <span>
            {busy === 'seed'
              ? 'جارٍ الإضافة إلى Firestore...'
              : `تعبئة بيانات التقييم (${TOTAL_RECORDS} سجلاً)`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handlePurge()}
          disabled={busy !== null}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2F1419] text-[#B91C1C] dark:text-[#FCA5A5] text-xs font-bold hover:opacity-90 disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          <span>
            {busy === 'purge' ? 'جارٍ الحذف...' : 'حذف بيانات التقييم فقط'}
          </span>
        </button>
      </div>
    </section>
  );
}
