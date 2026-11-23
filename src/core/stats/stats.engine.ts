import type {
  EventStatsSummary,
  RsvpStatus,
  SiblingApprovalStatus
} from '../../shared/types/rsvp.types';

export interface RsvpRecordForStats {
  readonly status: RsvpStatus;
  readonly invitedChildren: readonly string[];
  readonly siblings: readonly string[];
  readonly siblingStatus: SiblingApprovalStatus;
}

export interface StatsCalculationInput {
  readonly expectedInvites: number | null;
  readonly rsvps: readonly RsvpRecordForStats[];
}

function collectConfirmedNames(rsvps: readonly RsvpRecordForStats[]): readonly string[] {
  const names: string[] = [];
  for (const rsvp of rsvps) {
    if (rsvp.status !== 'attending') {
      continue;
    }
    for (const child of rsvp.invitedChildren) {
      names.push(child);
    }
    if (rsvp.siblingStatus === 'approved') {
      for (const sib of rsvp.siblings) {
        names.push(`${sib} (Sibling)`);
      }
    }
  }
  return names.sort((a, b) => a.localeCompare(b, 'en-GB'));
}

function countChildTotals(rsvps: readonly RsvpRecordForStats[]): {
  readonly invitedChildrenCount: number;
  readonly approvedSiblingsCount: number;
  readonly pendingSiblingsCount: number;
} {
  let invitedChildrenCount = 0;
  let approvedSiblingsCount = 0;
  let pendingSiblingsCount = 0;

  for (const rsvp of rsvps) {
    if (rsvp.status !== 'attending') {
      continue;
    }
    invitedChildrenCount += rsvp.invitedChildren.length;
    if (rsvp.siblingStatus === 'approved') {
      approvedSiblingsCount += rsvp.siblings.length;
    } else if (rsvp.siblingStatus === 'pending') {
      pendingSiblingsCount += rsvp.siblings.length;
    }
  }

  return { invitedChildrenCount, approvedSiblingsCount, pendingSiblingsCount };
}

export function calculateEventStats(input: StatsCalculationInput): EventStatsSummary {
  const totalResponses = input.rsvps.length;
  const attendingFamilies = input.rsvps.filter((r) => r.status === 'attending').length;
  const declinedFamilies = totalResponses - attendingFamilies;
  const counts = countChildTotals(input.rsvps);
  const totalConfirmedChildren = counts.invitedChildrenCount + counts.approvedSiblingsCount;
  const awaitingReplies =
    input.expectedInvites === null
      ? null
      : Math.max(0, input.expectedInvites - totalResponses);

  return {
    totalResponses,
    attendingFamilies,
    declinedFamilies,
    invitedChildrenCount: counts.invitedChildrenCount,
    approvedSiblingsCount: counts.approvedSiblingsCount,
    pendingSiblingsCount: counts.pendingSiblingsCount,
    totalConfirmedChildren,
    awaitingReplies,
    confirmedChildrenNames: collectConfirmedNames(input.rsvps)
  };
}
