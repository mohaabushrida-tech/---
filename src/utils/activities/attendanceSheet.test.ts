import assert from 'node:assert/strict';
import test from 'node:test';
import type { CardVerification, InitiativePass, UserProfile } from '../../types/itsu';
import {
  appendScannedAttendanceRow,
  DEFAULT_SAMPLE_ATTENDANCE_ROWS,
  formatActivityMultiSessionCsv,
  formatAttendanceSheetCsv,
  resolveAttendanceCandidateFromCardData,
} from './attendanceSheet';

const SAMPLE_USER: UserProfile = {
  uid: 'u_101',
  fullName: 'سالمة علي الزوي',
  email: 'salma@fit.sebhau.edu.ly',
  studentId: '20240219',
  department: 'علوم الحاسوب',
  semester: 'الفصل الخامس',
  committeeInterest: 'اللجنة التقنية والتطوير الرقمي',
  membershipStatus: 'active',
  cardNumber: 'ITSU-2026-0219',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const ACTIVE_VERIFICATION: CardVerification = {
  cardNumber: 'ITSU-2026-0219',
  uid: 'u_101',
  holderName: 'سالمة علي الزوي',
  department: 'علوم الحاسوب',
  roleTitle: 'عضو منتسب',
  status: 'active',
  issuedYear: '2026',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

test('resolveAttendanceCandidateFromCardData enriches card verification with studentId and committee from user profile', () => {
  const result = resolveAttendanceCandidateFromCardData({
    rawPayload: 'ITSU-2026-0219',
    cardVerification: ACTIVE_VERIFICATION,
    allUsers: [SAMPLE_USER],
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.candidate.name, 'سالمة علي الزوي');
    assert.equal(result.candidate.academicId, '20240219');
    assert.equal(result.candidate.unit, 'اللجنة التقنية والتطوير الرقمي · علوم الحاسوب');
    assert.equal(result.candidate.cardCode, 'ITSU-2026-0219');
    assert.equal(result.candidate.status, 'حاضر');
  }
});

test('resolveAttendanceCandidateFromCardData rejects suspended or revoked cards clearly', () => {
  const suspended: CardVerification = {
    ...ACTIVE_VERIFICATION,
    status: 'suspended',
  };
  const result = resolveAttendanceCandidateFromCardData({
    rawPayload: 'https://mohaabushrida-tech.github.io/---/?verify=ITSU-2026-0219',
    cardVerification: suspended,
    allUsers: [SAMPLE_USER],
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.reason, 'card_inactive');
    assert.match(result.message, /موقوفة/);
  }
});

test('resolveAttendanceCandidateFromCardData supports initiative participant QR passes', () => {
  const pass: InitiativePass = {
    id: 'ini_ai__20241088',
    initiativeId: 'ini_ai',
    initiativeTitle: 'معسكر الذكاء الاصطناعي',
    studentId: '20241088',
    applicantName: 'طارق مفتاح الغرياني',
    department: 'الذكاء الاصطناعي',
    status: 'active',
    participantCardNumber: 'ITSU-INI-2026-NI1088',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const result = resolveAttendanceCandidateFromCardData({
    rawPayload: 'ITSU-INI:ITSU-INI-2026-NI1088:ini_ai',
    initiativePass: pass,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.candidate.name, 'طارق مفتاح الغرياني');
    assert.equal(result.candidate.academicId, '20241088');
    assert.equal(result.candidate.unit, 'الذكاء الاصطناعي');
    assert.equal(result.candidate.status, 'حاضر (مبادرة)');
  }
});

test('appendScannedAttendanceRow replaces initial sample rows on first scan, appends new rows, and blocks duplicates', () => {
  const firstScan = appendScannedAttendanceRow({
    currentRows: DEFAULT_SAMPLE_ATTENDANCE_ROWS,
    isSampleList: true,
    candidate: {
      name: 'سالمة علي الزوي',
      academicId: '20240219',
      unit: 'اللجنة التقنية',
      status: 'حاضر',
      cardCode: 'ITSU-2026-0219',
    },
    rowId: 'scan-1',
  });

  assert.equal(firstScan.added, true);
  assert.equal(firstScan.replacedSampleRows, true);
  assert.equal(firstScan.rows.length, 1);
  assert.equal(firstScan.rowNumber, 1);
  assert.equal(firstScan.rows[0].name, 'سالمة علي الزوي');

  const secondScan = appendScannedAttendanceRow({
    currentRows: firstScan.rows,
    isSampleList: false,
    candidate: {
      name: 'أحمد بشير السنوسي',
      academicId: '20220981',
      unit: 'الأمن السيبراني',
      status: 'حاضر',
      cardCode: 'ITSU-2026-0981',
    },
    rowId: 'scan-2',
  });

  assert.equal(secondScan.added, true);
  assert.equal(secondScan.replacedSampleRows, false);
  assert.equal(secondScan.rows.length, 2);
  assert.equal(secondScan.rowNumber, 2);

  const duplicateScan = appendScannedAttendanceRow({
    currentRows: secondScan.rows,
    isSampleList: false,
    candidate: {
      name: 'سالمة علي الزوي',
      academicId: '20240219',
      unit: 'اللجنة التقنية',
      status: 'حاضر',
      cardCode: 'ITSU-2026-0219',
    },
    rowId: 'scan-dup',
  });

  assert.equal(duplicateScan.added, false);
  assert.equal(duplicateScan.duplicate, true);
  assert.equal(duplicateScan.rows.length, 2);
  assert.equal(duplicateScan.rowNumber, 1);
});

test('formatAttendanceSheetCsv outputs UTF-8 BOM, headers, and neutralizes CSV formula prefixes and quotes', () => {
  const csv = formatAttendanceSheetCsv(
    [
      {
        id: 'r1',
        name: 'سالمة "علي" الزوي',
        academicId: '20240219',
        unit: '=SUM(A1)',
        status: 'حاضر',
        cardCode: 'ITSU-2026-0219',
        scannedAt: '10:30',
      },
    ],
    {
      title: 'كشف ورشة الويب',
      refNumber: 'ITSU-ATT-2026/014',
      dateLabel: '2026-12-05',
      supervisor: 'أمين اللجنة',
    }
  );

  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /"سالمة ""علي"" الزوي"/);
  assert.match(csv, /"'=SUM\(A1\)"/);
  assert.match(csv, /"ITSU-2026-0219"/);
  assert.match(csv, /"10:30"/);
});

test('formatActivityMultiSessionCsv outputs session columns, attendance ratios, and escapes formulas', () => {
  const csv = formatActivityMultiSessionCsv({
    title: 'معسكر تطوير الويب',
    subtitle: 'مبادرة تدريبية',
    committeeName: 'اللجنة التقنية',
    dateLabel: '2026-12-10',
    sessions: [
      { id: 's1', title: 'الجلسة الأولى', dateLabel: 'الأحد', createdAt: '2026-12-10T09:00:00Z' },
      { id: 's2', title: 'الجلسة الثانية', dateLabel: 'الثلاثاء', createdAt: '2026-12-12T09:00:00Z' },
    ],
    participants: [
      {
        name: 'أحمد بشير',
        academicId: '20220981',
        cardCode: 'ITSU-INI-2026-01',
        attended: true,
        attendanceBySession: {
          s1: { attended: true },
        },
      },
    ],
  });

  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /"الجلسة الأولى \(الأحد\)"/);
  assert.match(csv, /"حاضر"/);
  assert.match(csv, /"غائب"/);
  assert.match(csv, /"1 \/ 2"/);
  assert.match(csv, /"50%"/);
});
