import assert from 'node:assert/strict';
import test from 'node:test';
import type { SupportTicket } from '../../types/itsu';
import {
  buildSupportTimeline,
  evaluateSupportResponseSla,
  formatSupportReceiptText,
  sortOfficerTickets,
  summarizeOfficerSupportQueue,
} from './supportJourney';

function makeTicket(id: string, overrides: Partial<SupportTicket> = {}): SupportTicket {
  return {
    id,
    channelType: 'male_affairs',
    subject: '[أكاديمي] مشكلة في جدول الامتحان',
    details: 'تفاصيل تجريبية للاختبار.',
    status: 'open',
    submitterUid: 'public_visitor',
    createdAt: '2026-12-26T10:00:00.000Z',
    updatedAt: '2026-12-26T10:00:00.000Z',
    ...overrides,
  };
}

test('buildSupportTimeline tracks open, in_review, and resolved states clearly', () => {
  const open = buildSupportTimeline('open');
  assert.equal(open.length, 3);
  assert.equal(open[0].state, 'done');
  assert.equal(open[1].state, 'current');
  assert.equal(open[2].state, 'upcoming');

  const review = buildSupportTimeline('in_review', { hasMessages: true });
  assert.equal(review[1].state, 'current');
  assert.match(review[1].description, /المراسلات/);

  const resolved = buildSupportTimeline('resolved', { hasResolutionNote: true });
  assert.equal(resolved.every((s) => s.state === 'done'), true);
  assert.match(resolved[2].description, /رد الوحدة/);
});

test('evaluateSupportResponseSla calculates on_track, due_soon, overdue, and resolved turnaround', () => {
  const base = '2026-12-25T10:00:00.000Z';
  const baseMs = Date.parse(base);

  const onTrack = evaluateSupportResponseSla({
    status: 'open',
    urgency: 'مستعجل',
    createdAt: base,
    nowMs: baseMs + 5 * 3_600_000,
  });
  assert.equal(onTrack.level, 'on_track');
  assert.equal(onTrack.targetHours, 24);

  const dueSoon = evaluateSupportResponseSla({
    status: 'in_review',
    urgency: 'مستعجل',
    createdAt: base,
    nowMs: baseMs + 18 * 3_600_000,
  });
  assert.equal(dueSoon.level, 'due_soon');

  const overdue = evaluateSupportResponseSla({
    status: 'open',
    urgency: 'مستعجل',
    createdAt: base,
    nowMs: baseMs + 30 * 3_600_000,
  });
  assert.equal(overdue.level, 'overdue');
  assert.match(overdue.summaryLabel, /تجاوز/);

  const resolved = evaluateSupportResponseSla({
    status: 'resolved',
    urgency: 'عادي',
    createdAt: base,
    updatedAt: new Date(baseMs + 12 * 3_600_000).toISOString(),
  });
  assert.equal(resolved.level, 'resolved');
  assert.match(resolved.summaryLabel, /12 س/);
});

test('summarizeOfficerSupportQueue and sortOfficerTickets prioritize urgent oldest open tickets safely', () => {
  const nowMs = Date.parse('2026-12-27T12:00:00.000Z');
  const tickets: SupportTicket[] = [
    makeTicket('t_resolved', {
      status: 'resolved',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-21T10:00:00.000Z',
    }),
    makeTicket('t_normal_new', {
      status: 'open',
      subject: '[إداري] استفسار عادي حديث',
      createdAt: '2026-12-27T08:00:00.000Z',
    }),
    makeTicket('t_urgent_old', {
      status: 'open',
      subject: '[شكوى خاصة · مستعجل] حالة مستعجلة قديمة',
      createdAt: '2026-12-25T10:00:00.000Z',
    }),
    makeTicket('t_review', {
      status: 'in_review',
      subject: '[معامل ومرافق] تعطل جهاز',
      createdAt: '2026-12-26T08:00:00.000Z',
    }),
  ];

  const summary = summarizeOfficerSupportQueue(tickets, nowMs);
  assert.equal(summary.activeCount, 3);
  assert.equal(summary.openCount, 2);
  assert.equal(summary.inReviewCount, 1);
  assert.equal(summary.urgentActiveCount, 1);
  assert.equal(summary.overdueCount, 1);
  assert.equal(summary.resolvedCount, 1);

  const sorted = sortOfficerTickets(tickets, 'priority');
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['t_urgent_old', 't_normal_new', 't_review', 't_resolved']
  );
});

test('formatSupportReceiptText includes reference ID, secret code, channel, and reminder', () => {
  const txt = formatSupportReceiptText({
    id: 'tkt_999',
    receiptCode: 'K7M9P2X4',
    subject: 'استفسار عن معمل الشبكات',
    channelType: 'female_affairs',
    category: 'معامل ومرافق',
    urgency: 'مستعجل',
    createdAt: '2026-12-27',
  });
  assert.match(txt, /tkt_999/);
  assert.match(txt, /K7M9P2X4/);
  assert.match(txt, /شؤون الطالبات/);
  assert.match(txt, /مستعجل/);
});
