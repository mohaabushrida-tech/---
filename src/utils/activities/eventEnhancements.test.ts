import assert from 'node:assert/strict';
import test from 'node:test';
import type { AcademicEvent, EventGuestPass, EventRsvp } from '../../types/itsu';
import {
  buildEventIcsContent,
  buildFeedbackModerationCandidates,
  canJoinEventWaitlist,
  computeEventRatingSummary,
  computeUnifiedWaitlistQueue,
  isEventFull,
  sanitizePublicFeedbackComment,
} from './eventEnhancements';

const baseEvent: AcademicEvent = {
  id: 'evt_123',
  title: 'ورشة الأمن السيبراني, الجزء الأول',
  description: 'تطبيق عملي لحماية تطبيقات الويب\nمع فريق اللجنة التقنية.',
  committeeId: 'technical',
  committeeName: 'اللجنة التقنية',
  category: 'ورشة تقنية',
  dateLabel: '2026-05-15 10:30',
  location: 'قاعة 3; المبنى الرئيسي',
  capacity: 20,
  attendeesCount: 20,
  ratingSum: 14,
  ratingCount: 3,
  status: 'upcoming',
  authorUid: 'admin_1',
  createdAt: '2026-05-01T10:00:00Z',
  updatedAt: '2026-05-01T10:00:00Z',
};

test('isEventFull and canJoinEventWaitlist handle capacity and completed status', () => {
  assert.equal(isEventFull(baseEvent), true);
  assert.equal(canJoinEventWaitlist(baseEvent), true);
  assert.equal(canJoinEventWaitlist({ ...baseEvent, status: 'completed' }), false);
  assert.equal(isEventFull({ ...baseEvent, attendeesCount: 19 }), false);
  assert.equal(canJoinEventWaitlist({ ...baseEvent, attendeesCount: 19 }), false);
});

test('computeUnifiedWaitlistQueue merges RSVPs and guest passes chronologically with 1-based positions', () => {
  const rsvps: EventRsvp[] = [
    {
      uid: 'u1',
      studentName: 'أحمد Confirmed',
      rsvpStatus: 'confirmed',
      createdAt: '2026-05-01T08:00:00Z',
      updatedAt: '2026-05-01T08:00:00Z',
    },
    {
      uid: 'u2',
      studentName: 'سالم Second',
      rsvpStatus: 'waitlisted',
      createdAt: '2026-05-01T10:05:00Z',
      updatedAt: '2026-05-01T10:05:00Z',
    },
  ];
  const passes: EventGuestPass[] = [
    {
      id: 'evt_123__202401',
      eventId: 'evt_123',
      eventTitle: baseEvent.title,
      studentId: '202401',
      studentName: 'منى First',
      department: 'علوم الحاسوب',
      passCode: 'EVT-0401-AAAA',
      status: 'waitlisted',
      createdAt: '2026-05-01T09:59:00Z',
      updatedAt: '2026-05-01T09:59:00Z',
    },
    {
      id: 'evt_123__202402',
      eventId: 'evt_123',
      eventTitle: baseEvent.title,
      studentId: '202402',
      studentName: 'خالد Active',
      department: 'علوم الحاسوب',
      passCode: 'EVT-0402-BBBB',
      status: 'active',
      createdAt: '2026-05-01T09:00:00Z',
      updatedAt: '2026-05-01T09:00:00Z',
    },
  ];

  const queue = computeUnifiedWaitlistQueue({ rsvps, guestPasses: passes });
  assert.equal(queue.length, 2);
  assert.equal(queue[0].kind, 'guest_pass');
  assert.equal(queue[0].name, 'منى First');
  assert.equal(queue[0].position, 1);
  assert.equal(queue[1].kind, 'rsvp');
  assert.equal(queue[1].name, 'سالم Second');
  assert.equal(queue[1].position, 2);
});

test('buildEventIcsContent creates valid RFC 5545 output with escaped text and CRLF endings', () => {
  const ics = buildEventIcsContent(baseEvent, new Date('2026-05-02T12:00:00Z'));
  assert.ok(ics);
  assert.ok(ics.includes('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('BEGIN:VEVENT\r\n'));
  assert.ok(ics.includes('DTSTART:20260515T103000\r\n'));
  assert.ok(ics.includes('DTEND:20260515T123000\r\n'));
  assert.ok(ics.includes('SUMMARY:ورشة الأمن السيبراني\\, الجزء الأول\r\n'));
  assert.ok(ics.includes('LOCATION:قاعة 3\\; المبنى الرئيسي\r\n'));
  assert.ok(ics.includes('END:VEVENT\r\nEND:VCALENDAR\r\n'));

  const allDay = buildEventIcsContent(
    { ...baseEvent, dateLabel: '2026/05/15' },
    new Date('2026-05-02T12:00:00Z')
  );
  assert.ok(allDay?.includes('DTSTART;VALUE=DATE:20260515\r\n'));
  assert.ok(allDay?.includes('DTEND;VALUE=DATE:20260516\r\n'));

  assert.equal(buildEventIcsContent({ ...baseEvent, dateLabel: 'الأسبوع القادم' }), null);
});

test('sanitizePublicFeedbackComment redacts emails, phones, and URLs', () => {
  const raw = 'ورشة ممتازة! تواصلوا معي على test@fit.edu.ly أو 091-1234567 https://example.com';
  const cleaned = sanitizePublicFeedbackComment(raw);
  assert.ok(!cleaned.includes('test@fit.edu.ly'));
  assert.ok(!cleaned.includes('091-1234567'));
  assert.ok(!cleaned.includes('https://example.com'));
  assert.ok(cleaned.includes('ورشة ممتازة'));
});

test('computeEventRatingSummary and moderation candidates preserve anonymity and limit to 3 highlights', () => {
  const summary = computeEventRatingSummary({
    ratingSum: 14,
    ratingCount: 3,
    publicFeedbackHighlights: [
      { id: 'fb_1', rating: 5, comment: 'تنظيم رائع جداً', createdAt: '2026-05-16T10:00:00Z' },
      { id: 'fb_2', rating: 4, comment: 'محتوى عملي مفيد', createdAt: '2026-05-16T11:00:00Z' },
      { id: 'fb_3', rating: 5, comment: 'أتمنى تكرار الورشة', createdAt: '2026-05-16T12:00:00Z' },
      { id: 'fb_4', rating: 5, comment: 'تعليق إضافي رابع', createdAt: '2026-05-16T13:00:00Z' },
    ],
  });
  assert.equal(summary.average, 4.7);
  assert.equal(summary.count, 3);
  assert.equal(summary.highlights.length, 3);

  const candidates = buildFeedbackModerationCandidates({
    rsvps: [
      {
        uid: '1',
        studentName: 'محمد',
        rating: 5,
        feedback: 'تنظيم رائع جداً',
        createdAt: '2026-05-16T09:00:00Z',
        updatedAt: '2026-05-16T10:00:00Z',
      },
      {
        uid: '2',
        studentName: 'سارة',
        rating: 4,
        feedback: '',
        createdAt: '2026-05-16T09:00:00Z',
        updatedAt: '2026-05-16T10:00:00Z',
      },
    ],
    publishedHighlights: [
      { id: 'fb_1', rating: 5, comment: 'تنظيم رائع جداً', createdAt: '2026-05-16T10:00:00Z' },
    ],
  });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].isPublished, true);
});
