/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: subscribePublicData، subscribeUserInitiativeApplications، subscribeAllInitiativeApplications، subscribeScopedInitiativeNotifications، subscribeCouncilNotifications
 */
import {
  collection,
  doc,
  getCountFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { LEGACY_ID_SETS, toIsoString } from './firebaseUtils';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  AcademicEvent,
  ArchiveDocument,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilProfile,
  CouncilTask,
  EmailNotificationRecord,
  Initiative,
  InitiativeApplication,
  LostCardRequest,
  MediaPhoto,
  MemberDirectoryEntry,
  NewsPost,
  NotificationItem,
  ProfileChangeRequest,
  RoleAssignment,
  SafetyValveGovernance,
  TaskComment,
  TaskForce,
  UnionSettings,
  UserProfile,
} from '../../types/itsu';

export function subscribePublicData(callbacks: {
  onCommittees: (items: Committee[]) => void;
  onMediaGallery?: (items: MediaPhoto[]) => void;
  onEvents: (items: AcademicEvent[]) => void;
  onPublicNotifications: (items: NotificationItem[]) => void;
  onUnionSettings?: (settings: UnionSettings) => void;
  onUnionSettingsSettled?: () => void;
  onInitiatives?: (items: Initiative[]) => void;
  onCouncilProfiles?: (items: CouncilProfile[]) => void;
  onNewsPosts?: (items: NewsPost[]) => void;
  eventsLimit?: number;
  initiativesLimit?: number;
  newsLimit?: number;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];
  const resolvedEventsLimit = Math.max(20, callbacks.eventsLimit ?? 80);
  const resolvedInitiativesLimit = Math.max(20, callbacks.initiativesLimit ?? 60);
  const resolvedNewsLimit = Math.max(20, callbacks.newsLimit ?? 60);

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

  if (callbacks.onMediaGallery) {
    const onMediaGallery = callbacks.onMediaGallery;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'media_gallery'), orderBy('createdAt', 'desc'), limit(80)),
        (snap) => {
          onMediaGallery(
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
  }

  unsubs.push(
    onSnapshot(
      query(collection(db, 'events'), orderBy('createdAt', 'desc'), limit(resolvedEventsLimit)),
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
        orderBy('createdAt', 'desc'),
        limit(60)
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
    const onUnionSettingsSettled = callbacks.onUnionSettingsSettled;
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
          onUnionSettingsSettled?.();
        },
        (err) => {
          onUnionSettingsSettled?.();
          handleFirestoreError(err, OperationType.GET, 'union_settings/general');
        }
      )
    );
  }

  if (callbacks.onInitiatives) {
    const onInitiatives = callbacks.onInitiatives;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'initiatives'), orderBy('createdAt', 'desc'), limit(resolvedInitiativesLimit)),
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
        query(collection(db, 'council_profiles'), limit(100)),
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
        query(collection(db, 'news_posts'), orderBy('createdAt', 'desc'), limit(resolvedNewsLimit)),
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

  return unsubs;
}

export function subscribeUserInitiativeApplications(
  uid: string,
  onApplications: (items: InitiativeApplication[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'initiative_applications'), where('applicantUid', '==', uid), limit(60)),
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
  onApplications: (items: InitiativeApplication[]) => void,
  limitCount = 300
): Unsubscribe {
  return onSnapshot(
    query(
      collection(db, 'initiative_applications'),
      orderBy('createdAt', 'desc'),
      limit(Math.max(50, limitCount))
    ),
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
  const uniqueIds = Array.from(new Set(initiativeIds.filter(Boolean))).slice(0, 50);
  if (uniqueIds.length === 0) {
    onNotifications([]);
    return () => {};
  }

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += 10) {
    chunks.push(uniqueIds.slice(i, i + 10));
  }

  const bucketMaps = chunks.map(() => new Map<string, NotificationItem>());

  const emitMerged = () => {
    const combined = new Map<string, NotificationItem>();
    for (const bucket of bucketMaps) {
      for (const [id, item] of bucket.entries()) {
        combined.set(id, item);
      }
    }
    onNotifications(
      Array.from(combined.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    );
  };

  const unsubs = chunks.map((chunkIds, chunkIdx) =>
    onSnapshot(
      query(
        collection(db, 'notifications'),
        where('targetAudience', '==', 'initiative_participants'),
        where('initiativeId', 'in', chunkIds)
      ),
      (snap) => {
        const nextBucket = new Map<string, NotificationItem>();
        for (const d of snap.docs) {
          if (LEGACY_ID_SETS.notifications.has(d.id)) continue;
          const raw = d.data();
          nextBucket.set(d.id, {
            ...(raw as NotificationItem),
            createdAt: toIsoString(raw.createdAt),
          });
        }
        bucketMaps[chunkIdx] = nextBucket;
        emitMerged();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

export function subscribeCouncilNotifications(
  onNotifications: (items: NotificationItem[]) => void
): Unsubscribe {
  return onSnapshot(
    query(
      collection(db, 'notifications'),
      where('targetAudience', 'in', [
        'all_students',
        'members_only',
        'council_only',
        'initiative_participants',
        'committee_members',
        'event_attendees',
      ]),
      limit(100)
    ),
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
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export function subscribeDirectUserNotifications(
  uid: string,
  onNotifications: (items: NotificationItem[]) => void
): Unsubscribe {
  return onSnapshot(
    query(
      collection(db, 'notifications'),
      where('targetAudience', '==', 'user_direct'),
      where('targetUid', '==', uid),
      limit(60)
    ),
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
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export function subscribeMemberScopedNotifications(
  onNotifications: (items: NotificationItem[]) => void
): Unsubscribe {
  return onSnapshot(
    query(
      collection(db, 'notifications'),
      where('targetAudience', 'in', ['members_only', 'committee_members', 'event_attendees']),
      limit(60)
    ),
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
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export function subscribeMemberWorkspaceData(params: {
  onCouncilProfiles?: (items: CouncilProfile[]) => void;
  onTaskForces: (items: TaskForce[]) => void;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  if (params.onCouncilProfiles) {
    const onCouncilProfiles = params.onCouncilProfiles;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'council_profiles'), limit(100)),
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

  unsubs.push(
    onSnapshot(
      query(collection(db, 'task_forces'), orderBy('createdAt', 'desc'), limit(60)),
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

export interface SubscribeTasksScopeOptions {
  uid: string;
  isExecutiveOrAbove: boolean;
  isCommitteeLeader: boolean;
  committeeId?: string;
  limitCount?: number;
}

function mapTaskSnapshotDoc(d: { id: string; data: () => unknown }): CouncilTask {
  const raw = (d.data() ?? {}) as Record<string, unknown>;
  return {
    ...(raw as unknown as CouncilTask),
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt),
  };
}

export function subscribeCouncilTasks(
  onTasks: (items: CouncilTask[]) => void,
  options: SubscribeTasksScopeOptions | number = 150
): Unsubscribe {
  if (typeof options === 'number') {
    return onSnapshot(
      query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(Math.max(50, options))),
      (snap) => {
        onTasks(
          snap.docs
            .filter((d) => !LEGACY_ID_SETS.tasks.has(d.id))
            .map((d) => mapTaskSnapshotDoc(d))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
    );
  }

  const maxLimit = Math.max(50, options.limitCount ?? 150);
  if (options.isExecutiveOrAbove || (options.isCommitteeLeader && !options.committeeId?.trim())) {
    return onSnapshot(
      query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(maxLimit)),
      (snap) => {
        onTasks(
          snap.docs
            .filter((d) => !LEGACY_ID_SETS.tasks.has(d.id))
            .map((d) => mapTaskSnapshotDoc(d))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
    );
  }

  // Scoped multi-listener merge (zero composite indexes required; matches Firestore rules strictly)
  const buckets = new Map<string, Map<string, CouncilTask>>();
  const emitMerged = () => {
    const merged = new Map<string, CouncilTask>();
    for (const bucket of buckets.values()) {
      for (const [id, task] of bucket.entries()) {
        merged.set(id, task);
      }
    }
    const sorted = Array.from(merged.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    onTasks(sorted);
  };

  const queries: Array<{ key: string; q: ReturnType<typeof query> }> = [
    {
      key: 'assignee',
      q: query(
        collection(db, 'tasks'),
        where('assigneeUid', '==', options.uid),
        limit(maxLimit)
      ),
    },
    {
      key: 'co_assignee',
      q: query(
        collection(db, 'tasks'),
        where('coAssigneeUids', 'array-contains', options.uid),
        limit(maxLimit)
      ),
    },
  ];

  const cleanCommittee = options.committeeId?.trim();
  if (options.isCommitteeLeader && cleanCommittee) {
    queries.push({
      key: 'committee',
      q: query(
        collection(db, 'tasks'),
        where('committeeId', '==', cleanCommittee),
        limit(maxLimit)
      ),
    });
  }

  const unsubs = queries.map(({ key, q }) =>
    onSnapshot(
      q,
      (snap) => {
        const map = new Map<string, CouncilTask>();
        for (const d of snap.docs) {
          if (LEGACY_ID_SETS.tasks.has(d.id)) continue;
          map.set(d.id, mapTaskSnapshotDoc(d));
        }
        buckets.set(key, map);
        emitMerged();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
    )
  );

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

export function subscribeOfficialArchive(
  onArchiveDocs: (items: ArchiveDocument[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'archive_docs'), orderBy('createdAt', 'desc'), limit(120)),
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
  usersLimit?: number;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];
  const resolvedUsersLimit = Math.max(100, callbacks.usersLimit ?? 300);

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users'), limit(resolvedUsersLimit)),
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
      query(collection(db, 'roles'), limit(resolvedUsersLimit)),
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
    query(collection(db, 'roles'), limit(300)),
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

export function subscribeMemberDirectory(
  onDirectory: (items: MemberDirectoryEntry[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'member_directory'), limit(300)),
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
    query(collection(db, 'budget_entries'), orderBy('createdAt', 'desc'), limit(150)),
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

export function subscribeEmailNotifications(params: {
  uid: string;
  canManage: boolean;
  onEmailNotifications: (items: EmailNotificationRecord[]) => void;
}): Unsubscribe {
  const emailQuery = params.canManage
    ? query(collection(db, 'email_notifications'), orderBy('createdAt', 'desc'), limit(120))
    : query(
        collection(db, 'email_notifications'),
        where('recipientUid', '==', params.uid),
        limit(40)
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

export function subscribeProfileChangeRequests(params: {
  uid: string;
  canReview: boolean;
  onRequests: (items: ProfileChangeRequest[]) => void;
}): Unsubscribe {
  const reqQuery = params.canReview
    ? query(collection(db, 'profile_change_requests'), orderBy('createdAt', 'desc'), limit(120))
    : query(
        collection(db, 'profile_change_requests'),
        where('applicantUid', '==', params.uid),
        orderBy('createdAt', 'desc'),
        limit(30)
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

export function subscribeLostCardRequests(params: {
  uid: string;
  canManage: boolean;
  onRequests: (items: LostCardRequest[]) => void;
}): Unsubscribe {
  const reqQuery = params.canManage
    ? query(collection(db, 'lost_card_requests'), orderBy('createdAt', 'desc'), limit(120))
    : query(
        collection(db, 'lost_card_requests'),
        where('applicantUid', '==', params.uid),
        orderBy('createdAt', 'desc'),
        limit(30)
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

export function subscribeMediaGallery(
  onMediaGallery: (items: MediaPhoto[]) => void,
  limitCount = 80
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'media_gallery'), orderBy('createdAt', 'desc'), limit(Math.max(20, limitCount))),
    (snap) => {
      onMediaGallery(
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
  );
}

export function subscribeCouncilProfiles(
  onCouncilProfiles: (items: CouncilProfile[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'council_profiles'), limit(100)),
    (snap) => {
      onCouncilProfiles(
        snap.docs
          .filter((d) => !LEGACY_ID_SETS.council_profiles.has(d.id))
          .map((d) => d.data() as CouncilProfile)
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'council_profiles')
  );
}

export function subscribeAllUsersOnly(
  onAllUsers: (items: UserProfile[]) => void,
  usersLimit = 300
): Unsubscribe {
  const resolvedUsersLimit = Math.max(100, usersLimit);
  return onSnapshot(
    query(collection(db, 'users'), limit(resolvedUsersLimit)),
    (snap) => {
      onAllUsers(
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
  );
}

export interface AccurateDashboardCounts {
  activeMembersCount: number | null;
  pendingMembershipsCount: number | null;
  totalTasksCount: number | null;
  completedTasksCount: number | null;
  totalEventsCount: number | null;
  totalInitiativesCount: number | null;
  openSupportCount: number | null;
}

export async function fetchAccurateDashboardCounts(params: {
  canListUsers: boolean;
  isApprovedMember: boolean;
  canListAllTasks?: boolean;
  canListAllSupport: boolean;
  supportScope?: 'all' | 'male_affairs' | 'female_affairs' | 'none';
}): Promise<AccurateDashboardCounts> {
  const result: AccurateDashboardCounts = {
    activeMembersCount: null,
    pendingMembershipsCount: null,
    totalTasksCount: null,
    completedTasksCount: null,
    totalEventsCount: null,
    totalInitiativesCount: null,
    openSupportCount: null,
  };

  const jobs: Promise<void>[] = [];

  jobs.push(
    getCountFromServer(collection(db, 'events'))
      .then((snap) => {
        result.totalEventsCount = snap.data().count;
      })
      .catch(() => {})
  );

  jobs.push(
    getCountFromServer(collection(db, 'initiatives'))
      .then((snap) => {
        result.totalInitiativesCount = snap.data().count;
      })
      .catch(() => {})
  );

  if (params.canListUsers) {
    jobs.push(
      getCountFromServer(
        query(collection(db, 'users'), where('membershipStatus', '==', 'active'))
      )
        .then((snap) => {
          result.activeMembersCount = snap.data().count;
        })
        .catch(() => {})
    );
    jobs.push(
      getCountFromServer(
        query(collection(db, 'users'), where('membershipStatus', '==', 'pending'))
      )
        .then((snap) => {
          result.pendingMembershipsCount = snap.data().count;
        })
        .catch(() => {})
    );
  } else if (params.isApprovedMember) {
    jobs.push(
      getCountFromServer(
        query(collection(db, 'member_directory'), where('membershipStatus', '==', 'active'))
      )
        .then((snap) => {
          result.activeMembersCount = snap.data().count;
        })
        .catch(() => {})
    );
  }

  if (params.canListAllTasks) {
    jobs.push(
      getCountFromServer(collection(db, 'tasks'))
        .then((snap) => {
          result.totalTasksCount = snap.data().count;
        })
        .catch(() => {})
    );
    jobs.push(
      getCountFromServer(
        query(collection(db, 'tasks'), where('status', '==', 'completed'))
      )
        .then((snap) => {
          result.completedTasksCount = snap.data().count;
        })
        .catch(() => {})
    );
  }

  if (params.canListAllSupport) {
    jobs.push(
      getCountFromServer(
        query(collection(db, 'support_tickets'), where('status', 'in', ['open', 'in_review']))
      )
        .then((snap) => {
          result.openSupportCount = snap.data().count;
        })
        .catch(() => {})
    );
  } else if (
    params.supportScope === 'male_affairs' ||
    params.supportScope === 'female_affairs'
  ) {
    jobs.push(
      getCountFromServer(
        query(
          collection(db, 'support_tickets'),
          where('channelType', '==', params.supportScope),
          where('status', 'in', ['open', 'in_review'])
        )
      )
        .then((snap) => {
          result.openSupportCount = snap.data().count;
        })
        .catch(() => {})
    );
  }

  await Promise.all(jobs);
  return result;
}

