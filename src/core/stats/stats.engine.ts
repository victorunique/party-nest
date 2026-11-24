import type {
  EventStatsSummary,
  RsvpStatus
} from '../../shared/types/rsvp.types';

export interface RsvpRecordForStats {
  readonly status: RsvpStatus;
  readonly invitedChildren: readonly string[];
  readonly siblings: readonly string[];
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
    for (const sib of rsvp.siblings) {
      names.push(`${sib} (Sibling)`);
    }
  }
  return names.sort((a, b) => a.localeCompare(b, 'en-GB'));
}

function countChildTotals(rsvps: readonly RsvpRecordForStats[]): {
  readonly invitedChildrenCount: number;
  readonly siblingsCount: number;
} {
  let invitedChildrenCount = 0;
  let siblingsCount = 0;

  for (const rsvp of rsvps) {
    if (rsvp.status !== 'attending') {
      continue;
    }
    invitedChildrenCount += rsvp.invitedChildren.length;
    siblingsCount += rsvp.siblings.length;
  }

  return { invitedChildrenCount, siblingsCount };
}

export function calculateEventStats(input: StatsCalculationInput): EventStatsSummary {
  const totalResponses = input.rsvps.length;
  const attendingFamilies = input.rsvps.filter((r) => r.status === 'attending').length;
  const declinedFamilies = totalResponses - attendingFamilies;
  const counts = countChildTotals(input.rsvps);
  const totalConfirmedChildren = counts.invitedChildrenCount + counts.siblingsCount;
  const awaitingReplies =
    input.expectedInvites === null
      ? null
      : Math.max(0, input.expectedInvites - totalResponses);

  return {
    totalResponses,
    attendingFamilies,
    declinedFamilies,
    invitedChildrenCount: counts.invitedChildrenCount,
    siblingsCount: counts.siblingsCount,
    totalConfirmedChildren,
    awaitingReplies,
    confirmedChildrenNames: collectConfirmedNames(input.rsvps)
  };
}
