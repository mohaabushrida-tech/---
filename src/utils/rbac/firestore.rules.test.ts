import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildSanitizedUnionSettingsPayload,
  hasLegacyOrInvalidUnionSettingsFields,
} from '../portal/unionSettings';
import { sanitizeBrandIdentityConfig, sanitizeHomeCustomizationConfig } from '../portal/homeConfig';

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
    '/event_passes/{passId}',
    '/certificate_verifications/{certCode}',
    '/revoked_accounts/{userId}',
    '/committee_resources/{itemId}',
    '/pr_partners/{partnerId}',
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
  const appStart = rules.indexOf('match /initiative_applications/{applicationId}');
  const passStart = rules.indexOf('match /initiative_passes/{passId}');
  const usernameStart = rules.indexOf('match /username_lookup/{username}');
  assert.ok(appStart !== -1 && passStart !== -1 && usernameStart !== -1);
  const appBlock = rules.slice(appStart, passStart);
  const passBlock = rules.slice(passStart, usernameStart);
  assert.match(
    appBlock,
    /allow list: if isCommitteeDeputyOrAbove\(\)/
  );
  assert.match(appBlock, /existing\(\)\.applicantUid == request\.auth\.uid/);
  assert.doesNotMatch(appBlock, /allow list: if true/);
  assert.match(passBlock, /allow get: if isValidCompositeId\(passId\);/);
  assert.match(passBlock, /allow list: if isCommitteeDeputyOrAbove\(\);/);
  assert.doesNotMatch(passBlock, /allow list: if true/);

  // 8: orphaned RSVP blocked via exists(/events/$(eventId))
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/events\/\$\(eventId\)\)/);

  // 11: strict server timestamp request.time enforcement
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
});

test('Step 1 parity audit: users, events, tasks, initiatives, news_posts, safety_valve, and blueprint match client services', () => {
  const rules = readRulesSource();

  // Blueprint parity: every top-level collection in firebase-blueprint.json exists in rules
  const blueprint = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
  ) as { firestore: Record<string, unknown> };
  for (const bpPath of Object.keys(blueprint.firestore)) {
    const firstMatch = bpPath.startsWith('/union_governance/')
      ? 'match /union_governance/{docId}'
      : `match ${bpPath}`;
    if (bpPath.split('/').length <= 3) {
      assert.ok(rules.includes(firstMatch), `Blueprint path missing in rules: ${firstMatch}`);
    }
  }

  // 1) users/{userId}: membership_approvals supports replacement card delivery fields + pending owner edits
  const usersBlock = rules.slice(
    rules.indexOf('match /users/{userId}'),
    rules.indexOf('match /roles/{userId}')
  );
  assert.match(usersBlock, /existing\(\)\.membershipStatus == 'pending'/);
  assert.match(usersBlock, /'cardDelivered',\s*'cardDeliveredAt'/);

  // 2) committee_head cannot reassign committeeId across committees on update
  const eventsBlock = rules.slice(
    rules.indexOf('match /events/{eventId}'),
    rules.indexOf('match /notifications/{notificationId}')
  );
  assert.match(
    eventsBlock,
    /canManageCommitteeResource\(existing\(\)\.committeeId\)\s*&&\s*canManageCommitteeResource\(incoming\(\)\.committeeId\)/
  );
  // Event cancellation succeeds even if capacity was reduced below attendeesCount
  assert.match(
    eventsBlock,
    /incoming\(\)\.attendeesCount <= existing\(\)\.capacity \|\| incoming\(\)\.attendeesCount < existing\(\)\.attendeesCount/
  );

  const tasksBlock = rules.slice(
    rules.indexOf('match /tasks/{taskId}'),
    rules.indexOf('match /archive_docs/{docId}')
  );
  assert.match(
    tasksBlock,
    /canManageCommitteeResource\(existing\(\)\.committeeId\)\s*&&\s*canManageCommitteeResource\(incoming\(\)\.committeeId\)/
  );

  const initiativesBlock = rules.slice(
    rules.indexOf('match /initiatives/{initiativeId}'),
    rules.indexOf('match /initiative_applications/{applicationId}')
  );
  assert.match(
    initiativesBlock,
    /canManageCommitteeResource\(existing\(\)\.committeeId\)\s*&&\s*canManageCommitteeResource\(incoming\(\)\.committeeId\)/
  );

  const newsBlock = rules.slice(
    rules.indexOf('match /news_posts/{postId}'),
    rules.indexOf('match /revoked_accounts/{userId}')
  );
  assert.match(
    newsBlock,
    /canManageCommitteeResource\('committeeId' in existing\(\) \? existing\(\)\.committeeId : 'presidency'\)\s*&&\s*canManageCommitteeResource\('committeeId' in incoming\(\) \? incoming\(\)\.committeeId : 'presidency'\)/
  );

  // 3) safety_valve allows electors to initialize vote after 14 days when unconfigured
  const govBlock = rules.slice(
    rules.indexOf('match /union_governance/{docId}'),
    rules.indexOf('match /emergency_claims/{userId}')
  );
  assert.match(govBlock, /isPresidentInactive14Days\(incoming\(\)\.primaryPresidentUid\)/);

  // 4) Phase 1-6 upgrades: Storage HTTPS URLs, committee_deputy, task workflow, multi-session attendance, news gallery, scoped notifications
  assert.match(rules, /function isValidStorageImageUrl\(url\)/);
  assert.match(rules, /function isValidImageUrlOrDataUrl\(url\)/);
  assert.match(rules, /function isCommitteeDeputyOrAbove\(\)/);
  assert.match(rules, /function isAssignedActivityCoordinator\(data\)/);
  assert.match(rules, /'committee_deputy'/);
  assert.match(tasksBlock, /reopenReason/);
  assert.match(tasksBlock, /'milestones'/);
  assert.match(rules, /'cancelled'/);
  assert.match(eventsBlock, /'attendanceBySession'/);
  assert.match(initiativesBlock, /'sessions'/);
  assert.match(initiativesBlock, /'waitlistCount'/);
  const initiativeAppsBlock = rules.slice(
    rules.indexOf('match /initiative_applications/{applicationId}'),
    rules.indexOf('match /initiative_passes/{passId}')
  );
  assert.match(initiativeAppsBlock, /'attendanceBySession'/);
  assert.match(initiativeAppsBlock, /incoming\(\)\.status in \['pending', 'waitlisted'\]/);
  assert.match(initiativeAppsBlock, /'certificateCode'/);
  const initiativePassesBlock = rules.slice(
    rules.indexOf('match /initiative_passes/{passId}'),
    rules.indexOf('match /username_lookup/{username}')
  );
  assert.match(initiativePassesBlock, /incoming\(\)\.status in \['pending', 'waitlisted'\]/);
  assert.match(initiativePassesBlock, /'waitlistPosition'/);
  assert.match(initiativePassesBlock, /'certificateCode'/);
  assert.match(rules, /'imageGalleryUrls'/);
  assert.match(newsBlock, /isValidNewsPost\(incoming\(\)\)/);

  const notifBlock = rules.slice(
    rules.indexOf('match /notifications/{notificationId}'),
    rules.indexOf('match /tasks/{taskId}')
  );
  assert.match(notifBlock, /'committee_members'/);
  assert.match(notifBlock, /'event_attendees'/);
  assert.match(notifBlock, /'user_direct'/);
  assert.match(notifBlock, /canCreateTaskProgressNotification\(incoming\(\)\)/);
  assert.match(notifBlock, /canCreateScopedDirectNotification\(incoming\(\)\)/);
  assert.match(notifBlock, /canManageCommitteeResource\(incoming\(\)\.committeeId\)/);
  assert.match(rules, /'قرار عضوية'/);
  assert.match(rules, /'بطاقة عضوية'/);
  assert.match(rules, /'شكوى ودعم'/);
  assert.match(rules, /'الرتبة والصلاحيات'/);
  assert.match(rules, /'تكليف ولجان'/);
  assert.match(rules, /'actionSection'/);
  assert.match(rules, /'eventTone'/);

  // 5) 4-stage task review lock, co-assignees, and temporary media task capability
  assert.match(rules, /function hasActiveTaskCapability\(taskId,\s*capability\)/);
  assert.match(tasksBlock, /'submitted_review'/);
  assert.match(tasksBlock, /isTaskParticipant\(existing\(\)\)/);
  assert.match(tasksBlock, /incoming\(\)\.status in \['pending', 'in_progress', 'submitted_review'\]/);
  const mediaBlock = rules.slice(
    rules.indexOf('match /media_gallery/{photoId}'),
    rules.indexOf('match /support_tickets/{ticketId}')
  );
  assert.match(mediaBlock, /hasActiveTaskCapability\(incoming\(\)\.grantingTaskId,\s*'media_upload'\)/);

  // 6) event_passes, certificate_verifications, and extended budget_entries rules parity
  const budgetBlock = rules.slice(
    rules.indexOf('match /budget_entries/{entryId}'),
    rules.indexOf('match /news_posts/{postId}')
  );
  assert.match(budgetBlock, /isValidBudgetEntry\(incoming\(\)\)/);
  assert.match(rules, /'linkedEventId',\s*'linkedEventTitle',\s*'receiptUrl',\s*'approvedByName'/);

  const eventPassesBlock = rules.slice(
    rules.indexOf('match /event_passes/{passId}'),
    rules.indexOf('match /certificate_verifications/{certCode}')
  );
  assert.match(eventPassesBlock, /isValidEventGuestPass\(incoming\(\)\)/);
  assert.match(eventPassesBlock, /incoming\(\)\.status in \['active', 'waitlisted'\]/);
  assert.match(eventsBlock, /'waitlistCount'/);
  assert.match(eventsBlock, /'publicFeedbackHighlights'/);
  assert.match(eventPassesBlock, /affectedKeys\(\)\.hasOnly\(\['attended',\s*'attendanceBySession',\s*'status',\s*'promotedAt',\s*'updatedAt'\]\)/);

  const certsBlock = rules.slice(
    rules.indexOf('match /certificate_verifications/{certCode}'),
    rules.indexOf('match /revoked_accounts/{userId}')
  );
  assert.match(certsBlock, /isValidCertificateCode\(certCode\)/);
  assert.match(certsBlock, /hasActiveTaskCapability\(incoming\(\)\.grantingTaskId,\s*'certificates_issue'\)/);
  assert.match(certsBlock, /affectedKeys\(\)\.hasOnly\(\['status',\s*'updatedAt'\]\)/);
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
  assert.equal(sanitizedBrand.primaryColorHex, '#0F172A');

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

test('Phase 1 P0 hardening: users PII isolation, support_trackers append lock, nested validators, and storage.rules', () => {
  const rules = readRulesSource();

  // 1) manage_committees cannot read or list PII users collection
  const usersBlock = rules.slice(
    rules.indexOf('match /users/{userId}'),
    rules.indexOf('match /roles/{userId}')
  );
  const usersReadPart = usersBlock.slice(0, usersBlock.indexOf('allow create:'));
  assert.doesNotMatch(usersReadPart, /hasPermission\('manage_committees'\)/);

  // 2) support_trackers blocks pre-seeded messages on create and enforces reporter append-only lock on update
  const trackerBlock = rules.slice(
    rules.indexOf('match /support_trackers/{trackerKey}'),
    rules.indexOf('match /audit_logs/{logId}')
  );
  assert.match(rules, /function isValidSupportTrackerMessage\(msg\)/);
  assert.match(trackerBlock, /!\('messages' in incoming\(\)\)/);
  assert.match(trackerBlock, /senderType == 'reporter'/);
  assert.match(trackerBlock, /incoming\(\)\.messages\[0\] == existing\(\)\.messages\[0\]/);

  // 3) union_settings enforces strict map allowlists + top-level hasOnly
  assert.match(rules, /function isValidBrandIdentityMap\(m\)/);
  assert.match(rules, /function isValidHomeConfigMap\(m\)/);
  assert.match(rules, /function isValidPublicMetricsMap\(m\)/);

  // 4) Nested list validators exist for sessions, milestones, formFields
  assert.match(rules, /function isValidActivitySession\(s\)/);
  assert.match(rules, /function isValidTaskMilestone\(m\)/);
  assert.match(rules, /function isValidInitiativeFormField\(f\)/);

  // 5) audit_logs enforces structured logId + approved member
  const auditBlock = rules.slice(
    rules.indexOf('match /audit_logs/{logId}'),
    rules.indexOf('match /budget_entries/{entryId}')
  );
  assert.match(auditBlock, /logId\.matches\('\^log_\[0-9\]\+_\[a-z0-9\]\+\$'\)/);
  assert.match(auditBlock, /isApprovedMember\(\)/);

  // 6) storage.rules enforces default deny and strict owner MIME/size limits
  const storageRulesPath = path.resolve(process.cwd(), 'storage.rules');
  assert.ok(fs.existsSync(storageRulesPath), 'storage.rules must exist');
  const storageRules = fs.readFileSync(storageRulesPath, 'utf8');
  assert.match(storageRules, /match \/\{allPaths=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(storageRules, /request\.resource\.size <= 3 \* 1024 \* 1024/);
  assert.match(storageRules, /image\/\(jpeg\|png\|webp\)/);
});

test('split committee_resources and pr_partners rules enforce strict isolation and HTTPS-only URLs', () => {
  const rules = readRulesSource();

  assert.match(rules, /function canAccessPrPartners\(\)/);
  assert.match(rules, /getRoleData\(\)\.committeeId == 'pr'/);
  assert.match(rules, /function isValidHttpsResourceUrl\(url\)/);

  const resStart = rules.indexOf('match /committee_resources/{itemId}');
  assert.notEqual(resStart, -1);
  const prStart = rules.indexOf('match /pr_partners/{partnerId}', resStart);
  assert.notEqual(prStart, -1);
  const reqStart = rules.indexOf('match /committee_requests/{requestId}', prStart);
  assert.notEqual(reqStart, -1);
  const resBlock = rules.slice(resStart, prStart);
  const prBlock = rules.slice(prStart, reqStart);
  const prRecordsStart = rules.indexOf('match /pr_records/{recordId}', reqStart);
  assert.notEqual(prRecordsStart, -1);
  const prRecordsBlock = rules.slice(prRecordsStart);

  assert.match(resBlock, /allow get: if isValidId\(itemId\)/);
  assert.match(resBlock, /allow list: if \(existing\(\)\.kind == 'academic_resource' && existing\(\)\.status == 'published'\)/);
  assert.match(resBlock, /existing\(\)\.kind == 'academic_resource' && existing\(\)\.status == 'published'/);
  assert.match(resBlock, /canManageCommitteeResource\(incoming\(\)\.committeeId\)/);
  assert.match(resBlock, /incoming\(\)\.committeeId == 'academic'/);
  assert.match(resBlock, /incoming\(\)\.status == 'planning'/);
  assert.match(resBlock, /incoming\(\)\.isStudentSuggestion == true/);
  assert.match(resBlock, /isValidCommitteeResource\(incoming\(\)\)/);

  assert.match(prBlock, /allow get: if isValidId\(partnerId\) && canAccessPrPartners\(\);/);
  assert.match(prBlock, /allow list: if canAccessPrPartners\(\);/);
  assert.doesNotMatch(prBlock, /isApprovedMember\(\)/);
  assert.doesNotMatch(prBlock, /committeeInterest/);

  assert.match(prRecordsBlock, /allow get: if isValidId\(recordId\) && canAccessPrRecords\(\);/);
  assert.match(prRecordsBlock, /allow list: if canAccessPrRecords\(\);/);
  assert.doesNotMatch(prRecordsBlock, /isApprovedMember\(\)/);
  assert.doesNotMatch(prRecordsBlock, /committeeInterest/);
});

test('latest hardening: handoff revokes bootstrap admin, storage requires email verification, archive supports 6 docTypes, and studio_records isolates per committee', () => {
  const rules = readRulesSource();

  // 1) isBootstrappedAdmin checks handoffToUid is not set
  const bootstrapStart = rules.indexOf('function isBootstrappedAdmin()');
  assert.notEqual(bootstrapStart, -1);
  const bootstrapBlock = rules.slice(bootstrapStart, bootstrapStart + 600);
  assert.match(bootstrapBlock, /handoffToUid/);

  // 2) storage.rules strictly requires email_verified and removes password-provider bypass
  const storageRules = fs.readFileSync(path.resolve(process.cwd(), 'storage.rules'), 'utf8');
  assert.match(storageRules, /email_verified == true/);
  assert.doesNotMatch(storageRules, /sign_in_provider == 'password'/);

  // 3) archive_docs supports all 6 docTypes and gates sovereign docs behind official_docs permission
  for (const docType of [
    'مراسلة رسمية',
    'قرار إداري',
    'محضر اجتماع',
    'طلب ميزانية',
    'تقرير فعالية',
    'كشف حضور',
  ]) {
    assert.ok(rules.includes(`'${docType}'`), `Missing archive docType: ${docType}`);
  }
  const archiveStart = rules.indexOf('match /archive_docs/{docId}');
  assert.notEqual(archiveStart, -1);
  const archiveEnd = rules.indexOf('\n    match /', archiveStart + 10);
  const archiveBlock = rules.slice(archiveStart, archiveEnd === -1 ? undefined : archiveEnd);
  assert.match(archiveBlock, /hasPermission\('official_docs'\)/);
  assert.match(archiveBlock, /'تقرير فعالية',\s*'كشف حضور'/);

  // 4) studio_records isolates access per committee via canAccessCommitteeStudio
  assert.match(rules, /function canAccessCommitteeStudio\(/);
  const studioRecordsStart = rules.indexOf('match /studio_records/{recordId}');
  assert.notEqual(studioRecordsStart, -1);
  const studioRecordsEnd = rules.indexOf('\n    match /', studioRecordsStart + 10);
  const studioRecordsBlock = rules.slice(
    studioRecordsStart,
    studioRecordsEnd === -1 ? undefined : studioRecordsEnd
  );
  assert.match(studioRecordsBlock, /canAccessCommitteeStudio\(/);
  assert.match(rules, /function hasCommitteeToolGrant\(/);
});

test('security audit hardening: member_directory lock, task_forces approved list, presidency get parity, support_trackers binding, verified suggestions', () => {
  const rules = readRulesSource();

  // 1) member_directory owners cannot spoof role, membershipStatus, or committeeInterest on update
  const dirBlock = rules.slice(
    rules.indexOf('match /member_directory/{userId}'),
    rules.indexOf('match /support_trackers/{trackerKey}')
  );
  assert.match(dirBlock, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['fullName', 'department', 'updatedAt'\]\)/);
  assert.match(dirBlock, /incoming\(\)\.membershipStatus == 'active'/);
  assert.match(dirBlock, /incoming\(\)\.role == getUserRole\(\)/);

  // 2) task_forces list requires approved member just like get
  const tfBlock = rules.slice(
    rules.indexOf('match /task_forces/{forceId}'),
    rules.indexOf('match /media_gallery/{photoId}')
  );
  assert.match(tfBlock, /allow list: if isApprovedMember\(\);/);

  // 3) committee_requests get blocks presidency requests for plain approved members (matching list)
  const reqBlock = rules.slice(
    rules.indexOf('match /committee_requests/{requestId}'),
    rules.indexOf('match /studio_records/{recordId}')
  );
  const reqGetPart = reqBlock.slice(0, reqBlock.indexOf('allow list:'));
  assert.match(reqGetPart, /existing\(\)\.toCommitteeId != 'presidency'/);
  const reqListPart = reqBlock.slice(reqBlock.indexOf('allow list:'), reqBlock.indexOf('allow create:'));
  assert.match(reqListPart, /existing\(\)\.authorUid == request\.auth\.uid/);
  assert.match(reqListPart, /existing\(\)\.toCommitteeId != 'presidency'/);

  // 4) support_trackers create binds trackerKey to parent ticket trackerKey
  const trackerBlock = rules.slice(
    rules.indexOf('match /support_trackers/{trackerKey}'),
    rules.indexOf('match /audit_logs/{logId}')
  );
  assert.match(trackerBlock, /\.data\.trackerKey == trackerKey/);

  // 5) student resource suggestions require verified user
  const resBlock = rules.slice(
    rules.indexOf('match /committee_resources/{itemId}'),
    rules.indexOf('match /pr_partners/{partnerId}')
  );
  const resCreatePart = resBlock.slice(resBlock.indexOf('allow create:'), resBlock.indexOf('allow update:'));
  assert.match(resCreatePart, /isVerifiedUser\(\)/);
  assert.doesNotMatch(resCreatePart, /isSignedIn\(\)/);
});

