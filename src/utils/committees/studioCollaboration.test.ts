import assert from 'node:assert/strict';
import test from 'node:test';
import type { CommitteeRequest } from '../../types/itsu';
import {
  filterAndSortCommitteeRequests,
  getQuickRequestActions,
  getSimpleRequestStatusLabel,
  getStudioEmptyStateHint,
  summarizeCommitteeRequests,
  validateQuickCommitteeRequest,
} from './studioCollaboration';

function makeRequest(overrides: Partial<CommitteeRequest>): CommitteeRequest {
  return {
    id: overrides.id ?? 'r1',
    fromCommitteeId: overrides.fromCommitteeId ?? 'activities',
    fromCommitteeName: overrides.fromCommitteeName ?? 'لجنة الأنشطة',
    toCommitteeId: overrides.toCommitteeId ?? 'media',
    requestType: overrides.requestType ?? 'design_request',
    title: overrides.title ?? 'تصميم بوستر',
    details: overrides.details ?? 'تفاصيل البوستر',
    priority: overrides.priority ?? 'normal',
    status: overrides.status ?? 'new',
    authorUid: overrides.authorUid ?? 'u1',
    authorName: overrides.authorName ?? 'أحمد',
    createdAt: overrides.createdAt ?? '2026-12-01T10:00:00Z',
    updatedAt: overrides.updatedAt ?? '2026-12-01T10:00:00Z',
  };
}

test('validateQuickCommitteeRequest allows 1-line fast request without extra details', () => {
  const short = validateQuickCommitteeRequest({ title: 'لا' });
  assert.equal(short.valid, false);

  const quick = validateQuickCommitteeRequest({ title: 'بوستر ندوة البرمجة' });
  assert.equal(quick.valid, true);
  assert.equal(quick.cleanTitle, 'بوستر ندوة البرمجة');
  assert.equal(quick.cleanDetails, 'بوستر ندوة البرمجة');

  const badUrl = validateQuickCommitteeRequest({
    title: 'رابط اختبار',
    attachmentUrl: 'http://insecure.example.com',
  });
  assert.equal(badUrl.valid, false);

  const full = validateQuickCommitteeRequest({
    title: 'QR للحضور',
    details: 'نحتاج رمز حضور للقاء الخميس',
    attachmentUrl: 'https://example.com/file.pdf',
  });
  assert.equal(full.valid, true);
  assert.equal(full.cleanDetails, 'نحتاج رمز حضور للقاء الخميس');
  assert.equal(full.cleanAttachmentUrl, 'https://example.com/file.pdf');
});

test('summarizeCommitteeRequests counts new, active, and completed accurately', () => {
  const summary = summarizeCommitteeRequests([
    makeRequest({ id: '1', status: 'new' }),
    makeRequest({ id: '2', status: 'in_progress' }),
    makeRequest({ id: '3', status: 'in_review' }),
    makeRequest({ id: '4', status: 'completed' }),
    makeRequest({ id: '5', status: 'rejected' }),
  ]);
  assert.deepEqual(summary, {
    total: 5,
    newCount: 1,
    activeCount: 2,
    completedCount: 1,
  });
});

test('filterAndSortCommitteeRequests prioritizes open status and urgency', () => {
  const items = [
    makeRequest({ id: 'done', status: 'completed', priority: 'urgent', createdAt: '2026-12-20T00:00:00Z' }),
    makeRequest({ id: 'new-normal', status: 'new', priority: 'normal', createdAt: '2026-12-22T00:00:00Z' }),
    makeRequest({ id: 'new-urgent', status: 'new', priority: 'urgent', createdAt: '2026-12-10T00:00:00Z' }),
    makeRequest({ id: 'prog-high', status: 'in_progress', priority: 'high', createdAt: '2026-12-15T00:00:00Z' }),
  ];

  const openOnly = filterAndSortCommitteeRequests(items, { statusFilter: 'open' });
  assert.deepEqual(
    openOnly.map((i) => i.id),
    ['new-urgent', 'new-normal', 'prog-high']
  );

  const urgentOnly = filterAndSortCommitteeRequests(items, { priorityFilter: 'urgent' });
  assert.deepEqual(
    urgentOnly.map((i) => i.id),
    ['new-urgent', 'done']
  );
});

test('getQuickRequestActions exposes simple 3-step actions for small teams', () => {
  assert.deepEqual(
    getQuickRequestActions('new').map((a) => a.status),
    ['in_progress', 'completed', 'rejected']
  );
  assert.deepEqual(
    getQuickRequestActions('in_progress').map((a) => a.status),
    ['completed', 'rejected']
  );
  assert.deepEqual(
    getQuickRequestActions('completed').map((a) => a.status),
    ['in_progress']
  );
  assert.equal(getSimpleRequestStatusLabel('in_progress'), 'شغالين عليه');
  assert.ok(getStudioEmptyStateHint('technical').length > 10);
});
