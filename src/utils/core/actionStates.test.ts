import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getEventStatusTransitionOptions,
  getInitiativeApplicationActions,
  getMembershipRowActions,
  getSupportTicketAvailableActions,
} from './actionStates';

test('getSupportTicketAvailableActions hides redundant or finalized controls by status', () => {
  assert.deepEqual(getSupportTicketAvailableActions('open'), {
    showInReviewButton: true,
    showResolveButton: true,
    showResolutionInput: true,
    isClosed: false,
  });

  assert.deepEqual(getSupportTicketAvailableActions('in_review'), {
    showInReviewButton: false,
    showResolveButton: true,
    showResolutionInput: true,
    isClosed: false,
  });

  assert.deepEqual(getSupportTicketAvailableActions('resolved'), {
    showInReviewButton: false,
    showResolveButton: false,
    showResolutionInput: false,
    isClosed: true,
  });
});

test('getMembershipRowActions hides accept/reject once membership is active, rejected, or suspended', () => {
  const baseSuperAdmin = {
    isSuperAdmin: true,
    isSelf: false,
    targetIsSuperAdmin: false,
    canDelete: true,
  };

  assert.deepEqual(getMembershipRowActions('pending', baseSuperAdmin), {
    showApprove: true,
    showReject: true,
    showReactivate: false,
    showSuspend: false,
    showRejectionInput: true,
    showDelete: true,
  });

  assert.deepEqual(getMembershipRowActions('active', baseSuperAdmin), {
    showApprove: false,
    showReject: false,
    showReactivate: false,
    showSuspend: true,
    showRejectionInput: false,
    showDelete: true,
  });

  assert.deepEqual(
    getMembershipRowActions('active', {
      isSuperAdmin: true,
      isSelf: true,
      targetIsSuperAdmin: true,
      canDelete: false,
    }),
    {
      showApprove: false,
      showReject: false,
      showReactivate: false,
      showSuspend: false,
      showRejectionInput: false,
      showDelete: false,
    }
  );

  assert.deepEqual(getMembershipRowActions('rejected', baseSuperAdmin), {
    showApprove: false,
    showReject: false,
    showReactivate: false,
    showSuspend: false,
    showRejectionInput: false,
    showDelete: true,
  });

  assert.deepEqual(getMembershipRowActions('suspended', baseSuperAdmin), {
    showApprove: false,
    showReject: false,
    showReactivate: true,
    showSuspend: false,
    showRejectionInput: false,
    showDelete: true,
  });
});

test('getInitiativeApplicationActions hides approve/reject once decided or initiative ended', () => {
  assert.deepEqual(
    getInitiativeApplicationActions('pending', {
      initiativeEnded: false,
      canDeleteInitiative: false,
    }),
    {
      showApprove: true,
      showReject: true,
      showAttendanceToggle: false,
      showDelete: true,
    }
  );

  assert.deepEqual(
    getInitiativeApplicationActions('active', {
      initiativeEnded: false,
      canDeleteInitiative: false,
    }),
    {
      showApprove: false,
      showReject: false,
      showAttendanceToggle: true,
      showDelete: false,
    }
  );

  assert.deepEqual(
    getInitiativeApplicationActions('rejected', {
      initiativeEnded: false,
      canDeleteInitiative: false,
    }),
    {
      showApprove: false,
      showReject: false,
      showAttendanceToggle: false,
      showDelete: true,
    }
  );

  assert.deepEqual(
    getInitiativeApplicationActions('waitlisted', {
      initiativeEnded: false,
      canDeleteInitiative: false,
    }),
    {
      showApprove: true,
      showReject: true,
      showAttendanceToggle: false,
      showDelete: true,
    }
  );

  assert.deepEqual(
    getInitiativeApplicationActions('active', {
      initiativeEnded: true,
      canDeleteInitiative: true,
    }),
    {
      showApprove: false,
      showReject: false,
      showAttendanceToggle: false,
      showDelete: true,
    }
  );
});

test('getEventStatusTransitionOptions excludes current status and locks completed events', () => {
  assert.deepEqual(getEventStatusTransitionOptions('upcoming'), ['ongoing', 'completed']);
  assert.deepEqual(getEventStatusTransitionOptions('ongoing'), ['upcoming', 'completed']);
  assert.deepEqual(getEventStatusTransitionOptions('completed'), []);
});
