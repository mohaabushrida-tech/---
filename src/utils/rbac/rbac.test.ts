import test from 'node:test';
import assert from 'node:assert/strict';
import type { Initiative, InitiativeApplication, NotificationItem } from '../../types/itsu';
import {
  canAccessCommitteeTemplates,
  canAccessCommitteesAdmin,
  canAccessExecutiveTemplates,
  canAccessTasks,
  canApproveMembership,
  canAssignMemberCommittee,
  canAssignRoles,
  canChangeUserRole,
  canCreateTask,
  canDeleteUserAccount,
  canEditPresidentAccount,
  canManageInitiatives,
  canParticipateInSafetyValveVote,
  canPrintOfficialCards,
  canToggleMembershipRegistration,
  canUpdateTaskStatus,
  COMMITTEE_TEMPLATE_TABS,
  evaluatePresidentInactivity,
  evaluateSafetyValveVoteQuorum,
  EXECUTIVE_TEMPLATE_TABS,
  filterVisibleNotifications,
  getActiveParticipantInitiativeIds,
  getTopPermissionDelegate,
  getVisibleOfficialTemplateTabs,
  getVisibleSections,
  hasPermission,
  isApprovedMemberAccess,
  isBootstrappedAdminEmail,
  isParticipantPassActive,
  isPasswordProviderUser,
  needsEmailVerificationGate,
  normalizeStudentId,
  PRESIDENT_INACTIVITY_THRESHOLD_DAYS,
  PRESIDENT_INACTIVITY_THRESHOLD_MS,
  resolveDepartments,
  resolveSafetyValveElectors,
  validateCommitteeInput,
  validateDepartmentName,
  validateFourPartName,
  validateInitiativeApplicationInput,
  validateInitiativeInput,
  validateLostCardRequestInput,
  validateMediaPhotoInput,
  validateMembershipInput,
  validateMembershipRegistrationWithCredentials,
  validatePersonalPhotoDataUrl,
  validatePhoneNumber,
  validateProfileChangeRequestInput,
  getEffectiveScopedCommitteeId,
  validateTaskCommentInput,
  validateDeliverableInput,
} from './rbac';

test('bootstrapped admin email detection is case-insensitive', () => {
  assert.equal(isBootstrappedAdminEmail('moha.abushrida@fit.sebhau.edu.ly'), true);
  assert.equal(isBootstrappedAdminEmail('  MOHA.ABUSHRIDA@FIT.SEBHAU.EDU.LY '), true);
  assert.equal(isBootstrappedAdminEmail('student@fit.sebhau.edu.ly'), false);
});

test('visitor and unapproved applicant visibility opens public news, events, guide, support & initiatives while hiding internal union windows', () => {
  const visitorSections = getVisibleSections({
    isSignedIn: false,
    role: 'student',
  });
  assert.deepEqual(visitorSections, ['overview', 'news', 'events', 'initiatives', 'resources', 'calendar', 'guide', 'membership', 'support', 'faculty']);
  assert.equal(visitorSections.includes('news'), true);
  assert.equal(visitorSections.includes('events'), true);
  assert.equal(visitorSections.includes('guide'), true);
  assert.equal(visitorSections.includes('showcase'), false);
  assert.equal(visitorSections.includes('official_templates'), false);
  assert.equal(visitorSections.includes('tasks'), false);
  assert.equal(visitorSections.includes('dashboard'), false);

  const pendingStudentSections = getVisibleSections({
    isSignedIn: true,
    role: 'student',
    membershipStatus: 'pending',
  });
  assert.deepEqual(pendingStudentSections, ['overview', 'news', 'events', 'initiatives', 'resources', 'calendar', 'guide', 'membership', 'support', 'faculty']);

  const unsubmittedSignedInSections = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: null,
  });
  assert.deepEqual(unsubmittedSignedInSections, ['overview', 'news', 'events', 'initiatives', 'resources', 'calendar', 'guide', 'membership', 'support', 'faculty']);

  const superAdminSections = getVisibleSections({
    isSignedIn: true,
    role: 'super_admin',
    membershipStatus: null,
  });
  assert.equal(superAdminSections.includes('news'), true);
  assert.equal(superAdminSections.includes('events'), true);
  assert.equal(superAdminSections.includes('guide'), true);
  assert.equal(superAdminSections.includes('showcase'), true);
  assert.equal(superAdminSections.includes('committees_admin'), true);
  assert.equal(superAdminSections.includes('dashboard'), true);
  assert.equal(superAdminSections.includes('official_templates'), true);
  assert.equal(superAdminSections.includes('media_studio'), true);
});

test('official admin docs are strictly isolated to super_admin and official_docs delegates while media studio serves templates/media_gallery', () => {
  assert.equal(hasPermission('executive', [], 'official_docs'), false);
  assert.equal(hasPermission('executive', ['official_docs'], 'official_docs'), true);
  assert.equal(hasPermission('super_admin', [], 'official_docs'), true);
  assert.equal(hasPermission('super_admin', [], 'templates'), true);

  const memberWithoutPerms = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: 'active',
    grantedPermissions: [],
  });
  assert.equal(memberWithoutPerms.includes('events'), true);
  assert.equal(memberWithoutPerms.includes('support'), true);
  assert.equal(memberWithoutPerms.includes('showcase'), false);
  assert.equal(memberWithoutPerms.includes('official_templates'), false);
  assert.equal(memberWithoutPerms.includes('media_studio'), false);
  assert.equal(memberWithoutPerms.includes('media_admin'), false);

  const memberWithTemplatePerm = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: 'active',
    grantedPermissions: ['templates'],
  });
  assert.equal(memberWithTemplatePerm.includes('media_studio'), true);
  assert.equal(memberWithTemplatePerm.includes('official_templates'), false);

  const memberWithOfficialDocsPerm = getVisibleSections({
    isSignedIn: true,
    role: 'executive',
    membershipStatus: 'active',
    grantedPermissions: ['official_docs'],
  });
  assert.equal(memberWithOfficialDocsPerm.includes('official_templates'), true);
  assert.equal(memberWithOfficialDocsPerm.includes('media_studio'), false);
});

test('RBAC hierarchy enforces role boundaries including separate membership and card printing permissions', () => {
  assert.equal(canAccessTasks('student'), false);
  assert.equal(canAccessTasks('council_member'), true);
  assert.equal(canCreateTask('council_member'), false);
  assert.equal(canCreateTask('committee_head'), true);
  assert.equal(canManageInitiatives('council_member'), false);
  assert.equal(canManageInitiatives('committee_head'), true);

  // Separate President-granted permissions for membership approvals vs printing official cards
  assert.equal(canApproveMembership('executive', []), false);
  assert.equal(canApproveMembership('council_member', ['membership_approvals']), true);
  assert.equal(canApproveMembership('council_member', ['print_official_cards']), false);
  assert.equal(canApproveMembership('super_admin', []), true);

  assert.equal(canPrintOfficialCards('executive', ['membership_approvals']), false);
  assert.equal(canPrintOfficialCards('council_member', ['print_official_cards']), true);
  assert.equal(canPrintOfficialCards('super_admin', []), true);

  const printerSections = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: 'active',
    grantedPermissions: ['print_official_cards'],
  });
  assert.equal(printerSections.includes('dashboard'), true);

  assert.equal(canAssignRoles('executive'), false);
  assert.equal(canAssignRoles('super_admin'), true);
  assert.equal(canToggleMembershipRegistration('executive'), false);
  assert.equal(canToggleMembershipRegistration('super_admin'), true);
});

test('president role cannot be changed unless another account already holds super_admin', () => {
  const solePresidentRoles = [
    { uid: 'pres_1', role: 'super_admin' as const },
    { uid: 'user_2', role: 'executive' as const },
  ];

  const blockedDemotion = canChangeUserRole({
    actorRole: 'super_admin',
    actorUid: 'pres_1',
    targetUid: 'pres_1',
    currentTargetRole: 'super_admin',
    nextRole: 'executive',
    allRoles: solePresidentRoles,
  });
  assert.equal(blockedDemotion.allowed, false);
  assert.ok(blockedDemotion.reason);

  const promoteOtherFirst = canChangeUserRole({
    actorRole: 'super_admin',
    actorUid: 'pres_1',
    targetUid: 'user_2',
    currentTargetRole: 'executive',
    nextRole: 'super_admin',
    allRoles: solePresidentRoles,
  });
  assert.equal(promoteOtherFirst.allowed, true);

  const twoPresidentsRoles = [
    { uid: 'pres_1', role: 'super_admin' as const },
    { uid: 'user_2', role: 'super_admin' as const },
  ];
  const blockedOtherPresidentEdit = canChangeUserRole({
    actorRole: 'super_admin',
    actorUid: 'user_2',
    targetUid: 'pres_1',
    currentTargetRole: 'super_admin',
    nextRole: 'executive',
    allRoles: twoPresidentsRoles,
  });
  assert.equal(blockedOtherPresidentEdit.allowed, false);

  const allowedDemotionAfterHandoff = canChangeUserRole({
    actorRole: 'super_admin',
    actorUid: 'pres_1',
    targetUid: 'pres_1',
    currentTargetRole: 'super_admin',
    nextRole: 'executive',
    allRoles: twoPresidentsRoles,
  });
  assert.equal(allowedDemotionAfterHandoff.allowed, true);
  assert.equal(allowedDemotionAfterHandoff.handoffToUid, 'user_2');
});

test('task terminal locking prevents council_member from modifying completed tasks', () => {
  assert.equal(
    canUpdateTaskStatus({
      role: 'council_member',
      userUid: 'u1',
      assigneeUid: 'u1',
      currentStatus: 'in_progress',
    }),
    true
  );
  assert.equal(
    canUpdateTaskStatus({
      role: 'council_member',
      userUid: 'u1',
      assigneeUid: 'u1',
      currentStatus: 'completed',
    }),
    false
  );
  // Cross-committee leader who is NOT assigned cannot update another committee's task
  assert.equal(
    canUpdateTaskStatus({
      role: 'committee_head',
      userUid: 'head_media',
      assigneeUid: 'u1',
      currentStatus: 'in_progress',
      userCommitteeId: 'media',
      taskCommitteeId: 'technical',
    }),
    false
  );
  // Cross-committee leader who IS explicitly assigned can update as a participant
  assert.equal(
    canUpdateTaskStatus({
      role: 'committee_head',
      userUid: 'head_media',
      assigneeUid: 'head_media',
      currentStatus: 'submitted_review',
      userCommitteeId: 'media',
      taskCommitteeId: 'technical',
    }),
    true
  );
  // Same-committee leader can manage task even when not assigned
  assert.equal(
    canUpdateTaskStatus({
      role: 'committee_deputy',
      userUid: 'dep_tech',
      assigneeUid: 'u1',
      currentStatus: 'submitted_review',
      userCommitteeId: 'technical',
      taskCommitteeId: 'technical',
    }),
    true
  );
  // Explicit canManageTask: false prevents non-participant leader edit
  assert.equal(
    canUpdateTaskStatus({
      role: 'committee_head',
      userUid: 'head_media',
      assigneeUid: 'u1',
      currentStatus: 'in_progress',
      canManageTask: false,
    }),
    false
  );
});

test('initiative participant pass and scoped notifications expire automatically when initiative ends', () => {
  const openInitiative: Initiative = {
    id: 'ini_1',
    title: 'دورة الذكاء الاصطناعي',
    category: 'دورة تدريبية',
    description: 'دورة تطبيقية لطلبة الكلية في أساسيات تعلم الآلة.',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    dateLabel: '1 ديسمبر 2026',
    location: 'معمل 1',
    capacity: 30,
    status: 'open',
    formFields: [
      { id: 'level', label: 'المستوى', type: 'select', required: true, options: ['مبتدئ', 'متوسط'] },
    ],
    authorUid: 'admin',
    createdAt: '2026-11-26T00:00:00Z',
    updatedAt: '2026-11-26T00:00:00Z',
  };

  const endedInitiative: Initiative = {
    ...openInitiative,
    id: 'ini_2',
    title: 'ورشة انتهت',
    status: 'ended',
  };

  const activeApp: InitiativeApplication = {
    id: 'ini_1__20241001',
    initiativeId: 'ini_1',
    initiativeTitle: openInitiative.title,
    applicantUid: 'academic_guest',
    applicantName: 'أحمد محمد علي المبروك',
    phone: '0912345678',
    applicantEmail: 'a@fit.edu.ly',
    studentId: '20241001',
    department: 'علوم الحاسوب',
    responses: { level: 'مبتدئ' },
    status: 'active',
    participantCardNumber: 'ITSU-INI-2026-NI11001',
    createdAt: '2026-11-26T00:00:00Z',
    updatedAt: '2026-11-26T00:00:00Z',
  };

  const endedInitApp: InitiativeApplication = {
    ...activeApp,
    id: 'ini_2__u1',
    initiativeId: 'ini_2',
    initiativeTitle: endedInitiative.title,
  };

  assert.equal(isParticipantPassActive(activeApp, openInitiative), true);
  assert.equal(isParticipantPassActive(endedInitApp, endedInitiative), false);

  const activeIds = getActiveParticipantInitiativeIds(
    [activeApp, endedInitApp],
    [openInitiative, endedInitiative]
  );
  assert.deepEqual(activeIds, ['ini_1']);

  const allNotifications: NotificationItem[] = [
    {
      id: 'n_union',
      title: 'تعميم لطلبة الاتحاد',
      body: 'نص التعميم العام للاتحاد',
      category: 'تعميم إداري',
      targetAudience: 'all_students',
      authorUid: 'admin',
      authorName: 'الإدارة',
      isUrgent: false,
      createdAt: '2026-11-26T00:00:00Z',
    },
    {
      id: 'n_members',
      title: 'تنبيه لأعضاء الاتحاد',
      body: 'إشعار خاص بالأعضاء المعتمدين في الاتحاد فقط',
      category: 'تعميم إداري',
      targetAudience: 'members_only',
      authorUid: 'admin',
      authorName: 'الإدارة',
      isUrgent: false,
      createdAt: '2026-11-26T00:00:00Z',
    },
    {
      id: 'n_council',
      title: 'اجتماع المجلس',
      body: 'تعميم خاص بأعضاء المجلس',
      category: 'تحديث مهمة',
      targetAudience: 'council_only',
      authorUid: 'admin',
      authorName: 'الإدارة',
      isUrgent: false,
      createdAt: '2026-11-26T00:00:00Z',
    },
    {
      id: 'n_ini1',
      title: 'إشعار دورة الذكاء الاصطناعي',
      body: 'موعد المعمل للدورة الأولى',
      category: 'تنبيه أكاديمي',
      targetAudience: 'initiative_participants',
      initiativeId: 'ini_1',
      initiativeTitle: openInitiative.title,
      authorUid: 'admin',
      authorName: 'اللجنة التقنية',
      isUrgent: true,
      createdAt: '2026-11-26T00:00:00Z',
    },
    {
      id: 'n_ini2',
      title: 'إشعار ورشة منتهية',
      body: 'تعميم قديم لورشة منتهية',
      category: 'تنبيه أكاديمي',
      targetAudience: 'initiative_participants',
      initiativeId: 'ini_2',
      initiativeTitle: endedInitiative.title,
      authorUid: 'admin',
      authorName: 'اللجنة التقنية',
      isUrgent: false,
      createdAt: '2026-11-26T00:00:00Z',
    },
  ];

  // Non-union participant sees campus-wide all_students alerts + notifications for their active non-ended initiative (ini_1), while members_only, council_only, and ended initiatives remain hidden
  const participantScoped = filterVisibleNotifications({
    notifications: allNotifications,
    isApprovedMember: false,
    isCouncilMember: false,
    activeParticipantInitiativeIds: activeIds,
  });
  assert.deepEqual(
    participantScoped.map((n) => n.id),
    ['n_union', 'n_ini1']
  );

  // Approved regular member sees all_students + members_only, while council_only remains hidden
  const approvedMemberScoped = filterVisibleNotifications({
    notifications: allNotifications,
    isApprovedMember: true,
    isCouncilMember: false,
    activeParticipantInitiativeIds: [],
  });
  assert.deepEqual(
    approvedMemberScoped.map((n) => n.id),
    ['n_union', 'n_members']
  );
});

test('flexible initiative form creation and per-initiative application validators work accurately', () => {
  const initErr = validateInitiativeInput({
    title: 'ورشة Flutter المتقدمة',
    description: 'ورشة عمل لتطوير تطبيقات الهواتف الذكية باستخدام Flutter.',
    dateLabel: '8 ديسمبر 2026',
    location: 'معمل 2',
    capacity: 40,
    formFields: [
      { id: 'f_track', label: 'المسار المفضل', type: 'select', required: true, options: ['UI', 'State'] },
      { id: 'f_hours', label: 'ساعات الخبرة', type: 'number', required: false },
    ],
  });
  assert.equal(initErr, null);

  const initiative: Initiative = {
    id: 'ini_flutter',
    title: 'ورشة Flutter المتقدمة',
    category: 'ورشة عمل',
    description: 'ورشة عمل لتطوير تطبيقات الهواتف الذكية.',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    dateLabel: '8 ديسمبر 2026',
    location: 'معمل 2',
    capacity: 40,
    status: 'open',
    formFields: [
      { id: 'f_track', label: 'المسار المفضل', type: 'select', required: true, options: ['UI', 'State'] },
      { id: 'f_hours', label: 'ساعات الخبرة', type: 'number', required: false },
    ],
    authorUid: 'admin',
    createdAt: '2026-11-26T00:00:00Z',
    updatedAt: '2026-11-26T00:00:00Z',
  };

  // Rejects missing 4-part name
  assert.ok(validateFourPartName('سالم علي'));
  assert.equal(validateFourPartName('سالم علي محمد الشريف'), null);

  // Rejects invalid phone
  assert.ok(validatePhoneNumber('123'));
  assert.equal(validatePhoneNumber('0912345678'), null);
  assert.equal(normalizeStudentId(' 2024-ab '), '2024-AB');

  // Missing required custom field
  assert.ok(
    validateInitiativeApplicationInput(
      {
        applicantName: 'سالم علي محمد الشريف',
        studentId: '20241122',
        phone: '0912345678',
        responses: { f_track: '' },
      },
      initiative
    )
  );

  // Succeeds with ONLY 4-part name, studentId, phone, and NO email/department/password
  assert.equal(
    validateInitiativeApplicationInput(
      {
        applicantName: 'سالم علي محمد الشريف',
        studentId: '20241122',
        phone: '0912345678',
        applicantEmail: '',
        responses: { f_track: 'UI', f_hours: '12' },
      },
      initiative
    ),
    null
  );

  // Rejects malformed optional email when provided
  assert.ok(
    validateInitiativeApplicationInput(
      {
        applicantName: 'سالم علي محمد الشريف',
        studentId: '20241122',
        phone: '0912345678',
        applicantEmail: 'not-an-email',
        responses: { f_track: 'UI' },
      },
      initiative
    )
  );

  // Rejects when initiative is ended
  assert.ok(
    validateInitiativeApplicationInput(
      {
        applicantName: 'سالم علي محمد الشريف',
        studentId: '20241122',
        phone: '0912345678',
        responses: { f_track: 'UI' },
      },
      { ...initiative, status: 'ended' }
    )
  );
});

test('committee, media, and membership validators reject invalid payloads', () => {
  assert.ok(
    validateCommitteeInput({
      name: 'أ',
      englishName: 'PR',
      headName: 'أحمد',
      description: 'وصف قصير جدا',
      plannedGoal: 5,
    })
  );
  assert.equal(
    validateCommitteeInput({
      name: 'لجنة العلاقات العامة',
      englishName: 'Public Relations',
      headName: 'خالد الشريف',
      description: 'بناء جسور التواصل مع عمادة الكلية والجهات الأكاديمية.',
      plannedGoal: 5,
    }),
    null
  );
  assert.ok(
    validateMediaPhotoInput({
      title: 'صورة مشروع',
      projectTag: 'هاكاثون',
      caption: 'توثيق العرض النهائي للمشاريع',
      imageDataUrl: 'javascript:alert(1)',
    })
  );
  assert.equal(
    validateMediaPhotoInput({
      title: 'معرض مشاريع التخرج',
      projectTag: 'اللجنة العلمية',
      caption: 'جانب من مناقشة مشاريع الطلبة في المعرض التقني السنوي.',
      imageDataUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=',
    }),
    null
  );
  assert.equal(
    validateMembershipInput({
      fullName: 'طارق الغرياني',
      studentId: '20241088',
      department: 'الشبكات',
      semester: 'الفصل السادس',
    }),
    null
  );

  // Registration with username & password credentials
  assert.ok(
    validateMembershipRegistrationWithCredentials({
      fullName: 'طارق الغرياني',
      email: 'tariq@fit.sebhau.edu.ly',
      username: 'ab',
      password: 'secret12',
      confirmPassword: 'secret12',
      requiresCredentials: true,
      studentId: '20241088',
      department: 'الشبكات',
      semester: 'الفصل السادس',
    })
  );
  assert.equal(
    validateMembershipRegistrationWithCredentials({
      fullName: 'طارق الغرياني',
      email: 'tariq@fit.sebhau.edu.ly',
      username: 'tariq_2026',
      password: 'secret12',
      confirmPassword: 'secret12',
      requiresCredentials: true,
      studentId: '20241088',
      department: 'الشبكات',
      semester: 'الفصل السادس',
    }),
    null
  );

  // Post-approval photo, change request, and lost card validators
  const validPhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
  assert.equal(validatePersonalPhotoDataUrl(validPhoto), null);
  assert.ok(validatePersonalPhotoDataUrl('javascript:alert(1)'));

  assert.ok(
    validateProfileChangeRequestInput({
      current: {
        fullName: 'طارق الغرياني',
        studentId: '20241088',
        department: 'الشبكات',
        semester: 'الفصل السادس',
        phone: '',
      },
      proposedFullName: 'طارق الغرياني',
      proposedStudentId: '20241088',
      proposedDepartment: 'الشبكات',
      proposedSemester: 'الفصل السادس',
      proposedPhone: '',
      reason: 'تحديث الفصل الدراسي',
    })
  );
  assert.equal(
    validateProfileChangeRequestInput({
      current: {
        fullName: 'طارق الغرياني',
        studentId: '20241088',
        department: 'الشبكات',
        semester: 'الفصل السادس',
        phone: '',
      },
      proposedFullName: 'طارق الغرياني',
      proposedStudentId: '20241088',
      proposedDepartment: 'الشبكات',
      proposedSemester: 'الفصل السابع',
      proposedPhone: '',
      reason: 'الانتقال للفصل الدراسي السابع',
    }),
    null
  );

  assert.ok(
    validateLostCardRequestInput({
      reason: 'فقدت البطاقة داخل القاعة',
      photoChoice: 'keep_existing',
      hasExistingPhoto: false,
    })
  );
  assert.equal(
    validateLostCardRequestInput({
      reason: 'فقدت البطاقة داخل القاعة',
      photoChoice: 'keep_existing',
      hasExistingPhoto: true,
    }),
    null
  );
  assert.equal(
    validateLostCardRequestInput({
      reason: 'أرغب في تجديد البطاقة بصورة حديثة',
      photoChoice: 'new_photo',
      newPhotoDataUrl: validPhoto,
      hasExistingPhoto: true,
    }),
    null
  );
});

test('dynamic college departments can be resolved, validated, and used in form validators', () => {
  const defaults = resolveDepartments(null);
  assert.deepEqual(defaults, [
    'الاتجاه العام',
    'الشبكات',
    'الذكاء الاصطناعي',
    'نظم المعلومات',
  ]);

  const migrated = resolveDepartments({
    departments: [
      'علوم الحاسوب',
      'هندسة البرمجيات',
      'نظم المعلومات',
      'الشبكات والأمن السيبراني',
      'الذكاء الاصطناعي',
    ],
  });
  assert.deepEqual(migrated, defaults);

  const custom = resolveDepartments({
    departments: ['  تقنيات الإنترنت ', 'هندسة البرمجيات', 'تقنيات الإنترنت'],
  });
  assert.deepEqual(custom, ['تقنيات الإنترنت', 'هندسة البرمجيات']);

  assert.ok(validateDepartmentName('أ', custom));
  assert.ok(validateDepartmentName('هندسة البرمجيات', custom));
  assert.equal(validateDepartmentName('هندسة البرمجيات', custom, 1), null);
  assert.equal(validateDepartmentName('الأمن السحابي', custom), null);

  assert.equal(
    validateMembershipInput({
      fullName: 'سالم علي',
      studentId: '20241088',
      department: 'تقنيات الإنترنت',
      semester: 'الفصل الخامس',
      allowedDepartments: custom,
    }),
    null
  );
  assert.ok(
    validateMembershipInput({
      fullName: 'سالم علي',
      studentId: '20241088',
      department: 'قسم غير موجود',
      semester: 'الفصل الخامس',
      allowedDepartments: custom,
    })
  );
});

test('account deletion and post-approval committee assignment enforce authorization boundaries', () => {
  assert.equal(canAssignMemberCommittee('super_admin', []), true);
  assert.equal(canAssignMemberCommittee('executive', []), false);
  assert.equal(canAssignMemberCommittee('council_member', ['membership_approvals']), true);
  assert.equal(canAssignMemberCommittee('council_member', ['manage_committees']), true);
  assert.equal(canAssignMemberCommittee('council_member', ['print_official_cards']), false);

  const roles = [
    { uid: 'pres_1', role: 'super_admin' as const },
    { uid: 'stu_1', role: 'student' as const },
  ];
  assert.equal(
    canDeleteUserAccount({
      actorRole: 'executive',
      actorUid: 'exec_1',
      targetUid: 'stu_1',
      targetRole: 'student',
      allRoles: roles,
    }).allowed,
    false
  );
  assert.equal(
    canDeleteUserAccount({
      actorRole: 'super_admin',
      actorUid: 'pres_1',
      targetUid: 'pres_1',
      targetRole: 'super_admin',
      allRoles: roles,
    }).allowed,
    false
  );
  assert.equal(
    canDeleteUserAccount({
      actorRole: 'super_admin',
      actorUid: 'pres_2',
      targetUid: 'pres_1',
      targetRole: 'super_admin',
      allRoles: roles,
    }).allowed,
    false
  );
  assert.equal(
    canDeleteUserAccount({
      actorRole: 'super_admin',
      actorUid: 'pres_1',
      targetUid: 'stu_1',
      targetRole: 'student',
      allRoles: roles,
    }).allowed,
    true
  );

  const twoPresRoles = [
    { uid: 'pres_1', role: 'super_admin' as const },
    { uid: 'pres_2', role: 'super_admin' as const },
  ];
  const deleteSecondPres = canDeleteUserAccount({
    actorRole: 'super_admin',
    actorUid: 'pres_1',
    targetUid: 'pres_2',
    targetRole: 'super_admin',
    allRoles: twoPresRoles,
  });
  assert.equal(deleteSecondPres.allowed, false);
});

test('president account editing is restricted strictly to self, with 14-day inactivity 3-member safety valve voting and top-3 fallback', () => {
  assert.equal(PRESIDENT_INACTIVITY_THRESHOLD_DAYS, 14);

  assert.equal(
    canEditPresidentAccount({
      actorUid: 'pres_1',
      targetUid: 'pres_1',
      targetRole: 'super_admin',
    }).allowed,
    true
  );
  assert.equal(
    canEditPresidentAccount({
      actorUid: 'exec_with_all_perms',
      targetUid: 'pres_1',
      targetRole: 'super_admin',
    }).allowed,
    false
  );
  assert.equal(
    canEditPresidentAccount({
      actorUid: 'pres_2',
      targetUid: 'pres_1',
      targetRole: 'super_admin',
    }).allowed,
    false
  );
  assert.equal(
    canEditPresidentAccount({
      actorUid: 'exec_1',
      targetUid: 'stu_1',
      targetRole: 'student',
    }).allowed,
    true
  );

  const nowMs = Date.parse('2026-11-28T12:00:00.000Z');
  const activeTime = new Date(nowMs - (PRESIDENT_INACTIVITY_THRESHOLD_MS - 3600_000)).toISOString();
  const expiredTime = new Date(nowMs - (PRESIDENT_INACTIVITY_THRESHOLD_MS + 3600_000)).toISOString();

  const rolesActivePresident = [
    {
      uid: 'pres_1',
      role: 'super_admin' as const,
      grantedPermissions: [],
      lastActiveAt: activeTime,
      updatedAt: activeTime,
    },
    {
      uid: 'del_4th',
      role: 'council_member' as const,
      grantedPermissions: [],
      updatedAt: activeTime,
    },
    {
      uid: 'del_3rd',
      role: 'executive' as const,
      grantedPermissions: ['membership_approvals' as const],
      updatedAt: activeTime,
    },
    {
      uid: 'del_2nd',
      role: 'committee_head' as const,
      grantedPermissions: ['membership_approvals' as const, 'official_docs' as const],
      updatedAt: activeTime,
    },
    {
      uid: 'del_1st',
      role: 'committee_head' as const,
      grantedPermissions: ['membership_approvals' as const, 'print_official_cards' as const, 'official_docs' as const],
      updatedAt: activeTime,
    },
  ];

  const users = [
    { uid: 'pres_1', fullName: 'الرئيس', membershipStatus: 'active' as const },
    { uid: 'del_1st', fullName: 'الأول', membershipStatus: 'active' as const },
    { uid: 'del_2nd', fullName: 'الثاني', membershipStatus: 'active' as const },
    { uid: 'del_3rd', fullName: 'الثالث', membershipStatus: 'active' as const },
    { uid: 'del_4th', fullName: 'الرابع', membershipStatus: 'active' as const },
  ];

  assert.equal(getTopPermissionDelegate(rolesActivePresident, users)?.uid, 'del_1st');
  assert.equal(
    evaluatePresidentInactivity(rolesActivePresident, 'pres_1', nowMs).isInactive14Days,
    false
  );
  assert.equal(
    canParticipateInSafetyValveVote({
      actorUid: 'del_1st',
      roles: rolesActivePresident,
      users,
      governance: { primaryPresidentUid: 'pres_1', selectedGuardianUids: [] },
      nowMs,
    }).allowed,
    false
  );

  // Automatic top-3 fallback selects del_1st, del_2nd, del_3rd (excluding del_4th)
  const autoElectors = resolveSafetyValveElectors({
    roles: rolesActivePresident,
    users,
    selectedGuardianUids: [],
  });
  assert.deepEqual(
    autoElectors.map((e) => e.uid),
    ['del_1st', 'del_2nd', 'del_3rd']
  );

  const rolesInactivePresident = [
    {
      uid: 'pres_1',
      role: 'super_admin' as const,
      grantedPermissions: [],
      lastActiveAt: expiredTime,
      updatedAt: expiredTime,
    },
    ...rolesActivePresident.slice(1),
  ];

  assert.equal(
    evaluatePresidentInactivity(rolesInactivePresident, 'pres_1', nowMs).isInactive14Days,
    true
  );
  // 4th account not in top 3 cannot vote
  assert.equal(
    canParticipateInSafetyValveVote({
      actorUid: 'del_4th',
      roles: rolesInactivePresident,
      users,
      governance: { primaryPresidentUid: 'pres_1', selectedGuardianUids: [] },
      nowMs,
    }).allowed,
    false
  );
  // Any of top 3 CAN vote after 14 days
  assert.equal(
    canParticipateInSafetyValveVote({
      actorUid: 'del_3rd',
      roles: rolesInactivePresident,
      users,
      governance: { primaryPresidentUid: 'pres_1', selectedGuardianUids: [] },
      nowMs,
    }).allowed,
    true
  );

  // Explicit selected guardians override automatic top 3
  const selectedElectors = resolveSafetyValveElectors({
    roles: rolesInactivePresident,
    users,
    selectedGuardianUids: ['del_4th', 'del_2nd', 'del_1st'],
  });
  assert.deepEqual(
    selectedElectors.map((e) => e.uid),
    ['del_4th', 'del_2nd', 'del_1st']
  );
  assert.equal(
    canParticipateInSafetyValveVote({
      actorUid: 'del_4th',
      roles: rolesInactivePresident,
      users,
      governance: {
        primaryPresidentUid: 'pres_1',
        selectedGuardianUids: ['del_4th', 'del_2nd', 'del_1st'],
      },
      nowMs,
    }).allowed,
    true
  );

  // Quorum requires 2 of 3 votes
  const quorum1 = evaluateSafetyValveVoteQuorum({
    electors: autoElectors,
    votes: { del_1st: 'del_2nd' },
    proposedPresidentUid: 'del_2nd',
  });
  assert.equal(quorum1.requiredVotes, 2);
  assert.equal(quorum1.currentVotes, 1);
  assert.equal(quorum1.reached, false);

  const quorum2 = evaluateSafetyValveVoteQuorum({
    electors: autoElectors,
    votes: { del_1st: 'del_2nd', del_3rd: 'del_2nd' },
    proposedPresidentUid: 'del_2nd',
  });
  assert.equal(quorum2.currentVotes, 2);
  assert.equal(quorum2.reached, true);

  // Tie-breaker by role level when permission counts are equal
  const tieRoles = [
    {
      uid: 'pres_1',
      role: 'super_admin' as const,
      lastActiveAt: expiredTime,
      updatedAt: expiredTime,
    },
    {
      uid: 'head_2',
      role: 'committee_head' as const,
      grantedPermissions: ['official_docs' as const, 'templates' as const],
      updatedAt: activeTime,
    },
    {
      uid: 'exec_2',
      role: 'executive' as const,
      grantedPermissions: ['media_gallery' as const, 'confidential_support' as const],
      updatedAt: activeTime,
    },
  ];
  assert.equal(getTopPermissionDelegate(tieRoles)?.uid, 'exec_2');

  // Elector gets dashboard visibility when 14-day safety-valve voting is unlocked
  const emergencySections = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: 'active',
    grantedPermissions: ['official_docs'],
    canEmergencyAppointPresident: true,
  });
  assert.equal(emergencySections.includes('dashboard'), true);
});

test('Google sign-in applicants without username are accepted, and committee head scoping + task deliverables validate cleanly', () => {
  assert.equal(
    validateMembershipRegistrationWithCredentials({
      fullName: 'أحمد سالم الشريف',
      email: 'ahmed@gmail.com',
      username: '',
      requiresCredentials: false,
      studentId: '20251099',
      department: 'الذكاء الاصطناعي',
      semester: 'الفصل الثالث',
    }),
    null
  );

  assert.equal(getEffectiveScopedCommitteeId('committee_head', 'technical'), 'technical');
  assert.equal(getEffectiveScopedCommitteeId('committee_head', ''), null);
  assert.equal(getEffectiveScopedCommitteeId('executive', 'technical'), null);
  assert.equal(getEffectiveScopedCommitteeId('super_admin', 'technical'), null);

  assert.ok(validateTaskCommentInput('أ'));
  assert.equal(validateTaskCommentInput('تم تجهيز العرض التقديمي ومراجعته.'), null);
  assert.ok(validateDeliverableInput({ deliverableUrl: 'ftp://invalid.com', deliverableNote: '' }));
  assert.equal(
    validateDeliverableInput({
      deliverableUrl: 'https://drive.google.com/file/d/123',
      deliverableNote: 'رابط ملف التسليم النهائي',
    }),
    null
  );
});

test('getMobileBottomNavSections resolves up to 5 role-scoped primary mobile tabs including both events and initiatives', async () => {
  const { getMobileBottomNavSections } = await import('./rbac');

  const guestTabs = getMobileBottomNavSections(
    ['overview', 'news', 'events', 'initiatives', 'guide', 'membership', 'support'],
    false
  );
  assert.deepEqual(guestTabs, [
    { id: 'overview', label: 'الرئيسية' },
    { id: 'news', label: 'الأخبار' },
    { id: 'events', label: 'الفعاليات' },
    { id: 'initiatives', label: 'المبادرات' },
    { id: 'membership', label: 'العضوية' },
  ]);

  const approvedTabs = getMobileBottomNavSections(
    ['overview', 'news', 'events', 'initiatives', 'guide', 'membership', 'support'],
    true
  );
  assert.equal(approvedTabs.length, 5);
  assert.equal(approvedTabs[2]?.id, 'events');
  assert.equal(approvedTabs[3]?.id, 'initiatives');
  assert.equal(approvedTabs[4]?.label, 'بطاقتي');

  const fallbackEventsTabs = getMobileBottomNavSections(
    ['overview', 'news', 'events', 'membership'],
    false
  );
  assert.deepEqual(
    fallbackEventsTabs.map((t) => t.id),
    ['overview', 'news', 'events', 'membership']
  );
});

test('union_plan dashboard tab is visible strictly to super_admin (Union President) only', async () => {
  const { isDashboardSubTabVisible } = await import('./rbac');

  assert.equal(
    isDashboardSubTabVisible({
      tab: 'union_plan',
      role: 'super_admin',
      grantedPermissions: [],
      canManageCommittees: true,
      safetyValveAllowed: false,
      isElectorListed: false,
    }),
    true
  );

  for (const role of ['executive', 'committee_head', 'council_member', 'student'] as const) {
    assert.equal(
      isDashboardSubTabVisible({
        tab: 'union_plan',
        role,
        grantedPermissions: ['official_docs', 'templates', 'manage_committees', 'membership_approvals'],
        canManageCommittees: true,
        safetyValveAllowed: true,
        isElectorListed: true,
      }),
      false
    );
  }

  const { getVisibleDashboardGroups } = await import('./rbac');
  const presidentGroups = getVisibleDashboardGroups({
    role: 'super_admin',
    grantedPermissions: [],
    canManageCommittees: true,
    safetyValveAllowed: false,
    isElectorListed: false,
  });
  assert.deepEqual(
    presidentGroups.map((g) => g.id),
    ['operations', 'reports', 'leadership']
  );
  assert.deepEqual(
    presidentGroups.find((g) => g.id === 'reports')?.items,
    ['analytics', 'budget', 'audit']
  );
  assert.deepEqual(
    presidentGroups.find((g) => g.id === 'leadership')?.items,
    ['rbac', 'union_plan']
  );

  const execGroupsNoSafety = getVisibleDashboardGroups({
    role: 'executive',
    grantedPermissions: ['official_docs', 'templates', 'manage_committees', 'membership_approvals', 'print_official_cards'],
    canManageCommittees: true,
    safetyValveAllowed: false,
    isElectorListed: false,
  });
  assert.deepEqual(
    execGroupsNoSafety.find((g) => g.id === 'reports')?.items,
    ['analytics', 'budget']
  );
  assert.equal(
    execGroupsNoSafety.find((g) => g.id === 'leadership'),
    undefined
  );

  const execGroups = getVisibleDashboardGroups({
    role: 'executive',
    grantedPermissions: ['official_docs', 'templates', 'manage_committees', 'membership_approvals', 'print_official_cards'],
    canManageCommittees: true,
    safetyValveAllowed: true,
    isElectorListed: true,
  });
  assert.deepEqual(
    execGroups.find((g) => g.id === 'leadership')?.items,
    ['rbac']
  );
  assert.equal(
    getVisibleSections({
      isSignedIn: true,
      role: 'committee_head',
      membershipStatus: 'active',
      grantedPermissions: ['media_gallery'],
    }).includes('media_admin'),
    true
  );
  assert.equal(
    getVisibleSections({
      isSignedIn: true,
      role: 'committee_head',
      membershipStatus: 'active',
      grantedPermissions: ['templates'],
    }).includes('media_admin'),
    false
  );
});

test('two-tier template separation grants committee heads operational templates while keeping sovereign documents locked', () => {
  // Committee head without official_docs sees official_templates section, limited strictly to operational templates
  const headSections = getVisibleSections({
    isSignedIn: true,
    role: 'committee_head',
    membershipStatus: 'active',
    grantedPermissions: [],
  });
  assert.equal(headSections.includes('official_templates'), true);
  assert.equal(canAccessCommitteeTemplates('committee_head', []), true);
  assert.equal(canAccessExecutiveTemplates('committee_head', []), false);
  assert.deepEqual(getVisibleOfficialTemplateTabs('committee_head', []), [...COMMITTEE_TEMPLATE_TABS]);

  // Sovereign documents remain strictly inaccessible to committee_head and executive without official_docs
  for (const sovereignTab of EXECUTIVE_TEMPLATE_TABS) {
    assert.equal(getVisibleOfficialTemplateTabs('committee_head', []).includes(sovereignTab), false);
    assert.equal(getVisibleOfficialTemplateTabs('executive', []).includes(sovereignTab), false);
  }

  // Council member / student without official_docs get zero template tabs
  assert.equal(canAccessCommitteeTemplates('council_member', []), false);
  assert.deepEqual(getVisibleOfficialTemplateTabs('council_member', []), []);
  assert.deepEqual(getVisibleOfficialTemplateTabs('student', []), []);

  // Super admin and delegates with official_docs receive full executive + operational suite
  const adminTabs = getVisibleOfficialTemplateTabs('super_admin', []);
  assert.equal(canAccessExecutiveTemplates('super_admin', []), true);
  for (const tab of [...EXECUTIVE_TEMPLATE_TABS, ...COMMITTEE_TEMPLATE_TABS]) {
    assert.equal(adminTabs.includes(tab), true);
  }

  const delegateTabs = getVisibleOfficialTemplateTabs('council_member', ['official_docs']);
  assert.equal(canAccessExecutiveTemplates('council_member', ['official_docs']), true);
  assert.equal(delegateTabs.length, EXECUTIVE_TEMPLATE_TABS.length + COMMITTEE_TEMPLATE_TABS.length);
});

test('bootstrapped president auto-promotes even when stale legacy UID holds super_admin unless explicitly handed off', async () => {
  const { resolveEffectiveUserRole, shouldAutoPromoteBootstrappedAdmin } = await import('./rbac');

  assert.equal(
    shouldAutoPromoteBootstrappedAdmin({ role: 'student' }, 'moha.abushrida@fit.sebhau.edu.ly'),
    true
  );
  assert.equal(
    shouldAutoPromoteBootstrappedAdmin(
      { role: 'student', handoffToUid: 'successor_uid_1' },
      'moha.abushrida@fit.sebhau.edu.ly'
    ),
    false
  );
  assert.equal(
    shouldAutoPromoteBootstrappedAdmin({ role: 'student' }, 'student@fit.sebhau.edu.ly'),
    false
  );

  assert.equal(
    resolveEffectiveUserRole({ role: 'student' }, 'MOHA.ABUSHRIDA@FIT.SEBHAU.EDU.LY'),
    'super_admin'
  );
  assert.equal(
    resolveEffectiveUserRole(
      { role: 'executive', handoffToUid: 'successor_uid_1' },
      'moha.abushrida@fit.sebhau.edu.ly'
    ),
    'executive'
  );
  assert.equal(
    resolveEffectiveUserRole(null, 'moha.abushrida@fit.sebhau.edu.ly'),
    'super_admin'
  );
  assert.equal(resolveEffectiveUserRole({ role: 'council_member' }, 'member@fit.sebhau.edu.ly'), 'council_member');
});

test('committee_head gets dashboard visibility strictly for broadcast notifications unless granted additional permissions', async () => {
  const { getVisibleDashboardGroups } = await import('./rbac');

  const headSections = getVisibleSections({
    isSignedIn: true,
    role: 'committee_head',
    membershipStatus: 'active',
    grantedPermissions: [],
  });
  assert.equal(headSections.includes('dashboard'), true);

  const headGroups = getVisibleDashboardGroups({
    role: 'committee_head',
    grantedPermissions: [],
    canManageCommittees: false,
    safetyValveAllowed: false,
    isElectorListed: false,
  });
  assert.deepEqual(
    headGroups.flatMap((g) => g.items),
    ['broadcast']
  );

  // Council member without extra grants does NOT get dashboard
  const councilSections = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: 'active',
    grantedPermissions: [],
  });
  assert.equal(councilSections.includes('dashboard'), false);

  // Member granted 'templates' gets unified media_studio (NOT dashboard) with appearance/design tabs
  const { getVisibleMediaStudioTabs } = await import('./rbac');
  const templateHolderSections = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: 'active',
    grantedPermissions: ['templates'],
  });
  assert.equal(templateHolderSections.includes('media_studio'), true);
  assert.equal(templateHolderSections.includes('dashboard'), false);
  const templateMediaTabs = getVisibleMediaStudioTabs({
    role: 'council_member',
    grantedPermissions: ['templates'],
  });
  assert.equal(templateMediaTabs.includes('appearance'), true);
  assert.equal(templateMediaTabs.includes('certificates'), true);
  assert.equal(templateMediaTabs.includes('gallery'), false);

  // Temporary certificate grant sees ONLY certificates inside media_studio (never appearance or gallery)
  const tempCertTabs = getVisibleMediaStudioTabs({
    role: 'council_member',
    grantedPermissions: [],
    hasCertificatesTaskGrant: true,
  });
  assert.deepEqual(tempCertTabs, ['certificates']);
});

test('committee_deputy inherits scoped committee access, broadcast tab, and PERMISSION_PRESETS resolve valid roles', async () => {
  const {
    PERMISSION_PRESETS,
    canBroadcastNotification,
    getVisibleDashboardGroups,
  } = await import('./rbac');

  assert.equal(getEffectiveScopedCommitteeId('committee_deputy', 'technical'), 'technical');
  assert.equal(getEffectiveScopedCommitteeId('committee_deputy', ''), null);
  assert.equal(canCreateTask('committee_deputy'), true);
  assert.equal(canManageInitiatives('committee_deputy'), true);
  assert.equal(canBroadcastNotification('committee_deputy'), true);
  assert.equal(canAccessCommitteeTemplates('committee_deputy', []), true);
  assert.equal(canAccessExecutiveTemplates('committee_deputy', []), false);

  const deputyDashboardGroups = getVisibleDashboardGroups({
    role: 'committee_deputy',
    grantedPermissions: [],
    canManageCommittees: false,
    safetyValveAllowed: false,
    isElectorListed: false,
  });
  assert.deepEqual(
    deputyDashboardGroups.flatMap((g) => g.items),
    ['broadcast']
  );

  assert.equal(
    canUpdateTaskStatus({
      role: 'council_member',
      userUid: 'u1',
      assigneeUid: 'u1',
      currentStatus: 'cancelled',
    }),
    false
  );

  assert.ok(PERMISSION_PRESETS.length >= 6);
  assert.ok(PERMISSION_PRESETS.some((p) => p.recommendedRole === 'committee_deputy'));
  assert.ok(PERMISSION_PRESETS.some((p) => p.permissions.includes('media_gallery')));
});

test('committees_admin is a standalone section separated from dashboard groups', async () => {
  const { getVisibleDashboardGroups } = await import('./rbac');

  assert.equal(canAccessCommitteesAdmin('student', []), false);
  assert.equal(canAccessCommitteesAdmin('council_member', []), false);
  assert.equal(canAccessCommitteesAdmin('council_member', ['manage_committees']), true);
  assert.equal(canAccessCommitteesAdmin('committee_deputy', []), true);
  assert.equal(canAccessCommitteesAdmin('committee_head', []), true);
  assert.equal(canAccessCommitteesAdmin('executive', []), true);
  assert.equal(canAccessCommitteesAdmin('super_admin', []), true);

  // Member granted only manage_committees gets committees_admin without unlocking dashboard
  const committeeDelegateSections = getVisibleSections({
    isSignedIn: true,
    role: 'council_member',
    membershipStatus: 'active',
    grantedPermissions: ['manage_committees'],
  });
  assert.equal(committeeDelegateSections.includes('committees_admin'), true);
  assert.equal(committeeDelegateSections.includes('dashboard'), false);

  // Dashboard operations group no longer embeds committees
  const presidentGroups = getVisibleDashboardGroups({
    role: 'super_admin',
    grantedPermissions: [],
    canManageCommittees: true,
    safetyValveAllowed: false,
    isElectorListed: false,
  });
  assert.equal(
    presidentGroups.flatMap((g) => g.items).includes('committees' as never),
    false
  );
  assert.deepEqual(
    presidentGroups.find((g) => g.id === 'operations')?.items,
    ['inbox', 'memberships', 'cards_print', 'broadcast']
  );
});

test('approved committee members get committee_hub, temporary task sections, and co-assignee update rights', () => {
  const memberWithCommittee = getVisibleSections({
    isSignedIn: true,
    role: 'student',
    membershipStatus: 'active',
    hasCommittee: true,
    hasAssignedTasks: true,
    activeTaskCapabilities: ['media_upload', 'certificates_issue'],
  });
  assert.equal(memberWithCommittee.includes('committee_hub'), true);
  assert.equal(memberWithCommittee.includes('tasks'), true);
  assert.equal(memberWithCommittee.includes('media_admin'), true);
  assert.equal(memberWithCommittee.includes('media_studio'), true);
  assert.equal(memberWithCommittee.includes('dashboard'), false);

  const memberWithoutTaskOrCommittee = getVisibleSections({
    isSignedIn: true,
    role: 'student',
    membershipStatus: 'active',
    hasCommittee: false,
    hasAssignedTasks: false,
    activeTaskCapabilities: [],
  });
  assert.equal(memberWithoutTaskOrCommittee.includes('committee_hub'), false);
  assert.equal(memberWithoutTaskOrCommittee.includes('tasks'), false);
  assert.equal(memberWithoutTaskOrCommittee.includes('media_admin'), false);

  assert.equal(
    canUpdateTaskStatus({
      role: 'student',
      userUid: 'co_1',
      assigneeUid: 'main_1',
      coAssigneeUids: ['co_1'],
      currentStatus: 'in_progress',
    }),
    true
  );
  assert.equal(
    canUpdateTaskStatus({
      role: 'student',
      userUid: 'co_1',
      assigneeUid: 'main_1',
      coAssigneeUids: ['co_1'],
      currentStatus: 'completed',
    }),
    false
  );
});

test('print_official_docs grants archive-only access without official drafting tabs', () => {
  assert.equal(canAccessExecutiveTemplates('council_member', ['print_official_docs']), false);
  assert.equal(canAccessCommitteeTemplates('council_member', ['print_official_docs']), false);
  assert.deepEqual(
    getVisibleOfficialTemplateTabs('council_member', ['print_official_docs']),
    ['archive']
  );

  // Committee head with print_official_docs gets committee tabs + archive, NOT letterhead/decision/minutes/budget_request
  const headTabs = getVisibleOfficialTemplateTabs('committee_head', ['print_official_docs']);
  assert.equal(headTabs.includes('archive'), true);
  assert.equal(headTabs.includes('attendance'), true);
  assert.equal(headTabs.includes('letterhead'), false);
  assert.equal(headTabs.includes('decision'), false);
  assert.equal(headTabs.includes('minutes'), false);
  assert.equal(headTabs.includes('budget_request'), false);

  // Official docs delegate still gets full executive + committee tabs
  assert.equal(canAccessExecutiveTemplates('executive', ['official_docs']), true);
  const execTabs = getVisibleOfficialTemplateTabs('executive', ['official_docs']);
  assert.deepEqual(execTabs, [...EXECUTIVE_TEMPLATE_TABS, ...COMMITTEE_TEMPLATE_TABS]);
});

test('email verification gate blocks protected member access until verified', () => {
  assert.equal(isPasswordProviderUser(['password']), true);
  assert.equal(isPasswordProviderUser(['google.com']), false);
  assert.equal(isPasswordProviderUser([]), false);

  assert.equal(
    needsEmailVerificationGate({ isSignedIn: false, emailVerified: false, providerIds: ['password'] }),
    false
  );
  assert.equal(
    needsEmailVerificationGate({ isSignedIn: true, emailVerified: false, providerIds: ['password'] }),
    true
  );
  assert.equal(
    needsEmailVerificationGate({ isSignedIn: true, emailVerified: true, providerIds: ['password'] }),
    false
  );
  assert.equal(
    needsEmailVerificationGate({ isSignedIn: true, emailVerified: false, providerIds: ['google.com'] }),
    false
  );
  assert.equal(
    needsEmailVerificationGate({ isSignedIn: true, emailVerified: false }),
    true
  );

  // Even active member / council_member / super_admin cannot bypass emailVerified === false
  assert.equal(
    isApprovedMemberAccess({
      isSignedIn: true,
      role: 'super_admin',
      membershipStatus: 'active',
      emailVerified: false,
    }),
    false
  );
  assert.equal(
    isApprovedMemberAccess({
      isSignedIn: true,
      role: 'council_member',
      membershipStatus: 'active',
      emailVerified: false,
    }),
    false
  );
  assert.equal(
    isApprovedMemberAccess({
      isSignedIn: true,
      role: 'council_member',
      membershipStatus: 'active',
      emailVerified: true,
    }),
    true
  );

  // Navigation only exposes public sections while unverified
  const unverifiedSections = getVisibleSections({
    isSignedIn: true,
    role: 'super_admin',
    membershipStatus: 'active',
    emailVerified: false,
    grantedPermissions: ['membership_approvals', 'official_docs'],
    hasCommittee: true,
    hasAssignedTasks: true,
  });
  assert.equal(unverifiedSections.includes('dashboard'), false);
  assert.equal(unverifiedSections.includes('tasks'), false);
  assert.equal(unverifiedSections.includes('committee_hub'), false);
  assert.equal(unverifiedSections.includes('official_templates'), false);
  assert.equal(unverifiedSections.includes('news'), true);
  assert.equal(unverifiedSections.includes('events'), true);
  assert.equal(unverifiedSections.includes('initiatives'), true);
  assert.equal(unverifiedSections.includes('membership'), true);

  const verifiedSections = getVisibleSections({
    isSignedIn: true,
    role: 'super_admin',
    membershipStatus: 'active',
    emailVerified: true,
  });
  assert.equal(verifiedSections.includes('dashboard'), true);
  assert.equal(verifiedSections.includes('tasks'), true);
});



