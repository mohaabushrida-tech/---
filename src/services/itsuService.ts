import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  LEGACY_DEMO_SEED_IDS,
  SEED_COMMITTEES,
  SEED_UNION_SETTINGS,
} from '../data/seedData';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AcademicEvent,
  ArchiveDocument,
  AuditLogEntry,
  BrandIdentityConfig,
  BudgetEntry,
  CardVerification,
  Committee,
  CouncilProfile,
  CouncilTask,
  DepartmentName,
  EmailNotificationDeliveryStatus,
  EmailNotificationRecord,
  EventRsvp,
  ForumReply,
  ForumThread,
  Initiative,
  InitiativeApplication,
  InitiativeApplicationStatus,
  InitiativeFormField,
  InitiativePass,
  InitiativeStatus,
  LostCardRequest,
  MediaPhoto,
  MemberDirectoryEntry,
  MembershipStatus,
  NewsPost,
  NotificationItem,
  PermissionKey,
  ProfileChangeRequest,
  ReplacementPhotoChoice,
  RoleAssignment,
  SafetyValveGovernance,
  SupportMessage,
  SupportTicket,
  SupportTracker,
  TaskComment,
  TaskForce,
  TaskStatus,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import {
  generateInitiativeCardNumber,
  generateMembershipCardNumber,
  generateReplacementCardNumber,
} from '../utils/metrics';
import { buildMembershipStatusEmailPayload } from '../utils/emailNotifications';
import {
  extractCardCodeFromQrPayload,
  isValidCardCodeFormat,
  parseBulkCardCodes,
  type BulkCardVerificationItem,
} from '../utils/cardVerification';
import {
  DEFAULT_DEPARTMENTS,
  evaluateSafetyValveVoteQuorum,
  getRoleLabel,
  isBootstrappedAdminEmail,
  normalizeStudentId,
  normalizeUsername,
  type SafetyValveElector,
} from '../utils/rbac';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

const LEGACY_ID_SETS = {
  events: new Set(LEGACY_DEMO_SEED_IDS.events),
  tasks: new Set(LEGACY_DEMO_SEED_IDS.tasks),
  media_gallery: new Set(LEGACY_DEMO_SEED_IDS.media_gallery),
  archive_docs: new Set(LEGACY_DEMO_SEED_IDS.archive_docs),
  notifications: new Set(LEGACY_DEMO_SEED_IDS.notifications),
  task_forces: new Set(LEGACY_DEMO_SEED_IDS.task_forces),
  council_profiles: new Set(LEGACY_DEMO_SEED_IDS.council_profiles),
  initiatives: new Set(LEGACY_DEMO_SEED_IDS.initiatives),
  forum_threads: new Set(Object.keys(LEGACY_DEMO_SEED_IDS.forum_threads)),
};

export function subscribePublicData(callbacks: {
  onCommittees: (items: Committee[]) => void;
  onMediaGallery: (items: MediaPhoto[]) => void;
  onEvents: (items: AcademicEvent[]) => void;
  onPublicNotifications: (items: NotificationItem[]) => void;
  onUnionSettings?: (settings: UnionSettings) => void;
  onInitiatives?: (items: Initiative[]) => void;
  onCouncilProfiles?: (items: CouncilProfile[]) => void;
  onNewsPosts?: (items: NewsPost[]) => void;
  onForumThreads?: (items: ForumThread[]) => void;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, 'committees'), orderBy('order', 'asc')),
      (snap) => {
        if (!snap.empty) {
          callbacks.onCommittees(
            snap.docs.map((d) => {
              const raw = d.data() as Committee;
              return { ...raw, isActive: raw.isActive !== false };
            })
          );
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'committees')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'media_gallery'), orderBy('createdAt', 'desc')),
      (snap) => {
        callbacks.onMediaGallery(
          snap.docs
            .filter((d) => !LEGACY_ID_SETS.media_gallery.has(d.id))
            .map((d) => {
              const raw = d.data();
              return {
                ...(raw as MediaPhoto),
                createdAt: toIsoString(raw.createdAt),
              };
            })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'media_gallery')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'events'), orderBy('createdAt', 'desc')),
      (snap) => {
        callbacks.onEvents(
          snap.docs
            .filter((d) => !LEGACY_ID_SETS.events.has(d.id))
            .map((d) => {
              const raw = d.data();
              return {
                ...(raw as AcademicEvent),
                createdAt: toIsoString(raw.createdAt),
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'events')
    )
  );

  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'notifications'),
        where('targetAudience', '==', 'all_students'),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        callbacks.onPublicNotifications(
          snap.docs
            .filter((d) => !LEGACY_ID_SETS.notifications.has(d.id))
            .map((d) => {
              const raw = d.data();
              return {
                ...(raw as NotificationItem),
                createdAt: toIsoString(raw.createdAt),
              };
            })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    )
  );

  if (callbacks.onUnionSettings) {
    const onUnionSettings = callbacks.onUnionSettings;
    unsubs.push(
      onSnapshot(
        doc(db, 'union_settings', 'general'),
        (snap) => {
          if (snap.exists()) {
            const raw = snap.data();
            onUnionSettings({
              ...(raw as UnionSettings),
              updatedAt: toIsoString(raw.updatedAt),
            });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'union_settings/general')
      )
    );
  }

  if (callbacks.onInitiatives) {
    const onInitiatives = callbacks.onInitiatives;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'initiatives'), orderBy('createdAt', 'desc')),
        (snap) => {
          onInitiatives(
            snap.docs
              .filter((d) => !LEGACY_ID_SETS.initiatives.has(d.id))
              .map((d) => {
                const raw = d.data();
                return {
                  ...(raw as Initiative),
                  createdAt: toIsoString(raw.createdAt),
                  updatedAt: toIsoString(raw.updatedAt),
                };
              })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'initiatives')
      )
    );
  }

  if (callbacks.onCouncilProfiles) {
    const onCouncilProfiles = callbacks.onCouncilProfiles;
    unsubs.push(
      onSnapshot(
        collection(db, 'council_profiles'),
        (snap) => {
          onCouncilProfiles(
            snap.docs
              .filter((d) => !LEGACY_ID_SETS.council_profiles.has(d.id))
              .map((d) => d.data() as CouncilProfile)
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'council_profiles')
      )
    );
  }

  if (callbacks.onNewsPosts) {
    const onNewsPosts = callbacks.onNewsPosts;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'news_posts'), orderBy('createdAt', 'desc')),
        (snap) => {
          onNewsPosts(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as NewsPost),
                createdAt: toIsoString(raw.createdAt),
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'news_posts')
      )
    );
  }

  if (callbacks.onForumThreads) {
    const onForumThreads = callbacks.onForumThreads;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'forum_threads'), orderBy('createdAt', 'desc')),
        (snap) => {
          onForumThreads(
            snap.docs
              .filter((d) => !LEGACY_ID_SETS.forum_threads.has(d.id))
              .map((d) => {
                const raw = d.data();
                return {
                  ...(raw as ForumThread),
                  createdAt: toIsoString(raw.createdAt),
                  updatedAt: toIsoString(raw.updatedAt),
                };
              })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'forum_threads')
      )
    );
  }

  return unsubs;
}

export function subscribeUserInitiativeApplications(
  uid: string,
  onApplications: (items: InitiativeApplication[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'initiative_applications'), where('applicantUid', '==', uid)),
    (snap) => {
      onApplications(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as InitiativeApplication),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'initiative_applications')
  );
}

export function subscribeAllInitiativeApplications(
  onApplications: (items: InitiativeApplication[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'initiative_applications'), orderBy('createdAt', 'desc')),
    (snap) => {
      onApplications(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as InitiativeApplication),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'initiative_applications')
  );
}

export function subscribeScopedInitiativeNotifications(
  initiativeIds: string[],
  onNotifications: (items: NotificationItem[]) => void
): Unsubscribe {
  const uniqueIds = Array.from(new Set(initiativeIds.filter(Boolean))).slice(0, 10);
  if (uniqueIds.length === 0) {
    onNotifications([]);
    return () => {};
  }
  return onSnapshot(
    query(
      collection(db, 'notifications'),
      where('targetAudience', '==', 'initiative_participants'),
      where('initiativeId', 'in', uniqueIds)
    ),
    (snap) => {
      const items = snap.docs
        .filter((d) => !LEGACY_ID_SETS.notifications.has(d.id))
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as NotificationItem),
            createdAt: toIsoString(raw.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onNotifications(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export function subscribeCouncilNotifications(
  onNotifications: (items: NotificationItem[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'notifications'), orderBy('createdAt', 'desc')),
    (snap) => {
      onNotifications(
        snap.docs
          .filter((d) => !LEGACY_ID_SETS.notifications.has(d.id))
          .map((d) => {
            const raw = d.data();
            return {
              ...(raw as NotificationItem),
              createdAt: toIsoString(raw.createdAt),
            };
          })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export function subscribeMemberWorkspaceData(params: {
  onCouncilProfiles?: (items: CouncilProfile[]) => void;
  onForumThreads?: (items: ForumThread[]) => void;
  onTaskForces: (items: TaskForce[]) => void;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  if (params.onCouncilProfiles) {
    const onCouncilProfiles = params.onCouncilProfiles;
    unsubs.push(
      onSnapshot(
        collection(db, 'council_profiles'),
        (snap) => {
          onCouncilProfiles(
            snap.docs
              .filter((d) => !LEGACY_ID_SETS.council_profiles.has(d.id))
              .map((d) => d.data() as CouncilProfile)
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'council_profiles')
      )
    );
  }

  if (params.onForumThreads) {
    const onForumThreads = params.onForumThreads;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'forum_threads'), orderBy('createdAt', 'desc')),
        (snap) => {
          onForumThreads(
            snap.docs
              .filter((d) => !LEGACY_ID_SETS.forum_threads.has(d.id))
              .map((d) => {
                const raw = d.data();
                return {
                  ...(raw as ForumThread),
                  createdAt: toIsoString(raw.createdAt),
                  updatedAt: toIsoString(raw.updatedAt),
                };
              })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'forum_threads')
      )
    );
  }

  unsubs.push(
    onSnapshot(
      query(collection(db, 'task_forces'), orderBy('createdAt', 'desc')),
      (snap) => {
        params.onTaskForces(
          snap.docs
            .filter((d) => !LEGACY_ID_SETS.task_forces.has(d.id))
            .map((d) => {
              const raw = d.data();
              return {
                ...(raw as TaskForce),
                createdAt: toIsoString(raw.createdAt),
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'task_forces')
    )
  );

  return unsubs;
}

export function subscribeUserSupportTickets(params: {
  uid: string;
  canManageSupport: boolean;
  supportScope?: 'all' | 'male_affairs' | 'female_affairs' | 'none';
  onSupportTickets: (items: SupportTicket[]) => void;
}): Unsubscribe {
  const scope = params.supportScope ?? (params.canManageSupport ? 'all' : 'none');
  const ticketsQuery =
    scope === 'all'
      ? query(collection(db, 'support_tickets'), orderBy('createdAt', 'desc'))
      : scope === 'male_affairs' || scope === 'female_affairs'
        ? query(collection(db, 'support_tickets'), where('channelType', '==', scope))
        : query(collection(db, 'support_tickets'), where('submitterUid', '==', params.uid));

  return onSnapshot(
    ticketsQuery,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as SupportTicket),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      params.onSupportTickets(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'support_tickets')
  );
}

export function subscribeCouncilTasks(
  onTasks: (items: CouncilTask[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'tasks'), orderBy('createdAt', 'desc')),
    (snap) => {
      onTasks(
        snap.docs
          .filter((d) => !LEGACY_ID_SETS.tasks.has(d.id))
          .map((d) => {
            const raw = d.data();
            return {
              ...(raw as CouncilTask),
              createdAt: toIsoString(raw.createdAt),
              updatedAt: toIsoString(raw.updatedAt),
            };
          })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
  );
}

export function subscribeOfficialArchive(
  onArchiveDocs: (items: ArchiveDocument[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'archive_docs'), orderBy('createdAt', 'desc')),
    (snap) => {
      onArchiveDocs(
        snap.docs
          .filter((d) => !LEGACY_ID_SETS.archive_docs.has(d.id))
          .map((d) => {
            const raw = d.data();
            return {
              ...(raw as ArchiveDocument),
              createdAt: toIsoString(raw.createdAt),
            };
          })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'archive_docs')
  );
}

export function subscribeExecutiveAdminData(callbacks: {
  onAllUsers: (items: UserProfile[]) => void;
  onAllRoles: (items: RoleAssignment[]) => void;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      collection(db, 'users'),
      (snap) => {
        callbacks.onAllUsers(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as UserProfile),
              createdAt: toIsoString(raw.createdAt),
              updatedAt: toIsoString(raw.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'roles'),
      (snap) => {
        callbacks.onAllRoles(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as RoleAssignment),
              ...(raw.lastActiveAt ? { lastActiveAt: toIsoString(raw.lastActiveAt) } : {}),
              updatedAt: toIsoString(raw.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'roles')
    )
  );

  return unsubs;
}

export function subscribeAllRoles(
  onAllRoles: (items: RoleAssignment[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'roles'),
    (snap) => {
      onAllRoles(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as RoleAssignment),
            ...(raw.lastActiveAt ? { lastActiveAt: toIsoString(raw.lastActiveAt) } : {}),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'roles')
  );
}

export function subscribeSafetyValveGovernance(
  onGovernance: (gov: SafetyValveGovernance | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'union_governance', 'safety_valve'),
    (snap) => {
      if (!snap.exists()) {
        onGovernance(null);
        return;
      }
      const raw = snap.data();
      onGovernance({
        ...(raw as SafetyValveGovernance),
        updatedAt: toIsoString(raw.updatedAt),
      });
    },
    (err) => handleFirestoreError(err, OperationType.GET, 'union_governance/safety_valve')
  );
}

export function subscribeThreadReplies(
  threadId: string,
  onReplies: (items: ForumReply[]) => void
): Unsubscribe {
  const path = `forum_threads/${threadId}/replies`;
  return onSnapshot(
    query(collection(db, path), orderBy('createdAt', 'asc')),
    (snap) => {
      onReplies(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as ForumReply),
            createdAt: toIsoString(raw.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeMemberDirectory(
  onDirectory: (items: MemberDirectoryEntry[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'member_directory'),
    (snap) => {
      onDirectory(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as MemberDirectoryEntry),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'member_directory')
  );
}

export function subscribeAuditLogs(
  onLogs: (items: AuditLogEntry[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(120)),
    (snap) => {
      onLogs(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as AuditLogEntry),
            createdAt: toIsoString(raw.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
  );
}

export function subscribeBudgetEntries(
  onEntries: (items: BudgetEntry[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'budget_entries'), orderBy('createdAt', 'desc')),
    (snap) => {
      onEntries(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as BudgetEntry),
            createdAt: toIsoString(raw.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'budget_entries')
  );
}

export function subscribeTaskComments(
  taskId: string,
  onComments: (items: TaskComment[]) => void
): Unsubscribe {
  const path = `tasks/${taskId}/comments`;
  return onSnapshot(
    query(collection(db, path), orderBy('createdAt', 'asc')),
    (snap) => {
      onComments(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as TaskComment),
            createdAt: toIsoString(raw.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function recordAuditLog(params: {
  action: string;
  actorUid?: string | null;
  actorName?: string | null;
  targetLabel: string;
  details?: string;
}): Promise<void> {
  const actorUid = params.actorUid || auth.currentUser?.uid;
  if (!actorUid) return;
  const actorName =
    (params.actorName?.trim() || auth.currentUser?.displayName?.trim() || 'مسؤول الاتحاد').slice(
      0,
      120
    );
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      id,
      action: params.action.trim().slice(0, 100),
      actorUid,
      actorName,
      targetLabel: params.targetLabel.trim().slice(0, 160),
      ...(params.details?.trim() ? { details: params.details.trim().slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit trail so primary governance operations never fail
  }
}

export async function syncMemberDirectoryEntry(params: {
  uid: string;
  fullName: string;
  department: DepartmentName;
  committeeInterest?: string;
  role: UserRole;
  membershipStatus: MembershipStatus;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'member_directory', params.uid), {
      uid: params.uid,
      fullName: params.fullName.trim().slice(0, 120),
      department: params.department.trim().slice(0, 80),
      committeeInterest: (params.committeeInterest ?? '').trim().slice(0, 80),
      role: params.role,
      membershipStatus: params.membershipStatus,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking directory mirror sync
  }
}

export async function backfillMemberDirectory(
  users: UserProfile[],
  roles: RoleAssignment[]
): Promise<number> {
  const roleMap = new Map(roles.map((r) => [r.uid, r.role]));
  const activeUsers = users.filter((u) => u.membershipStatus === 'active');
  let synced = 0;
  for (const u of activeUsers) {
    await syncMemberDirectoryEntry({
      uid: u.uid,
      fullName: u.fullName,
      department: u.department,
      committeeInterest: u.committeeInterest,
      role: roleMap.get(u.uid) ?? 'student',
      membershipStatus: u.membershipStatus,
    });
    synced += 1;
  }
  return synced;
}

async function deleteDocIfExists(path: string): Promise<boolean> {
  const segments = path.split('/');
  const ref = doc(db, segments[0], ...segments.slice(1));
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return false;
  }
  await deleteDoc(ref);
  return true;
}

export async function purgeLegacyDemoSeedData(uid: string): Promise<number> {
  let deletedCount = 0;

  const collectionsToClean: [string, string[]][] = [
    ['events', LEGACY_DEMO_SEED_IDS.events],
    ['tasks', LEGACY_DEMO_SEED_IDS.tasks],
    ['media_gallery', LEGACY_DEMO_SEED_IDS.media_gallery],
    ['archive_docs', LEGACY_DEMO_SEED_IDS.archive_docs],
    ['notifications', LEGACY_DEMO_SEED_IDS.notifications],
    ['task_forces', LEGACY_DEMO_SEED_IDS.task_forces],
    ['council_profiles', LEGACY_DEMO_SEED_IDS.council_profiles],
    ['initiatives', LEGACY_DEMO_SEED_IDS.initiatives],
    ['card_verifications', LEGACY_DEMO_SEED_IDS.card_verifications],
  ];

  for (const [col, ids] of collectionsToClean) {
    for (const id of ids) {
      try {
        if (await deleteDocIfExists(`${col}/${id}`)) {
          deletedCount += 1;
        }
      } catch {
        // Ignore absent or protected items safely
      }
    }
  }

  for (const [threadId, replyIds] of Object.entries(LEGACY_DEMO_SEED_IDS.forum_threads)) {
    for (const repId of replyIds) {
      try {
        if (await deleteDocIfExists(`forum_threads/${threadId}/replies/${repId}`)) {
          deletedCount += 1;
        }
      } catch {
        // Ignore absent replies
      }
    }
    try {
      if (await deleteDocIfExists(`forum_threads/${threadId}`)) {
        deletedCount += 1;
      }
    } catch {
      // Ignore absent threads
    }
  }

  const settingsRef = doc(db, 'union_settings', 'general');
  const settingsSnap = await getDoc(settingsRef);
  if (settingsSnap.exists()) {
    await updateDoc(settingsRef, {
      demoDataPurged: true,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(settingsRef, {
      id: 'general',
      membershipRegistrationOpen: SEED_UNION_SETTINGS.membershipRegistrationOpen,
      membershipClosedReason: SEED_UNION_SETTINGS.membershipClosedReason ?? '',
      departments: DEFAULT_DEPARTMENTS,
      demoDataPurged: true,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  }

  return deletedCount;
}

export async function ensureInitialSeedForAdmin(uid: string, email?: string | null): Promise<void> {
  if (!isBootstrappedAdminEmail(email)) {
    return;
  }
  let currentStep = 'committees';
  try {
    const existingCommittees = await getDocs(collection(db, 'committees'));
    if (existingCommittees.empty) {
      const batch = writeBatch(db);
      for (const c of SEED_COMMITTEES) {
        batch.set(doc(db, 'committees', c.id), c);
      }
      await batch.commit();
    }

    currentStep = 'union_settings/general';
    const settingsRef = doc(db, 'union_settings', 'general');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        id: 'general',
        membershipRegistrationOpen: SEED_UNION_SETTINGS.membershipRegistrationOpen,
        membershipClosedReason: SEED_UNION_SETTINGS.membershipClosedReason ?? '',
        departments: DEFAULT_DEPARTMENTS,
        demoDataPurged: true,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = settingsSnap.data() as Partial<UnionSettings>;
      if (data.demoDataPurged !== true) {
        await purgeLegacyDemoSeedData(uid);
      }
      if (!Array.isArray(data.departments) || data.departments.length === 0) {
        await updateDoc(settingsRef, {
          departments: DEFAULT_DEPARTMENTS,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, currentStep);
  }
}

export async function ensureUserRoleDoc(
  uid: string,
  email?: string | null,
  displayName?: string | null
): Promise<RoleAssignment> {
  const roleRef = doc(db, 'roles', uid);
  const cleanName = displayName?.trim();
  try {
    const snap = await getDoc(roleRef);
    if (snap.exists()) {
      const data = snap.data() as RoleAssignment;
      if (data.role !== 'super_admin' && isBootstrappedAdminEmail(email)) {
        const superAdminsSnap = await getDocs(
          query(collection(db, 'roles'), where('role', '==', 'super_admin'))
        );
        const hasOtherSuperAdmin = superAdminsSnap.docs.some((d) => d.id !== uid);
        if (!hasOtherSuperAdmin) {
          await setDoc(roleRef, {
            uid,
            role: 'super_admin',
            ...(cleanName ? { displayName: cleanName } : data.displayName ? { displayName: data.displayName } : {}),
            grantedPermissions: data.grantedPermissions ?? [],
            assignedBy: uid,
            lastActiveAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return {
            ...data,
            role: 'super_admin',
            ...(cleanName ? { displayName: cleanName } : {}),
            lastActiveAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        }
      }
      return {
        ...data,
        ...(data.lastActiveAt ? { lastActiveAt: toIsoString(data.lastActiveAt) } : {}),
        updatedAt: toIsoString(data.updatedAt),
      };
    }
    const defaultRole: UserRole = isBootstrappedAdminEmail(email) ? 'super_admin' : 'student';
    await setDoc(roleRef, {
      uid,
      role: defaultRole,
      ...(cleanName ? { displayName: cleanName } : {}),
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      role: defaultRole,
      ...(cleanName ? { displayName: cleanName } : {}),
      grantedPermissions: [],
      lastActiveAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `roles/${uid}`);
  }
}

export async function touchUserActivity(
  uid: string,
  displayName?: string | null
): Promise<void> {
  const cleanName = displayName?.trim();
  try {
    await updateDoc(doc(db, 'roles', uid), {
      ...(cleanName ? { displayName: cleanName } : {}),
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking activity heartbeat
  }
}

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في إعدادات Firebase Auth (Sign-in method). يمكنك الدخول بحساب Google ريثما يتم تفعيله.';
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مسجل مسبقاً؛ يمكنك تسجيل الدخول باسم المستخدم أو البريد.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'بيانات الدخول غير صحيحة؛ تأكد من اسم المستخدم أو البريد والرمز السري.';
    case 'auth/weak-password':
      return 'الرمز السري ضعيف جداً؛ يرجى إدخال 6 خانات على الأقل.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صالحة.';
    case 'auth/too-many-requests':
      return 'تم تجاوز عدد المحاولات المسموح به مؤقتاً؛ يرجى الانتظار قليلاً ثم إعادة المحاولة.';
    default:
      return error instanceof Error ? error.message : 'تعذر إتمام عملية المصادقة.';
  }
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const normalized = normalizeUsername(username);
  if (!normalized) return false;
  const snap = await getDoc(doc(db, 'username_lookup', normalized));
  return !snap.exists();
}

export async function resolveEmailByUsername(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  const normalized = normalizeUsername(trimmed);
  const snap = await getDoc(doc(db, 'username_lookup', normalized));
  if (!snap.exists()) {
    throw new Error('اسم المستخدم غير مسجل في النظام.');
  }
  const data = snap.data() as { email?: string };
  if (!data.email) {
    throw new Error('تعذر العثور على البريد المرتبط باسم المستخدم.');
  }
  return data.email;
}

export async function signInWithUsernameOrEmail(
  identifier: string,
  password: string
): Promise<void> {
  try {
    const email = await resolveEmailByUsername(identifier);
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    if (error instanceof Error && error.message.includes('اسم المستخدم')) {
      throw error;
    }
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function sendPasswordResetForIdentifier(identifier: string): Promise<string> {
  try {
    const email = await resolveEmailByUsername(identifier);
    await sendPasswordResetEmail(auth, email);
    return email;
  } catch (error) {
    if (error instanceof Error && error.message.includes('اسم المستخدم')) {
      throw error;
    }
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function isStudentIdAvailable(studentId: string, currentUid?: string): Promise<boolean> {
  const normSid = normalizeStudentId(studentId);
  if (!normSid || normSid.length < 4 || normSid.length > 24 || !/^[A-Za-z0-9_\-]+$/.test(normSid)) {
    return false;
  }
  const snap = await getDoc(doc(db, 'student_id_lookup', normSid));
  if (!snap.exists()) return true;
  const data = snap.data() as { uid?: string };
  return Boolean(currentUid && data.uid === currentUid);
}

export async function registerMemberWithCredentials(params: {
  fullName: string;
  email: string;
  username: string;
  password: string;
  studentId: string;
  phone?: string;
  department: UserProfile['department'];
  semester: string;
  committeeInterest?: string;
}): Promise<void> {
  const normalizedUsername = normalizeUsername(params.username);
  const normalizedEmail = params.email.trim().toLowerCase();
  const normStudentId = normalizeStudentId(params.studentId);

  let available = false;
  try {
    available = await isUsernameAvailable(normalizedUsername);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `username_lookup/${normalizedUsername}`);
  }
  if (!available) {
    throw new Error('اسم المستخدم مستخدم بالفعل؛ يرجى اختيار اسم مستخدم آخر.');
  }

  let sidAvailable = false;
  try {
    sidAvailable = await isStudentIdAvailable(normStudentId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `student_id_lookup/${normStudentId}`);
  }
  if (!sidAvailable) {
    throw new Error('رقم القيد الجامعي مسجل لحساب آخر بالفعل.');
  }

  let uid = '';
  let tokenEmail = normalizedEmail;
  try {
    const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, params.password);
    uid = cred.user.uid;
    tokenEmail = cred.user.email ?? normalizedEmail;
    await updateProfile(cred.user, { displayName: params.fullName.trim() }).catch(() => {});
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }

  const isAdminUser = isBootstrappedAdminEmail(tokenEmail);
  const status: MembershipStatus = isAdminUser ? 'active' : 'pending';
  const initialCardNumber = isAdminUser
    ? generateMembershipCardNumber(normStudentId)
    : 'PENDING-0000';
  const cleanCommitteeInterest = (params.committeeInterest ?? '').trim().slice(0, 80);

  try {
    const roleRef = doc(db, 'roles', uid);
    const existingRole = await getDoc(roleRef);
    if (!existingRole.exists()) {
      await setDoc(roleRef, {
        uid,
        role: isAdminUser ? 'super_admin' : 'student',
        displayName: params.fullName.trim(),
        lastActiveAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(doc(db, 'username_lookup', normalizedUsername), {
      username: normalizedUsername,
      email: tokenEmail,
      uid,
      createdAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'student_id_lookup', normStudentId), {
      studentId: normStudentId,
      uid,
      createdAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'users', uid), {
      uid,
      fullName: params.fullName.trim(),
      email: tokenEmail,
      username: normalizedUsername,
      studentId: normStudentId,
      phone: (params.phone ?? '').trim(),
      department: params.department,
      semester: params.semester.trim(),
      committeeInterest: cleanCommitteeInterest,
      membershipStatus: status,
      cardNumber: initialCardNumber,
      cardRevision: 0,
      cardDelivered: false,
      readNotificationIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (isAdminUser) {
      await setDoc(doc(db, 'card_verifications', initialCardNumber), {
        cardNumber: initialCardNumber,
        uid,
        holderName: params.fullName.trim(),
        department: params.department,
        roleTitle: 'رئيس الاتحاد / المشرف العام',
        status: 'active',
        issuedYear: '2026 / 2027',
        updatedAt: serverTimestamp(),
      });
      await syncMemberDirectoryEntry({
        uid,
        fullName: params.fullName.trim(),
        department: params.department,
        committeeInterest: cleanCommitteeInterest,
        role: 'super_admin',
        membershipStatus: 'active',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function upsertStudentMembership(params: {
  uid: string;
  email: string;
  username?: string;
  fullName: string;
  studentId: string;
  phone?: string;
  department: UserProfile['department'];
  semester: string;
  committeeInterest?: string;
  cardNumber: string;
  isNew: boolean;
  isAdminUser: boolean;
}): Promise<void> {
  const userPath = `users/${params.uid}`;
  const cardPath = `card_verifications/${params.cardNumber}`;
  const normalizedUsername = params.username ? normalizeUsername(params.username) : '';
  const normStudentId = normalizeStudentId(params.studentId);
  const cleanCommitteeInterest = (params.committeeInterest ?? '').trim().slice(0, 80);

  try {
    if (params.isNew) {
      if (normalizedUsername) {
        const available = await isUsernameAvailable(normalizedUsername);
        if (!available) {
          throw new Error('اسم المستخدم مستخدم بالفعل؛ يرجى اختيار اسم مستخدم آخر.');
        }
        await setDoc(doc(db, 'username_lookup', normalizedUsername), {
          username: normalizedUsername,
          email: params.email.trim().toLowerCase(),
          uid: params.uid,
          createdAt: serverTimestamp(),
        });
      }

      const sidAvailable = await isStudentIdAvailable(normStudentId, params.uid);
      if (!sidAvailable) {
        throw new Error('رقم القيد الجامعي مسجل لحساب آخر بالفعل.');
      }
      await setDoc(doc(db, 'student_id_lookup', normStudentId), {
        studentId: normStudentId,
        uid: params.uid,
        createdAt: serverTimestamp(),
      });

      const status: MembershipStatus = params.isAdminUser ? 'active' : 'pending';
      const initialCardNumber = params.isAdminUser ? params.cardNumber : 'PENDING-0000';
      await setDoc(doc(db, 'users', params.uid), {
        uid: params.uid,
        fullName: params.fullName,
        email: params.email,
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        studentId: normStudentId,
        phone: params.phone ?? '',
        department: params.department,
        semester: params.semester,
        committeeInterest: cleanCommitteeInterest,
        membershipStatus: status,
        cardNumber: initialCardNumber,
        cardRevision: 0,
        cardDelivered: false,
        readNotificationIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (params.isAdminUser) {
        await setDoc(doc(db, 'card_verifications', initialCardNumber), {
          cardNumber: initialCardNumber,
          uid: params.uid,
          holderName: params.fullName,
          department: params.department,
          roleTitle: 'رئيس الاتحاد / المشرف العام',
          status: 'active',
          issuedYear: '2026 / 2027',
          updatedAt: serverTimestamp(),
        });
        await syncMemberDirectoryEntry({
          uid: params.uid,
          fullName: params.fullName,
          department: params.department,
          committeeInterest: cleanCommitteeInterest,
          role: 'super_admin',
          membershipStatus: 'active',
        });
      }
    } else {
      await updateDoc(doc(db, 'users', params.uid), {
        fullName: params.fullName,
        phone: params.phone ?? '',
        department: params.department,
        semester: params.semester,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('اسم المستخدم') || error.message.includes('رقم القيد'))
    ) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      params.isNew && params.isAdminUser ? `${userPath}|${cardPath}` : userPath
    );
  }
}

export async function resubmitRejectedMembership(params: {
  uid: string;
  fullName: string;
  studentId: string;
  phone?: string;
  department: UserProfile['department'];
  semester: string;
  committeeInterest?: string;
}): Promise<void> {
  const normSid = normalizeStudentId(params.studentId);
  try {
    const sidAvailable = await isStudentIdAvailable(normSid, params.uid);
    if (!sidAvailable) {
      throw new Error('رقم القيد الجامعي مسجل لحساب آخر بالفعل.');
    }
    await updateDoc(doc(db, 'users', params.uid), {
      fullName: params.fullName.trim(),
      studentId: normSid,
      phone: (params.phone ?? '').trim(),
      department: params.department,
      semester: params.semester.trim(),
      committeeInterest: (params.committeeInterest ?? '').trim().slice(0, 80),
      membershipStatus: 'pending',
      rejectionReason: '',
      cardNumber: 'PENDING-0000',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('رقم القيد')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.uid}`);
  }
}

export async function verifyMembershipCard(cardNumber: string): Promise<CardVerification | null> {
  const normalized = extractCardCodeFromQrPayload(cardNumber);
  if (!normalized || !isValidCardCodeFormat(normalized)) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'card_verifications', normalized));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return { ...(raw as CardVerification), updatedAt: toIsoString(raw.updatedAt) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `card_verifications/${normalized}`);
  }
}

export async function verifyMembershipCardsBatch(
  rawText: string
): Promise<BulkCardVerificationItem[]> {
  const codes = parseBulkCardCodes(rawText, 100);
  if (codes.length === 0) return [];

  const results: BulkCardVerificationItem[] = [];
  const CHUNK_SIZE = 15;

  for (let i = 0; i < codes.length; i += CHUNK_SIZE) {
    const slice = codes.slice(i, i + CHUNK_SIZE);
    const chunkOutcomes = await Promise.all(
      slice.map(async (code): Promise<BulkCardVerificationItem> => {
        if (!isValidCardCodeFormat(code)) {
          return {
            rawInput: code,
            normalizedCode: code,
            outcome: 'invalid_format',
            verification: null,
          };
        }
        try {
          const snap = await getDoc(doc(db, 'card_verifications', code));
          if (!snap.exists()) {
            return {
              rawInput: code,
              normalizedCode: code,
              outcome: 'not_found',
              verification: null,
            };
          }
          const raw = snap.data();
          const verification: CardVerification = {
            ...(raw as CardVerification),
            updatedAt: toIsoString(raw.updatedAt),
          };
          const outcome =
            verification.status === 'active'
              ? 'active'
              : verification.status === 'suspended'
                ? 'suspended'
                : 'revoked';
          return {
            rawInput: code,
            normalizedCode: code,
            outcome,
            verification,
          };
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `card_verifications/${code}`);
          return {
            rawInput: code,
            normalizedCode: code,
            outcome: 'not_found',
            verification: null,
          };
        }
      })
    );
    results.push(...chunkOutcomes);
  }

  return results;
}

export async function verifyInitiativePassDirect(
  initiativeId: string,
  studentId: string
): Promise<InitiativePass | null> {
  const normSid = normalizeStudentId(studentId);
  if (!initiativeId || !normSid) return null;
  const passId = `${initiativeId}__${normSid}`;
  try {
    const snap = await getDoc(doc(db, 'initiative_passes', passId));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return {
      ...(raw as InitiativePass),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `initiative_passes/${passId}`);
  }
}

export interface MembershipEmailDispatchResult {
  deliveryStatus: EmailNotificationDeliveryStatus;
  provider: string;
  errorMessage?: string;
}

export async function updateMembershipApproval(params: {
  targetUid: string;
  studentId: string;
  cardNumber: string;
  holderName: string;
  department: string;
  committeeInterest?: string;
  targetRole?: UserRole;
  roleTitle: string;
  status: MembershipStatus;
  rejectionReason?: string;
  recipientEmail?: string;
  triggeredByUid?: string;
}): Promise<{ emailResult?: MembershipEmailDispatchResult }> {
  let finalCardNumber = params.cardNumber || 'PENDING-0000';
  try {
    const hasIssuedCard =
      Boolean(params.cardNumber) &&
      params.cardNumber !== 'PENDING-0000' &&
      params.cardNumber !== 'PENDING-APPROVAL';
    finalCardNumber =
      params.status === 'active' && !hasIssuedCard
        ? generateMembershipCardNumber(params.studentId)
        : params.cardNumber || 'PENDING-0000';

    const finalCommitteeInterest = params.committeeInterest?.trim();
    await updateDoc(doc(db, 'users', params.targetUid), {
      membershipStatus: params.status,
      ...(params.status === 'active'
        ? {
            cardNumber: finalCardNumber,
            rejectionReason: '',
            ...(finalCommitteeInterest !== undefined
              ? { committeeInterest: finalCommitteeInterest.slice(0, 80) }
              : {}),
          }
        : params.status === 'rejected'
          ? { rejectionReason: (params.rejectionReason ?? '').trim() }
          : {}),
      updatedAt: serverTimestamp(),
    });

    if (params.status === 'active' || hasIssuedCard) {
      const cardRef = doc(db, 'card_verifications', finalCardNumber);
      const cardSnap = await getDoc(cardRef);
      if (cardSnap.exists()) {
        await updateDoc(cardRef, {
          status: params.status,
          updatedAt: serverTimestamp(),
        });
      } else if (params.status === 'active') {
        await setDoc(cardRef, {
          cardNumber: finalCardNumber,
          uid: params.targetUid,
          holderName: params.holderName,
          department: params.department,
          roleTitle: params.roleTitle,
          status: 'active',
          issuedYear: '2026 / 2027',
          updatedAt: serverTimestamp(),
        });
      }
    }

    await syncMemberDirectoryEntry({
      uid: params.targetUid,
      fullName: params.holderName,
      department: params.department,
      committeeInterest: finalCommitteeInterest ?? params.committeeInterest,
      role: params.targetRole ?? 'student',
      membershipStatus: params.status,
    });

    await recordAuditLog({
      action: `تحديث حالة طلب عضوية (${params.status})`,
      actorUid: params.triggeredByUid,
      targetLabel: `${params.holderName} (${params.studentId})`,
      details:
        params.status === 'active'
          ? `البطاقة: ${finalCardNumber}${finalCommitteeInterest ? ` | اللجنة: ${finalCommitteeInterest}` : ''}`
          : params.rejectionReason?.trim() || undefined,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUid}`);
  }

  if (
    (params.status === 'active' || params.status === 'rejected') &&
    params.recipientEmail?.trim() &&
    params.triggeredByUid
  ) {
    const cleanEmail = params.recipientEmail.trim();
    const decision = params.status;
    const payload = buildMembershipStatusEmailPayload({
      recipientEmail: cleanEmail,
      recipientName: params.holderName,
      studentId: params.studentId,
      status: decision,
      cardNumber: decision === 'active' ? finalCardNumber : undefined,
      rejectionReason: decision === 'rejected' ? params.rejectionReason?.trim() : undefined,
    });
    const emailNotifId = `email_${Date.now()}_${params.targetUid.slice(0, 6)}`;
    const emailDocRef = doc(db, 'email_notifications', emailNotifId);

    try {
      await setDoc(emailDocRef, {
        id: emailNotifId,
        recipientUid: params.targetUid,
        recipientEmail: cleanEmail,
        recipientName: params.holderName.trim(),
        studentId: params.studentId.trim(),
        membershipStatus: decision,
        ...(decision === 'active' ? { cardNumber: finalCardNumber } : {}),
        ...(decision === 'rejected' && params.rejectionReason?.trim()
          ? { rejectionReason: params.rejectionReason.trim().slice(0, 400) }
          : {}),
        subject: payload.subject.slice(0, 200),
        deliveryStatus: 'pending',
        triggeredByUid: params.triggeredByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Continue attempting API dispatch even if audit log creation failed
    }

    let emailResult: MembershipEmailDispatchResult = {
      deliveryStatus: 'failed',
      provider: 'api',
      errorMessage: 'تعذر الاتصال بخادم إرسال البريد.',
    };

    try {
      const idToken = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/notifications/membership-status-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({
          recipientEmail: cleanEmail,
          recipientName: params.holderName,
          studentId: params.studentId,
          status: decision,
          cardNumber: decision === 'active' ? finalCardNumber : undefined,
          rejectionReason: decision === 'rejected' ? params.rejectionReason?.trim() : undefined,
        }),
      });
      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        deliveryStatus?: EmailNotificationDeliveryStatus;
        provider?: string;
        error?: string;
        errorMessage?: string;
      } | null;

      if (response.ok && json?.ok && json.deliveryStatus) {
        emailResult = {
          deliveryStatus: json.deliveryStatus,
          provider: json.provider ?? 'none',
          ...(json.errorMessage ? { errorMessage: json.errorMessage.slice(0, 280) } : {}),
        };
      } else {
        emailResult = {
          deliveryStatus: 'failed',
          provider: json?.provider ?? 'api',
          errorMessage: (json?.error || `HTTP ${response.status}`).slice(0, 280),
        };
      }
    } catch (err) {
      emailResult = {
        deliveryStatus: 'failed',
        provider: 'api',
        errorMessage: (err instanceof Error ? err.message : 'Network error').slice(0, 280),
      };
    }

    try {
      await updateDoc(emailDocRef, {
        deliveryStatus: emailResult.deliveryStatus,
        deliveryProvider: emailResult.provider.slice(0, 40),
        ...(emailResult.errorMessage ? { errorMessage: emailResult.errorMessage.slice(0, 280) } : {}),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking audit status update
    }

    return { emailResult };
  }

  return {};
}

export function subscribeEmailNotifications(params: {
  uid: string;
  canManage: boolean;
  onEmailNotifications: (items: EmailNotificationRecord[]) => void;
}): Unsubscribe {
  const emailQuery = params.canManage
    ? query(collection(db, 'email_notifications'), orderBy('createdAt', 'desc'))
    : query(
        collection(db, 'email_notifications'),
        where('recipientUid', '==', params.uid)
      );

  return onSnapshot(
    emailQuery,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as EmailNotificationRecord),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      params.onEmailNotifications(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'email_notifications')
  );
}

export async function assignUserRoleAndPermissions(params: {
  targetUid: string;
  targetName?: string;
  targetDepartment?: DepartmentName;
  targetCommitteeInterest?: string;
  targetMembershipStatus?: MembershipStatus;
  role: UserRole;
  grantedPermissions: PermissionKey[];
  committeeId?: string;
  assignedByUid: string;
  handoffToUid?: string;
}): Promise<void> {
  try {
    let resolvedHandoffToUid = params.handoffToUid;
    const currentSnap = await getDoc(doc(db, 'roles', params.targetUid));
    if (params.role !== 'super_admin') {
      const currentRole = currentSnap.exists()
        ? (currentSnap.data() as RoleAssignment).role
        : 'student';
      if (currentRole === 'super_admin') {
        const superAdminsSnap = await getDocs(
          query(collection(db, 'roles'), where('role', '==', 'super_admin'))
        );
        const otherSuperAdmin = superAdminsSnap.docs.find((d) => d.id !== params.targetUid);
        if (!otherSuperAdmin) {
          throw new Error(
            'لا يمكن تغيير منصب «رئيس الاتحاد» أو التنازل عنه إلا بعد منح صفة «رئيس الاتحاد / المشرف العام» لحساب آخر أولاً.'
          );
        }
        resolvedHandoffToUid = otherSuperAdmin.id;
      }
    }

    await setDoc(doc(db, 'roles', params.targetUid), {
      uid: params.targetUid,
      role: params.role,
      ...(currentSnap.exists() && (currentSnap.data() as RoleAssignment).displayName
        ? { displayName: (currentSnap.data() as RoleAssignment).displayName }
        : params.targetName
          ? { displayName: params.targetName.trim() }
          : {}),
      grantedPermissions: params.grantedPermissions,
      ...(params.committeeId?.trim() ? { committeeId: params.committeeId.trim() } : {}),
      assignedBy: params.assignedByUid,
      ...(resolvedHandoffToUid ? { handoffToUid: resolvedHandoffToUid } : {}),
      updatedAt: serverTimestamp(),
    });

    if (params.targetName && params.targetDepartment) {
      await syncMemberDirectoryEntry({
        uid: params.targetUid,
        fullName: params.targetName,
        department: params.targetDepartment,
        committeeInterest: params.targetCommitteeInterest,
        role: params.role,
        membershipStatus: params.targetMembershipStatus ?? 'active',
      });
    }

    await recordAuditLog({
      action: `تحديث الدور الإداري (${getRoleLabel(params.role)})`,
      actorUid: params.assignedByUid,
      targetLabel: params.targetName || params.targetUid,
      details: `صلاحيات: ${params.grantedPermissions.length}${params.committeeId ? ` | اللجنة: ${params.committeeId}` : ''}`,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('رئيس الاتحاد')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `roles/${params.targetUid}`);
  }
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateRandomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function saveSafetyValveGuardians(params: {
  primaryPresidentUid: string;
  selectedGuardianUids: string[];
  updatedByUid: string;
}): Promise<void> {
  const ref = doc(db, 'union_governance', 'safety_valve');
  try {
    const snap = await getDoc(ref);
    const prev = snap.exists() ? (snap.data() as Partial<SafetyValveGovernance>) : {};
    await setDoc(ref, {
      id: 'safety_valve',
      primaryPresidentUid: params.primaryPresidentUid,
      selectedGuardianUids: Array.from(new Set(params.selectedGuardianUids.filter(Boolean))).slice(0, 3),
      ...(prev.emergencySalt ? { emergencySalt: prev.emergencySalt } : {}),
      ...(prev.isRecoveryConfigured !== undefined ? { isRecoveryConfigured: prev.isRecoveryConfigured } : {}),
      ...(prev.activeVote !== undefined ? { activeVote: prev.activeVote } : {}),
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: 'تحديث حراس صمام الأمان الدستوري',
      actorUid: params.updatedByUid,
      targetLabel: `عدد الحراس: ${Math.min(3, new Set(params.selectedGuardianUids.filter(Boolean)).size)}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_governance/safety_valve');
  }
}

export async function setEmergencyRecoveryKey(params: {
  passphrase: string;
  primaryPresidentUid: string;
  updatedByUid: string;
}): Promise<void> {
  const secret = params.passphrase.trim();
  if (secret.length < 8 || secret.length > 128) {
    throw new Error('عبارة الاسترداد السرية يجب أن تكون بين 8 و128 خانة.');
  }
  const salt = generateRandomSalt();
  const hashHex = await sha256Hex(`${secret}:${salt}`);

  try {
    const valveRef = doc(db, 'union_governance', 'safety_valve');
    const valveSnap = await getDoc(valveRef);
    const prev = valveSnap.exists() ? (valveSnap.data() as Partial<SafetyValveGovernance>) : {};

    const batch = writeBatch(db);
    batch.set(doc(db, 'union_governance', 'emergency_key'), {
      id: 'emergency_key',
      salt,
      hashHex,
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
    batch.set(valveRef, {
      id: 'safety_valve',
      primaryPresidentUid: prev.primaryPresidentUid ?? params.primaryPresidentUid,
      selectedGuardianUids: prev.selectedGuardianUids ?? [],
      emergencySalt: salt,
      isRecoveryConfigured: true,
      ...(prev.activeVote !== undefined ? { activeVote: prev.activeVote } : {}),
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await recordAuditLog({
      action: 'تحديث مفتاح الاسترداد السري للرئيس',
      actorUid: params.updatedByUid,
      targetLabel: 'union_governance/emergency_key',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_governance/emergency_key');
  }
}

export async function castSafetyValveVote(params: {
  voterUid: string;
  proposedPresidentUid: string;
  proposedPresidentName: string;
  electors: SafetyValveElector[];
  currentGovernance: SafetyValveGovernance | null;
  primaryPresidentUid: string;
}): Promise<{ promoted: boolean; currentVotes: number; requiredVotes: number }> {
  const prevVote = params.currentGovernance?.activeVote;
  const sameCandidate = prevVote?.proposedPresidentUid === params.proposedPresidentUid;
  const nextVotes: Record<string, string> = {
    ...(sameCandidate ? prevVote?.votes ?? {} : {}),
    [params.voterUid]: params.proposedPresidentUid,
  };

  const quorum = evaluateSafetyValveVoteQuorum({
    electors: params.electors,
    votes: nextVotes,
    proposedPresidentUid: params.proposedPresidentUid,
  });

  const nextActiveVote = {
    proposedPresidentUid: params.proposedPresidentUid,
    proposedPresidentName: params.proposedPresidentName,
    openedByUid: sameCandidate && prevVote?.openedByUid ? prevVote.openedByUid : params.voterUid,
    openedAt: sameCandidate && prevVote?.openedAt ? prevVote.openedAt : new Date().toISOString(),
    votes: nextVotes,
  };

  try {
    const batch = writeBatch(db);
    const valveRef = doc(db, 'union_governance', 'safety_valve');
    if (params.currentGovernance) {
      batch.update(valveRef, {
        activeVote: nextActiveVote,
        updatedByUid: params.voterUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(valveRef, {
        id: 'safety_valve',
        primaryPresidentUid: params.primaryPresidentUid,
        selectedGuardianUids: [],
        activeVote: nextActiveVote,
        updatedByUid: params.voterUid,
        updatedAt: serverTimestamp(),
      });
    }

    if (quorum.reached) {
      batch.update(doc(db, 'roles', params.proposedPresidentUid), {
        role: 'super_admin',
        assignedBy: params.voterUid,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    await recordAuditLog({
      action: quorum.reached ? 'تنصيب رئيس بالتصويت الدستوري (صمام الأمان)' : 'تصويت في صمام الأمان',
      actorUid: params.voterUid,
      targetLabel: params.proposedPresidentName,
      details: `الأصوات: ${quorum.currentVotes}/${quorum.requiredVotes}`,
    });
    return {
      promoted: quorum.reached,
      currentVotes: quorum.currentVotes,
      requiredVotes: quorum.requiredVotes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_governance/safety_valve');
  }
}

export async function claimPresidentWithSecretKey(params: {
  uid: string;
  displayName?: string | null;
  passphrase: string;
}): Promise<void> {
  const secret = params.passphrase.trim();
  if (secret.length < 6) {
    throw new Error('يرجى إدخال رمز الاسترداد السري كاملاً.');
  }
  const roleRef = doc(db, 'roles', params.uid);
  const roleSnap = await getDoc(roleRef);
  const cleanName = params.displayName?.trim();

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'emergency_claims', params.uid), {
      uid: params.uid,
      secretAttempt: secret,
      createdAt: serverTimestamp(),
    });
    if (roleSnap.exists()) {
      const existing = roleSnap.data() as RoleAssignment;
      batch.update(roleRef, {
        role: 'super_admin',
        assignedBy: params.uid,
        ...(cleanName && !existing.displayName ? { displayName: cleanName } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(roleRef, {
        uid: params.uid,
        role: 'super_admin',
        ...(cleanName ? { displayName: cleanName } : {}),
        assignedBy: params.uid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await recordAuditLog({
      action: 'استرداد رئاسة الاتحاد بمفتاح الطوارئ',
      actorUid: params.uid,
      actorName: cleanName,
      targetLabel: cleanName || params.uid,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (msg.toLowerCase().includes('permission')) {
      throw new Error('الرمز السري للاسترداد غير صحيح أو لم يتم ضبط رمز طوارئ مسبقاً.');
    }
    handleFirestoreError(error, OperationType.WRITE, `emergency_claims/${params.uid}`);
  }
}

export async function createCommittee(params: {
  name: string;
  englishName: string;
  description: string;
  headName: string;
  plannedGoal: number;
  order: number;
}): Promise<void> {
  const id = `comm_${Date.now()}`;
  try {
    await setDoc(doc(db, 'committees', id), {
      id,
      name: params.name.trim(),
      englishName: params.englishName.trim(),
      description: params.description.trim(),
      headName: params.headName.trim(),
      plannedGoal: params.plannedGoal,
      order: params.order,
      isActive: true,
    });
    await recordAuditLog({
      action: 'إنشاء لجنة جديدة',
      targetLabel: params.name.trim(),
      details: `المنسق: ${params.headName.trim()}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `committees/${id}`);
  }
}

export async function updateCommittee(committee: Committee): Promise<void> {
  try {
    await setDoc(doc(db, 'committees', committee.id), {
      id: committee.id,
      name: committee.name.trim(),
      englishName: committee.englishName.trim(),
      description: committee.description.trim(),
      headName: committee.headName.trim(),
      plannedGoal: committee.plannedGoal,
      order: committee.order,
      isActive: committee.isActive,
    });
    await recordAuditLog({
      action: 'تحديث بيانات لجنة',
      targetLabel: committee.name.trim(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `committees/${committee.id}`);
  }
}

export async function deleteCommittee(committeeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'committees', committeeId));
    await recordAuditLog({
      action: 'حذف لجنة',
      targetLabel: committeeId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `committees/${committeeId}`);
  }
}

export async function createTaskForce(params: {
  title: string;
  coordinatorName: string;
  committeeId: string;
  committeeName: string;
  membersSummary: string;
}): Promise<void> {
  const id = `tf_${Date.now()}`;
  try {
    await setDoc(doc(db, 'task_forces', id), {
      id,
      title: params.title.trim(),
      coordinatorName: params.coordinatorName.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      membersSummary: params.membersSummary.trim(),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `task_forces/${id}`);
  }
}

export async function updateTaskForceStatus(
  tf: TaskForce,
  status: TaskForce['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'task_forces', tf.id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `task_forces/${tf.id}`);
  }
}

export async function deleteTaskForce(forceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'task_forces', forceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `task_forces/${forceId}`);
  }
}

export async function uploadMediaPhoto(params: {
  title: string;
  projectTag: string;
  caption: string;
  imageDataUrl: string;
  isFeaturedPublic: boolean;
  uploadedByUid: string;
  uploaderName: string;
}): Promise<void> {
  const id = `med_${Date.now()}`;
  try {
    await setDoc(doc(db, 'media_gallery', id), {
      id,
      title: params.title.trim(),
      projectTag: params.projectTag.trim(),
      caption: params.caption.trim(),
      imageDataUrl: params.imageDataUrl,
      isFeaturedPublic: params.isFeaturedPublic,
      uploadedByUid: params.uploadedByUid,
      uploaderName: params.uploaderName.trim(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media_gallery/${id}`);
  }
}

export async function updateMediaPhotoVisibility(
  photo: MediaPhoto,
  isFeaturedPublic: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'media_gallery', photo.id), {
      isFeaturedPublic,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `media_gallery/${photo.id}`);
  }
}

export async function deleteMediaPhoto(photoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media_gallery', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media_gallery/${photoId}`);
  }
}

export async function createSupportTicket(params: {
  channelType: SupportTicket['channelType'];
  subject: string;
  details: string;
  reporterName?: string;
  reporterContact?: string;
  submitterUid: string;
}): Promise<{ id: string; receiptCode: string; trackerKey: string }> {
  const id = `tkt_${Date.now()}`;
  const receiptCode = String(Math.floor(100000 + Math.random() * 900000));
  const trackerKey = `${id}__${receiptCode}`;
  try {
    await setDoc(doc(db, 'support_tickets', id), {
      id,
      channelType: params.channelType,
      subject: params.subject.trim(),
      details: params.details.trim(),
      ...(params.reporterName?.trim() ? { reporterName: params.reporterName.trim() } : {}),
      ...(params.reporterContact?.trim() ? { reporterContact: params.reporterContact.trim() } : {}),
      trackerKey,
      status: 'open',
      submitterUid: params.submitterUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'support_trackers', trackerKey), {
      id: trackerKey,
      ticketId: id,
      channelType: params.channelType,
      status: 'open',
      updatedAt: serverTimestamp(),
    });

    return { id, receiptCode, trackerKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `support_tickets/${id}`);
  }
}

export async function updateSupportTicketStatus(params: {
  ticketId: string;
  status: SupportTicket['status'];
  resolutionNote?: string;
  trackerKey?: string;
}): Promise<void> {
  try {
    const cleanNote = params.resolutionNote?.trim();
    await updateDoc(doc(db, 'support_tickets', params.ticketId), {
      status: params.status,
      ...(cleanNote ? { resolutionNote: cleanNote } : {}),
      updatedAt: serverTimestamp(),
    });

    let resolvedTrackerKey = params.trackerKey;
    if (!resolvedTrackerKey) {
      const snap = await getDoc(doc(db, 'support_tickets', params.ticketId));
      if (snap.exists()) {
        resolvedTrackerKey = (snap.data() as Partial<SupportTicket>).trackerKey;
      }
    }
    if (resolvedTrackerKey) {
      const trackerRef = doc(db, 'support_trackers', resolvedTrackerKey);
      const trackerSnap = await getDoc(trackerRef);
      if (trackerSnap.exists()) {
        await updateDoc(trackerRef, {
          status: params.status,
          ...(cleanNote ? { resolutionNote: cleanNote } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `support_tickets/${params.ticketId}`);
  }
}

export async function lookupSupportTracker(
  ticketId: string,
  receiptCode: string
): Promise<SupportTracker | null> {
  const cleanTicket = ticketId.trim();
  const cleanCode = receiptCode.trim().toUpperCase();
  if (!cleanTicket || !cleanCode) return null;
  const trackerKey = cleanTicket.includes('__') ? cleanTicket : `${cleanTicket}__${cleanCode}`;
  if (!/^[a-zA-Z0-9_\-]+$/.test(trackerKey)) return null;
  try {
    const snap = await getDoc(doc(db, 'support_trackers', trackerKey));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return {
      ...(raw as SupportTracker),
      messages: Array.isArray(raw.messages) ? (raw.messages as SupportMessage[]) : [],
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `support_trackers/${trackerKey}`);
  }
}

export function subscribeSupportTicketMessages(
  ticketId: string,
  onMessages: (items: SupportMessage[]) => void
): Unsubscribe {
  const path = `support_tickets/${ticketId}/messages`;
  return onSnapshot(
    query(collection(db, path), orderBy('createdAt', 'asc')),
    (snap) => {
      onMessages(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as SupportMessage),
            createdAt: toIsoString(raw.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function sendSupportMessage(params: {
  ticketId: string;
  trackerKey?: string;
  senderType: 'reporter' | 'officer';
  senderName: string;
  senderUid?: string;
  body: string;
}): Promise<SupportMessage> {
  const id = `smsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanName = params.senderName.trim().slice(0, 100) || (params.senderType === 'officer' ? 'وحدة شؤون الطلاب' : 'صاحب البلاغ');
  const cleanBody = params.body.trim().slice(0, 1200);
  const nowIso = new Date().toISOString();

  try {
    await setDoc(doc(db, `support_tickets/${params.ticketId}/messages`, id), {
      id,
      ticketId: params.ticketId,
      senderType: params.senderType,
      senderName: cleanName,
      ...(params.senderUid ? { senderUid: params.senderUid } : {}),
      ...(params.trackerKey ? { trackerKey: params.trackerKey } : {}),
      body: cleanBody,
      createdAt: serverTimestamp(),
    });

    let resolvedTrackerKey = params.trackerKey;
    if (!resolvedTrackerKey && params.senderType === 'officer') {
      const ticketSnap = await getDoc(doc(db, 'support_tickets', params.ticketId));
      if (ticketSnap.exists()) {
        resolvedTrackerKey = (ticketSnap.data() as Partial<SupportTicket>).trackerKey;
      }
    }

    if (resolvedTrackerKey) {
      const trackerRef = doc(db, 'support_trackers', resolvedTrackerKey);
      const trackerSnap = await getDoc(trackerRef);
      if (trackerSnap.exists()) {
        const trackerData = trackerSnap.data() as SupportTracker;
        const existingMsgs = Array.isArray(trackerData.messages) ? trackerData.messages : [];
        if (existingMsgs.length < 40) {
          const trackerMessage: SupportMessage = {
            id,
            ticketId: params.ticketId,
            senderType: params.senderType,
            senderName: cleanName,
            body: cleanBody,
            createdAt: nowIso,
          };
          await updateDoc(trackerRef, {
            messages: [...existingMsgs, trackerMessage],
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    return {
      id,
      ticketId: params.ticketId,
      senderType: params.senderType,
      senderName: cleanName,
      ...(params.senderUid ? { senderUid: params.senderUid } : {}),
      body: cleanBody,
      createdAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `support_tickets/${params.ticketId}/messages/${id}`);
  }
}

export async function createNewsPost(params: {
  title: string;
  summary: string;
  body: string;
  category: NewsPost['category'];
  committeeId: string;
  committeeName: string;
  isPinned: boolean;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
}): Promise<void> {
  const id = `news_${Date.now()}`;
  try {
    await setDoc(doc(db, 'news_posts', id), {
      id,
      title: params.title.trim(),
      summary: params.summary.trim(),
      body: params.body.trim(),
      category: params.category,
      committeeId: params.committeeId.trim() || 'presidency',
      committeeName: params.committeeName.trim(),
      isPinned: params.isPinned,
      authorUid: params.authorUid,
      authorName: params.authorName.trim(),
      authorRoleLabel: params.authorRoleLabel.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `news_posts/${id}`);
  }
}

export async function updateNewsPost(params: {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: NewsPost['category'];
  committeeId: string;
  committeeName: string;
  isPinned: boolean;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'news_posts', params.id), {
      title: params.title.trim(),
      summary: params.summary.trim(),
      body: params.body.trim(),
      category: params.category,
      committeeId: params.committeeId.trim() || 'presidency',
      committeeName: params.committeeName.trim(),
      isPinned: params.isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `news_posts/${params.id}`);
  }
}

export async function deleteNewsPost(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'news_posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `news_posts/${postId}`);
  }
}

export async function createAcademicEvent(params: {
  title: string;
  description: string;
  committeeId: string;
  committeeName: string;
  category: AcademicEvent['category'];
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  authorUid: string;
}): Promise<void> {
  const id = `evt_${Date.now()}`;
  const cleanTerm = params.termLabel?.trim();
  try {
    await setDoc(doc(db, 'events', id), {
      id,
      title: params.title,
      description: params.description,
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      category: params.category,
      dateLabel: params.dateLabel,
      location: params.location,
      capacity: params.capacity,
      attendeesCount: 0,
      ratingSum: 0,
      ratingCount: 0,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: 'upcoming',
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `events/${id}`);
  }
}

export async function updateAcademicEvent(event: {
  id: string;
  title: string;
  description: string;
  committeeId: string;
  committeeName: string;
  category: AcademicEvent['category'];
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  status: AcademicEvent['status'];
}): Promise<void> {
  const cleanTerm = event.termLabel?.trim();
  try {
    await updateDoc(doc(db, 'events', event.id), {
      title: event.title.trim(),
      description: event.description.trim(),
      committeeId: event.committeeId,
      committeeName: event.committeeName,
      category: event.category,
      dateLabel: event.dateLabel.trim(),
      location: event.location.trim(),
      capacity: event.capacity,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: event.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${event.id}`);
  }
}

export async function updateAcademicEventStatus(
  eventId: string,
  status: AcademicEvent['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'events', eventId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
  }
}

export async function deleteAcademicEvent(eventId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `events/${eventId}`);
  }
}

export async function fetchUserEventRsvpIds(
  uid: string,
  eventIds: string[]
): Promise<string[]> {
  if (!uid || eventIds.length === 0) return [];
  const results = await Promise.all(
    eventIds.map(async (eventId) => {
      try {
        const snap = await getDoc(doc(db, `events/${eventId}/rsvps`, uid));
        return snap.exists() ? eventId : null;
      } catch {
        return null;
      }
    })
  );
  return results.filter((id): id is string => Boolean(id));
}

export async function fetchAllEventRsvpsForMetrics(
  eventIds: string[]
): Promise<EventRsvp[]> {
  if (eventIds.length === 0) return [];
  const nested = await Promise.all(
    eventIds.map(async (eventId) => {
      try {
        const snap = await getDocs(collection(db, `events/${eventId}/rsvps`));
        return snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as EventRsvp),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
      } catch {
        return [];
      }
    })
  );
  return nested.flat();
}

export async function fetchEventRsvpsForAttendance(eventId: string): Promise<EventRsvp[]> {
  try {
    const snap = await getDocs(collection(db, `events/${eventId}/rsvps`));
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        ...(raw as EventRsvp),
        createdAt: toIsoString(raw.createdAt),
        updatedAt: toIsoString(raw.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `events/${eventId}/rsvps`);
  }
}

export async function toggleEventAttendance(
  eventId: string,
  uid: string,
  attended: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, `events/${eventId}/rsvps`, uid), {
      attended,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}/rsvps/${uid}`);
  }
}

export async function cancelEventRsvp(eventId: string, uid: string): Promise<void> {
  const rsvpRef = doc(db, `events/${eventId}/rsvps`, uid);
  const eventRef = doc(db, 'events', eventId);
  try {
    await runTransaction(db, async (tx) => {
      const [rsvpSnap, eventSnap] = await Promise.all([tx.get(rsvpRef), tx.get(eventRef)]);
      if (!rsvpSnap.exists()) return;
      const rsvpData = rsvpSnap.data() as Partial<EventRsvp>;
      tx.delete(rsvpRef);
      if (eventSnap.exists()) {
        const eventData = eventSnap.data() as Partial<AcademicEvent>;
        const prevAttendees = eventData.attendeesCount ?? 0;
        const prevSum = eventData.ratingSum ?? 0;
        const prevCount = eventData.ratingCount ?? 0;
        const prevRating = rsvpData.rating ?? 0;
        tx.update(eventRef, {
          attendeesCount: Math.max(0, prevAttendees - 1),
          ...(prevRating > 0
            ? {
                ratingSum: Math.max(0, prevSum - prevRating),
                ratingCount: Math.max(0, prevCount - 1),
              }
            : {}),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `events/${eventId}/rsvps/${uid}`);
  }
}

export async function submitEventRsvpOrRating(params: {
  eventId: string;
  uid: string;
  studentName: string;
  currentAttendeesCount: number;
  rating?: number;
  feedback?: string;
}): Promise<void> {
  const rsvpRef = doc(db, `events/${params.eventId}/rsvps`, params.uid);
  const eventRef = doc(db, 'events', params.eventId);
  try {
    await runTransaction(db, async (tx) => {
      const [rsvpSnap, eventSnap] = await Promise.all([tx.get(rsvpRef), tx.get(eventRef)]);
      if (!eventSnap.exists()) {
        throw new Error('تعذر العثور على الفعالية المطلوبة.');
      }
      const eventData = eventSnap.data() as Partial<AcademicEvent>;
      const liveAttendees = eventData.attendeesCount ?? params.currentAttendeesCount;
      const prevSum = eventData.ratingSum ?? 0;
      const prevCount = eventData.ratingCount ?? 0;

      if (!rsvpSnap.exists()) {
        const liveCapacity = eventData.capacity;
        if (typeof liveCapacity === 'number' && liveCapacity > 0 && liveAttendees >= liveCapacity) {
          throw new Error('عذراً، اكتملت المقاعد المتاحة لهذه الفعالية.');
        }

        tx.set(rsvpRef, {
          uid: params.uid,
          studentName: params.studentName,
          ...(params.rating ? { rating: params.rating } : {}),
          ...(params.feedback ? { feedback: params.feedback } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.update(eventRef, {
          attendeesCount: liveAttendees + 1,
          ...(params.rating
            ? { ratingSum: prevSum + params.rating, ratingCount: prevCount + 1 }
            : {}),
          updatedAt: serverTimestamp(),
        });
      } else if (params.rating) {
        const prevRating = (rsvpSnap.data() as Partial<EventRsvp>).rating ?? 0;
        tx.update(rsvpRef, {
          rating: params.rating,
          feedback: params.feedback ?? '',
          updatedAt: serverTimestamp(),
        });
        tx.update(eventRef, {
          ratingSum: Math.max(0, prevSum - prevRating + params.rating),
          ratingCount: prevCount + (prevRating > 0 ? 0 : 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('اكتملت المقاعد') || error.message.includes('تعذر العثور'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `events/${params.eventId}/rsvps/${params.uid}`);
  }
}

export async function createNotificationBroadcast(params: {
  title: string;
  body: string;
  category: NotificationItem['category'];
  targetAudience: NotificationItem['targetAudience'];
  initiativeId?: string;
  initiativeTitle?: string;
  authorUid: string;
  authorName: string;
  isUrgent: boolean;
}): Promise<void> {
  const id = `notif_${Date.now()}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      title: params.title,
      body: params.body,
      category: params.category,
      targetAudience: params.targetAudience,
      ...(params.targetAudience === 'initiative_participants' && params.initiativeId
        ? {
            initiativeId: params.initiativeId,
            ...(params.initiativeTitle ? { initiativeTitle: params.initiativeTitle } : {}),
          }
        : {}),
      authorUid: params.authorUid,
      authorName: params.authorName,
      isUrgent: params.isUrgent,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function updateMembershipRegistrationStatus(params: {
  isOpen: boolean;
  closedReason?: string;
  updatedByUid: string;
}): Promise<void> {
  const settingsRef = doc(db, 'union_settings', 'general');
  try {
    const existing = await getDoc(settingsRef);
    if (existing.exists()) {
      await updateDoc(settingsRef, {
        membershipRegistrationOpen: params.isOpen,
        membershipClosedReason: (params.closedReason ?? '').trim(),
        updatedByUid: params.updatedByUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(settingsRef, {
        id: 'general',
        membershipRegistrationOpen: params.isOpen,
        membershipClosedReason: (params.closedReason ?? '').trim(),
        departments: DEFAULT_DEPARTMENTS,
        demoDataPurged: true,
        updatedByUid: params.updatedByUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_settings/general');
  }
}

export async function updateUnionDepartments(params: {
  departments: string[];
  updatedByUid: string;
}): Promise<void> {
  const cleaned = params.departments
    .map((d) => d.trim())
    .filter((d) => d.length >= 2 && d.length <= 80);
  if (cleaned.length === 0) {
    throw new Error('يجب أن تحتوي الكلية على قسم علمي واحد على الأقل.');
  }
  const settingsRef = doc(db, 'union_settings', 'general');
  try {
    const existing = await getDoc(settingsRef);
    if (existing.exists()) {
      await updateDoc(settingsRef, {
        departments: cleaned,
        updatedByUid: params.updatedByUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(settingsRef, {
        id: 'general',
        membershipRegistrationOpen: true,
        membershipClosedReason: '',
        departments: cleaned,
        demoDataPurged: true,
        updatedByUid: params.updatedByUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_settings/general');
  }
}

export async function updateUnionTermSettings(params: {
  activeTermLabel: string;
  availableTerms: string[];
  updatedByUid: string;
}): Promise<void> {
  const cleanActive = params.activeTermLabel.trim().slice(0, 40);
  const cleanTerms = Array.from(
    new Set(
      [cleanActive, ...params.availableTerms]
        .map((t) => t.trim().slice(0, 40))
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 20);
  if (!cleanActive || cleanTerms.length === 0) {
    throw new Error('يرجى إدخال اسم فصل دراسي صالح.');
  }
  const settingsRef = doc(db, 'union_settings', 'general');
  try {
    await updateDoc(settingsRef, {
      activeTermLabel: cleanActive,
      availableTerms: cleanTerms,
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: 'تحديث الفصل الدراسي النشط',
      actorUid: params.updatedByUid,
      targetLabel: cleanActive,
      details: `الفصول المتاحة: ${cleanTerms.join('، ')}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}

export async function createInitiative(params: {
  title: string;
  category: Initiative['category'];
  description: string;
  committeeId: string;
  committeeName: string;
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  formFields: InitiativeFormField[];
  authorUid: string;
}): Promise<void> {
  const id = `ini_${Date.now()}`;
  const cleanTerm = params.termLabel?.trim();
  try {
    await setDoc(doc(db, 'initiatives', id), {
      id,
      title: params.title.trim(),
      category: params.category,
      description: params.description.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      dateLabel: params.dateLabel.trim(),
      location: params.location.trim(),
      capacity: params.capacity,
      acceptedCount: 0,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: 'open',
      formFields: params.formFields,
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `initiatives/${id}`);
  }
}

export async function updateInitiative(params: {
  id: string;
  title: string;
  category: Initiative['category'];
  description: string;
  committeeId: string;
  committeeName: string;
  dateLabel: string;
  location: string;
  capacity: number;
  termLabel?: string;
  status: InitiativeStatus;
  formFields: InitiativeFormField[];
}): Promise<void> {
  const cleanTerm = params.termLabel?.trim();
  try {
    await updateDoc(doc(db, 'initiatives', params.id), {
      title: params.title.trim(),
      category: params.category,
      description: params.description.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      dateLabel: params.dateLabel.trim(),
      location: params.location.trim(),
      capacity: params.capacity,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: params.status,
      formFields: params.formFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiatives/${params.id}`);
  }
}

export async function deleteInitiative(initiativeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'initiatives', initiativeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `initiatives/${initiativeId}`);
  }
}

export async function updateInitiativeStatus(
  initiativeId: string,
  status: InitiativeStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'initiatives', initiativeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiatives/${initiativeId}`);
  }
}

export async function submitAcademicInitiativeApplication(params: {
  initiative: Initiative;
  applicantUid: string | null;
  applicantName: string;
  phone: string;
  applicantEmail?: string;
  studentId: string;
  department?: DepartmentName;
  responses: Record<string, string>;
}): Promise<InitiativePass> {
  const normStudentId = normalizeStudentId(params.studentId);
  const id = `${params.initiative.id}__${normStudentId}`;
  const cleanName = params.applicantName.trim().replace(/\s+/g, ' ');
  const cleanPhone = params.phone.trim();
  const cleanEmail = params.applicantEmail?.trim();
  const cleanDept = params.department?.trim();

  const passSnap = await getDoc(doc(db, 'initiative_passes', id));
  if (passSnap.exists()) {
    throw new Error('تم تسجيل رقم القيد هذا مسبقاً في هذه المبادرة؛ يمكنك متابعة حالتك عبر الدخول بالرقم الأكاديمي.');
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'initiative_applications', id), {
      id,
      initiativeId: params.initiative.id,
      initiativeTitle: params.initiative.title,
      applicantUid: params.applicantUid || 'academic_guest',
      applicantName: cleanName,
      phone: cleanPhone,
      ...(cleanEmail ? { applicantEmail: cleanEmail } : {}),
      studentId: normStudentId,
      ...(cleanDept ? { department: cleanDept } : {}),
      responses: params.responses,
      status: 'pending',
      participantCardNumber: 'PENDING-INI',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'initiative_passes', id), {
      id,
      initiativeId: params.initiative.id,
      initiativeTitle: params.initiative.title,
      studentId: normStudentId,
      applicantName: cleanName,
      ...(cleanDept ? { department: cleanDept } : {}),
      status: 'pending',
      participantCardNumber: 'PENDING-INI',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    const nowIso = new Date().toISOString();
    return {
      id,
      initiativeId: params.initiative.id,
      initiativeTitle: params.initiative.title,
      studentId: normStudentId,
      applicantName: cleanName,
      ...(cleanDept ? { department: cleanDept } : {}),
      status: 'pending',
      participantCardNumber: 'PENDING-INI',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `initiative_applications/${id}`);
  }
}

export async function lookupPassesByAcademicId(
  studentId: string,
  initiatives: Initiative[]
): Promise<InitiativePass[]> {
  const normSid = normalizeStudentId(studentId);
  if (!normSid || initiatives.length === 0) return [];
  const results = await Promise.all(
    initiatives.map(async (ini) => {
      try {
        const snap = await getDoc(doc(db, 'initiative_passes', `${ini.id}__${normSid}`));
        if (!snap.exists()) return null;
        const raw = snap.data();
        return {
          ...(raw as InitiativePass),
          createdAt: toIsoString(raw.createdAt),
          updatedAt: toIsoString(raw.updatedAt),
        };
      } catch {
        return null;
      }
    })
  );
  return results.filter((p): p is InitiativePass => Boolean(p));
}

export async function reviewInitiativeApplication(params: {
  application: InitiativeApplication;
  status: InitiativeApplicationStatus;
  fallbackActiveCount?: number;
}): Promise<void> {
  const appRef = doc(db, 'initiative_applications', params.application.id);
  const passRef = doc(db, 'initiative_passes', params.application.id);
  const initRef = doc(db, 'initiatives', params.application.initiativeId);

  try {
    await runTransaction(db, async (tx) => {
      const [appSnap, passSnap, initSnap] = await Promise.all([
        tx.get(appRef),
        tx.get(passRef),
        tx.get(initRef),
      ]);

      const currentApp = appSnap.exists()
        ? (appSnap.data() as InitiativeApplication)
        : params.application;
      const prevStatus = currentApp.status;

      const hasIssuedPass =
        Boolean(currentApp.participantCardNumber) &&
        currentApp.participantCardNumber !== 'PENDING-INI';
      const nextCardNumber =
        params.status === 'active'
          ? hasIssuedPass
            ? currentApp.participantCardNumber
            : generateInitiativeCardNumber(
                currentApp.studentId,
                currentApp.initiativeId
              )
          : currentApp.participantCardNumber || 'PENDING-INI';

      if (initSnap.exists()) {
        const initData = initSnap.data() as Initiative;
        const baseAccepted =
          typeof initData.acceptedCount === 'number'
            ? initData.acceptedCount
            : (params.fallbackActiveCount ?? 0);
        let nextAccepted = baseAccepted;
        if (prevStatus !== 'active' && params.status === 'active') {
          if (initData.capacity > 0 && baseAccepted >= initData.capacity) {
            throw new Error('عذراً، اكتملت المقاعد المعتمدة لهذه المبادرة.');
          }
          nextAccepted = baseAccepted + 1;
        } else if (prevStatus === 'active' && params.status !== 'active') {
          nextAccepted = Math.max(0, baseAccepted - 1);
        }

        if (nextAccepted !== initData.acceptedCount) {
          tx.update(initRef, {
            acceptedCount: nextAccepted,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(appRef, {
        status: params.status,
        participantCardNumber: nextCardNumber,
        updatedAt: serverTimestamp(),
      });

      if (passSnap.exists()) {
        tx.update(passRef, {
          status: params.status,
          participantCardNumber: nextCardNumber,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('اكتملت المقاعد')) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `initiative_applications/${params.application.id}`
    );
  }
}

export async function toggleInitiativeAttendance(
  applicationId: string,
  attended: boolean
): Promise<void> {
  const appRef = doc(db, 'initiative_applications', applicationId);
  const passRef = doc(db, 'initiative_passes', applicationId);
  try {
    const batch = writeBatch(db);
    batch.update(appRef, {
      attended,
      updatedAt: serverTimestamp(),
    });
    const passSnap = await getDoc(passRef);
    if (passSnap.exists()) {
      batch.update(passRef, {
        attended,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `initiative_applications/${applicationId}`);
  }
}

export async function deleteInitiativeApplication(params: {
  applicationId: string;
  initiativeId: string;
  status: InitiativeApplicationStatus;
}): Promise<void> {
  const appRef = doc(db, 'initiative_applications', params.applicationId);
  const passRef = doc(db, 'initiative_passes', params.applicationId);
  const initRef = doc(db, 'initiatives', params.initiativeId);
  try {
    await runTransaction(db, async (tx) => {
      const [appSnap, passSnap, initSnap] = await Promise.all([
        tx.get(appRef),
        tx.get(passRef),
        tx.get(initRef),
      ]);
      const actualStatus = appSnap.exists()
        ? (appSnap.data() as InitiativeApplication).status
        : params.status;
      if (appSnap.exists()) {
        tx.delete(appRef);
      }
      if (passSnap.exists()) {
        tx.delete(passRef);
      }
      if (actualStatus === 'active' && initSnap.exists()) {
        const initData = initSnap.data() as Initiative;
        if (typeof initData.acceptedCount === 'number' && initData.acceptedCount > 0) {
          tx.update(initRef, {
            acceptedCount: initData.acceptedCount - 1,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `initiative_applications/${params.applicationId}`);
  }
}

export async function createForumThread(params: {
  title: string;
  body: string;
  category: ForumThread['category'];
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
}): Promise<void> {
  const id = `thr_${Date.now()}`;
  try {
    await setDoc(doc(db, 'forum_threads', id), {
      id,
      title: params.title,
      body: params.body,
      category: params.category,
      authorUid: params.authorUid,
      authorName: params.authorName,
      authorRoleLabel: params.authorRoleLabel,
      isPinned: false,
      upvotesCount: 0,
      repliesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `forum_threads/${id}`);
  }
}

export async function toggleForumThreadPin(
  threadId: string,
  isPinned: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'forum_threads', threadId), {
      isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `forum_threads/${threadId}`);
  }
}

export async function deleteForumThread(threadId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'forum_threads', threadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `forum_threads/${threadId}`);
  }
}

export async function fetchUserUpvotedThreadIds(
  uid: string,
  threadIds: string[]
): Promise<string[]> {
  if (!uid || threadIds.length === 0) return [];
  const results = await Promise.all(
    threadIds.map(async (threadId) => {
      try {
        const snap = await getDoc(doc(db, `forum_threads/${threadId}/upvotes`, uid));
        return snap.exists() ? threadId : null;
      } catch {
        return null;
      }
    })
  );
  return results.filter((id): id is string => Boolean(id));
}

export async function toggleForumThreadUpvote(params: {
  threadId: string;
  uid: string;
  currentUpvotes: number;
  alreadyUpvoted: boolean;
}): Promise<void> {
  const upvoteRef = doc(db, `forum_threads/${params.threadId}/upvotes`, params.uid);
  const threadRef = doc(db, 'forum_threads', params.threadId);
  try {
    const batch = writeBatch(db);
    if (params.alreadyUpvoted) {
      batch.delete(upvoteRef);
      batch.update(threadRef, {
        upvotesCount: Math.max(0, params.currentUpvotes - 1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(upvoteRef, {
        uid: params.uid,
        createdAt: serverTimestamp(),
      });
      batch.update(threadRef, {
        upvotesCount: params.currentUpvotes + 1,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `forum_threads/${params.threadId}`);
  }
}

export async function createForumReply(params: {
  threadId: string;
  currentRepliesCount: number;
  body: string;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
  isOfficialAnswer: boolean;
}): Promise<void> {
  const id = `rep_${Date.now()}`;
  try {
    await setDoc(doc(db, `forum_threads/${params.threadId}/replies`, id), {
      id,
      threadId: params.threadId,
      body: params.body,
      authorUid: params.authorUid,
      authorName: params.authorName,
      authorRoleLabel: params.authorRoleLabel,
      isOfficialAnswer: params.isOfficialAnswer,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'forum_threads', params.threadId), {
      repliesCount: params.currentRepliesCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `forum_threads/${params.threadId}/replies/${id}`);
  }
}

export async function toggleOfficialForumReply(params: {
  threadId: string;
  replyId: string;
  isOfficialAnswer: boolean;
}): Promise<void> {
  try {
    await updateDoc(doc(db, `forum_threads/${params.threadId}/replies`, params.replyId), {
      isOfficialAnswer: params.isOfficialAnswer,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `forum_threads/${params.threadId}/replies/${params.replyId}`
    );
  }
}

export async function deleteForumReply(params: {
  threadId: string;
  replyId: string;
  currentRepliesCount: number;
}): Promise<void> {
  try {
    await deleteDoc(doc(db, `forum_threads/${params.threadId}/replies`, params.replyId));
    await updateDoc(doc(db, 'forum_threads', params.threadId), {
      repliesCount: Math.max(0, params.currentRepliesCount - 1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `forum_threads/${params.threadId}/replies/${params.replyId}`
    );
  }
}

export async function createCouncilTask(params: {
  title: string;
  description?: string;
  committeeId: string;
  committeeName: string;
  assigneeUid: string;
  assigneeName: string;
  dueDate: string;
  priority: CouncilTask['priority'];
  termLabel?: string;
  createdByUid: string;
}): Promise<void> {
  const id = `task_${Date.now()}`;
  const cleanTerm = params.termLabel?.trim();
  try {
    await setDoc(doc(db, 'tasks', id), {
      id,
      title: params.title,
      description: params.description ?? '',
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      assigneeUid: params.assigneeUid,
      assigneeName: params.assigneeName,
      dueDate: params.dueDate,
      status: 'pending',
      priority: params.priority,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      createdByUid: params.createdByUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${id}`);
  }
}

export async function updateCouncilTask(params: {
  id: string;
  title: string;
  description?: string;
  committeeId: string;
  committeeName: string;
  assigneeUid: string;
  assigneeName: string;
  dueDate: string;
  priority: CouncilTask['priority'];
  termLabel?: string;
  status: TaskStatus;
}): Promise<void> {
  const cleanTerm = params.termLabel?.trim();
  try {
    await updateDoc(doc(db, 'tasks', params.id), {
      title: params.title.trim(),
      description: (params.description ?? '').trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName,
      assigneeUid: params.assigneeUid,
      assigneeName: params.assigneeName,
      dueDate: params.dueDate.trim(),
      priority: params.priority,
      ...(cleanTerm ? { termLabel: cleanTerm } : {}),
      status: params.status,
      ...(params.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.id}`);
  }
}

export async function deleteCouncilTask(taskId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
  }
}

export async function updateCouncilTaskStatus(taskId: string, status: TaskStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      status,
      ...(status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function updateTaskDeliverable(params: {
  taskId: string;
  status: TaskStatus;
  deliverableUrl: string;
  deliverableNote: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'tasks', params.taskId), {
      status: params.status,
      deliverableUrl: params.deliverableUrl.trim().slice(0, 400),
      deliverableNote: params.deliverableNote.trim().slice(0, 500),
      ...(params.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${params.taskId}`);
  }
}

export async function addTaskComment(params: {
  taskId: string;
  authorUid: string;
  authorName: string;
  authorRoleLabel: string;
  body: string;
}): Promise<void> {
  const id = `tc_${Date.now()}`;
  try {
    await setDoc(doc(db, `tasks/${params.taskId}/comments`, id), {
      id,
      taskId: params.taskId,
      authorUid: params.authorUid,
      authorName: params.authorName.trim().slice(0, 100),
      authorRoleLabel: params.authorRoleLabel.trim().slice(0, 60),
      body: params.body.trim().slice(0, 800),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${params.taskId}/comments/${id}`);
  }
}

export async function createBudgetEntry(params: {
  type: BudgetEntry['type'];
  committeeId: string;
  committeeName: string;
  title: string;
  amount: number;
  dateLabel: string;
  refNumber?: string;
  authorUid: string;
  authorName?: string;
}): Promise<void> {
  const id = `bdg_${Date.now()}`;
  try {
    await setDoc(doc(db, 'budget_entries', id), {
      id,
      type: params.type,
      committeeId: params.committeeId,
      committeeName: params.committeeName.trim().slice(0, 100),
      title: params.title.trim().slice(0, 160),
      amount: Number(params.amount),
      dateLabel: params.dateLabel.trim().slice(0, 40),
      ...(params.refNumber?.trim() ? { refNumber: params.refNumber.trim().slice(0, 40) } : {}),
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
    });
    await recordAuditLog({
      action: params.type === 'allocation' ? 'إضافة مخصص مالي للجنة' : 'تسجيل مصروف لجنة',
      actorUid: params.authorUid,
      actorName: params.authorName,
      targetLabel: `${params.committeeName} — ${params.title}`,
      details: `القيمة: ${Number(params.amount)} د.ل`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `budget_entries/${id}`);
  }
}

export async function deleteBudgetEntry(
  entryId: string,
  targetLabel?: string,
  actorUid?: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'budget_entries', entryId));
    if (targetLabel) {
      await recordAuditLog({
        action: 'حذف قيد مالي',
        actorUid,
        targetLabel,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `budget_entries/${entryId}`);
  }
}

export async function upsertCouncilProfile(params: {
  id?: string;
  name: string;
  roleTitle: string;
  committeeId: string;
  committeeName: string;
  specialization: string;
  bio: string;
  officeHours: string;
  tasksCompleted: number;
}): Promise<void> {
  const id = params.id?.trim() || `cp_${Date.now()}`;
  try {
    await setDoc(doc(db, 'council_profiles', id), {
      id,
      name: params.name.trim(),
      roleTitle: params.roleTitle.trim(),
      committeeId: params.committeeId,
      committeeName: params.committeeName.trim(),
      specialization: params.specialization.trim(),
      bio: params.bio.trim(),
      officeHours: params.officeHours.trim(),
      tasksCompleted: Math.max(0, Number(params.tasksCompleted) || 0),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `council_profiles/${id}`);
  }
}

export async function deleteCouncilProfile(profileId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'council_profiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `council_profiles/${profileId}`);
  }
}

export async function createArchiveDocument(params: {
  refNumber: string;
  title: string;
  docType: ArchiveDocument['docType'];
  dateLabel: string;
  summary: string;
  committeeName: string;
  authorUid: string;
}): Promise<void> {
  const id = `arch_${Date.now()}`;
  try {
    await setDoc(doc(db, 'archive_docs', id), {
      id,
      refNumber: params.refNumber,
      title: params.title,
      docType: params.docType,
      dateLabel: params.dateLabel,
      summary: params.summary,
      committeeName: params.committeeName,
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `archive_docs/${id}`);
  }
}

export async function markNotificationsRead(uid: string, notificationIds: string[]): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      readNotificationIds: notificationIds.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function uploadMemberPersonalPhoto(uid: string, photoDataUrl: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoDataUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateMemberPhotoByOfficial(
  uid: string,
  photoDataUrl: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoDataUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export function subscribeProfileChangeRequests(params: {
  uid: string;
  canReview: boolean;
  onRequests: (items: ProfileChangeRequest[]) => void;
}): Unsubscribe {
  const reqQuery = params.canReview
    ? query(collection(db, 'profile_change_requests'), orderBy('createdAt', 'desc'))
    : query(
        collection(db, 'profile_change_requests'),
        where('applicantUid', '==', params.uid),
        orderBy('createdAt', 'desc')
      );

  return onSnapshot(
    reqQuery,
    (snap) => {
      params.onRequests(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as ProfileChangeRequest),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'profile_change_requests')
  );
}

export async function submitProfileChangeRequest(params: {
  applicantUid: string;
  applicantName: string;
  currentCardNumber: string;
  proposedFullName: string;
  proposedStudentId: string;
  proposedDepartment: DepartmentName;
  proposedSemester: string;
  proposedPhone: string;
  reason: string;
}): Promise<void> {
  const id = `pcr_${Date.now()}`;
  try {
    await setDoc(doc(db, 'profile_change_requests', id), {
      id,
      applicantUid: params.applicantUid,
      applicantName: params.applicantName.trim(),
      currentCardNumber: params.currentCardNumber,
      proposedFullName: params.proposedFullName.trim(),
      proposedStudentId: params.proposedStudentId.trim(),
      proposedDepartment: params.proposedDepartment,
      proposedSemester: params.proposedSemester.trim(),
      proposedPhone: params.proposedPhone.trim(),
      reason: params.reason.trim(),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `profile_change_requests/${id}`);
  }
}

export async function reviewProfileChangeRequest(params: {
  request: ProfileChangeRequest;
  approve: boolean;
  reviewerUid: string;
  reviewNote?: string;
}): Promise<void> {
  const reqRef = doc(db, 'profile_change_requests', params.request.id);
  try {
    await updateDoc(reqRef, {
      status: params.approve ? 'approved' : 'rejected',
      reviewerUid: params.reviewerUid,
      ...(params.reviewNote?.trim() ? { reviewNote: params.reviewNote.trim() } : {}),
      updatedAt: serverTimestamp(),
    });

    if (params.approve) {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (params.request.proposedFullName) updates.fullName = params.request.proposedFullName;
      if (params.request.proposedStudentId) updates.studentId = params.request.proposedStudentId;
      if (params.request.proposedDepartment) updates.department = params.request.proposedDepartment;
      if (params.request.proposedSemester) updates.semester = params.request.proposedSemester;
      if (params.request.proposedPhone !== undefined) updates.phone = params.request.proposedPhone;

      await updateDoc(doc(db, 'users', params.request.applicantUid), updates);

      if (
        params.request.currentCardNumber &&
        params.request.currentCardNumber !== 'PENDING-0000'
      ) {
        const cardRef = doc(db, 'card_verifications', params.request.currentCardNumber);
        const cardSnap = await getDoc(cardRef);
        if (cardSnap.exists()) {
          await updateDoc(cardRef, {
            ...(params.request.proposedFullName
              ? { holderName: params.request.proposedFullName }
              : {}),
            ...(params.request.proposedDepartment
              ? { department: params.request.proposedDepartment }
              : {}),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `profile_change_requests/${params.request.id}`
    );
  }
}

export function subscribeLostCardRequests(params: {
  uid: string;
  canManage: boolean;
  onRequests: (items: LostCardRequest[]) => void;
}): Unsubscribe {
  const reqQuery = params.canManage
    ? query(collection(db, 'lost_card_requests'), orderBy('createdAt', 'desc'))
    : query(
        collection(db, 'lost_card_requests'),
        where('applicantUid', '==', params.uid),
        orderBy('createdAt', 'desc')
      );

  return onSnapshot(
    reqQuery,
    (snap) => {
      params.onRequests(
        snap.docs.map((d) => {
          const raw = d.data();
          return {
            ...(raw as LostCardRequest),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'lost_card_requests')
  );
}

export async function submitLostCardRequest(params: {
  applicantUid: string;
  applicantName: string;
  studentId: string;
  department: DepartmentName;
  oldCardNumber: string;
  reason: string;
  photoChoice: ReplacementPhotoChoice;
  newPhotoDataUrl?: string;
}): Promise<void> {
  const id = `lcr_${Date.now()}`;
  try {
    await setDoc(doc(db, 'lost_card_requests', id), {
      id,
      applicantUid: params.applicantUid,
      applicantName: params.applicantName.trim(),
      studentId: params.studentId.trim(),
      department: params.department,
      oldCardNumber: params.oldCardNumber,
      reason: params.reason.trim(),
      photoChoice: params.photoChoice,
      ...(params.photoChoice === 'new_photo' && params.newPhotoDataUrl
        ? { newPhotoDataUrl: params.newPhotoDataUrl }
        : {}),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `lost_card_requests/${id}`);
  }
}

export async function issueReplacementCard(params: {
  request: LostCardRequest;
  user: UserProfile;
  userRole: UserRole;
  reviewerUid: string;
  reviewNote?: string;
}): Promise<string> {
  const nextRevision = (params.user.cardRevision ?? 0) + 1;
  const newCardNumber = generateReplacementCardNumber(params.user.studentId, nextRevision);
  const roleTitle = getRoleLabel(params.userRole);

  try {
    if (
      params.request.oldCardNumber &&
      params.request.oldCardNumber !== 'PENDING-0000' &&
      params.request.oldCardNumber !== 'PENDING-APPROVAL'
    ) {
      const oldCardRef = doc(db, 'card_verifications', params.request.oldCardNumber);
      const oldSnap = await getDoc(oldCardRef);
      if (oldSnap.exists()) {
        await updateDoc(oldCardRef, {
          status: 'revoked',
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(oldCardRef, {
          cardNumber: params.request.oldCardNumber,
          uid: params.user.uid,
          holderName: params.user.fullName,
          department: params.user.department,
          roleTitle,
          status: 'revoked',
          issuedYear: '2026 / 2027',
          updatedAt: serverTimestamp(),
        });
      }
    }

    await setDoc(doc(db, 'card_verifications', newCardNumber), {
      cardNumber: newCardNumber,
      uid: params.user.uid,
      holderName: params.user.fullName,
      department: params.user.department,
      roleTitle,
      status: 'active',
      issuedYear: '2026 / 2027',
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'users', params.user.uid), {
      cardNumber: newCardNumber,
      cardRevision: nextRevision,
      cardDelivered: false,
      cardDeliveredAt: '',
      ...(params.request.photoChoice === 'new_photo' && params.request.newPhotoDataUrl
        ? { photoDataUrl: params.request.newPhotoDataUrl }
        : {}),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'lost_card_requests', params.request.id), {
      status: 'issued',
      newCardNumber,
      reviewerUid: params.reviewerUid,
      ...(params.reviewNote?.trim() ? { reviewNote: params.reviewNote.trim() } : {}),
      updatedAt: serverTimestamp(),
    });

    return newCardNumber;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `lost_card_requests/${params.request.id}`);
  }
}

export async function rejectLostCardRequest(params: {
  requestId: string;
  reviewerUid: string;
  reviewNote?: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'lost_card_requests', params.requestId), {
      status: 'rejected',
      reviewerUid: params.reviewerUid,
      ...(params.reviewNote?.trim() ? { reviewNote: params.reviewNote.trim() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `lost_card_requests/${params.requestId}`);
  }
}

export async function markOfficialCardDelivered(params: {
  user: UserProfile;
  lostCardRequests: LostCardRequest[];
  reviewerUid: string;
}): Promise<void> {
  const deliveredAt = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'users', params.user.uid), {
      cardDelivered: true,
      cardDeliveredAt: deliveredAt,
      updatedAt: serverTimestamp(),
    });

    const issuedLostReqs = params.lostCardRequests.filter(
      (r) => r.applicantUid === params.user.uid && r.status === 'issued'
    );
    for (const req of issuedLostReqs) {
      await updateDoc(doc(db, 'lost_card_requests', req.id), {
        status: 'delivered',
        reviewerUid: params.reviewerUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.user.uid}`);
  }
}

export async function assignMemberCommittee(params: {
  targetUid: string;
  committeeName: string;
  user?: UserProfile;
  role?: UserRole;
  actorUid?: string;
}): Promise<void> {
  const cleanCommittee = params.committeeName.trim();
  try {
    await updateDoc(doc(db, 'users', params.targetUid), {
      committeeInterest: cleanCommittee,
      updatedAt: serverTimestamp(),
    });
    if (params.user) {
      await syncMemberDirectoryEntry({
        uid: params.targetUid,
        fullName: params.user.fullName,
        department: params.user.department,
        committeeInterest: cleanCommittee,
        role: params.role ?? 'student',
        membershipStatus: params.user.membershipStatus,
      });
    }
    await recordAuditLog({
      action: 'تعيين لجنة للعضو',
      actorUid: params.actorUid,
      targetLabel: params.user?.fullName || params.targetUid,
      details: cleanCommittee || 'إلغاء التنسيب للجنة',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUid}`);
  }
}

export async function deleteUserAccount(params: {
  targetUid: string;
  targetRole: UserRole;
  assignedByUid: string;
  handoffToUid?: string;
  cardNumber?: string;
  username?: string;
  studentId?: string;
}): Promise<void> {
  try {
    if (params.targetRole === 'super_admin') {
      if (!params.handoffToUid || params.handoffToUid === params.targetUid) {
        throw new Error(
          'لا يمكن حذف حساب «رئيس الاتحاد» الوحيد إلا بعد منح صفة «رئيس الاتحاد / المشرف العام» لحساب آخر أولاً.'
        );
      }
      await setDoc(doc(db, 'roles', params.targetUid), {
        uid: params.targetUid,
        role: 'student',
        grantedPermissions: [],
        assignedBy: params.assignedByUid,
        handoffToUid: params.handoffToUid,
        updatedAt: serverTimestamp(),
      });
    }

    const batch = writeBatch(db);
    let opCount = 0;
    const queuedPaths = new Set<string>();
    const queueDelete = (colName: string, docId: string) => {
      const key = `${colName}/${docId}`;
      if (queuedPaths.has(key)) return;
      queuedPaths.add(key);
      batch.delete(doc(db, colName, docId));
      opCount += 1;
    };

    const userRef = doc(db, 'users', params.targetUid);
    const userSnap = await getDoc(userRef);
    const resolvedStudentId =
      params.studentId ||
      (userSnap.exists() ? (userSnap.data() as UserProfile).studentId : undefined);
    const resolvedName =
      userSnap.exists() ? (userSnap.data() as UserProfile).fullName : params.targetUid;

    if (userSnap.exists()) {
      queueDelete('users', params.targetUid);
    }

    const roleRef = doc(db, 'roles', params.targetUid);
    if ((await getDoc(roleRef)).exists()) {
      queueDelete('roles', params.targetUid);
    }

    const dirRef = doc(db, 'member_directory', params.targetUid);
    if ((await getDoc(dirRef)).exists()) {
      queueDelete('member_directory', params.targetUid);
    }

    if (resolvedStudentId) {
      const normSid = normalizeStudentId(resolvedStudentId);
      if (normSid) {
        const sidRef = doc(db, 'student_id_lookup', normSid);
        const sidSnap = await getDoc(sidRef);
        if (sidSnap.exists() && (sidSnap.data() as { uid?: string }).uid === params.targetUid) {
          queueDelete('student_id_lookup', normSid);
        }
      }
    }

    if (params.username) {
      const normalized = normalizeUsername(params.username);
      if (normalized) {
        const unameRef = doc(db, 'username_lookup', normalized);
        if ((await getDoc(unameRef)).exists()) {
          queueDelete('username_lookup', normalized);
        }
      }
    }

    const unameSnap = await getDocs(
      query(collection(db, 'username_lookup'), where('uid', '==', params.targetUid))
    );
    unameSnap.docs.forEach((d) => queueDelete('username_lookup', d.id));

    if (
      params.cardNumber &&
      params.cardNumber !== 'PENDING-0000' &&
      params.cardNumber !== 'PENDING-APPROVAL'
    ) {
      const cardRef = doc(db, 'card_verifications', params.cardNumber);
      if ((await getDoc(cardRef)).exists()) {
        queueDelete('card_verifications', params.cardNumber);
      }
    }

    const cardsSnap = await getDocs(
      query(collection(db, 'card_verifications'), where('uid', '==', params.targetUid))
    );
    cardsSnap.docs.forEach((d) => queueDelete('card_verifications', d.id));

    const pcrSnap = await getDocs(
      query(collection(db, 'profile_change_requests'), where('applicantUid', '==', params.targetUid))
    );
    pcrSnap.docs.forEach((d) => queueDelete('profile_change_requests', d.id));

    const lcrSnap = await getDocs(
      query(collection(db, 'lost_card_requests'), where('applicantUid', '==', params.targetUid))
    );
    lcrSnap.docs.forEach((d) => queueDelete('lost_card_requests', d.id));

    const appSnap = await getDocs(
      query(collection(db, 'initiative_applications'), where('applicantUid', '==', params.targetUid))
    );
    appSnap.docs.forEach((d) => queueDelete('initiative_applications', d.id));

    if (opCount > 0) {
      await batch.commit();
    }

    await recordAuditLog({
      action: 'حذف حساب عضو/طالب نهائياً',
      actorUid: params.assignedByUid,
      targetLabel: resolvedName,
      details: resolvedStudentId ? `رقم القيد: ${resolvedStudentId}` : undefined,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('رئيس الاتحاد')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, `users/${params.targetUid}`);
  }
}

export async function updateUnionBrandIdentity(params: {
  brandIdentity: BrandIdentityConfig;
  updatedByUid: string;
}): Promise<void> {
  const ref = doc(db, 'union_settings', 'general');
  const cleanBrand: BrandIdentityConfig = {
    unionName: params.brandIdentity.unionName.trim(),
    unionCode: params.brandIdentity.unionCode.trim().toUpperCase(),
    institutionLabel: params.brandIdentity.institutionLabel.trim(),
    universityLabel: params.brandIdentity.universityLabel.trim(),
    ...(params.brandIdentity.academicYear?.trim()
      ? { academicYear: params.brandIdentity.academicYear.trim() }
      : {}),
    officialEmail: params.brandIdentity.officialEmail.trim(),
    officialDomain: params.brandIdentity.officialDomain.trim(),
    neutralColorHex: params.brandIdentity.neutralColorHex.trim().toUpperCase(),
    primaryColorHex: params.brandIdentity.primaryColorHex.trim().toUpperCase(),
    secondaryColorHex: params.brandIdentity.secondaryColorHex.trim().toUpperCase(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        brandIdentity: cleanBrand,
        updatedByUid: params.updatedByUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: 'general',
        membershipRegistrationOpen: SEED_UNION_SETTINGS.membershipRegistrationOpen,
        membershipClosedReason: SEED_UNION_SETTINGS.membershipClosedReason ?? '',
        departments: DEFAULT_DEPARTMENTS,
        demoDataPurged: true,
        brandIdentity: cleanBrand,
        updatedByUid: params.updatedByUid,
        updatedAt: serverTimestamp(),
      });
    }
    await recordAuditLog({
      action: 'اعتماد وتحديث الهوية البصرية والمؤسسية للاتحاد',
      actorUid: params.updatedByUid,
      targetLabel: `${cleanBrand.unionName} (${cleanBrand.unionCode})`,
      details: `${cleanBrand.neutralColorHex} / ${cleanBrand.primaryColorHex} / ${cleanBrand.secondaryColorHex}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}
