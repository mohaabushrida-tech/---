import assert from 'node:assert/strict';
import test from 'node:test';
import type {
  CouncilTask,
  LostCardRequest,
  ProfileChangeRequest,
  SupportTicket,
  UserProfile,
} from '../../types/itsu';
import {
  buildAdminInboxSummary,
  buildAdminIncomingNotificationItems,
  buildCardEventAlert,
  buildCommitteeAssignmentAlert,
  buildMembershipDecisionAlert,
  buildProfileChangeDecisionAlert,
  buildRoleChangeAlert,
  buildSupportEventAlert,
  filterNotificationsByTab,
  formatRelativeArabicTime,
  resolveRoleChangeDirection,
} from './notificationEvents';

test('buildMembershipDecisionAlert produces accurate positive/danger alerts for active, rejected, and suspended', () => {
  const approved = buildMembershipDecisionAlert({
    targetUid: 'u1',
    holderName: 'أحمد علي',
    status: 'active',
    cardNumber: 'ITSU-2026-1001',
    committeeInterest: 'اللجنة التقنية',
  });
  assert.equal(approved?.category, 'قرار عضوية');
  assert.equal(approved?.eventTone, 'positive');
  assert.equal(approved?.actionSection, 'membership');
  assert.match(approved?.body ?? '', /ITSU-2026-1001/);

  const rejected = buildMembershipDecisionAlert({
    targetUid: 'u1',
    holderName: 'أحمد علي',
    status: 'rejected',
    rejectionReason: 'رقم القيد غير صحيح',
  });
  assert.equal(rejected?.eventTone, 'danger');
  assert.equal(rejected?.isUrgent, true);
  assert.match(rejected?.body ?? '', /رقم القيد غير صحيح/);

  const suspended = buildMembershipDecisionAlert({
    targetUid: 'u1',
    holderName: 'أحمد علي',
    status: 'suspended',
  });
  assert.equal(suspended?.eventTone, 'danger');
  assert.equal(buildMembershipDecisionAlert({ targetUid: 'u1', holderName: 'أحمد', status: 'pending' }), null);
});

test('buildProfileChangeDecisionAlert and buildCardEventAlert cover profile and card lifecycle events', () => {
  const profileOk = buildProfileChangeDecisionAlert({ applicantUid: 'u1', approve: true });
  assert.equal(profileOk.eventTone, 'positive');
  const profileNo = buildProfileChangeDecisionAlert({ applicantUid: 'u1', approve: false, reviewNote: 'وثيقة ناقصة' });
  assert.equal(profileNo.eventTone, 'warning');
  assert.match(profileNo.body, /وثيقة ناقصة/);

  const replaced = buildCardEventAlert({
    targetUid: 'u1',
    event: 'issued_replacement',
    cardNumber: 'ITSU-2026-1001-R1',
  });
  assert.equal(replaced.category, 'بطاقة عضوية');
  assert.match(replaced.body, /ITSU-2026-1001-R1/);

  const delivered = buildCardEventAlert({ targetUid: 'u1', event: 'delivered', cardNumber: 'ITSU-2026-1001' });
  assert.equal(delivered.eventTone, 'positive');

  const rejectedCard = buildCardEventAlert({ targetUid: 'u1', event: 'rejected_replacement', reviewNote: 'لا يوجد بلاغ فقد' });
  assert.equal(rejectedCard.eventTone, 'danger');
  assert.equal(rejectedCard.isUrgent, true);
});

test('buildSupportEventAlert notifies signed-in submitters and skips anonymous public_visitor tickets', () => {
  assert.equal(
    buildSupportEventAlert({
      submitterUid: 'public_visitor',
      ticketId: 't1',
      subject: 'موضوع سري',
      event: 'resolved',
    }),
    null
  );

  const review = buildSupportEventAlert({
    submitterUid: 'student_1',
    ticketId: 't_abc',
    subject: 'تأخر إعلان الجدول',
    event: 'in_review',
  });
  assert.equal(review?.category, 'شكوى ودعم');
  assert.equal(review?.actionSection, 'support');
  assert.equal(review?.actionRefId, 't_abc');

  const reply = buildSupportEventAlert({
    submitterUid: 'student_1',
    ticketId: 't_abc',
    subject: 'تأخر إعلان الجدول',
    event: 'officer_reply',
    note: 'تم التواصل مع المسجل.',
  });
  assert.equal(reply?.isUrgent, true);
  assert.match(reply?.body ?? '', /تم التواصل مع المسجل/);
});

test('buildRoleChangeAlert distinguishes promoted, demoted, and permissions_updated accurately', () => {
  assert.equal(resolveRoleChangeDirection('student', 'committee_head'), 'promoted');
  assert.equal(resolveRoleChangeDirection('executive', 'council_member'), 'demoted');
  assert.equal(resolveRoleChangeDirection('committee_head', 'committee_head'), 'permissions_updated');

  const promoted = buildRoleChangeAlert({
    targetUid: 'u2',
    previousRole: 'student',
    nextRole: 'committee_head',
    permissionsCount: 2,
    committeeName: 'اللجنة التقنية',
  });
  assert.equal(promoted.eventTone, 'positive');
  assert.match(promoted.title, /ترقيتك/);

  const demoted = buildRoleChangeAlert({
    targetUid: 'u2',
    previousRole: 'executive',
    nextRole: 'student',
    permissionsCount: 0,
  });
  assert.equal(demoted.eventTone, 'warning');
  assert.match(demoted.title, /تعديل رتبتك/);
  assert.match(demoted.body, /تخفيض/);
});

test('buildCommitteeAssignmentAlert covers assignment, transfer, and removal', () => {
  const assigned = buildCommitteeAssignmentAlert({ targetUid: 'u3', committeeName: 'لجنة الإعلام' });
  assert.equal(assigned.actionSection, 'committee_hub');
  assert.match(assigned.title, /تكليفك/);

  const moved = buildCommitteeAssignmentAlert({
    targetUid: 'u3',
    committeeName: 'اللجنة العلمية',
    previousCommitteeName: 'لجنة الإعلام',
  });
  assert.match(moved.title, /نقلك/);

  const removed = buildCommitteeAssignmentAlert({
    targetUid: 'u3',
    committeeName: '',
    previousCommitteeName: 'اللجنة العلمية',
  });
  assert.equal(removed.eventTone, 'warning');
  assert.equal(removed.actionSection, 'membership');
});

test('buildAdminInboxSummary isolates gender support channels and derives live notification items without extra reads', () => {
  const baseUsers: UserProfile[] = [
    {
      uid: 'u_pend',
      fullName: 'سالم',
      studentId: '20241001',
      email: 's@fit.sebhau.edu.ly',
      department: 'علوم حاسب',
      semester: 'الثالث',
      membershipStatus: 'pending',
      cardNumber: 'PENDING',
      createdAt: '2026-12-19T10:00:00.000Z',
      updatedAt: '2026-12-19T10:00:00.000Z',
    },
    {
      uid: 'u_card',
      fullName: 'مريم',
      studentId: '20241002',
      email: 'm@fit.sebhau.edu.ly',
      department: 'نظم المعلومات',
      semester: 'الرابع',
      membershipStatus: 'active',
      cardNumber: 'ITSU-2026-1002',
      cardDelivered: false,
      photoDataUrl: 'https://example.com/photo.jpg',
      createdAt: '2026-12-18T10:00:00.000Z',
      updatedAt: '2026-12-18T10:00:00.000Z',
    },
  ];
  const tickets: SupportTicket[] = [
    {
      id: 'tm',
      channelType: 'male_affairs',
      subject: 'شكوى طلاب',
      details: 'تفاصيل',
      status: 'open',
      submitterUid: 'u1',
      createdAt: '2026-12-19T11:00:00.000Z',
      updatedAt: '2026-12-19T11:00:00.000Z',
    },
    {
      id: 'tf',
      channelType: 'female_affairs',
      subject: 'شكوى طالبات',
      details: 'تفاصيل',
      status: 'open',
      submitterUid: 'u2',
      createdAt: '2026-12-19T12:00:00.000Z',
      updatedAt: '2026-12-19T12:00:00.000Z',
    },
  ];
  const lost: LostCardRequest[] = [
    {
      id: 'l1',
      applicantUid: 'u_card',
      applicantName: 'مريم',
      studentId: '20241002',
      department: 'نظم المعلومات',
      oldCardNumber: 'ITSU-2026-1002',
      reason: 'فقدان',
      photoChoice: 'keep_existing',
      status: 'pending',
      createdAt: '2026-12-19T09:00:00.000Z',
      updatedAt: '2026-12-19T09:00:00.000Z',
    },
  ];
  const changes: ProfileChangeRequest[] = [
    {
      id: 'c1',
      applicantUid: 'u_card',
      applicantName: 'مريم',
      currentCardNumber: 'ITSU-2026-1002',
      reason: 'تصحيح اسم',
      status: 'pending',
      createdAt: '2026-12-19T08:00:00.000Z',
      updatedAt: '2026-12-19T08:00:00.000Z',
    },
  ];
  const tasks: CouncilTask[] = [
    {
      id: 't_rev',
      title: 'مراجعة التصميم',
      committeeId: 'media',
      committeeName: 'الإعلام',
      assigneeUid: 'u_card',
      assigneeName: 'مريم',
      dueDate: '2026-12-25',
      status: 'submitted_review',
      priority: 'medium',
      createdByUid: 'admin',
      createdAt: '2026-12-19T07:00:00.000Z',
      updatedAt: '2026-12-19T13:00:00.000Z',
    },
    {
      id: 't_late',
      title: 'تقرير الفعالية',
      committeeId: 'events',
      committeeName: 'الأنشطة',
      assigneeUid: 'u_card',
      assigneeName: 'مريم',
      dueDate: '2026-12-10',
      status: 'in_progress',
      priority: 'high',
      createdByUid: 'admin',
      createdAt: '2026-12-01T07:00:00.000Z',
      updatedAt: '2026-12-10T07:00:00.000Z',
    },
  ];

  const maleDelegateItems = buildAdminInboxSummary({
    userRole: 'council_member',
    grantedPermissions: ['confidential_support_male'],
    allUsers: baseUsers,
    supportTickets: tickets,
    lostCardRequests: lost,
    profileChangeRequests: changes,
    tasks,
    nowMs: Date.parse('2026-12-20T00:00:00.000Z'),
  });
  assert.equal(maleDelegateItems.length, 1);
  assert.equal(maleDelegateItems[0]?.kind, 'open_support');
  assert.equal(maleDelegateItems[0]?.count, 1);

  const studentItems = buildAdminInboxSummary({
    userRole: 'student',
    grantedPermissions: [],
    allUsers: baseUsers,
    supportTickets: tickets,
    lostCardRequests: lost,
    profileChangeRequests: changes,
    tasks,
  });
  assert.equal(studentItems.length, 0);

  const adminItems = buildAdminInboxSummary({
    userRole: 'super_admin',
    grantedPermissions: [],
    allUsers: baseUsers,
    supportTickets: tickets,
    lostCardRequests: lost,
    profileChangeRequests: changes,
    tasks,
    nowMs: Date.parse('2026-12-20T00:00:00.000Z'),
  });
  assert.equal(adminItems.length, 7);

  const liveNotifs = buildAdminIncomingNotificationItems(adminItems, 'admin_uid');
  assert.equal(liveNotifs.every((n) => n.isLiveAdminAlert === true), true);
  assert.equal(filterNotificationsByTab(liveNotifs, ['admin-inbox:open-support'], 'unread').length, 7);
  assert.equal(filterNotificationsByTab(liveNotifs, [], 'admin_inbox').length, 7);
});

test('formatRelativeArabicTime formats recent, hourly, and older timestamps clearly', () => {
  const now = Date.parse('2026-12-20T12:00:00.000Z');
  assert.equal(formatRelativeArabicTime('2026-12-20T11:59:30.000Z', now), 'الآن');
  assert.equal(formatRelativeArabicTime('2026-12-20T11:55:00.000Z', now), 'منذ 5 د');
  assert.equal(formatRelativeArabicTime('2026-12-20T10:00:00.000Z', now), 'منذ ساعتين');
  assert.equal(formatRelativeArabicTime('2026-12-19T10:00:00.000Z', now), 'أمس');
  assert.equal(formatRelativeArabicTime('2026-12-01T10:00:00.000Z', now), '2026-12-01');
});
