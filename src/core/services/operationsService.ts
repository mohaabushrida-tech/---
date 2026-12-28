/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: createCommittee، createTaskForce، deleteCommittee، deleteTaskForce، updateCommittee
 */
export {
  createCommittee,
  createTaskForce,
  deleteCommittee,
  deleteTaskForce,
  updateCommittee,
  updateTaskForceDetails,
  updateTaskForceStatus,
} from './domain/committeesService';
export {
  acceptCouncilTask,
  addTaskComment,
  approveCompletedTask,
  cancelCouncilTask,
  createActivityTeamTasks,
  createCouncilTask,
  deleteCouncilTask,
  reopenCouncilTaskWithReason,
  sendDirectTaskNotification,
  submitCouncilTaskForReview,
  updateCouncilTask,
  updateCouncilTaskStatus,
  updateTaskDeliverable,
  updateTaskMilestones,
  type TeamTaskDistributionItemInput,
} from './domain/tasksService';
export {
  cancelEventRsvp,
  createAcademicEvent,
  deleteAcademicEvent,
  fetchAllEventRsvpsForMetrics,
  fetchEventGuestPassesForAttendance,
  fetchEventRsvpsForAttendance,
  fetchUserEventRsvpIds,
  fetchUserEventRsvpStatuses,
  generateEventGuestPassCode,
  lookupEventGuestPass,
  markEventGuestPassSessionAttendance,
  markEventSessionAttendance,
  promoteWaitlistedGuestPass,
  promoteWaitlistedRsvp,
  registerEventGuestPass,
  submitEventRsvpOrRating,
  toggleEventAttendance,
  toggleEventGuestPassAttendance,
  updateAcademicEvent,
  updateAcademicEventStatus,
  updateEventPublicFeedbackHighlights,
  updateEventSessions,
} from './domain/eventsService';
export {
  createNewsPost,
  createNotificationBroadcast,
  deleteMediaPhoto,
  deleteNewsPost,
  fetchRecentCertificates,
  generateCertificateSerialCode,
  issueCertificateVerification,
  updateCertificateVerificationStatus,
  updateMediaPhotoVisibility,
  updateNewsPost,
  uploadMediaPhoto,
  verifyCertificateCode,
} from './domain/newsMediaService';
export {
  buildPortalBackupPayload,
  createArchiveDocument,
  createBudgetEntry,
  deleteBudgetEntry,
  deleteCouncilProfile,
  upsertCouncilProfile,
} from './domain/governanceFinanceService';
export {
  updateHomeCustomizationSettings,
  updateMembershipRegistrationStatus,
  updateUnionBrandIdentity,
  updateUnionDepartments,
  updateUnionPublicMetricsConfig,
  updateUnionTermSettings,
} from './domain/portalSettingsService';
