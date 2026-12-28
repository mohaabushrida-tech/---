import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarIcsContent,
  buildMonthCalendarGrid,
  buildUnifiedCalendarItems,
  extractCalendarCommittees,
  formatArabicDayHeading,
  groupCalendarItemsByDate,
  parseFlexibleActivityDate,
} from './portalCalendar';

test('parseFlexibleActivityDate extracts ISO, slash, and Arabic-Indic dates safely', () => {
  assert.equal(parseFlexibleActivityDate('2026-12-20'), '2026-12-20');
  assert.equal(parseFlexibleActivityDate('2026/3/5'), '2026-03-05');
  assert.equal(parseFlexibleActivityDate('20/12/2026'), '2026-12-20');
  assert.equal(parseFlexibleActivityDate('٢٠٢٦-٠١-٠٩'), '2026-01-09');
  assert.equal(parseFlexibleActivityDate('الأحد القادم'), null);
});

test('buildMonthCalendarGrid returns full 7-column Saturday-first rows', () => {
  const grid = buildMonthCalendarGrid(2026, 11, new Date(2026, 11, 20)); // Dec 2026
  assert.equal(grid.length % 7, 0);
  const currentMonthCells = grid.filter((c) => c.inCurrentMonth);
  assert.equal(currentMonthCells.length, 31);
  assert.equal(grid.some((c) => c.isToday && c.dateKey === '2026-12-20'), true);
});

test('buildUnifiedCalendarItems merges activities, excludes cancelled tasks, and preserves undated entries', () => {
  const items = buildUnifiedCalendarItems({
    events: [
      {
        id: 'ev1',
        title: 'ورشة الأمن السيبراني',
        description: '',
        committeeId: 'technical',
        committeeName: 'التقنية',
        category: 'ورشة تقنية',
        dateLabel: '2026-12-22',
        location: 'مدرج الكلية',
        capacity: 50,
        attendeesCount: 10,
        status: 'upcoming',
        authorUid: 'u1',
        createdAt: '',
        updatedAt: '',
      },
    ],
    initiatives: [
      {
        id: 'in1',
        title: 'معسكر بايثون',
        category: 'معسكر تقني',
        description: '',
        committeeId: 'academic',
        committeeName: 'العلمية',
        dateLabel: 'قريباً',
        location: 'المعمل',
        capacity: 30,
        status: 'open',
        formFields: [],
        authorUid: 'u1',
        createdAt: '',
        updatedAt: '',
      },
    ],
    tasks: [
      {
        id: 't1',
        title: 'تجهيز القاعة',
        committeeId: 'activities',
        committeeName: 'الأنشطة',
        assigneeUid: 'u1',
        assigneeName: 'أحمد',
        dueDate: '2026-12-21',
        status: 'in_progress',
        priority: 'high',
        createdByUid: 'u1',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 't2',
        title: 'مهمة ملغاة',
        committeeId: 'activities',
        committeeName: 'الأنشطة',
        assigneeUid: 'u1',
        assigneeName: 'أحمد',
        dueDate: '2026-12-21',
        status: 'cancelled',
        priority: 'low',
        createdByUid: 'u1',
        createdAt: '',
        updatedAt: '',
      },
    ],
    includeTasks: true,
  });

  assert.equal(items.length, 3);
  assert.equal(items[0].id, 't1');
  assert.equal(items[1].id, 'ev1');
  assert.equal(items[2].id, 'in1');
  assert.equal(items[2].dateKey, null);
});

test('extractCalendarCommittees, groupCalendarItemsByDate, and formatArabicDayHeading format agenda cleanly', () => {
  const sample = [
    {
      id: 'ev2',
      kind: 'event' as const,
      title: 'ندوة الذكاء الاصطناعي',
      dateLabel: '2026-12-26 10:00',
      dateKey: '2026-12-26',
      committeeId: 'technical',
      committeeName: 'التقنية',
      statusLabel: 'قادمة',
      location: 'مدرج الكلية',
    },
    {
      id: 'ev1',
      kind: 'event' as const,
      title: 'ورشة الشبكات',
      dateLabel: '2026-12-20',
      dateKey: '2026-12-20',
      committeeId: 'academic',
      committeeName: 'العلمية',
      statusLabel: 'قادمة',
    },
    {
      id: 'ev3',
      kind: 'initiative' as const,
      title: 'دورة Git',
      dateLabel: '2026-12-26',
      dateKey: '2026-12-26',
      committeeId: 'technical',
      committeeName: 'التقنية',
      statusLabel: 'التسجيل مفتوح',
    },
  ];

  const committees = extractCalendarCommittees(sample);
  assert.equal(committees.length, 2);

  const groups = groupCalendarItemsByDate(sample);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].dateKey, '2026-12-20');
  assert.equal(groups[1].dateKey, '2026-12-26');
  assert.equal(groups[1].items.length, 2);

  const headingToday = formatArabicDayHeading('2026-12-26', '2026-12-26');
  assert.ok(headingToday.startsWith('اليوم · '));
  assert.ok(headingToday.includes('ديسمبر 2026'));
});

test('buildCalendarIcsContent exports single and multi-event RFC 5545 calendars cleanly', () => {
  const ics = buildCalendarIcsContent(
    [
      {
        id: 'ev1',
        kind: 'event',
        title: 'ندوة, تقنية',
        dateLabel: '2026-12-26 14:30',
        dateKey: '2026-12-26',
        committeeName: 'اللجنة التقنية',
        statusLabel: 'قادمة',
        location: 'مدرج 1; المبنى الرئيسي',
      },
      {
        id: 'in1',
        kind: 'initiative',
        title: 'معسكر بايثون',
        dateLabel: '2026-12-28',
        dateKey: '2026-12-28',
        committeeName: 'اللجنة العلمية',
        statusLabel: 'التسجيل مفتوح',
      },
      {
        id: 'undated',
        kind: 'initiative',
        title: 'بدون تاريخ',
        dateLabel: 'قريباً',
        dateKey: null,
        committeeName: 'العلمية',
        statusLabel: 'التسجيل مفتوح',
      },
    ],
    'تقويم ديسمبر 2026',
    new Date('2026-12-01T10:00:00.000Z')
  );

  assert.ok(ics);
  assert.ok(ics.includes('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('X-WR-CALNAME:تقويم ديسمبر 2026\r\n'));
  assert.ok(ics.includes('SUMMARY:ندوة\\, تقنية\r\n'));
  assert.ok(ics.includes('DTSTART:20261226T143000\r\n'));
  assert.ok(ics.includes('DTEND:20261226T163000\r\n'));
  assert.ok(ics.includes('LOCATION:مدرج 1\\; المبنى الرئيسي\r\n'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261228\r\n'));
  assert.ok(!ics.includes('بدون تاريخ'));
  assert.equal((ics.match(/BEGIN:VEVENT\r\n/g) ?? []).length, 2);

  assert.equal(buildCalendarIcsContent([]), null);
});
