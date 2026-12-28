import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildHandoverChecklist,
  COMMITTEE_HUB_TOOL_GUIDES,
  getOnboardingStorageKey,
  getStudioSubToolDescription,
  getVolunteerTaskDateLabel,
  hasCompletedMemberOnboarding,
  markMemberOnboardingDone,
  MEMBER_ONBOARDING_STEPS,
  resetMemberOnboarding,
  shouldShowMemberOnboarding,
  type StorageLike,
} from './memberOnboarding';
import { STUDIO_SUBTOOLS } from '../committees/studioNav';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('onboarding exposes exactly 3 steps covering tasks, committee, and card/resources', () => {
  assert.equal(MEMBER_ONBOARDING_STEPS.length, 3);
  assert.deepEqual(
    MEMBER_ONBOARDING_STEPS.map((s) => s.id),
    ['tasks', 'committee', 'card_resources']
  );
  assert.equal(MEMBER_ONBOARDING_STEPS[0].targetSection, 'tasks');
  assert.equal(MEMBER_ONBOARDING_STEPS[1].targetSection, 'committee_hub');
  assert.equal(MEMBER_ONBOARDING_STEPS[2].targetSection, 'membership');
  assert.equal(MEMBER_ONBOARDING_STEPS[2].secondarySection, 'resources');
});

test('onboarding visibility is strictly limited to approved signed-in members who have not completed it', () => {
  const storage = createMemoryStorage();

  assert.equal(
    shouldShowMemberOnboarding({
      isSignedIn: false,
      isApprovedMember: false,
      uid: 'u1',
      storage,
    }),
    false
  );
  assert.equal(
    shouldShowMemberOnboarding({
      isSignedIn: true,
      isApprovedMember: false,
      uid: 'u1',
      storage,
    }),
    false
  );
  assert.equal(
    shouldShowMemberOnboarding({
      isSignedIn: true,
      isApprovedMember: true,
      uid: '   ',
      storage,
    }),
    false
  );
  assert.equal(
    shouldShowMemberOnboarding({
      isSignedIn: true,
      isApprovedMember: true,
      uid: 'u1',
      storage,
    }),
    true
  );

  markMemberOnboardingDone('u1', storage);
  assert.equal(hasCompletedMemberOnboarding('u1', storage), true);
  assert.equal(hasCompletedMemberOnboarding('u2', storage), false);
  assert.equal(storage.getItem(getOnboardingStorageKey('u1')), '1');
  assert.equal(
    shouldShowMemberOnboarding({
      isSignedIn: true,
      isApprovedMember: true,
      uid: 'u1',
      storage,
    }),
    false
  );
  assert.equal(
    shouldShowMemberOnboarding({
      isSignedIn: true,
      isApprovedMember: true,
      uid: 'u2',
      dismissed: true,
      storage,
    }),
    false
  );

  resetMemberOnboarding('u1', storage);
  assert.equal(hasCompletedMemberOnboarding('u1', storage), false);
});

test('every registered studio sub-tool has a clear 1-line Arabic description', () => {
  const studioIds = Object.keys(STUDIO_SUBTOOLS) as Array<keyof typeof STUDIO_SUBTOOLS>;
  for (const studioId of studioIds) {
    for (const tool of STUDIO_SUBTOOLS[studioId]) {
      const desc = getStudioSubToolDescription(studioId, tool.id);
      assert.ok(desc.length >= 12, `Missing clear description for ${studioId}.${tool.id}`);
      assert.notEqual(desc, 'أداة متخصصة داخل مساحة عمل اللجنة.');
    }
  }
  assert.equal(COMMITTEE_HUB_TOOL_GUIDES.length, 3);
});

test('handover checklist summarizes open tasks, activities, and resources clearly', () => {
  const emptyChecklist = buildHandoverChecklist({
    openTasks: [],
    upcomingEvents: [],
    activeInitiatives: [],
    resources: [],
  });
  assert.equal(emptyChecklist.length, 3);
  assert.equal(emptyChecklist[0].ready, true);
  assert.equal(emptyChecklist[1].ready, true);
  assert.equal(emptyChecklist[2].ready, false);

  const activeChecklist = buildHandoverChecklist({
    openTasks: [{} as never, {} as never],
    upcomingEvents: [{} as never],
    activeInitiatives: [],
    resources: [{} as never],
  });
  assert.equal(activeChecklist[0].count, 2);
  assert.equal(activeChecklist[0].ready, false);
  assert.equal(activeChecklist[1].count, 1);
  assert.equal(activeChecklist[2].ready, true);
});

test('volunteer task date label prefers completedAt, then updatedAt, then dueDate', () => {
  assert.equal(
    getVolunteerTaskDateLabel({
      completedAt: '2026-12-10T14:22:00Z',
      updatedAt: '2026-12-09T10:00:00Z',
      dueDate: '2026-12-08',
    }),
    '2026-12-10'
  );
  assert.equal(
    getVolunteerTaskDateLabel({
      updatedAt: '2026-11-05T09:00:00Z',
      dueDate: '2026-11-01',
    }),
    '2026-11-05'
  );
  assert.equal(getVolunteerTaskDateLabel({ dueDate: '2026-10-15' }), '2026-10-15');
  assert.equal(getVolunteerTaskDateLabel({}), 'غير محدد');
});
