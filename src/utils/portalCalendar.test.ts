import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthCalendarGrid,
  buildUnifiedCalendarItems,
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
