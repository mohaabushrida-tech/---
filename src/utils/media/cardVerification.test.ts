import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCardSerialQrPayload,
  buildCardVerificationQrUrl,
  buildPortalSectionUrl,
  extractCardCodeFromQrPayload,
  formatBatchResultsCsv,
  getSectionDocumentTitle,
  isCertificateVerificationCode,
  isValidCardCodeFormat,
  OFFICIAL_PORTAL_URL,
  parseBulkCardCodes,
  parsePortalDeepLink,
  summarizeBatchResults,
  type BulkCardVerificationItem,
} from './cardVerification';

test('buildCardSerialQrPayload returns only normalized card serial number with no website URL', () => {
  const serial = buildCardSerialQrPayload(' itsu-2026-0042 ');
  assert.equal(serial, 'ITSU-2026-0042');
  assert.equal(serial.includes('http'), false);
  assert.equal(buildCardSerialQrPayload('id-018'), 'ID-018');
  assert.equal(buildCardSerialQrPayload('   '), '');
});

test('buildCardVerificationQrUrl embeds card number inside official portal URL', () => {
  assert.equal(
    buildCardVerificationQrUrl(' ITSU-2026-0042 '),
    `${OFFICIAL_PORTAL_URL}?verify=ITSU-2026-0042`
  );
  assert.equal(
    buildCardVerificationQrUrl('ID-018'),
    `${OFFICIAL_PORTAL_URL}?verify=ID-018`
  );
  assert.equal(buildCardVerificationQrUrl('   '), '');
});

test('parsePortalDeepLink routes ?verify= and ?code= queries to card verifier with extracted code', () => {
  assert.deepEqual(parsePortalDeepLink('?verify=ITSU-2026-0001'), {
    section: 'guide',
    guideTab: 'verifier',
    verifyCardCode: 'ITSU-2026-0001',
  });
  assert.deepEqual(parsePortalDeepLink('?code=ITSU:ITSU-2026-0042:أحمد'), {
    section: 'guide',
    guideTab: 'verifier',
    verifyCardCode: 'ITSU-2026-0042',
  });
  assert.deepEqual(parsePortalDeepLink('?section=events'), {
    section: 'events',
  });
  assert.deepEqual(parsePortalDeepLink(''), {});
});

test('buildPortalSectionUrl syncs section queries cleanly for browser History API', () => {
  assert.equal(
    buildPortalSectionUrl('https://example.edu/portal/?verify=ITSU-2026-0001', 'events'),
    '/portal/?section=events'
  );
  assert.equal(
    buildPortalSectionUrl('https://example.edu/portal/?section=events', 'guide', 'bylaws'),
    '/portal/?section=guide&tab=bylaws'
  );
  assert.equal(
    buildPortalSectionUrl('https://example.edu/portal/?section=news', 'overview'),
    '/portal/'
  );
  assert.equal(
    getSectionDocumentTitle('overview'),
    'اتحاد طلبة كلية تقنية المعلومات | ITSU'
  );
  assert.equal(
    getSectionDocumentTitle('events', 'اتحاد الكلية', 'FIT'),
    'الفعاليات والأنشطة الطلابية — اتحاد الكلية (FIT)'
  );
});

test('extractCardCodeFromQrPayload parses raw codes, colon QR strings, and verification URLs', () => {
  assert.equal(extractCardCodeFromQrPayload('itsu-2026-0001'), 'ITSU-2026-0001');
  assert.equal(extractCardCodeFromQrPayload('ITSU:ITSU-2026-0042:أحمد محمد'), 'ITSU-2026-0042');
  assert.equal(extractCardCodeFromQrPayload('ITSU-STAFF:ID-018:طارق'), 'ID-018');
  assert.equal(
    extractCardCodeFromQrPayload('https://mohaabushrida-tech.github.io/---/?code=itsu-2026-0099'),
    'ITSU-2026-0099'
  );
  assert.equal(
    extractCardCodeFromQrPayload('https://mohaabushrida-tech.github.io/---/?verify=ITSU-2026-0042'),
    'ITSU-2026-0042'
  );
  assert.equal(
    extractCardCodeFromQrPayload('https://mohaabushrida-tech.github.io/---/?cert=itsu-cert-2026-abc12'),
    'ITSU-CERT-2026-ABC12'
  );
  assert.equal(isCertificateVerificationCode('ITSU-CERT-2026-ABC12'), true);
  assert.equal(isCertificateVerificationCode('ITSU-2026-0001'), false);
  assert.equal(
    extractCardCodeFromQrPayload('https://mohaabushrida-tech.github.io/---/'),
    ''
  );
});

test('parseBulkCardCodes splits newlines, Arabic commas, and semicolons while deduplicating', () => {
  const parsed = parseBulkCardCodes(
    'ITSU-2026-0001, itsu-2026-0002\nITSU:ITSU-2026-0003:علي، ITSU-2026-0001; ITSU-2026-0004'
  );
  assert.deepEqual(parsed, [
    'ITSU-2026-0001',
    'ITSU-2026-0002',
    'ITSU-2026-0003',
    'ITSU-2026-0004',
  ]);
  assert.equal(isValidCardCodeFormat('ITSU-2026-0001'), true);
  assert.equal(isValidCardCodeFormat('??'), false);
});

test('summarizeBatchResults and formatBatchResultsCsv produce exact batch totals and valid CSV rows', () => {
  const items: BulkCardVerificationItem[] = [
    {
      rawInput: 'ITSU-2026-0001',
      normalizedCode: 'ITSU-2026-0001',
      outcome: 'active',
      verification: {
        uid: 'user-1',
        cardNumber: 'ITSU-2026-0001',
        holderName: 'سالم علي',
        department: 'علوم الحاسوب',
        roleTitle: 'عضو لجنة',
        status: 'active',
        issuedYear: '2026',
        updatedAt: '2026-12-01T10:00:00Z',
      },
    },
    {
      rawInput: 'ITSU-2026-9999',
      normalizedCode: 'ITSU-2026-9999',
      outcome: 'not_found',
      verification: null,
    },
    {
      rawInput: 'BAD!',
      normalizedCode: 'BAD!',
      outcome: 'invalid_format',
      verification: null,
    },
  ];

  const summary = summarizeBatchResults(items);
  assert.deepEqual(summary, {
    total: 3,
    active: 1,
    suspended: 0,
    revoked: 0,
    notFound: 1,
    invalid: 1,
  });

  const csv = formatBatchResultsCsv(items);
  assert.ok(csv.includes('ITSU-2026-0001'));
  assert.ok(csv.includes('سارية ومعتمدة'));
  assert.ok(csv.includes('غير موجودة'));
});
