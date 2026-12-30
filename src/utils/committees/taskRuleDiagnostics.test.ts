import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCleanTaskReplacementPayload,
  diagnoseTaskDocumentSchema,
  diagnoseTaskUpdateFailure,
} from './taskRuleDiagnostics';

const VALID_BASE_TASK = {
  id: 'eval_demo_task_01',
  title: 'تجهيز معايير التحكيم واستمارة الفرق لمسابقة الهاكاثون',
  description: 'إعداد نموذج تقييم المشاريع ومشاركته مع لجنة التحكيم قبل انطلاق المسابقة.',
  committeeId: 'technical',
  committeeName: 'اللجنة التقنية والتطوير الرقمي',
  assigneeUid: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
  assigneeName: 'محمد ابوشريدة',
  dueDate: '2026-12-31',
  status: 'in_progress',
  priority: 'high',
  milestones: [
    { id: 'ms_1', title: 'صياغة محاور التقييم', completed: true },
    { id: 'ms_2', title: 'اعتماد الدرجات من الرئاسة', completed: false },
  ],
  linkedEventId: 'eval_demo_evt_hackathon',
  linkedEventTitle: 'مسابقة الابتكار البرمجي السنوية (ITSU Hackathon)',
  termLabel: '2026 / 2027',
  createdByUid: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
  createdAt: { seconds: 1767100000, nanoseconds: 0 },
  updatedAt: { seconds: 1767100000, nanoseconds: 0 },
};

test('diagnoseTaskDocumentSchema passes on valid seeded task', () => {
  const result = diagnoseTaskDocumentSchema(VALID_BASE_TASK, 'eval_demo_task_01');
  assert.equal(result.isSchemaMismatch, false);
  assert.deepEqual(result.extraKeys, []);
  assert.deepEqual(result.missingKeys, []);
  assert.deepEqual(result.reasons, []);
});

test('diagnoseTaskDocumentSchema detects legacy extra fields and non-timestamp createdAt', () => {
  const result = diagnoseTaskDocumentSchema(
    {
      ...VALID_BASE_TASK,
      createdAt: '2026-12-30T15:00:00.000Z',
      legacyOwner: 'old_uid',
    },
    'eval_demo_task_01'
  );
  assert.equal(result.isSchemaMismatch, true);
  assert.deepEqual(result.extraKeys, ['legacyOwner']);
  assert.ok(result.reasons.some((r) => r.includes('legacyOwner')));
  assert.ok(result.reasons.some((r) => r.includes('createdAt')));
});

test('diagnoseTaskUpdateFailure flags handoffToUid lock and assignee mismatch', () => {
  const result = diagnoseTaskUpdateFailure({
    taskId: 'eval_demo_task_01',
    rawTaskDoc: { ...VALID_BASE_TASK, assigneeUid: 'otherUserUid123' },
    roleDoc: { role: 'super_admin', handoffToUid: 'successorUid999' },
    actorUid: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
    actorEmail: 'moha.abushrida@fit.sebhau.edu.ly',
    actorEmailVerified: true,
  });
  assert.equal(result.hasHandoffLock, true);
  assert.ok(result.reasons.some((r) => r.includes('handoffToUid')));
  assert.ok(result.reasons.some((r) => r.includes('otherUserUid123')));
});

test('buildCleanTaskReplacementPayload strips invalid fields and passes schema validation', () => {
  const cleaned = buildCleanTaskReplacementPayload(
    {
      ...VALID_BASE_TASK,
      createdAt: '2026-12-30T10:00:00Z',
      legacyExtraField: true,
      milestones: [
        { id: 'bad id with space', title: 'خطوة صالحة', completed: true, rogueKey: 'x' },
      ],
      linkedEventId: 'not valid id!',
      coAssigneeUids: ['validUid1', 'KnEo7fX1d0gcyp9fUS7QM5ht66x2'],
      coAssigneeNames: ['عضو أول', 'مكرر'],
    },
    'eval_demo_task_01',
    'KnEo7fX1d0gcyp9fUS7QM5ht66x2'
  );

  assert.equal('legacyExtraField' in cleaned, false);
  assert.equal('linkedEventId' in cleaned, false);
  assert.deepEqual(cleaned.coAssigneeUids, ['validUid1']);
  assert.deepEqual(cleaned.milestones, [{ id: 'ms_1', title: 'خطوة صالحة', completed: true }]);

  const check = diagnoseTaskDocumentSchema(
    {
      ...cleaned,
      createdAt: { seconds: 1, nanoseconds: 0 },
      updatedAt: { seconds: 1, nanoseconds: 0 },
    },
    'eval_demo_task_01'
  );
  assert.equal(check.isSchemaMismatch, false);
});
