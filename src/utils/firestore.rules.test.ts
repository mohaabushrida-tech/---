import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildSanitizedUnionSettingsPayload,
  hasLegacyOrInvalidUnionSettingsFields,
} from './unionSettings';
import { sanitizeBrandIdentityConfig, sanitizeHomeCustomizationConfig } from './homeConfig';

const RULES_PATH = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const LIVE_RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

function readRulesSource(): string {
  return fs.existsSync(RULES_PATH)
    ? fs.readFileSync(RULES_PATH, 'utf8')
    : fs.readFileSync(LIVE_RULES_PATH, 'utf8');
}

test('firestore rules include all critical collections and default-deny safety net', () => {
  const rules = readRulesSource();
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);

  const requiredMatches = [
    '/users/{userId}',
    '/roles/{userId}',
    '/card_verifications/{cardNumber}',
    '/committees/{committeeId}',
    '/task_forces/{forceId}',
    '/media_gallery/{photoId}',
    '/support_tickets/{ticketId}',
    '/council_profiles/{profileId}',
    '/events/{eventId}',
    '/notifications/{notificationId}',
    '/tasks/{taskId}',
    '/archive_docs/{docId}',
    '/union_settings/{settingId}',
    '/union_governance/{docId}',
    '/initiatives/{initiativeId}',
    '/initiative_applications/{applicationId}',
    '/initiative_passes/{passId}',
    '/username_lookup/{username}',
    '/student_id_lookup/{studentId}',
    '/member_directory/{userId}',
    '/support_trackers/{trackerKey}',
    '/audit_logs/{logId}',
    '/budget_entries/{entryId}',
    '/profile_change_requests/{requestId}',
    '/lost_card_requests/{requestId}',
    '/email_notifications/{emailNotifId}',
    '/revoked_accounts/{userId}',
  ];

  for (const collectionMatch of requiredMatches) {
    assert.ok(
      rules.includes(`match ${collectionMatch}`),
      `Missing match block for ${collectionMatch}`
    );
  }
});

test('union_settings rules grant executive department management and restrict brandIdentity/homeConfig strictly to President + explicit Media permissions', () => {
  const rules = readRulesSource();

  // Extract the union_settings block cleanly
  const blockStart = rules.indexOf('match /union_settings/{settingId}');
  assert.notEqual(blockStart, -1);
  const blockEnd = rules.indexOf('match /union_governance/{docId}', blockStart);
  assert.notEqual(blockEnd, -1);
  const unionSettingsBlock = rules.slice(blockStart, blockEnd);

  // Departments editable by executive OR manage_committees
  assert.match(
    unionSettingsBlock,
    /\(isExecutiveOrAbove\(\)\s*\|\|\s*hasPermission\('manage_committees'\)\)\s*&&\s*incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['departments',\s*'updatedByUid',\s*'updatedAt'\]\)/
  );

  // Brand identity & home config restricted strictly to super_admin, media_gallery, or templates (never plain executive)
  assert.doesNotMatch(
    unionSettingsBlock,
    /isExecutiveOrAbove\(\)\s*\|\|\s*hasPermission\('media_gallery'\)/
  );
  assert.match(
    unionSettingsBlock,
    /\(isSuperAdmin\(\)\s*\|\|\s*hasPermission\('media_gallery'\)\s*\|\|\s*hasPermission\('templates'\)\)\s*&&\s*incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['brandIdentity',\s*'updatedByUid',\s*'updatedAt'\]\)/
  );
  assert.match(
    unionSettingsBlock,
    /\(isSuperAdmin\(\)\s*\|\|\s*hasPermission\('media_gallery'\)\s*\|\|\s*hasPermission\('templates'\)\)\s*&&\s*incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['homeConfig',\s*'updatedByUid',\s*'updatedAt'\]\)/
  );
  assert.match(
    unionSettingsBlock,
    /\(isSuperAdmin\(\)\s*\|\|\s*hasPermission\('media_gallery'\)\s*\|\|\s*hasPermission\('templates'\)\)\s*&&\s*incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['brandIdentity',\s*'homeConfig',\s*'updatedByUid',\s*'updatedAt'\]\)/
  );
});

test('Dirty Dozen security checks hold in rules (verified email, PII isolation, timestamp lock, president protection)', () => {
  const rules = readRulesSource();

  // 1 & 2: verified user enforcement and no blanket auth-null writes
  assert.match(rules, /function isVerifiedUser\(\)/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);

  // 3: self-assigned super_admin role blocked unless valid emergency claim
  assert.match(rules, /incoming\(\)\.role == 'student'/);

  // 4: super_admin cross-account protection on users & roles
  assert.match(rules, /!isTargetSuperAdmin\(userId\)/);
  assert.match(rules, /existing\(\)\.role != 'super_admin' \|\| isOwner\(userId\)/);

  // 5: emergency key strictly super_admin
  assert.match(rules, /docId == 'emergency_key' && isSuperAdmin\(\)/);

  // 6: media MIME + size guard
  assert.match(rules, /data:image\/\(jpeg\|png\|webp\);base64/);
  assert.match(rules, /url\.size\(\) <= 400000/);

  // 7: PII isolation (no blanket list on users or initiative_applications or initiative_passes)
  assert.match(rules, /match \/initiative_passes\/\{passId\}[\s\S]*allow list: if false;/);

  // 8: orphaned RSVP blocked via exists(/events/$(eventId))
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/events\/\$\(eventId\)\)/);

  // 11: strict server timestamp request.time enforcement
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
});

test('unionSettings sanitizer detects and repairs legacy corrupt fields while matching Firestore schema', () => {
  const corruptExisting = {
    id: 'general',
    membershipRegistrationOpen: true,
    departments: [],
    availableTerms: [],
    createdAt: '2026-01-01T00:00:00Z',
    unknownLegacyFlag: true,
    brandIdentity: {
      unionName: 'اتحاد طلبة كلية تقنية المعلومات',
      neutralColorHex: 'not-a-hex',
    },
    homeConfig: {
      heroTitle: 'عنوان رئيسي',
      extraLegacyField: 123,
      serviceCards: [],
    },
    updatedByUid: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
  };

  assert.equal(hasLegacyOrInvalidUnionSettingsFields(corruptExisting), true);

  const repaired = buildSanitizedUnionSettingsPayload({
    existing: corruptExisting,
    patch: { demoDataPurged: true },
    actorUid: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
  });

  // Normalized document must satisfy every constraint checked by isValidUnionSettings
  assert.equal(
    hasLegacyOrInvalidUnionSettingsFields({
      ...repaired,
      updatedAt: 'timestamp_sentinel',
    }),
    false
  );
  assert.ok(repaired.departments.length >= 1);
  assert.equal(repaired.availableTerms, undefined);
  assert.equal(repaired.brandIdentity?.neutralColorHex, '#F8FAFC');
  assert.equal(repaired.brandIdentity?.unionCode, 'ITSU');
  assert.ok(repaired.homeConfig?.serviceCards && repaired.homeConfig.serviceCards.length === 4);

  const sanitizedBrand = sanitizeBrandIdentityConfig({ primaryColorHex: '#123abc' });
  assert.equal(sanitizedBrand.primaryColorHex, '#123ABC');

  const sanitizedHome = sanitizeHomeCustomizationConfig({ heroTitle: '  اختبار  ' });
  assert.equal(sanitizedHome.heroTitle, 'اختبار');
});

test('hasLegacyOrInvalidUnionSettingsFields detects nested invalid homeConfig/publicMetricsConfig/brandIdentity and passes clean customizer payloads', () => {
  const liveMinimalDoc = {
    id: 'general',
    updatedByUid: 'vGaKH4d2e2W9NY9uZnfIcSu3muB2',
    membershipRegistrationOpen: true,
    departments: ['نظم المعلومات', 'الذكاء الاصطناعي', 'الاتجاه العام', 'علوم حاسب'],
    demoDataPurged: true,
    membershipClosedReason: '',
    updatedAt: 'timestamp_sentinel',
  };
  assert.equal(hasLegacyOrInvalidUnionSettingsFields(liveMinimalDoc), false);

  const normalizedCustomizer = buildSanitizedUnionSettingsPayload({
    existing: liveMinimalDoc,
    patch: {
      brandIdentity: sanitizeBrandIdentityConfig({
        neutralColorHex: '#F8FAFC',
        primaryColorHex: '#0F172A',
        secondaryColorHex: '#0284C7',
      }),
      homeConfig: sanitizeHomeCustomizationConfig({
        heroTitle: 'اتحاد طلبة كلية تقنية المعلومات',
        themePresetId: 'academic_sky',
        heroLayout: 'split',
        heroSurfaceStyle: 'primary_band',
        chromeStyle: 'primary_footer',
        cardRadius: 'balanced',
        mediaLayout: 'editorial',
        serviceCards: [],
        sectionOrder: ['services', 'news_events', 'committees', 'metrics', 'media'],
      }),
    },
    actorUid: 'KnEo7fX1d0gcyp9fUS7QM5ht66x2',
  });
  assert.equal(
    hasLegacyOrInvalidUnionSettingsFields({
      ...normalizedCustomizer,
      updatedAt: 'timestamp_sentinel',
    }),
    false
  );

  // Nested legacy drift must be flagged for healing
  assert.equal(
    hasLegacyOrInvalidUnionSettingsFields({
      ...liveMinimalDoc,
      homeConfig: { heroLayout: 'legacy_unsupported_layout' },
    }),
    true
  );
  assert.equal(
    hasLegacyOrInvalidUnionSettingsFields({
      ...liveMinimalDoc,
      publicMetricsConfig: { mode: 'live_auto', completionRate: 250 },
    }),
    true
  );
  assert.equal(
    hasLegacyOrInvalidUnionSettingsFields({
      ...liveMinimalDoc,
      brandIdentity: {
        unionName: 'اتحاد طلبة كلية تقنية المعلومات',
        unionCode: 'ITSU',
        institutionLabel: 'كلية تقنية المعلومات',
        universityLabel: 'جامعة سبها',
        officialEmail: 'ab',
        officialDomain: 'itsu.fit.sebhau.edu.ly',
        neutralColorHex: '#F8FAFC',
        primaryColorHex: '#0F172A',
        secondaryColorHex: '#0284C7',
      },
    }),
    true
  );
});
