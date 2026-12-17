import type {
  AcademicEvent,
  ArchiveDocument,
  Committee,
  Initiative,
  InitiativeApplication,
  MemberDirectoryEntry,
  PermissionKey,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import type { MonthlyPerformanceReport } from '../../utils/metrics';
import { PRINT_FORMAT_SPECS, type PrintFormatId } from '../../utils/printSystem';
import type { OfficialTemplateTabId } from '../../utils/rbac';
import type { PaperPresetState } from '../TemplatePrintToolbar';

export interface OfficialTemplatesSectionProps {
  userUid: string | null;
  userRole: UserRole;
  userCommitteeId?: string | null;
  grantedPermissions: PermissionKey[];
  committees: Committee[];
  events?: AcademicEvent[];
  archiveDocs: ArchiveDocument[];
  unionSettings?: UnionSettings;
  departments?: string[];
  taskForces?: TaskForce[];
  initiatives?: Initiative[];
  safetyValveGovernance?: SafetyValveGovernance | null;
  allUsers?: UserProfile[];
  allRoles?: RoleAssignment[];
  memberDirectory?: MemberDirectoryEntry[];
  initiativeApplications?: InitiativeApplication[];
  report?: MonthlyPerformanceReport | null;
  presidentName?: string;
  onRequireAuth: () => void;
}

export type OfficialTab = OfficialTemplateTabId;

export interface TemplateBrandMeta {
  resolvedUnionName: string;
  resolvedUnionCode: string;
  resolvedInstitution: string;
  resolvedUniversity: string;
  resolvedEmail: string;
  presidentName: string;
}

export function makeDefaultPaper(format: PrintFormatId): PaperPresetState {
  const spec = PRINT_FORMAT_SPECS[format];
  return {
    format,
    custom: {
      widthMm: spec.widthMm,
      heightMm: spec.heightMm,
      marginMm: spec.defaultMarginMm,
      scalePercent: 100,
    },
  };
}
