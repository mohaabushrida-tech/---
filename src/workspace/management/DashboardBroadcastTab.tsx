/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: DashboardBroadcastTab
 */
import { useEffect, useState, type FormEvent } from 'react';
import { createNotificationBroadcast } from '../../core/services/itsuService';
import type {
  AcademicEvent,
  Committee,
  Initiative,
  NotificationCategory,
  NotificationTargetAudience,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  canBroadcastNotification,
  getEffectiveScopedCommitteeId,
  getRoleLabel,
  validateNotificationInput,
} from '../../utils/rbac/rbac';
import { useConfirm } from '../../core/ui/ConfirmDialog';

interface DashboardBroadcastTabProps {
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  committees?: Committee[];
  events?: AcademicEvent[];
  initiatives: Initiative[];
  preselectedTarget?: {
    audience: NotificationTargetAudience;
    committeeId?: string;
    eventId?: string;
  } | null;
  onFeedback: (msg: string) => void;
  onRequireAuth: () => void;
}

export function DashboardBroadcastTab({
  userUid,
  userName,
  userRole,
  userCommitteeId,
  committees = [],
  events = [],
  initiatives,
  preselectedTarget,
  onFeedback,
  onRequireAuth,
}: DashboardBroadcastTabProps) {
  const confirm = useConfirm();
  const scopedCommitteeId = getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifCategory, setNotifCategory] = useState<NotificationCategory>('تنبيه أكاديمي');
  const [notifAudience, setNotifAudience] = useState<NotificationTargetAudience>(
    preselectedTarget?.audience ?? (scopedCommitteeId ? 'committee_members' : 'members_only')
  );
  const [notifCommitteeId, setNotifCommitteeId] = useState(
    preselectedTarget?.committeeId ?? scopedCommitteeId ?? committees[0]?.id ?? ''
  );
  const [notifEventId, setNotifEventId] = useState(
    preselectedTarget?.eventId ?? events[0]?.id ?? ''
  );
  const [notifInitiativeId, setNotifInitiativeId] = useState(
    initiatives.find((i) => i.status !== 'ended')?.id ?? initiatives[0]?.id ?? ''
  );
  const [notifUrgent, setNotifUrgent] = useState(false);
  const [notifError, setNotifError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!preselectedTarget) return;
    setNotifAudience(preselectedTarget.audience);
    if (preselectedTarget.committeeId) {
      setNotifCommitteeId(preselectedTarget.committeeId);
    }
    if (preselectedTarget.eventId) {
      setNotifEventId(preselectedTarget.eventId);
    }
  }, [preselectedTarget]);

  useEffect(() => {
    const activeInitiatives = initiatives.filter((i) => i.status !== 'ended');
    if (
      activeInitiatives.length > 0 &&
      !activeInitiatives.some((i) => i.id === notifInitiativeId)
    ) {
      setNotifInitiativeId(activeInitiatives[0].id);
    }
  }, [initiatives, notifInitiativeId]);

  useEffect(() => {
    if (scopedCommitteeId) {
      setNotifCommitteeId(scopedCommitteeId);
      return;
    }
    if (committees.length > 0 && !committees.some((c) => c.id === notifCommitteeId)) {
      setNotifCommitteeId(committees[0].id);
    }
  }, [committees, notifCommitteeId, scopedCommitteeId]);

  useEffect(() => {
    if (events.length > 0 && !events.some((ev) => ev.id === notifEventId)) {
      setNotifEventId(events[0].id);
    }
  }, [events, notifEventId]);

  const handleBroadcastSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotifError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const err = validateNotificationInput({ title: notifTitle, body: notifBody });
    if (err) {
      setNotifError(err);
      return;
    }

    const effectiveCommitteeId = scopedCommitteeId || notifCommitteeId;
    const targetInit = initiatives.find((i) => i.id === notifInitiativeId);
    const targetCommittee = committees.find((c) => c.id === effectiveCommitteeId);
    const targetEvent = events.find((ev) => ev.id === notifEventId);

    if (notifAudience === 'initiative_participants' && !targetInit) {
      setNotifError('يرجى تحديد المبادرة المستهدفة لإرسال الإشعار لمشاركيها.');
      return;
    }
    if (notifAudience === 'committee_members' && !targetCommittee) {
      setNotifError('يرجى تحديد اللجنة المستهدفة لبث التنبيه لأعضائها.');
      return;
    }
    if (notifAudience === 'event_attendees' && !targetEvent) {
      setNotifError('يرجى تحديد الفعالية المستهدفة لبث التنبيه للمسجلين فيها.');
      return;
    }

    const targetLabel =
      notifAudience === 'initiative_participants' && targetInit
        ? `مشاركي مبادرة «${targetInit.title}»`
        : notifAudience === 'committee_members' && targetCommittee
          ? `أعضاء «${targetCommittee.name}» فقط`
          : notifAudience === 'event_attendees' && targetEvent
            ? `المسجلين في فعالية «${targetEvent.title}» فقط`
            : notifAudience === 'council_only'
              ? 'أعضاء المجلس فقط'
              : notifAudience === 'members_only'
                ? 'أعضاء الاتحاد المعتمدين فقط'
                : 'جميع الطلبة والزوار';

    const confirmed = await confirm({
      title: 'تأكيد بث التنبيه الفوري',
      message: `هل تريد إرسال تنبيه «${notifTitle.trim()}» الآن إلى ${targetLabel}؟`,
      confirmLabel: 'إرسال التنبيه',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await createNotificationBroadcast({
        title: notifTitle.trim(),
        body: notifBody.trim(),
        category: notifCategory,
        targetAudience: notifAudience,
        ...(notifAudience === 'initiative_participants' && targetInit
          ? { initiativeId: targetInit.id, initiativeTitle: targetInit.title }
          : {}),
        ...(notifAudience === 'committee_members' && targetCommittee
          ? { committeeId: targetCommittee.id, committeeName: targetCommittee.name }
          : {}),
        ...(notifAudience === 'event_attendees' && targetEvent
          ? { eventId: targetEvent.id, eventTitle: targetEvent.title }
          : {}),
        authorUid: userUid,
        authorName: userName || getRoleLabel(userRole),
        isUrgent: notifUrgent,
      });
      setNotifTitle('');
      setNotifBody('');
      setNotifUrgent(false);
      onFeedback(`تم إرسال التنبيه إلى ${targetLabel} بنجاح.`);
    } catch (submitErr) {
      setNotifError(formatFirestoreUiError(submitErr, 'تعذر بث التنبيه الفوري.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 sm:p-8 max-w-2xl space-y-5">
      <div className="border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
        <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          مركز بث التنبيهات الفورية والموجّهة
        </h2>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
          أرسل تنبيهاً فورياً لجميع الطلبة، أو حصرياً لأعضاء لجنة محددة، أو للمسجلين في فعالية أو مبادرة بعينها.
        </p>
      </div>

      {!canBroadcastNotification(userRole) ? (
        <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1]">
          صلاحية إرسال التنبيهات الفورية متاحة لرؤساء اللجان ونوابهم والمكتب التنفيذي ورئيس الاتحاد فقط.
        </div>
      ) : (
        <form onSubmit={handleBroadcastSubmit} className="space-y-4">
          {notifError && (
            <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {notifError}
            </div>
          )}

          <div>
            <label htmlFor="notif-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              عنوان التنبيه
            </label>
            <input
              id="notif-title"
              type="text"
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="مثال: تعميم عاجل بخصوص مواعيد الجلسة القادمة"
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="notif-cat" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                التصنيف
              </label>
              <select
                id="notif-cat"
                value={notifCategory}
                onChange={(e) => setNotifCategory(e.target.value as NotificationCategory)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                <option value="تنبيه أكاديمي">تنبيه أكاديمي</option>
                <option value="فعالية جديدة">فعالية جديدة</option>
                <option value="تعميم إداري">تعميم إداري</option>
                <option value="تحديث مهمة">تحديث مهمة</option>
              </select>
            </div>

            <div>
              <label htmlFor="notif-aud" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                الفئة المستهدفة
              </label>
              <select
                id="notif-aud"
                value={notifAudience}
                onChange={(e) => setNotifAudience(e.target.value as NotificationTargetAudience)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                <option value="committee_members">أعضاء لجنة محددة فقط</option>
                <option value="event_attendees">المسجلون في فعالية محددة فقط</option>
                <option value="initiative_participants">مشاركو مبادرة أو دورة محددة فقط</option>
                <option value="members_only">أعضاء الاتحاد المعتمدون فقط</option>
                <option value="council_only">أعضاء المجلس فقط</option>
                <option value="all_students">جميع الطلبة والزوار (عام)</option>
              </select>
            </div>
          </div>

          {notifAudience === 'committee_members' && (
            <div>
              <label htmlFor="notif-committee" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                اللجنة المستهدفة (يصل التنبيه لأعضائها المعتمدين والإدارة فقط)
              </label>
              <select
                id="notif-committee"
                value={scopedCommitteeId || notifCommitteeId}
                disabled={Boolean(scopedCommitteeId)}
                onChange={(e) => setNotifCommitteeId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] disabled:opacity-75 focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {notifAudience === 'event_attendees' && (
            <div>
              <label htmlFor="notif-event" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                اختر الفعالية المستهدفة (يصل التنبيه لمن أكد حضوره فيها فقط)
              </label>
              <select
                id="notif-event"
                value={notifEventId}
                onChange={(e) => setNotifEventId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.dateLabel})
                  </option>
                ))}
              </select>
            </div>
          )}

          {notifAudience === 'initiative_participants' && (
            <div>
              <label htmlFor="notif-init" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                اختر المبادرة المستهدفة (يصل التنبيه لمشاركيها فقط قبل انتهائها)
              </label>
              <select
                id="notif-init"
                value={notifInitiativeId}
                onChange={(e) => setNotifInitiativeId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              >
                {initiatives
                  .filter((i) => i.status !== 'ended')
                  .map((ini) => (
                    <option key={ini.id} value={ini.id}>
                      {ini.title} ({ini.category})
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="notif-body" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              نص التنبيه
            </label>
            <textarea
              id="notif-body"
              rows={3}
              value={notifBody}
              onChange={(e) => setNotifBody(e.target.value)}
              placeholder="اكتب محتوى التنبيه بوضوح وإيجاز..."
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <input
              type="checkbox"
              checked={notifUrgent}
              onChange={(e) => setNotifUrgent(e.target.checked)}
              className="rounded border-[#CBD5E1] dark:border-[#334155]"
            />
            <span>تمييز كتنبيه عاجل يظهر بشريط الإشعارات الفوري</span>
          </label>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors"
            >
              {submitting ? 'جارٍ الإرسال...' : 'إرسال التنبيه الفوري'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
