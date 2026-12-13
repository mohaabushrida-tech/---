import type { TaskMilestone, TaskStatus, UserRole } from '../types/itsu';
import { hasMinRole } from './rbacPermissions';

export interface MilestoneProgressSummary {
  total: number;
  done: number;
  percent: number;
}

export function calcTaskMilestoneProgress(
  milestones?: TaskMilestone[] | null
): MilestoneProgressSummary {
  if (!Array.isArray(milestones) || milestones.length === 0) {
    return { total: 0, done: 0, percent: 0 };
  }
  const total = milestones.length;
  const done = milestones.filter((m) => Boolean(m.completed)).length;
  const percent = Math.round((done / total) * 100);
  return { total, done, percent };
}

export function sanitizeMilestones(milestones: TaskMilestone[]): TaskMilestone[] {
  const seen = new Set<string>();
  const cleaned: TaskMilestone[] = [];
  for (const item of milestones) {
    const title = item.title.trim().slice(0, 120);
    if (title.length < 2) continue;
    const id = item.id.trim() || `ms_${cleaned.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    cleaned.push({
      id,
      title,
      completed: Boolean(item.completed),
      ...(item.completedAt ? { completedAt: item.completedAt } : {}),
      ...(item.completedByUid ? { completedByUid: item.completedByUid } : {}),
    });
    if (cleaned.length >= 25) break;
  }
  return cleaned;
}

export function canReopenCompletedTask(role: UserRole): boolean {
  return hasMinRole(role, 'committee_deputy');
}

export function getAllowedNextTaskStatuses(
  currentStatus: TaskStatus,
  userRole: UserRole
): TaskStatus[] {
  const isLeader = hasMinRole(userRole, 'committee_deputy');

  switch (currentStatus) {
    case 'pending':
      return isLeader ? ['pending', 'in_progress', 'cancelled'] : ['pending', 'in_progress'];
    case 'in_progress':
      return isLeader
        ? ['in_progress', 'completed', 'pending', 'cancelled']
        : ['in_progress', 'completed', 'pending'];
    case 'completed':
      // Completed tasks cannot freely regress via a dropdown; leaders reopen with explicit documented reason.
      return ['completed'];
    case 'cancelled':
      return ['cancelled'];
  }
}

export function canHardDeleteTask(taskStatus: TaskStatus, userRole: UserRole): boolean {
  if (userRole === 'super_admin') {
    return true;
  }
  return hasMinRole(userRole, 'committee_deputy') && taskStatus === 'pending';
}

export function canCancelTask(taskStatus: TaskStatus, userRole: UserRole): boolean {
  if (!hasMinRole(userRole, 'committee_deputy')) {
    return false;
  }
  return taskStatus === 'pending' || taskStatus === 'in_progress';
}
