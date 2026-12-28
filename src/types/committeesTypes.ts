/**
 * تعريفات البيانات وأنواع TypeScript
 * أبرز الصادرات: Committee، TaskForce، CommitteeResourceKind، CommitteeResourceStatus، AcademicResourceType
 */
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
  instructorName?: string;
  resourceType?: AcademicResourceType;
  contributorName?: string;
  isStudentSuggestion?: boolean;
  status: CommitteeResourceStatus;
  notes?: string;
  reviewNote?: string;
  academicallyReviewed?: boolean;
  reviewedByName?: string;
  reviewedAt?: string;
  brokenLinkFlag?: boolean;
  brokenLinkNote?: string;
  brokenLinkReportedAt?: string;
  brokenLinkReportedByUid?: string;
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
