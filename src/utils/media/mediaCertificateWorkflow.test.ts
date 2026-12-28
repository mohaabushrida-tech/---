import assert from 'node:assert/strict';
import test from 'node:test';
import type { InitiativeApplication } from '../../types/itsu';
import {
  buildBatchPrintWarningMessage,
  buildCertificatePrefillFromParticipant,
  canLinkCertificateToInitiative,
  CERT_DRAFT_STORAGE_KEY,
  clearCertificateDraft,
  clearSignageDraft,
  filterEligibleCertificateParticipants,
  loadCertificateDraft,
  loadSignageDraft,
  saveCertificateDraft,
  saveSignageDraft,
  SIGNAGE_DRAFT_STORAGE_KEY,
  type StorageLike,
} from './mediaCertificateWorkflow';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function makeApp(overrides: Partial<InitiativeApplication>): InitiativeApplication {
  return {
    id: overrides.id ?? 'app-1',
    initiativeId: overrides.initiativeId ?? 'init-1',
    initiativeTitle: overrides.initiativeTitle ?? 'ورشة البرمجة',
    applicantUid: overrides.applicantUid ?? 'uid-1',
    applicantName: overrides.applicantName ?? 'محمد علي',
    phone: overrides.phone ?? '0910000000',
    studentId: overrides.studentId ?? '202601',
    responses: {},
    status: overrides.status ?? 'active',
    participantCardNumber: overrides.participantCardNumber ?? 'CARD-001',
    attended: overrides.attended,
    certificateCode: overrides.certificateCode,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

test('certificate draft saves, loads, sanitizes, and clears safely', () => {
  const store = createMemoryStorage();
  assert.equal(loadCertificateDraft(store), null);

  const saved = saveCertificateDraft(
    {
      certRecipient: 'سارة أحمد',
      certRole: 'متطوعة متميزة',
      certEvent: 'يوم التقنية',
      certPresidentName: 'أحمد سالم',
      certCommitteeHead: 'رئيس اللجنة التقنية',
      certCommitteeName: 'اللجنة التقنية',
      certDate: 'ديسمبر 2026',
      certStyle: 'modern',
      certMode: 'single',
      batchRecipientsText: 'علي | منظم',
      certQrPayload: 'https://example.com',
    },
    store
  );
  assert.equal(saved, true);

  const loaded = loadCertificateDraft(store);
  assert.ok(loaded);
  assert.equal(loaded.certRecipient, 'سارة أحمد');
  assert.equal(loaded.certStyle, 'modern');
  assert.equal(loaded.certMode, 'single');
  assert.ok(loaded.updatedAt);

  clearCertificateDraft(store);
  assert.equal(loadCertificateDraft(store), null);

  // Corrupted JSON & invalid enums fall back safely
  store.setItem(CERT_DRAFT_STORAGE_KEY, '{broken');
  assert.equal(loadCertificateDraft(store), null);

  store.setItem(
    CERT_DRAFT_STORAGE_KEY,
    JSON.stringify({ certRecipient: 'خالد', certStyle: 'unknown', certMode: 'invalid' })
  );
  const sanitized = loadCertificateDraft(store);
  assert.ok(sanitized);
  assert.equal(sanitized.certStyle, 'classic');
  assert.equal(sanitized.certMode, 'single');
});

test('signage draft clamps opacity, drops unsafe URLs, and clears cleanly', () => {
  const store = createMemoryStorage();
  saveSignageDraft(
    {
      designStyle: 'tech_gradient',
      sponsorLogoUrl: 'javascript:alert(1)',
      backdropPhotoUrl: 'https://cdn.example.com/stage.jpg',
      backdropOpacity: 150,
    },
    store
  );

  const loaded = loadSignageDraft(store);
  assert.ok(loaded);
  assert.equal(loaded.designStyle, 'tech_gradient');
  assert.equal(loaded.sponsorLogoUrl, '');
  assert.equal(loaded.backdropPhotoUrl, 'https://cdn.example.com/stage.jpg');
  assert.equal(loaded.backdropOpacity, 95);

  store.setItem(
    SIGNAGE_DRAFT_STORAGE_KEY,
    JSON.stringify({ designStyle: 'bad', backdropOpacity: 5 })
  );
  const clampedLow = loadSignageDraft(store);
  assert.ok(clampedLow);
  assert.equal(clampedLow.designStyle, 'navy_formal');
  assert.equal(clampedLow.backdropOpacity, 15);

  clearSignageDraft(store);
  assert.equal(loadSignageDraft(store), null);
});

test('filterEligibleCertificateParticipants keeps active uncertified participants with attended first', () => {
  const apps: InitiativeApplication[] = [
    makeApp({ id: 'a1', applicantName: 'أحمد غير حاضر', attended: false }),
    makeApp({ id: 'a2', applicantName: 'باسم حاضر', attended: true }),
    makeApp({ id: 'a3', applicantName: 'طارق حاصل على شهادة', attended: true, certificateCode: 'ITSU-CERT-2026-001' }),
    makeApp({ id: 'a4', applicantName: 'مرفوض', status: 'rejected', attended: true }),
    makeApp({ id: 'a5', initiativeId: 'init-2', applicantName: 'مبادرة أخرى', attended: true }),
    makeApp({ id: 'a6', applicantName: 'آمنة حاضرة', attended: true }),
  ];

  const eligible = filterEligibleCertificateParticipants(apps, 'init-1');
  assert.deepEqual(
    eligible.map((a) => a.id),
    ['a6', 'a2', 'a1']
  );
  assert.deepEqual(filterEligibleCertificateParticipants(apps, ''), []);
});

test('buildCertificatePrefillFromParticipant maps committee name with fallback', () => {
  const result = buildCertificatePrefillFromParticipant(
    { title: 'مخيم البرمجة', committeeId: 'technical' },
    { applicantName: '  عمر سالم  ' },
    [
      { id: 'technical', name: 'اللجنة التقنية', isActive: true },
      { id: 'media', name: 'اللجنة الإعلامية', isActive: false },
    ]
  );
  assert.deepEqual(result, {
    recipientName: 'عمر سالم',
    eventTitle: 'مخيم البرمجة',
    committeeName: 'اللجنة التقنية',
  });

  const fallback = buildCertificatePrefillFromParticipant(
    { title: 'مبادرة عامة', committeeId: 'archived' },
    { applicantName: 'ندى علي' },
    []
  );
  assert.equal(fallback.committeeName, 'الأمانة التنفيذية للاتحاد');
});

test('canLinkCertificateToInitiative enforces deputy+ privilege and batch warning explains QR caveat', () => {
  assert.equal(canLinkCertificateToInitiative('super_admin'), true);
  assert.equal(canLinkCertificateToInitiative('executive'), true);
  assert.equal(canLinkCertificateToInitiative('committee_head'), true);
  assert.equal(canLinkCertificateToInitiative('committee_deputy'), true);
  assert.equal(canLinkCertificateToInitiative('council_member'), false);
  assert.equal(canLinkCertificateToInitiative('student'), false);

  const warning = buildBatchPrintWarningMessage(12, 'A4 أفقي بمقاس 297×210 مم', true);
  assert.match(warning, /12/);
  assert.match(warning, /توفير الحبر/);
  assert.match(warning, /لا تنشئ أرقام تحقق QR سحابية/);
});
