export type UserRole =
  | 'super_admin'
  | 'executive'
  | 'committee_head'
  | 'committee_deputy'
  | 'council_member'
  | 'student';

export type PermissionKey =
  | 'official_docs'
  | 'templates'
  | 'media_gallery'
  | 'manage_committees'
  | 'confidential_support'
  | 'confidential_support_male'
  | 'confidential_support_female'
  | 'membership_approvals'
  | 'print_official_cards'
  | 'print_official_docs';

export type MembershipStatus = 'pending' | 'active' | 'rejected' | 'suspended';

export type EmailNotificationDeliveryStatus =
  | 'pending'
  | 'sent'
  | 'queued_no_smtp'
  | 'failed';

export interface EmailNotificationRecord {
  id: string;
  recipientUid: string;
  recipientEmail: string;
  recipientName: string;
  studentId: string;
  membershipStatus: 'active' | 'rejected';
  cardNumber?: string;
  rejectionReason?: string;
  subject: string;
  deliveryStatus: EmailNotificationDeliveryStatus;
  deliveryProvider?: string;
  errorMessage?: string;
  triggeredByUid: string;
  createdAt: string;
  updatedAt: string;
}

export type DepartmentName = string;

export type TaskCapability =
  | 'none'
  | 'event_attendance_qr'
  | 'media_upload'
  | 'initiative_review'
  | 'certificates_issue';

export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'submitted_review'
  | 'completed'
  | 'cancelled';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface TaskMilestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
  completedByUid?: string;
}

export type EventCategory =
  | 'ورشة تقنية'
  | 'ندوة أكاديمية'
  | 'مسابقة برمجية'
  | 'إعلان رسمي';

export type NotificationCategory =
  | 'تنبيه أكاديمي'
  | 'فعالية جديدة'
  | 'تعميم إداري'
  | 'تحديث مهمة'
  | 'قرار عضوية'
  | 'بطاقة عضوية'
  | 'شكوى ودعم'
  | 'الرتبة والصلاحيات'
  | 'تكليف ولجان';

export type NotificationEventTone = 'positive' | 'warning' | 'danger' | 'info';

export type NewsCategory =
  | 'بيان رسمي'
  | 'خبر طلابي'
  | 'إعلان أكاديمي'
  | 'تقرير إنجاز';

export interface NewsPost {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: NewsCategory;
  committeeId?: string;
  committeeName: string;
  imageDataUrl?: string;
  imageGalleryUrls?: string[];
  isPinned: boolean;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
  createdAt: string;
  updatedAt: string;
}

export type NavSection =
  | 'overview'
  | 'news'
  | 'membership'
  | 'initiatives'
  | 'events'
  | 'guide'
  | 'support'
  | 'committee_hub'
  | 'studio_tech'
  | 'studio_academic'
  | 'studio_activities'
  | 'studio_pr'
  | 'studio_presidency'
  | 'tasks'
  | 'committees_admin'
  | 'media_admin'
  | 'media_studio'
  | 'official_templates'
  | 'resources'
  | 'calendar'
  | 'showcase'
  | 'dashboard';

export type PublicMetricsMode = 'prep_hidden' | 'manual_override' | 'live_auto';

export interface PublicMetricsConfig {
  mode: PublicMetricsMode;
  completionRate?: number;
  beneficiariesCount?: number;
  satisfactionScore?: number;
  headline?: string;
  note?: string;
  showCommitteeTargetsPublicly?: boolean;
}

export interface BrandIdentityConfig {
  unionName: string;
  unionCode: string;
  institutionLabel: string;
  universityLabel: string;
  academicYear?: string;
  officialEmail: string;
  officialDomain: string;
  neutralColorHex: string;
  primaryColorHex: string;
  secondaryColorHex: string;
}

export type HomeSectionKey =
  | 'services'
  | 'news_events'
  | 'committees'
  | 'metrics'
  | 'media';

export type HomeThemePresetId =
  | 'academic_sky'
  | 'campus_emerald'
  | 'executive_navy'
  | 'sandstone_classic'
  | 'custom';

export type HomeGradientBlendMode =
  | 'tri_brand'
  | 'navy_sky'
  | 'sky_emerald'
  | 'horizon_mesh';

export type HomeHeroLayout = 'split' | 'banner' | 'banner_backdrop' | 'compact';
export type HomeHeroMediaMode = 'single' | 'slideshow';
export type HomeHeroSurfaceStyle = 'surface' | 'primary_band' | 'tinted';
export type HomeChromeStyle = 'primary_footer' | 'dual_primary' | 'light_clean';
export type HomeCardRadiusStyle = 'sharp' | 'balanced' | 'soft';
export type HomeMediaLayout = 'editorial' | 'grid' | 'compact';
export type HomeDisplaySystem = 'sovereign_hex' | 'clean_editorial' | 'impact_showcase';
export type HomeCtaTarget =
  | 'membership'
  | 'initiatives'
  | 'events'
  | 'news'
  | 'guide'
  | 'support';

export interface HomeHeroSlide {
  id: string;
  imageUrl: string;
  caption?: string;
}

export interface HomeSpotlightBannerConfig {
  enabled: boolean;
  text: string;
  linkLabel?: string;
  target?: HomeCtaTarget;
}

export interface HomeServiceCardConfig {
  id: 'news_events' | 'initiatives' | 'membership' | 'support';
  title: string;
  description: string;
  target: HomeCtaTarget;
  visible: boolean;
}

export interface HomeSectionHeadingOverride {
  kicker?: string;
  title?: string;
}

export interface HomeCustomizationConfig {
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroPrimaryCtaLabel?: string;
  heroPrimaryCtaTarget?: HomeCtaTarget;
  heroSecondaryCtaLabel?: string;
  heroSecondaryCtaTarget?: HomeCtaTarget | 'auth';
  heroMediaMode?: HomeHeroMediaMode;
  heroImageUrl?: string;
  heroImageCaption?: string;
  heroSlides?: HomeHeroSlide[];
  heroSlideIntervalSec?: number;
  heroLayout?: HomeHeroLayout;
  heroSurfaceStyle?: HomeHeroSurfaceStyle;
  showHeroStatsBar?: boolean;
  spotlightBanner?: HomeSpotlightBannerConfig;
  footerSummary?: string;
  themePresetId?: HomeThemePresetId;
  gradientBlendMode?: HomeGradientBlendMode;
  displaySystem?: HomeDisplaySystem;
  chromeStyle?: HomeChromeStyle;
  cardRadius?: HomeCardRadiusStyle;
  mediaLayout?: HomeMediaLayout;
  newsLimit?: number;
  eventsLimit?: number;
  committeesLimit?: number;
  mediaLimit?: number;
  showCommitteeSupervisor?: boolean;
  servicesGridColumns?: 2 | 4;
  serviceCards?: HomeServiceCardConfig[];
  sectionHeadings?: Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>>;
  hideEmptyPublicSections?: boolean;
  visibleSections?: Partial<Record<HomeSectionKey, boolean>>;
  sectionOrder?: HomeSectionKey[];
}

export interface UnionSettings {
  id: string;
  membershipRegistrationOpen: boolean;
  membershipClosedReason?: string;
  departments?: string[];
  demoDataPurged?: boolean;
  primaryPresidentUid?: string;
  topDelegateUid?: string;
  activeTermLabel?: string;
  availableTerms?: string[];
  brandIdentity?: BrandIdentityConfig;
  homeConfig?: HomeCustomizationConfig;
  publicMetricsConfig?: PublicMetricsConfig;
  updatedByUid: string;
  updatedAt: string;
}

export interface SafetyValveVote {
  proposedPresidentUid: string;
  proposedPresidentName: string;
  openedByUid: string;
  openedAt: string;
  votes: Record<string, string>;
}

export interface SafetyValveGovernance {
  id: 'safety_valve';
  primaryPresidentUid: string;
  selectedGuardianUids: string[];
  emergencySalt?: string;
  isRecoveryConfigured?: boolean;
  activeVote?: SafetyValveVote | null;
  updatedByUid: string;
  updatedAt: string;
}

export interface EmergencyRecoveryKey {
  id: 'emergency_key';
  salt: string;
  hashHex: string;
  updatedByUid: string;
  updatedAt: string;
}

export interface EmergencyRecoveryClaim {
  uid: string;
  secretAttempt: string;
  createdAt: string;
}

export type InitiativeCategory =
  | 'دورة تدريبية'
  | 'ورشة عمل'
  | 'مبادرة طلابية'
  | 'معسكر تقني';

export type InitiativeStatus = 'open' | 'registration_closed' | 'ended';

export type InitiativeFieldType = 'text' | 'textarea' | 'select' | 'number';

export interface InitiativeFormField {
  id: string;
  label: string;
  type: InitiativeFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface ActivitySession {
  id: string;
  title: string;
  dateLabel?: string;
  createdAt: string;
}

export interface ActivitySessionAttendanceRecord {
  attended: boolean;
  markedAt?: string;
  markedByUid?: string;
}

export interface Initiative {
  id: string;
  title: string;
  category: InitiativeCategory;
  description: string;
  committeeId: string;
  committeeName: string;
  dateLabel: string;
  location: string;
  capacity: number;
  acceptedCount?: number;
  termLabel?: string;
  status: InitiativeStatus;
  formFields: InitiativeFormField[];
  sessions?: ActivitySession[];
  directorUid?: string;
  directorName?: string;
  organizerUids?: string[];
  organizerNames?: string[];
  taskForceId?: string;
  taskForceName?: string;
  authorUid: string;
  createdAt: string;
  updatedAt: string;
}

export type InitiativeApplicationStatus = 'pending' | 'active' | 'rejected' | 'ended';

export interface InitiativeApplication {
  id: string;
  initiativeId: string;
  initiativeTitle: string;
  applicantUid: string;
  applicantName: string;
  phone: string;
  applicantEmail?: string;
  studentId: string;
  department?: DepartmentName;
  responses: Record<string, string>;
  status: InitiativeApplicationStatus;
  participantCardNumber: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  createdAt: string;
  updatedAt: string;
}

export interface InitiativePass {
  id: string;
  initiativeId: string;
  initiativeTitle: string;
  studentId: string;
  applicantName: string;
  department?: DepartmentName;
  status: InitiativeApplicationStatus;
  participantCardNumber: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  username?: string;
  studentId: string;
  phone?: string;
  department: DepartmentName;
  semester: string;
  committeeInterest?: string;
  membershipStatus: MembershipStatus;
  rejectionReason?: string;
  cardNumber: string;
  cardRevision?: number;
  photoDataUrl?: string;
  cardDelivered?: boolean;
  cardDeliveredAt?: string;
  readNotificationIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UsernameLookup {
  username: string;
  email: string;
  uid: string;
  createdAt: string;
}

export interface StudentIdLookup {
  studentId: string;
  uid: string;
  createdAt: string;
}

export interface MemberDirectoryEntry {
  uid: string;
  fullName: string;
  department: string;
  committeeInterest?: string;
  role: UserRole;
  membershipStatus: MembershipStatus;
  updatedAt: string;
}

export type ProfileChangeRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ProfileChangeRequest {
  id: string;
  applicantUid: string;
  applicantName: string;
  currentCardNumber: string;
  proposedFullName?: string;
  proposedStudentId?: string;
  proposedDepartment?: DepartmentName;
  proposedSemester?: string;
  proposedPhone?: string;
  proposedCommitteeInterest?: string;
  reason: string;
  status: ProfileChangeRequestStatus;
  reviewerUid?: string;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type LostCardRequestStatus = 'pending' | 'issued' | 'delivered' | 'rejected';

export type ReplacementPhotoChoice = 'keep_existing' | 'new_photo';

export interface LostCardRequest {
  id: string;
  applicantUid: string;
  applicantName: string;
  studentId: string;
  department: DepartmentName;
  oldCardNumber: string;
  reason: string;
  photoChoice: ReplacementPhotoChoice;
  newPhotoDataUrl?: string;
  status: LostCardRequestStatus;
  newCardNumber?: string;
  reviewerUid?: string;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoleAssignment {
  uid: string;
  role: UserRole;
  displayName?: string;
  committeeId?: string;
  grantedPermissions?: PermissionKey[];
  assignedBy?: string;
  handoffToUid?: string;
  lastActiveAt?: string;
  updatedAt: string;
}

export interface CardVerification {
  cardNumber: string;
  uid: string;
  holderName: string;
  department: string;
  roleTitle: string;
  status: MembershipStatus | 'revoked';
  issuedYear: string;
  updatedAt: string;
}

export interface CertificateVerification {
  certCode: string;
  recipientName: string;
  eventTitle: string;
  roleSummary: string;
  committeeName: string;
  issuedDateLabel: string;
  issuedYear: string;
  status: 'active' | 'revoked';
  issuedByUid: string;
  issuedByName: string;
  grantingTaskId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Committee {
  id: string;
  name: string;
  englishName: string;
  description: string;
  headUid?: string;
  headName: string;
  deputyHeadUid?: string;
  deputyHeadName?: string;
  plannedGoal: number;
  order: number;
  isActive: boolean;
  memberToolAccess?: Record<string, string[]>;
}

export interface TaskForce {
  id: string;
  title: string;
  coordinatorUid?: string;
  coordinatorName: string;
  committeeId: string;
  committeeName: string;
  memberUids?: string[];
  memberNames?: string[];
  membersSummary: string;
  linkedInitiativeId?: string;
  linkedInitiativeTitle?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  status: 'active' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface MediaPhoto {
  id: string;
  title: string;
  projectTag: string;
  caption: string;
  imageDataUrl: string;
  isFeaturedPublic: boolean;
  uploadedByUid: string;
  uploaderName: string;
  grantingTaskId?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  channelType: 'male_affairs' | 'female_affairs';
  subject: string;
  details: string;
  reporterName?: string;
  reporterContact?: string;
  trackerKey?: string;
  status: 'open' | 'in_review' | 'resolved';
  resolutionNote?: string;
  submitterUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderType: 'reporter' | 'officer';
  senderName: string;
  senderUid?: string;
  trackerKey?: string;
  body: string;
  createdAt: string;
}

export interface SupportTracker {
  id: string;
  ticketId: string;
  channelType: 'male_affairs' | 'female_affairs';
  status: 'open' | 'in_review' | 'resolved';
  resolutionNote?: string;
  messages?: SupportMessage[];
  updatedAt: string;
}

export interface CouncilProfile {
  id: string;
  name: string;
  roleTitle: string;
  committeeId: string;
  committeeName: string;
  specialization: string;
  bio: string;
  officeHours: string;
  tasksCompleted: number;
}

export interface AcademicEvent {
  id: string;
  title: string;
  description: string;
  committeeId: string;
  committeeName: string;
  category: EventCategory;
  dateLabel: string;
  location: string;
  capacity: number;
  attendeesCount: number;
  ratingSum?: number;
  ratingCount?: number;
  termLabel?: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  sessions?: ActivitySession[];
  directorUid?: string;
  directorName?: string;
  organizerUids?: string[];
  organizerNames?: string[];
  taskForceId?: string;
  taskForceName?: string;
  authorUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventRsvp {
  uid: string;
  studentName: string;
  rating?: number;
  feedback?: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  createdAt: string;
  updatedAt: string;
}

export interface EventGuestPass {
  id: string;
  eventId: string;
  eventTitle: string;
  studentId: string;
  studentName: string;
  department: DepartmentName;
  passCode: string;
  status: 'active' | 'cancelled';
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  createdAt: string;
  updatedAt: string;
}

export type NotificationTargetAudience =
  | 'all_students'
  | 'members_only'
  | 'council_only'
  | 'initiative_participants'
  | 'committee_members'
  | 'event_attendees'
  | 'user_direct';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  targetAudience: NotificationTargetAudience;
  targetUid?: string;
  targetUserName?: string;
  linkedTaskId?: string;
  actionSection?: NavSection;
  actionSubTab?: string;
  actionRefId?: string;
  eventTone?: NotificationEventTone;
  initiativeId?: string;
  initiativeTitle?: string;
  committeeId?: string;
  committeeName?: string;
  eventId?: string;
  eventTitle?: string;
  authorUid: string;
  authorName: string;
  isUrgent: boolean;
  /** Derived strictly in-memory from live authorized admin queues (never persisted to Firestore). */
  isLiveAdminAlert?: boolean;
  createdAt: string;
}

export interface CouncilTask {
  id: string;
  title: string;
  description?: string;
  committeeId: string;
  committeeName: string;
  assigneeUid: string;
  assigneeName: string;
  coAssigneeUids?: string[];
  coAssigneeNames?: string[];
  grantedCapability?: TaskCapability;
  dueDate: string;
  status: TaskStatus;
  priority: TaskPriority;
  milestones?: TaskMilestone[];
  taskForceId?: string;
  taskForceName?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  linkedInitiativeId?: string;
  linkedInitiativeTitle?: string;
  reopenReason?: string;
  reopenedAt?: string;
  reopenedByUid?: string;
  deliverableUrl?: string;
  deliverableNote?: string;
  acceptedAt?: string;
  submittedForReviewAt?: string;
  deliverableSubmittedByUid?: string;
  approvedByUid?: string;
  approvedAt?: string;
  completedAt?: string;
  termLabel?: string;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
  body: string;
  createdAt: string;
}

export interface ArchiveDocument {
  id: string;
  refNumber: string;
  title: string;
  docType:
    | 'مراسلة رسمية'
    | 'قرار إداري'
    | 'محضر اجتماع'
    | 'طلب ميزانية'
    | 'تقرير فعالية'
    | 'كشف حضور';
  dateLabel: string;
  summary: string;
  committeeName: string;
  authorUid: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actorUid: string;
  actorName: string;
  targetLabel: string;
  details?: string;
  createdAt: string;
}

export interface BudgetEntry {
  id: string;
  type: 'allocation' | 'expense';
  committeeId: string;
  committeeName: string;
  title: string;
  amount: number;
  dateLabel: string;
  refNumber?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  receiptUrl?: string;
  approvedByName?: string;
  authorUid: string;
  createdAt: string;
}

export interface ActivityTeamCandidate {
  uid: string;
  label: string;
}

export type MediaStudioTab =
  | 'gallery'
  | 'appearance'
  | 'social_slides'
  | 'signage'
  | 'apparel'
  | 'identity_kit'
  | 'certificates';

export interface MediaStudioPrefill {
  eventTitle?: string;
  committeeName?: string;
  dateLabel?: string;
  batchRecipientsText?: string;
  projectTag?: string;
  photoTitle?: string;
  mode?: 'single' | 'batch';
}

export interface NewsDraftPrefill {
  title: string;
  summary: string;
  body: string;
  category: NewsCategory;
  committeeId?: string;
  committeeName?: string;
}

export interface TaskPrefill {
  committeeId?: string;
  linkedEventId?: string;
  linkedInitiativeId?: string;
  title?: string;
}

export type CommitteeResourceKind =
  | 'tech_project'
  | 'academic_resource'
  | 'general_link';

export type CommitteeResourceStatus = 'planning' | 'active' | 'published' | 'revision';

export type AcademicResourceType =
  | 'summary'
  | 'past_exams'
  | 'video'
  | 'project'
  | 'reference';

export interface CommitteeResourceItem {
  id: string;
  committeeId: string;
  committeeName: string;
  kind: CommitteeResourceKind;
  title: string;
  url?: string;
  categoryTag: string;
  semester?: string;
  courseCode?: string;
  resourceType?: AcademicResourceType;
  contributorName?: string;
  isStudentSuggestion?: boolean;
  status: CommitteeResourceStatus;
  notes?: string;
  reviewNote?: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type PrPartnerStatus = 'new' | 'in_contact' | 'negotiating' | 'confirmed' | 'paused';
export type PrPartnerSector = 'tech' | 'education' | 'services' | 'funding' | 'media' | 'other';
export type PrPartnerPriority = 'high' | 'medium' | 'low';

export interface PrPartnerRecord {
  id: string;
  committeeId: string;
  orgName: string;
  contactName: string;
  contactInfo: string;
  status: PrPartnerStatus;
  sector?: PrPartnerSector;
  priority?: PrPartnerPriority;
  nextFollowUpDate?: string;
  agreementSummary?: string;
  rating?: number;
  notes?: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type StudioId =
  | 'technical'
  | 'academic'
  | 'activities'
  | 'pr'
  | 'media'
  | 'presidency';

export type CommitteeRequestType =
  | 'design_request'
  | 'tech_support'
  | 'pr_sponsorship'
  | 'doc_approval'
  | 'event_report';

export type CommitteeRequestPriority = 'normal' | 'high' | 'urgent';

export type CommitteeRequestStatus =
  | 'new'
  | 'in_progress'
  | 'in_review'
  | 'completed'
  | 'rejected';

export interface CommitteeRequest {
  id: string;
  fromCommitteeId: string;
  fromCommitteeName: string;
  toCommitteeId: StudioId;
  requestType: CommitteeRequestType;
  title: string;
  details: string;
  priority: CommitteeRequestPriority;
  status: CommitteeRequestStatus;
  dueDate?: string;
  linkedEventId?: string;
  linkedEventTitle?: string;
  attachmentUrl?: string;
  responseNote?: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type StudioRecordType =
  // Technical
  | 'release_note'
  | 'lab_device'
  | 'dev_resource'
  | 'automation_idea'
  | 'hackathon_challenge'
  | 'workshop_signup'
  // Academic
  | 'past_exam'
  | 'track_guide'
  | 'graduation_idea'
  | 'review_session'
  | 'topic_demand'
  | 'study_tip'
  // Activities
  | 'event_checklist'
  | 'budget_line'
  | 'hall_booking'
  | 'run_of_show'
  | 'vendor_quote'
  | 'volunteer_shift'
  | 'event_feedback'
  // Presidency
  | 'meeting_minute'
  | 'term_goal'
  | 'governance_decree';

export interface StudioRecord {
  id: string;
  studioId: Exclude<StudioId, 'pr' | 'media'>;
  recordType: StudioRecordType;
  title: string;
  status: string;
  category?: string;
  subtitle?: string;
  eventDate?: string;
  startTime?: string;
  endTime?: string;
  hallName?: string;
  amount?: number;
  secondaryAmount?: number;
  linkUrl?: string;
  contactName?: string;
  linkedEventId?: string;
  details?: string;
  tags?: string[];
  voteCount?: number;
  authorUid: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type PrRecordType =
  | 'pr_commitment'
  | 'pr_evaluation'
  | 'pr_speaker'
  | 'pr_agreement'
  | 'pr_correspondence';

export interface PrRecord {
  id: string;
  committeeId: 'pr';
  recordType: PrRecordType;
  title: string;
  status: string;
  partnerId?: string;
  orgName?: string;
  contactName?: string;
  contactInfo?: string;
  refNumber?: string;
  direction?: 'outgoing' | 'incoming';
  recordDate?: string;
  expiryDate?: string;
  linkUrl?: string;
  rating?: number;
  details?: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}
