import { describe, expect, it } from 'vitest';
import { calculateEventStats } from '../../src/core/stats/stats.engine';

describe('Multi-Child & Sibling Stats Aggregation Engine (TDD)', () => {
  it('separates family responses from multi-child and sibling counts under siblings_approval', () => {
    const stats = calculateEventStats({
      expectedInvites: 10,
      rsvps: [
        {
          status: 'attending',
          invitedChildren: ['Emma', 'Sophie'],
          siblings: ['Jack'],
          siblingStatus: 'pending'
        },
        {
          status: 'attending',
          invitedChildren: ['Lucas'],
          siblings: ['Lily', 'Noah'],
          siblingStatus: 'approved'
        },
        {
          status: 'attending',
          invitedChildren: ['Oliver'],
          siblings: ['Max'],
          siblingStatus: 'declined'
        },
        {
          status: 'declined',
          invitedChildren: ['Mia', 'Ava'],
          siblings: [],
          siblingStatus: 'none'
        }
      ]
    });

    expect(stats.totalResponses).toBe(4);
    expect(stats.attendingFamilies).toBe(3);
    expect(stats.declinedFamilies).toBe(1);
    expect(stats.invitedChildrenCount).toBe(4);
    expect(stats.approvedSiblingsCount).toBe(2);
    expect(stats.pendingSiblingsCount).toBe(1);
    expect(stats.totalConfirmedChildren).toBe(6);
    expect(stats.awaitingReplies).toBe(6);
    expect(stats.confirmedChildrenNames).toEqual([
      'Emma',
      'Lily (Sibling)',
      'Lucas',
      'Noah (Sibling)',
      'Oliver',
      'Sophie'
    ]);
  });

  it('returns null for awaitingReplies when expectedInvites is null', () => {
    const stats = calculateEventStats({
      expectedInvites: null,
      rsvps: []
    });
    expect(stats.awaitingReplies).toBeNull();
    expect(stats.totalConfirmedChildren).toBe(0);
    expect(stats.confirmedChildrenNames).toEqual([]);
  });

  it('clamps awaitingReplies to 0 when totalResponses exceeds expectedInvites', () => {
    const stats = calculateEventStats({
      expectedInvites: 1,
      rsvps: [
        {
          status: 'attending',
          invitedChildren: ['Leo'],
          siblings: [],
          siblingStatus: 'none'
        },
        {
          status: 'declined',
          invitedChildren: ['Sam'],
          siblings: [],
          siblingStatus: 'none'
        }
      ]
    });
    expect(stats.awaitingReplies).toBe(0);
  });
});
