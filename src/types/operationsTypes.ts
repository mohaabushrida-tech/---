/**
 * تعريفات البيانات وأنواع TypeScript
 * أبرز الصادرات: TaskCapability، TaskStatus، TaskPriority، TaskMilestone، EventCategory
 */
import type { DepartmentName } from './authRbacTypes';
import type { NavSection } from './homeBrandTypes';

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

export type NewsPublicationStatus =
  | 'draft'
  | 'scheduled'
  | 'published'
  | 'archived';

export interface NewsPost {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: NewsCategory;
  publicationStatus?: NewsPublicationStatus;
  publishAt?: string;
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
  waitlistCount?: number;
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

export type InitiativeApplicationStatus =
  | 'pending'
  | 'waitlisted'
  | 'active'
  | 'rejected'
  | 'ended';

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
  waitlistPosition?: number;
  promotedAt?: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  certificateCode?: string;
  certificateIssuedAt?: string;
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
  waitlistPosition?: number;
  promotedAt?: string;
  attended?: boolean;
  attendanceBySession?: Record<string, ActivitySessionAttendanceRecord>;
  certificateCode?: string;
  certificateIssuedAt?: string;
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

export type FacultyInquiryTrack = 'faculty' | 'general';

export type FacultyInquiryCategory =
  | 'academic_announcement'
  | 'event_coordination'
  | 'resource_review'
  | 'general_inquiry';

export type FacultyInquiryStatus = 'new' | 'in_review' | 'answered' | 'archived';

export interface FacultyInquiry {
  id: string;
  track: FacultyInquiryTrack;
  category: FacultyInquiryCategory;
  subject: string;
  details: string;
  requesterName: string;
  department?: string;
  requesterEmail?: string;
  requesterPhone?: string;
  preferredDate?: string;
  locationNote?: string;
  trackerKey: string;
  status: FacultyInquiryStatus;
  responseNote?: string;
  handledByUid?: string;
  submitterUid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FacultyInquiryTracker {
  id: string;
  inquiryId: string;
  track: FacultyInquiryTrack;
  category: FacultyInquiryCategory;
  subject: string;
  status: FacultyInquiryStatus;
  responseNote?: string;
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

export interface EventPublicFeedbackHighlight {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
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
  waitlistCount?: number;
  ratingSum?: number;
  ratingCount?: number;
  publicFeedbackHighlights?: EventPublicFeedbackHighlight[];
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
  rsvpStatus?: 'confirmed' | 'waitlisted';
  promotedAt?: string;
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
  status: 'active' | 'waitlisted' | 'cancelled';
  promotedAt?: string;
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
