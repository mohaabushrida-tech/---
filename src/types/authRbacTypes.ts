/**
 * تعريفات البيانات وأنواع TypeScript
 * أبرز الصادرات: UserRole، PermissionKey، MembershipStatus، EmailNotificationDeliveryStatus، EmailNotificationRecord
 */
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
