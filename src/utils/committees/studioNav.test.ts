import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterVisibleOverviewStudios,
  getVisibleStudioSubTools,
  PUBLIC_COMMITTEES_OVERVIEW,
  STUDIO_SUBTOOLS,
} from './studioNav';

test('PUBLIC_COMMITTEES_OVERVIEW lists all 6 committees cleanly with student value', () => {
  assert.equal(PUBLIC_COMMITTEES_OVERVIEW.length, 6);
  const ids = new Set(PUBLIC_COMMITTEES_OVERVIEW.map((c) => c.id));
  assert.deepEqual(ids, new Set(['technical', 'academic', 'activities', 'pr', 'media', 'presidency']));
  for (const item of PUBLIC_COMMITTEES_OVERVIEW) {
    assert.ok(item.title.length > 0);
    assert.ok(item.summary.length > 0);
    assert.ok(item.studentValue.length > 0);
  }
});

test('filterVisibleOverviewStudios hides locked studios from visitors and other committee members', () => {
  assert.equal(
    filterVisibleOverviewStudios({
      isSignedIn: false,
      isApprovedMember: false,
      role: 'student',
    }).length,
    0
  );

  const academicMember = filterVisibleOverviewStudios({
    isSignedIn: true,
    isApprovedMember: true,
    role: 'council_member',
    userCommitteeId: 'academic',
  });
  assert.deepEqual(
    academicMember.map((s) => s.id),
    ['academic']
  );

  const prMember = filterVisibleOverviewStudios({
    isSignedIn: true,
    isApprovedMember: true,
    role: 'council_member',
    userCommitteeId: 'pr',
  });
  assert.deepEqual(
    prMember.map((s) => s.id),
    ['pr']
  );

  const execMember = filterVisibleOverviewStudios({
    isSignedIn: true,
    isApprovedMember: true,
    role: 'super_admin',
  });
  assert.equal(execMember.length, 5);
  assert.equal(execMember.some((s) => s.id === 'presidency'), false);
});

test('STUDIO_SUBTOOLS excludes duplicated official paper templates and filters advanced items', () => {
  const prIds = STUDIO_SUBTOOLS.pr.map((i) => i.id);
  assert.equal(prIds.includes('letters'), false);
  assert.equal(prIds.includes('thank_you'), false);

  const presIds = STUDIO_SUBTOOLS.presidency.map((i) => i.id);
  assert.equal(presIds.includes('minutes'), false);
  assert.equal(presIds.includes('decrees'), false);

  assert.deepEqual(STUDIO_SUBTOOLS.technical.map((i) => i.id), ['projects', 'labs', 'qr_studio', 'inbox']);
  assert.deepEqual(STUDIO_SUBTOOLS.academic.map((i) => i.id), ['courses', 'past_exams', 'sessions', 'review_queue']);
  assert.deepEqual(STUDIO_SUBTOOLS.activities.map((i) => i.id), ['halls', 'budget', 'shifts', 'badges']);
  assert.deepEqual(STUDIO_SUBTOOLS.pr.map((i) => i.id), ['partners', 'speakers', 'agreements', 'inbox']);

  const academicBasic = getVisibleStudioSubTools({ studioId: 'academic', isAdvanced: false });
  assert.equal(academicBasic.some((i) => i.id === 'review_queue'), false);

  const academicLead = getVisibleStudioSubTools({ studioId: 'academic', isAdvanced: true });
  assert.equal(academicLead.some((i) => i.id === 'review_queue'), true);
});

test('getVisibleStudioSubTools enforces committee head memberToolAccess default-closed for regular members only', () => {
  const accessMap = { u1: ['courses', 'sessions'] };
  const restrictedMember = getVisibleStudioSubTools({
    studioId: 'academic',
    isAdvanced: false,
    memberUid: 'u1',
    memberToolAccess: accessMap,
  });
  assert.deepEqual(
    restrictedMember.map((t) => t.id),
    ['courses', 'sessions']
  );

  const unlistedMember = getVisibleStudioSubTools({
    studioId: 'academic',
    isAdvanced: false,
    memberUid: 'u_new',
    memberToolAccess: accessMap,
  });
  assert.deepEqual(unlistedMember, []);

  const unrestrictedLeader = getVisibleStudioSubTools({
    studioId: 'academic',
    isAdvanced: true,
    memberUid: 'u1',
    memberToolAccess: accessMap,
  });
  assert.equal(unrestrictedLeader.some((t) => t.id === 'past_exams'), true);
  assert.equal(unrestrictedLeader.some((t) => t.id === 'review_queue'), true);
});
