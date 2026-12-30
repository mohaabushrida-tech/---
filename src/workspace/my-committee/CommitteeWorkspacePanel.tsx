/**
 * مساحة فريق الاتحاد · فريق لجنتي وإدارة اللجان
 * أبرز الصادرات: CommitteeWorkspacePanel
 */
import { BellPlus, Calendar, ClipboardList, Layers, Sparkles, UserCheck, UserMinus, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { assignMemberCommittee, assignUserRoleAndPermissions, updateCommittee } from '../../core/services/itsuService';
import type {
  AcademicEvent,
  Committee,
  CouncilTask,
  Initiative,
  MemberDirectoryEntry,
  PermissionKey,
  RoleAssignment,
  TaskForce,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { canAssignMemberCommittee, getRoleLabel } from '../../utils/rbac/rbac';

interface CommitteeWorkspacePanelProps {
  committee: Committee | null;
  userRole: UserRole;
  userUid: string | null;
  allUsers: UserProfile[];
  memberDirectory?: MemberDirectoryEntry[];
  allRoles: RoleAssignment[];
  taskForces: TaskForce[];
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  grantedPermissions?: PermissionKey[];
  canManageCommittees: boolean;
  onBroadcastToCommittee?: (committeeId: string) => void;
  onFeedback: (msg: string) => void;
  onClose: () => void;
}

export function CommitteeWorkspacePanel({
  committee,
  userRole,
  userUid,
  allUsers,
  memberDirectory = [],
  allRoles,
  taskForces,
  tasks,
  events,
  initiatives,
  grantedPermissions = [],
  canManageCommittees,
  onBroadcastToCommittee,
  onFeedback,
  onClose,
}: CommitteeWorkspacePanelProps) {
  const [selectedHeadUid, setSelectedHeadUid] = useState('');
  const [selectedDeputyUid, setSelectedDeputyUid] = useState('');
  const [syncRbacRoles, setSyncRbacRoles] = useState(userRole === 'super_admin');
  const [savingLeadership, setSavingLeadership] = useState(false);
  const [addMemberUid, setAddMemberUid] = useState('');
  const [savingMemberAssign, setSavingMemberAssign] = useState(false);

  useEffect(() => {
    if (!committee) return;
    setSelectedHeadUid(committee.headUid ?? '');
    setSelectedDeputyUid(committee.deputyHeadUid ?? '');
    setAddMemberUid('');
  }, [committee]);

  if (!committee) return null;

  const canAssignMembers =
    canManageCommittees || canAssignMemberCommittee(userRole, grantedPermissions);

  const activeMembers = (memberDirectory.length > 0 ? memberDirectory : allUsers).filter(
    (u) => u.membershipStatus === 'active'
  );
  const roleByUid = new Map(allRoles.map((r) => [r.uid, r]));

  const committeeMembers = activeMembers.filter((u) => {
    const r = roleByUid.get(u.uid);
    return (
      u.committeeInterest === committee.name ||
      r?.committeeId === committee.id ||
      u.uid === committee.headUid ||
      u.uid === committee.deputyHeadUid
    );
  });

  const committeeTaskForces = taskForces.filter((tf) => tf.committeeId === committee.id);
  const committeeTasks = tasks.filter((t) => t.committeeId === committee.id);
  const committeeEvents = events.filter((e) => e.committeeId === committee.id);
  const committeeInitiatives = initiatives.filter((i) => i.committeeId === committee.id);

  const handleSaveLeadership = async () => {
    if (!canManageCommittees) return;
    const headUser = activeMembers.find((u) => u.uid === selectedHeadUid);
    const deputyUser = activeMembers.find((u) => u.uid === selectedDeputyUid);

    setSavingLeadership(true);
    try {
      await updateCommittee({
        ...committee,
        headUid: headUser ? headUser.uid : undefined,
        headName: headUser ? headUser.fullName : committee.headName,
        deputyHeadUid: deputyUser ? deputyUser.uid : undefined,
        deputyHeadName: deputyUser ? deputyUser.fullName : undefined,
      });

      if (syncRbacRoles && userRole === 'super_admin' && userUid) {
        if (headUser) {
          const existing = roleByUid.get(headUser.uid);
          if (existing?.role !== 'super_admin' && existing?.role !== 'executive') {
            await assignUserRoleAndPermissions({
              targetUid: headUser.uid,
              targetName: headUser.fullName,
              targetDepartment: headUser.department,
              targetCommitteeInterest: committee.name,
              targetMembershipStatus: headUser.membershipStatus,
              role: 'committee_head',
              grantedPermissions: existing?.grantedPermissions ?? [],
              committeeId: committee.id,
              assignedByUid: userUid,
            });
          }
        }
        if (deputyUser && deputyUser.uid !== headUser?.uid) {
          const existing = roleByUid.get(deputyUser.uid);
          if (existing?.role !== 'super_admin' && existing?.role !== 'executive') {
            await assignUserRoleAndPermissions({
              targetUid: deputyUser.uid,
              targetName: deputyUser.fullName,
              targetDepartment: deputyUser.department,
              targetCommitteeInterest: committee.name,
              targetMembershipStatus: deputyUser.membershipStatus,
              role: 'committee_deputy',
              grantedPermissions: existing?.grantedPermissions ?? [],
              committeeId: committee.id,
              assignedByUid: userUid,
            });
          }
        }
      }

      onFeedback(`تم تحديث مسؤولي «${committee.name}» بنجاح.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر حفظ مسؤولي اللجنة.'));
    } finally {
      setSavingLeadership(false);
    }
  };

  const handleAssignMemberToCommittee = async () => {
    if (!canAssignMembers || !userUid || !addMemberUid) return;
    const targetUser = activeMembers.find((u) => u.uid === addMemberUid);
    if (!targetUser) return;
    setSavingMemberAssign(true);
    try {
      const roleRecord = roleByUid.get(targetUser.uid);
      await assignMemberCommittee({
        targetUid: targetUser.uid,
        committeeName: committee.name,
        user: targetUser,
        role: roleRecord?.role,
        actorUid: userUid,
      });
      setAddMemberUid('');
      onFeedback(`تم إضافة «${targetUser.fullName}» إلى «${committee.name}» بنجاح.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر إضافة العضو إلى اللجنة.'));
    } finally {
      setSavingMemberAssign(false);
    }
  };

  const handleRemoveMemberFromCommittee = async (
    member: Pick<UserProfile, 'uid' | 'fullName' | 'department' | 'membershipStatus'>
  ) => {
    if (!canAssignMembers || !userUid) return;
    setSavingMemberAssign(true);
    try {
      const roleRecord = roleByUid.get(member.uid);
      await assignMemberCommittee({
        targetUid: member.uid,
        committeeName: '',
        user: member,
        role: roleRecord?.role,
        actorUid: userUid,
      });
      onFeedback(`تم إلغاء تكليف «${member.fullName}» من «${committee.name}».`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر إزالة العضو من اللجنة.'));
    } finally {
      setSavingMemberAssign(false);
    }
  };

  const nonCommitteeActiveMembers = activeMembers.filter(
    (u) => !committeeMembers.some((cm) => cm.uid === u.uid)
  );

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#0284C7]/40 dark:border-[#38BDF8]/35 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#0369A1] dark:text-[#38BDF8] font-semibold">
            <span>مساحة عمل اللجنة</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{committee.englishName}</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {committee.name}
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{committee.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onBroadcastToCommittee && (
            <button
              type="button"
              onClick={() => onBroadcastToCommittee(committee.id)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg itsu-btn-soft-theme text-xs font-bold whitespace-nowrap"
            >
              <BellPlus className="w-4 h-4" aria-hidden="true" />
              <span>بث تنبيه لأعضاء اللجنة</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق مساحة عمل اللجنة"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            <Users className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>الأعضاء المنتسبون</span>
          </div>
          <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
            {committeeMembers.length}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            <Layers className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <span>فرق العمل المؤقتة</span>
          </div>
          <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
            {committeeTaskForces.length}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            <ClipboardList className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>المهام المكلفة</span>
          </div>
          <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
            {committeeTasks.length}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            <Calendar className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
            <span>الفعاليات والمبادرات</span>
          </div>
          <div className="font-mono-tabular text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
            {committeeEvents.length + committeeInitiatives.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <UserCheck className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>تعيين رئيس اللجنة ونائب الرئيس</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cw-head"
                className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
              >
                رئيس اللجنة الحالي ({committee.headName})
              </label>
              <select
                id="cw-head"
                disabled={!canManageCommittees}
                value={selectedHeadUid}
                onChange={(e) => setSelectedHeadUid(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs disabled:opacity-50"
              >
                <option value="">إبقاء الاسم النصي ({committee.headName})</option>
                {activeMembers.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName} — {u.department}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cw-deputy"
                className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
              >
                نائب رئيس اللجنة {committee.deputyHeadName ? `(${committee.deputyHeadName})` : ''}
              </label>
              <select
                id="cw-deputy"
                disabled={!canManageCommittees}
                value={selectedDeputyUid}
                onChange={(e) => setSelectedDeputyUid(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs disabled:opacity-50"
              >
                <option value="">بدون نائب معيّن حالياً</option>
                {activeMembers
                  .filter((u) => u.uid !== selectedHeadUid)
                  .map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.fullName} — {u.department}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {userRole === 'super_admin' && (
            <label className="inline-flex items-center gap-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
              <input
                type="checkbox"
                checked={syncRbacRoles}
                onChange={(e) => setSyncRbacRoles(e.target.checked)}
                className="rounded border-[#CBD5E1] dark:border-[#334155]"
              />
              <span>
                منح رئيس اللجنة ونائبه أدوارهما وصلاحياتهما داخل اللجنة في مصفوفة الصلاحيات تلقائياً
              </span>
            </label>
          )}

          {canManageCommittees && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingLeadership}
                onClick={() => void handleSaveLeadership()}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
              >
                {savingLeadership ? 'جارٍ الحفظ...' : 'حفظ مسؤولي اللجنة'}
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <span>أعضاء اللجنة المعتمدون ({committeeMembers.length})</span>
            <span className="text-[11px] font-normal text-[#475569] dark:text-[#94A3B8]">
              يضم الأعضاء المعينين والمنسبين لهذه اللجنة
            </span>
          </div>

          {canAssignMembers && nonCommitteeActiveMembers.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                aria-label={`إضافة عضو معتمد إلى ${committee.name}`}
                value={addMemberUid}
                disabled={savingMemberAssign}
                onChange={(e) => setAddMemberUid(e.target.value)}
                className="flex-1 min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
              >
                <option value="">اختر عضواً معتمداً لإضافته للجنة...</option>
                {nonCommitteeActiveMembers.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName} — {u.department}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!addMemberUid || savingMemberAssign}
                onClick={() => void handleAssignMemberToCommittee()}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] disabled:opacity-50 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إضافة للجنة</span>
              </button>
            </div>
          )}

          {committeeMembers.length === 0 ? (
            <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#94A3B8]">
              لم يُنسب أعضاء نشطون إلى هذه اللجنة بعد. اختر عضواً من القائمة أعلاه لإضافته فوراً.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {committeeMembers.map((member) => {
                const roleDoc = roleByUid.get(member.uid);
                const roleLabel = getRoleLabel(roleDoc?.role ?? 'student');
                const isHead = committee.headUid === member.uid;
                const isDeputy = committee.deputyHeadUid === member.uid;
                return (
                  <div
                    key={member.uid}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {member.fullName}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {member.department} · {roleLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(isHead || isDeputy) && (
                        <span className="text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                          {isHead ? 'رئيس اللجنة' : 'نائب الرئيس'}
                        </span>
                      )}
                      {canAssignMembers && !isHead && !isDeputy && (
                        <button
                          type="button"
                          disabled={savingMemberAssign}
                          onClick={() => void handleRemoveMemberFromCommittee(member)}
                          title={`إزالة ${member.fullName} من اللجنة`}
                          aria-label={`إزالة ${member.fullName} من اللجنة`}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D] disabled:opacity-40"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {(committeeInitiatives.length > 0 || committeeEvents.length > 0) && (
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                <Sparkles className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>أحدث الأنشطة المرتبطة باللجنة:</span>
              </div>
              <div className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {[...committeeInitiatives.map((i) => i.title), ...committeeEvents.map((e) => e.title)]
                  .slice(0, 4)
                  .join(' · ')}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
