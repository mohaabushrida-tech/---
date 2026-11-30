# Security Specification — ITSU Digital Portal

## 1. Data Invariants
1. A student profile (`/users/{userId}`) can only be created by the authenticated user matching `userId`, with `uid == request.auth.uid`, `membershipStatus == 'pending'`, `cardNumber == 'PENDING-0000'` (unless bootstrapped admin), and `createdAt == request.time`. A President (`super_admin`) account in `/users` and `/roles` can never be modified or deleted by any delegate, executive, or another admin—strictly self-only.
2. Authoritative RBAC roles and granular permissions (`/roles/{userId}`) can never be self-escalated except via: (a) 14-day presidential inactivity Safety-Valve quorum voting (majority of 3 designated guardians or automatic top-3 permissioned delegates), or (b) atomic secret recovery batch verified in `firestore.rules` via `hashing.sha256(secretAttempt + ':' + salt)` against `/union_governance/emergency_key`.
3. Public digital card verification (`/card_verifications/{cardNumber}`) exposes zero PII (no email, phone, or studentId) and can only be created or updated by `super_admin` or explicit `'membership_approvals'` / `'print_official_cards'` grantees.
4. Official archive documents (`/archive_docs/{docId}`) are readable and writable strictly by `super_admin` or users explicitly granted `'official_docs'` permission by the President in `/roles/{uid}`.
5. Media gallery uploads (`/media_gallery/{photoId}`) can only be created, updated, or deleted by `super_admin` or users granted `'media_gallery'`, with strict MIME (`jpeg`/`png`/`webp` base64 data URLs) and size validation (`<= 400000` chars).
6. Dynamic committees (`/committees/{committeeId}`) and temporary Task Forces (`/task_forces/{forceId}`) can only be created, modified, or removed by `executive`, `super_admin`, or `'manage_committees'` grantees.
7. Student complaints (`/support_tickets/{ticketId}`) may be submitted publicly (`submitterUid == 'public_visitor'`) or by verified students (`submitterUid == request.auth.uid`), while reading tickets remains strictly private to the verified submitter and authorized `'confidential_support'` / `super_admin` handlers.
8. Event RSVPs, forum participation & persisted upvotes (`/forum_threads/{threadId}/upvotes/{userId}`), council profiles, and council tasks require both verified auth and approved membership (`membershipStatus == 'active'` or `super_admin`), parent existence checks, server timestamps (`request.time`), and strict field-level mutation masks.
9. Simplified initiative applications (`/initiative_applications/{initiativeId}__{studentId}`) collect 4-part name, Academic ID, phone, optional email, and form answers without requiring a username/password or union membership. PII remains isolated to `committee_head`+ / verified owner, while non-PII `/initiative_passes/{passId}` exposes single-doc `get` status lookups by Academic ID without allowing public `list`.
10. Automated membership status email notifications (`/email_notifications/{emailNotifId}`) may only be created and updated by `super_admin` or `'membership_approvals'` grantees, with PII reads restricted strictly to reviewers and the verified recipient (`recipientUid == request.auth.uid`), while the Express `/api/notifications/membership-status-email` endpoint requires a verified Firebase Auth ID token and strips CRLF/HTML injection vectors.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated profile write**: `{ uid: "u1", fullName: "Attacker" }` while `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified email write**: Verified `false` token trying to create `/users/u1` -> `PERMISSION_DENIED`.
3. **Self-assigned admin role or permission**: Student creating `/roles/u1` with `role: "super_admin"` without valid secret claim or 14-day quorum -> `PERMISSION_DENIED`.
4. **Cross-admin edit on President account**: Delegate or second admin updating `/users/{presUid}` or `/roles/{presUid}` -> `PERMISSION_DENIED`.
5. **Emergency recovery key read**: Non-super_admin attempting `get` on `/union_governance/emergency_key` or `read` on `/emergency_claims` -> `PERMISSION_DENIED`.
6. **Oversized/malicious media payload**: Uploading `text/html` or `>400KB` payload to `/media_gallery/m1` -> `PERMISSION_DENIED`.
7. **PII scraping across users or initiatives**: Non-admin/guest calling `list` on `/users`, `/initiative_applications`, `/initiative_passes`, or `/support_tickets` -> `PERMISSION_DENIED`.
8. **Orphaned RSVP, upvote, or forum reply**: Writing `/events/nonexistent/rsvps/u1`, `/forum_threads/nonexistent/upvotes/u1`, or `/forum_threads/nonexistent/replies/r1` -> `PERMISSION_DENIED`.
9. **Identity spoofing**: Creating `/support_tickets/s1` with `submitterUid: "other_uid"` -> `PERMISSION_DENIED`.
10. **Task field tampering by regular assignee**: Assignee updating `title` or `assigneeUid` on `/tasks/t1` -> `PERMISSION_DENIED`.
11. **Timestamp spoofing**: Creating `/notifications/n1` with backdated `createdAt` -> `PERMISSION_DENIED`.
12. **Type/size poisoning**: Updating `/committees/c1` with invalid `isActive` or 5000-char string -> `PERMISSION_DENIED`.
