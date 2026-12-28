/**
 * المنطق المساعد · الإدارة والمؤشرات والأرشيف
 * أبرز الصادرات: CommitteeBudgetSummary، BudgetLedgerReport، validateBudgetEntryInput، calculateBudgetLedger
 */
import type { BudgetEntry, Committee } from '../../types/itsu';

export interface CommitteeBudgetSummary {
  committeeId: string;
  committeeName: string;
  allocated: number;
  spent: number;
  remaining: number;
  utilizationPercent: number;
}

export interface BudgetLedgerReport {
  totalAllocated: number;
  totalSpent: number;
  totalRemaining: number;
  utilizationPercent: number;
  committeeSummaries: CommitteeBudgetSummary[];
}

export function validateBudgetEntryInput(input: {
  type: 'allocation' | 'expense';
  committeeId: string;
  title: string;
  amount: number;
  dateLabel: string;
  refNumber?: string;
  receiptUrl?: string;
}): string | null {
  if (input.type !== 'allocation' && input.type !== 'expense') {
    return 'نوع القيد المالي غير صحيح.';
  }
  if (!input.committeeId.trim()) {
    return 'يرجى تحديد اللجنة المرتبطة بالبند المالي.';
  }
  const title = input.title.trim();
  if (title.length < 3 || title.length > 160) {
    return 'وصف البند أو المصروف يجب أن يكون بين 3 و160 حرفاً.';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 10_000_000) {
    return 'المبلغ يجب أن يكون رقماً موجباً أكبر من صفر.';
  }
  const dateLabel = input.dateLabel.trim();
  if (dateLabel.length < 3 || dateLabel.length > 40) {
    return 'يرجى تحديد تاريخ البند المالي.';
  }
  if (input.refNumber && input.refNumber.trim().length > 40) {
    return 'رقم المستند أو المرجع يجب ألا يتجاوز 40 خانة.';
  }
  if (input.receiptUrl && input.receiptUrl.trim()) {
    const cleanUrl = input.receiptUrl.trim();
    if (cleanUrl.length > 1024 || !/^https:\/\/\S+$/i.test(cleanUrl)) {
      return 'رابط الفاتورة يجب أن يكون رابط https مباشر وآمناً.';
    }
  }
  return null;
}

export function calculateBudgetLedger(
  entries: BudgetEntry[],
  committees: Committee[]
): BudgetLedgerReport {
  const byCommittee = new Map<
    string,
    { committeeId: string; committeeName: string; allocated: number; spent: number }
  >();

  for (const committee of committees.filter((c) => c.isActive !== false)) {
    byCommittee.set(committee.id, {
      committeeId: committee.id,
      committeeName: committee.name,
      allocated: 0,
      spent: 0,
    });
  }

  let totalAllocated = 0;
  let totalSpent = 0;

  for (const entry of entries) {
    const safeAmount = Number.isFinite(entry.amount) && entry.amount > 0 ? entry.amount : 0;
    let bucket = byCommittee.get(entry.committeeId);
    if (!bucket) {
      bucket = {
        committeeId: entry.committeeId,
        committeeName: entry.committeeName,
        allocated: 0,
        spent: 0,
      };
      byCommittee.set(entry.committeeId, bucket);
    }

    if (entry.type === 'allocation') {
      bucket.allocated += safeAmount;
      totalAllocated += safeAmount;
    } else {
      bucket.spent += safeAmount;
      totalSpent += safeAmount;
    }
  }

  const committeeSummaries: CommitteeBudgetSummary[] = Array.from(byCommittee.values()).map(
    (item) => {
      const remaining = Number((item.allocated - item.spent).toFixed(2));
      const utilizationPercent =
        item.allocated > 0
          ? Math.min(999, Math.round((item.spent / item.allocated) * 100))
          : item.spent > 0
            ? 100
            : 0;
      return {
        committeeId: item.committeeId,
        committeeName: item.committeeName,
        allocated: Number(item.allocated.toFixed(2)),
        spent: Number(item.spent.toFixed(2)),
        remaining,
        utilizationPercent,
      };
    }
  );

  const totalRemaining = Number((totalAllocated - totalSpent).toFixed(2));
  const utilizationPercent =
    totalAllocated > 0
      ? Math.min(999, Math.round((totalSpent / totalAllocated) * 100))
      : totalSpent > 0
        ? 100
        : 0;

  return {
    totalAllocated: Number(totalAllocated.toFixed(2)),
    totalSpent: Number(totalSpent.toFixed(2)),
    totalRemaining,
    utilizationPercent,
    committeeSummaries,
  };
}
