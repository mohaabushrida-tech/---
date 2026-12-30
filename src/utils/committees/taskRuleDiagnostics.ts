/**
 * المنطق المساعد · تشخيص رفض صلاحيات تحديث المهام ومطابقتها لقواعد Firestore
 * أبرز الصادرات: TaskPermissionDiagnosis، isValidFirestoreId، isFirestoreTimestampLike، diagnoseTaskUpdateFailure، buildCleanTaskReplacementPayload
 */
import type { TaskCapability, TaskMilestone, TaskPriority, TaskStatus } from '../../types/itsu';

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export const TASK_REQUIRED_KEYS = [
  'id',
  'title',
  'committeeId',
  'committeeName',
  'assigneeUid',
  'assigneeName',
  'dueDate',
  'status',
  'priority',
  'createdByUid',
  'createdAt',
  'updatedAt',
] as const;

export const TASK_ALLOWED_KEYS = [
  'id',
  'title',
  'description',
  'committeeId',
  'committeeName',
  'assigneeUid',
  'assigneeName',
  'coAssigneeUids',
  'coAssigneeNames',
  'grantedCapability',
  'dueDate',
  'status',
  'priority',
  'milestones',
  'taskForceId',
  'taskForceName',
  'linkedEventId',
  'linkedEventTitle',
  'linkedInitiativeId',
  'linkedInitiativeTitle',
  'reopenReason',
  'reopenedAt',
  'reopenedByUid',
  'deliverableUrl',
  'deliverableNote',
  'acceptedAt',
  'submittedForReviewAt',
  'deliverableSubmittedByUid',
  'approvedByUid',
  'approvedAt',
  'completedAt',
  'termLabel',
  'createdByUid',
  'createdAt',
  'updatedAt',
] as const;

const TASK_ALLOWED_KEY_SET = new Set<string>(TASK_ALLOWED_KEYS);
const TASK_ALLOWED_STATUSES = new Set<string>([
  'pending',
  'in_progress',
  'submitted_review',
  'completed',
  'cancelled',
]);
const TASK_ALLOWED_PRIORITIES = new Set<string>(['high', 'medium', 'low']);
const TASK_ALLOWED_CAPABILITIES = new Set<string>([
  'none',
  'event_attendance_qr',
  'media_upload',
  'initiative_review',
  'certificates_issue',
]);
const MILESTONE_REQUIRED_KEYS = ['id', 'title', 'completed'] as const;
const MILESTONE_ALLOWED_KEY_SET = new Set<string>([
  'id',
  'title',
  'completed',
  'completedAt',
  'completedByUid',
]);
const BOOTSTRAPPED_ADMIN_EMAIL = 'moha.abushrida@fit.sebhau.edu.ly';

export interface TaskPermissionDiagnosis {
  isSchemaMismatch: boolean;
  hasHandoffLock: boolean;
  extraKeys: string[];
  missingKeys: string[];
  reasons: string[];
  summary: string;
}

export function isValidFirestoreId(value: unknown): value is string {
  return typeof value === 'string' && ID_PATTERN.test(value);
}

export function isFirestoreTimestampLike(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { toDate?: unknown; seconds?: unknown; nanoseconds?: unknown };
  return (
    typeof candidate.toDate === 'function' ||
    (typeof candidate.seconds === 'number' && typeof candidate.nanoseconds === 'number')
  );
}

function checkStringBounds(
  data: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
  required: boolean,
  reasons: string[]
): void {
  if (!(key in data)) {
    if (required) {
      reasons.push(`الحقل الإلزامي (${key}) مفقود.`);
    }
    return;
  }
  const value = data[key];
  if (typeof value !== 'string') {
    reasons.push(`الحقل (${key}) يجب أن يكون نصاً، النوع الحالي: ${typeof value}.`);
    return;
  }
  if (value.length < min || value.length > max) {
    reasons.push(`طول الحقل (${key}) خارج النطاق المسموح (${min}–${max} حرف، الحالي: ${value.length}).`);
  }
}

function checkOptionalId(
  data: Record<string, unknown>,
  key: string,
  reasons: string[]
): void {
  if (!(key in data)) return;
  const value = data[key];
  if (value === '') return;
  if (!isValidFirestoreId(value)) {
    reasons.push(`الحقل (${key}) لا يطابق صيغة المعرّفات المسموح بها.`);
  }
}

function checkMilestone(item: unknown, label: string, reasons: string[]): boolean {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    reasons.push(`بند الإنجاز (${label}) ليس كائناً صالحاً.`);
    return false;
  }
  const rec = item as Record<string, unknown>;
  const keys = Object.keys(rec);
  const missing = MILESTONE_REQUIRED_KEYS.filter((k) => !(k in rec));
  const extra = keys.filter((k) => !MILESTONE_ALLOWED_KEY_SET.has(k));
  if (missing.length > 0) {
    reasons.push(`بند الإنجاز (${label}) ينقصه: ${missing.join('، ')}.`);
  }
  if (extra.length > 0) {
    reasons.push(`بند الإنجاز (${label}) يحتوي حقولاً غير مسموح بها: ${extra.join('، ')}.`);
  }
  if (!isValidFirestoreId(rec.id)) {
    reasons.push(`معرّف بند الإنجاز (${label}) غير صالح.`);
  }
  if (typeof rec.title !== 'string' || rec.title.length < 1 || rec.title.length > 160) {
    reasons.push(`عنوان بند الإنجاز (${label}) يجب أن يكون بين 1 و160 حرفاً.`);
  }
  if (typeof rec.completed !== 'boolean') {
    reasons.push(`حالة بند الإنجاز (${label}) يجب أن تكون true/false.`);
  }
  if ('completedAt' in rec && (typeof rec.completedAt !== 'string' || rec.completedAt.length > 64)) {
    reasons.push(`تاريخ إنجاز البند (${label}) غير صالح.`);
  }
  if ('completedByUid' in rec && rec.completedByUid !== '' && !isValidFirestoreId(rec.completedByUid)) {
    reasons.push(`معرّف مُنجز البند (${label}) غير صالح.`);
  }
  return missing.length === 0 && extra.length === 0;
}

export function diagnoseTaskDocumentSchema(
  rawDoc: Record<string, unknown>,
  taskId: string,
  options?: { ignoreTimestamps?: boolean }
): { isSchemaMismatch: boolean; extraKeys: string[]; missingKeys: string[]; reasons: string[] } {
  const keys = Object.keys(rawDoc);
  const missingKeys = TASK_REQUIRED_KEYS.filter((k) => !(k in rawDoc));
  const extraKeys = keys.filter((k) => !TASK_ALLOWED_KEY_SET.has(k));
  const reasons: string[] = [];

  if (missingKeys.length > 0) {
    reasons.push(`حقول إلزامية مفقودة في السجل: ${missingKeys.join('، ')}.`);
  }
  if (extraKeys.length > 0) {
    reasons.push(`حقول قديمة أو غير مسموح بها في السجل: ${extraKeys.join('، ')}.`);
  }

  if (!isValidFirestoreId(rawDoc.id)) {
    reasons.push('معرّف المهمة (id) داخل السجل غير صالح أو مفقود.');
  } else if (rawDoc.id !== taskId) {
    reasons.push(`قيمة id (${rawDoc.id}) لا تطابق معرّف المستند (${taskId}).`);
  }

  checkStringBounds(rawDoc, 'title', 3, 160, true, reasons);
  checkStringBounds(rawDoc, 'description', 0, 800, false, reasons);
  if ('committeeId' in rawDoc && !isValidFirestoreId(rawDoc.committeeId)) {
    reasons.push('معرّف اللجنة (committeeId) غير صالح.');
  }
  checkStringBounds(rawDoc, 'committeeName', 2, 100, true, reasons);
  if ('assigneeUid' in rawDoc && !isValidFirestoreId(rawDoc.assigneeUid)) {
    reasons.push('معرّف المكلّف (assigneeUid) غير صالح.');
  }
  checkStringBounds(rawDoc, 'assigneeName', 2, 100, true, reasons);
  checkStringBounds(rawDoc, 'dueDate', 3, 40, true, reasons);

  if ('status' in rawDoc && (typeof rawDoc.status !== 'string' || !TASK_ALLOWED_STATUSES.has(rawDoc.status))) {
    reasons.push(`حالة المهمة (status) غير معروفة: ${String(rawDoc.status)}.`);
  }
  if ('priority' in rawDoc && (typeof rawDoc.priority !== 'string' || !TASK_ALLOWED_PRIORITIES.has(rawDoc.priority))) {
    reasons.push(`أولوية المهمة (priority) غير معروفة: ${String(rawDoc.priority)}.`);
  }
  if (
    'grantedCapability' in rawDoc &&
    (typeof rawDoc.grantedCapability !== 'string' || !TASK_ALLOWED_CAPABILITIES.has(rawDoc.grantedCapability))
  ) {
    reasons.push(`الصلاحية المرتبطة (grantedCapability) غير صالحة: ${String(rawDoc.grantedCapability)}.`);
  }

  if ('coAssigneeUids' in rawDoc) {
    if (!Array.isArray(rawDoc.coAssigneeUids)) {
      reasons.push('الحقل (coAssigneeUids) يجب أن يكون قائمة.');
    } else if (rawDoc.coAssigneeUids.length > 15) {
      reasons.push(`عدد الفريق المساند (coAssigneeUids) تجاوز 15 (${rawDoc.coAssigneeUids.length}).`);
    } else if (rawDoc.coAssigneeUids.length > 0) {
      const first = rawDoc.coAssigneeUids[0];
      const last = rawDoc.coAssigneeUids[rawDoc.coAssigneeUids.length - 1];
      if (!isValidFirestoreId(first) || !isValidFirestoreId(last)) {
        reasons.push('قائمة الفريق المساند (coAssigneeUids) تحتوي معرّفاً غير صالح.');
      }
    }
  }

  if ('coAssigneeNames' in rawDoc) {
    if (!Array.isArray(rawDoc.coAssigneeNames)) {
      reasons.push('الحقل (coAssigneeNames) يجب أن يكون قائمة.');
    } else if (rawDoc.coAssigneeNames.length > 15) {
      reasons.push(`عدد أسماء الفريق المساند (coAssigneeNames) تجاوز 15 (${rawDoc.coAssigneeNames.length}).`);
    } else if (rawDoc.coAssigneeNames.length > 0) {
      const first = rawDoc.coAssigneeNames[0];
      const last = rawDoc.coAssigneeNames[rawDoc.coAssigneeNames.length - 1];
      if (
        typeof first !== 'string' ||
        first.length > 120 ||
        typeof last !== 'string' ||
        last.length > 120
      ) {
        reasons.push('قائمة أسماء الفريق المساند (coAssigneeNames) تحتوي قيمة غير صالحة.');
      }
    }
  }

  if ('milestones' in rawDoc) {
    if (!Array.isArray(rawDoc.milestones)) {
      reasons.push('قائمة بنود الإنجاز (milestones) يجب أن تكون مصفوفة.');
    } else if (rawDoc.milestones.length > 20) {
      reasons.push(`عدد بنود الإنجاز تجاوز 20 (${rawDoc.milestones.length}).`);
    } else if (rawDoc.milestones.length > 0) {
      checkMilestone(rawDoc.milestones[0], 'الأول', reasons);
      if (rawDoc.milestones.length > 1) {
        checkMilestone(rawDoc.milestones[rawDoc.milestones.length - 1], 'الأخير', reasons);
      }
    }
  }

  checkOptionalId(rawDoc, 'taskForceId', reasons);
  checkStringBounds(rawDoc, 'taskForceName', 0, 140, false, reasons);
  checkOptionalId(rawDoc, 'linkedEventId', reasons);
  checkStringBounds(rawDoc, 'linkedEventTitle', 0, 160, false, reasons);
  checkOptionalId(rawDoc, 'linkedInitiativeId', reasons);
  checkStringBounds(rawDoc, 'linkedInitiativeTitle', 0, 160, false, reasons);
  checkStringBounds(rawDoc, 'reopenReason', 0, 400, false, reasons);
  checkStringBounds(rawDoc, 'reopenedAt', 0, 64, false, reasons);
  checkOptionalId(rawDoc, 'reopenedByUid', reasons);
  checkStringBounds(rawDoc, 'deliverableUrl', 0, 400, false, reasons);
  checkStringBounds(rawDoc, 'deliverableNote', 0, 500, false, reasons);
  checkStringBounds(rawDoc, 'acceptedAt', 0, 64, false, reasons);
  checkStringBounds(rawDoc, 'submittedForReviewAt', 0, 64, false, reasons);
  checkOptionalId(rawDoc, 'deliverableSubmittedByUid', reasons);
  checkOptionalId(rawDoc, 'approvedByUid', reasons);
  checkStringBounds(rawDoc, 'approvedAt', 0, 64, false, reasons);
  checkStringBounds(rawDoc, 'completedAt', 0, 64, false, reasons);
  checkStringBounds(rawDoc, 'termLabel', 0, 40, false, reasons);

  if ('createdByUid' in rawDoc && !isValidFirestoreId(rawDoc.createdByUid)) {
    reasons.push('معرّف منشئ المهمة (createdByUid) غير صالح.');
  }

  if (!options?.ignoreTimestamps) {
    if ('createdAt' in rawDoc && !isFirestoreTimestampLike(rawDoc.createdAt)) {
      reasons.push(`الحقل (createdAt) ليس بصيغة Timestamp (النوع الحالي: ${typeof rawDoc.createdAt}).`);
    }
    if ('updatedAt' in rawDoc && !isFirestoreTimestampLike(rawDoc.updatedAt)) {
      reasons.push(`الحقل (updatedAt) ليس بصيغة Timestamp (النوع الحالي: ${typeof rawDoc.updatedAt}).`);
    }
  }

  return {
    isSchemaMismatch: reasons.length > 0,
    extraKeys,
    missingKeys,
    reasons,
  };
}

export function diagnoseTaskUpdateFailure(params: {
  taskId: string;
  rawTaskDoc: Record<string, unknown> | null;
  roleDoc: Record<string, unknown> | null;
  actorUid: string;
  actorEmail?: string | null;
  actorEmailVerified?: boolean;
}): TaskPermissionDiagnosis {
  const { taskId, rawTaskDoc, roleDoc, actorUid, actorEmail, actorEmailVerified } = params;
  const reasons: string[] = [];
  let isSchemaMismatch = false;
  let hasHandoffLock = false;
  let extraKeys: string[] = [];
  let missingKeys: string[] = [];

  if (actorEmailVerified === false) {
    reasons.push('البريد الإلكتروني للحساب غير موثّق (emailVerified = false).');
  }

  const handoffToUid =
    roleDoc && typeof roleDoc.handoffToUid === 'string' ? roleDoc.handoffToUid.trim() : '';
  const isBootstrappedEmail =
    typeof actorEmail === 'string' && actorEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

  if (handoffToUid) {
    hasHandoffLock = true;
    reasons.push(
      `تم تفعيل تسليم صلاحية الرئاسة (handoffToUid: ${handoffToUid}) في سجل دورك، ما يعطّل صلاحية الرئيس المؤقتة${isBootstrappedEmail ? ' لحسابك الأساسي' : ''}.`
    );
  }

  if (!rawTaskDoc) {
    reasons.push(`المستند tasks/${taskId} غير موجود في قاعدة البيانات أو تعذر قراءته.`);
    return {
      isSchemaMismatch: false,
      hasHandoffLock,
      extraKeys: [],
      missingKeys: [],
      reasons,
      summary: reasons.join(' '),
    };
  }

  const schema = diagnoseTaskDocumentSchema(rawTaskDoc, taskId);
  isSchemaMismatch = schema.isSchemaMismatch;
  extraKeys = schema.extraKeys;
  missingKeys = schema.missingKeys;
  reasons.push(...schema.reasons);

  const assigneeUid = typeof rawTaskDoc.assigneeUid === 'string' ? rawTaskDoc.assigneeUid : '';
  const coUids = Array.isArray(rawTaskDoc.coAssigneeUids)
    ? rawTaskDoc.coAssigneeUids.filter((x): x is string => typeof x === 'string')
    : [];
  const isParticipant = assigneeUid === actorUid || coUids.includes(actorUid);

  if (!isParticipant) {
    reasons.push(
      `حسابك (${actorUid}) غير مسجّل كمكلّف رئيسي أو مساند داخل قاعدة البيانات (المكلّف المسجّل: ${assigneeUid || 'غير محدد'}).`
    );
  }

  const roleValue = roleDoc && typeof roleDoc.role === 'string' ? roleDoc.role : '';
  const roleCommitteeId =
    roleDoc && typeof roleDoc.committeeId === 'string' ? roleDoc.committeeId : '';
  const taskCommitteeId =
    typeof rawTaskDoc.committeeId === 'string' ? rawTaskDoc.committeeId : '';

  if (
    !hasHandoffLock &&
    roleValue &&
    roleValue !== 'super_admin' &&
    roleValue !== 'executive' &&
    !isBootstrappedEmail
  ) {
    if (roleValue === 'committee_head' || roleValue === 'committee_deputy') {
      if (roleCommitteeId && taskCommitteeId && roleCommitteeId !== taskCommitteeId) {
        reasons.push(
          `دورك القيادي محصور بلجنة (${roleCommitteeId}) بينما المهمة تتبع لجنة (${taskCommitteeId}).`
        );
      }
    } else if (!isParticipant) {
      reasons.push(`الدور المسجّل لحسابك في قاعدة البيانات هو (${roleValue}).`);
    }
  }

  if (rawTaskDoc.status === 'completed' || rawTaskDoc.status === 'cancelled') {
    reasons.push(
      `حالة المهمة في قاعدة البيانات (${rawTaskDoc.status}) تتطلب سبباً مكتوباً لإعادة الفتح (4 أحرف على الأقل).`
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      'بيانات المهمة ودورك تبدو مطابقة محلياً؛ قد تكون قواعد Firestore المنشورة على الخادم بحاجة لإعادة نشر أو هناك تباين في جلسة الدخول.'
    );
  }

  return {
    isSchemaMismatch,
    hasHandoffLock,
    extraKeys,
    missingKeys,
    reasons,
    summary: reasons.slice(0, 3).join(' · '),
  };
}

function clampString(value: unknown, fallback: string, maxLen: number): string {
  const str = typeof value === 'string' ? value.trim() : '';
  if (!str) return fallback.slice(0, maxLen);
  return str.slice(0, maxLen);
}

function sanitizeOptionalString(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeOptionalIdField(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || !isValidFirestoreId(trimmed)) return undefined;
  return trimmed;
}

export function buildCleanTaskReplacementPayload(
  rawDoc: Record<string, unknown>,
  taskId: string,
  actorUid: string
): Record<string, unknown> {
  if (!isValidFirestoreId(taskId)) {
    throw new Error('معرّف المهمة غير صالح لإعادة البناء.');
  }
  if (!isValidFirestoreId(actorUid)) {
    throw new Error('معرّف الحساب المنفّذ غير صالح.');
  }

  const rawTitle = clampString(rawDoc.title, 'مهمة بدون عنوان', 160);
  const title = rawTitle.length >= 3 ? rawTitle : `${rawTitle} (مهمة)`;
  const committeeId = isValidFirestoreId(rawDoc.committeeId) ? rawDoc.committeeId : 'presidency';
  const rawCommName = clampString(rawDoc.committeeName, 'المكتب التنفيذي والرئاسة', 100);
  const committeeName = rawCommName.length >= 2 ? rawCommName : 'المكتب التنفيذي والرئاسة';
  const assigneeUid = isValidFirestoreId(rawDoc.assigneeUid) ? rawDoc.assigneeUid : actorUid;
  const rawAssigneeName = clampString(rawDoc.assigneeName, 'رئيس الاتحاد', 100);
  const assigneeName = rawAssigneeName.length >= 2 ? rawAssigneeName : 'رئيس الاتحاد';
  const rawDueDate = clampString(rawDoc.dueDate, new Date().toISOString().slice(0, 10), 40);
  const dueDate = rawDueDate.length >= 3 ? rawDueDate : new Date().toISOString().slice(0, 10);

  const status: TaskStatus =
    typeof rawDoc.status === 'string' && TASK_ALLOWED_STATUSES.has(rawDoc.status)
      ? (rawDoc.status as TaskStatus)
      : 'in_progress';
  const priority: TaskPriority =
    typeof rawDoc.priority === 'string' && TASK_ALLOWED_PRIORITIES.has(rawDoc.priority)
      ? (rawDoc.priority as TaskPriority)
      : 'medium';

  const payload: Record<string, unknown> = {
    id: taskId,
    title,
    committeeId,
    committeeName,
    assigneeUid,
    assigneeName,
    dueDate,
    status,
    priority,
    createdByUid: actorUid,
  };

  const description = sanitizeOptionalString(rawDoc.description, 800);
  if (description !== undefined) payload.description = description;

  if (Array.isArray(rawDoc.coAssigneeUids)) {
    const cleanPairs: Array<{ uid: string; name: string }> = [];
    const seen = new Set<string>([assigneeUid]);
    rawDoc.coAssigneeUids.forEach((uid, idx) => {
      if (!isValidFirestoreId(uid) || seen.has(uid)) return;
      seen.add(uid);
      const rawName = Array.isArray(rawDoc.coAssigneeNames) ? rawDoc.coAssigneeNames[idx] : '';
      cleanPairs.push({
        uid,
        name: clampString(rawName, 'عضو مساند', 120),
      });
    });
    if (cleanPairs.length > 0) {
      payload.coAssigneeUids = cleanPairs.slice(0, 15).map((p) => p.uid);
      payload.coAssigneeNames = cleanPairs.slice(0, 15).map((p) => p.name);
    }
  }

  if (
    typeof rawDoc.grantedCapability === 'string' &&
    TASK_ALLOWED_CAPABILITIES.has(rawDoc.grantedCapability)
  ) {
    payload.grantedCapability = rawDoc.grantedCapability as TaskCapability;
  }

  if (Array.isArray(rawDoc.milestones)) {
    const cleanMilestones: TaskMilestone[] = [];
    const seenIds = new Set<string>();
    rawDoc.milestones.forEach((item, idx) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return;
      const rec = item as Record<string, unknown>;
      const mTitle = clampString(rec.title, '', 160);
      if (!mTitle) return;
      const rawId = typeof rec.id === 'string' && isValidFirestoreId(rec.id) ? rec.id : `ms_${idx + 1}`;
      const id = seenIds.has(rawId) ? `ms_${idx + 1}` : rawId;
      seenIds.add(id);
      const entry: TaskMilestone = {
        id,
        title: mTitle,
        completed: Boolean(rec.completed),
      };
      const completedAt = sanitizeOptionalString(rec.completedAt, 64);
      if (completedAt) entry.completedAt = completedAt;
      const completedByUid = sanitizeOptionalIdField(rec.completedByUid);
      if (completedByUid) entry.completedByUid = completedByUid;
      cleanMilestones.push(entry);
    });
    if (cleanMilestones.length > 0) {
      payload.milestones = cleanMilestones.slice(0, 20);
    }
  }

  const optionalIds = [
    'taskForceId',
    'linkedEventId',
    'linkedInitiativeId',
    'reopenedByUid',
    'deliverableSubmittedByUid',
    'approvedByUid',
  ] as const;
  for (const key of optionalIds) {
    const cleaned = sanitizeOptionalIdField(rawDoc[key]);
    if (cleaned) payload[key] = cleaned;
  }

  const optionalStrings: ReadonlyArray<[string, number]> = [
    ['taskForceName', 140],
    ['linkedEventTitle', 160],
    ['linkedInitiativeTitle', 160],
    ['reopenReason', 400],
    ['reopenedAt', 64],
    ['deliverableUrl', 400],
    ['deliverableNote', 500],
    ['acceptedAt', 64],
    ['submittedForReviewAt', 64],
    ['approvedAt', 64],
    ['completedAt', 64],
    ['termLabel', 40],
  ];
  for (const [key, maxLen] of optionalStrings) {
    const cleaned = sanitizeOptionalString(rawDoc[key], maxLen);
    if (cleaned) payload[key] = cleaned;
  }

  const selfCheck = diagnoseTaskDocumentSchema(
    {
      ...payload,
      createdAt: { seconds: 1, nanoseconds: 0 },
      updatedAt: { seconds: 1, nanoseconds: 0 },
    },
    taskId
  );
  if (selfCheck.isSchemaMismatch) {
    throw new Error(`تعذر تنظيف سجل المهمة تلقائياً: ${selfCheck.reasons.join(' ')}`);
  }

  return payload;
}
