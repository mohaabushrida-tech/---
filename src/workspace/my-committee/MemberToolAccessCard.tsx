/**
 * مساحة فريق الاتحاد · فريق لجنتي وإدارة اللجان
 * أبرز الصادرات: MemberToolAccessCard
 */
import { Save, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { updateCommitteeMemberToolAccess } from '../../core/services/domain/committeesService';
import type { Committee, MemberDirectoryEntry, StudioId } from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { getStudioSubToolDescription } from '../../utils/management/memberOnboarding';
import { STUDIO_SUBTOOLS } from '../../utils/committees/studioNav';
import { useToast } from '../../core/ui/ToastProvider';

interface MemberToolAccessCardProps {
  committee: Committee;
  studioId: Exclude<StudioId, 'media'>;
  members: MemberDirectoryEntry[];
  canManage: boolean;
}

export function MemberToolAccessCard({
  committee,
  studioId,
  members,
  canManage,
}: MemberToolAccessCardProps) {
  const toast = useToast();
  const availableTools = STUDIO_SUBTOOLS[studioId].filter((t) => !t.advancedOnly);
  const [draft, setDraft] = useState<Record<string, string[]>>(committee.memberToolAccess ?? {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(committee.memberToolAccess ?? {});
  }, [committee.id, committee.memberToolAccess]);

  if (!canManage || availableTools.length === 0) {
    return null;
  }

  const regularMembers = members.filter(
    (m) => m.uid !== committee.headUid && m.uid !== committee.deputyHeadUid
  );

  const isToolEnabled = (memberUid: string, toolId: string): boolean => {
    const list = draft[memberUid];
    if (!Array.isArray(list)) return false;
    return list.includes(toolId);
  };

  const toggleTool = (memberUid: string, toolId: string) => {
    setDraft((prev) => {
      const current = Array.isArray(prev[memberUid]) ? prev[memberUid] : [];
      const next = current.includes(toolId)
        ? current.filter((id) => id !== toolId)
        : [...current, toolId];
      return { ...prev, [memberUid]: next };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateCommitteeMemberToolAccess({
        committeeId: committee.id,
        committeeName: committee.name,
        memberToolAccess: draft,
      });
      toast.success('تم حفظ صلاحيات الأدوات', `تم تحديث أدوات أعضاء ${committee.name}.`);
    } catch (err) {
      toast.error('تعذر حفظ الصلاحيات', formatFirestoreUiError(err, 'تحقق من صلاحياتك ثم حاول مجدداً.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
        <div>
          <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>صلاحيات الأدوات لأعضاء اللجنة</span>
          </h3>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            تبدأ الأدوات مغلقة للأعضاء الجدد حتى تفعّل لهم المطلوب ثم تضغط حفظ.
          </p>
        </div>
        {regularMembers.length > 0 && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{saving ? 'جارٍ الحفظ...' : 'حفظ الصلاحيات'}</span>
          </button>
        )}
      </div>

      {regularMembers.length === 0 ? (
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          لا يوجد أعضاء مضافون لهذه اللجنة حالياً.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728] p-3.5 text-xs">
            {availableTools.map((tool) => (
              <div key={tool.id} className="space-y-0.5 min-w-0">
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {tool.label}
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {getStudioSubToolDescription(studioId, tool.id)}
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right border-collapse min-w-[480px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-2 px-2 font-semibold">العضو</th>
                  {availableTools.map((tool) => (
                    <th
                      key={tool.id}
                      title={getStudioSubToolDescription(studioId, tool.id)}
                      className="py-2 px-2 font-semibold text-center whitespace-nowrap"
                    >
                      {tool.label}
                    </th>
                  ))}
                </tr>
              </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#162B45]">
              {regularMembers.map((member) => (
                <tr key={member.uid}>
                  <td className="py-2.5 px-2 font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
                    {member.fullName}
                  </td>
                  {availableTools.map((tool) => (
                    <td key={tool.id} className="py-2.5 px-2 text-center">
                      <input
                        type="checkbox"
                        checked={isToolEnabled(member.uid, tool.id)}
                        onChange={() => toggleTool(member.uid, tool.id)}
                        aria-label={`${tool.label} - ${member.fullName}`}
                        className="accent-[#0284C7] w-4 h-4 cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </section>
  );
}
