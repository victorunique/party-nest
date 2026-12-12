import { describe, expect, it } from 'vitest';
import {
  buildRollCallEntries,
  buildRollCallKey,
  doesRollCallTargetExist,
  getNextRollCallStatus,
  summarizeRollCall,
  validateRollCallUpdate
} from '../../src/core/roll-call/roll-call.engine';
import type { RollCallStatus } from '../../src/shared/types/rsvp.types';

describe('Roll-Call Attendance Engine (TDD)', () => {
  it('builds deterministic composite keys for invited children and siblings', () => {
    expect(buildRollCallKey('rsvp-1', 'invited', 0)).toBe('rsvp-1:invited:0');
    expect(buildRollCallKey('rsvp-2', 'sibling', 1)).toBe('rsvp-2:sibling:1');
  });

  it('cycles roll-call statuses: pending -> checked_in -> departed -> pending', () => {
    expect(getNextRollCallStatus('pending')).toBe('checked_in');
    expect(getNextRollCallStatus('checked_in')).toBe('departed');
    expect(getNextRollCallStatus('departed')).toBe('pending');
  });

  it('builds sorted roll-call entries from attending RSVPs only and merges persisted statuses', () => {
    const statusMap = new Map<string, RollCallStatus>([
      ['r1:invited:0', 'checked_in'],
      ['r1:sibling:0', 'departed']
    ]);

    const entries = buildRollCallEntries(
      [
        {
          id: 'r1',
          status: 'attending',
          parentName: 'Sarah',
          invitedChildren: ['Emma'],
          siblings: ['Jack']
        },
        {
          id: 'r2',
          status: 'attending',
          parentName: 'Claire',
          invitedChildren: ['Emma'],
          siblings: []
        },
        {
          id: 'r3',
          status: 'declined',
          parentName: 'Tom',
          invitedChildren: ['Ben'],
          siblings: ['Lucy']
        }
      ],
      statusMap
    );

    expect(entries).toEqual([
      {
        key: 'r2:invited:0',
        rsvpId: 'r2',
        childKind: 'invited',
        childIndex: 0,
        displayName: 'Emma',
        parentName: 'Claire',
        status: 'pending'
      },
      {
        key: 'r1:invited:0',
        rsvpId: 'r1',
        childKind: 'invited',
        childIndex: 0,
        displayName: 'Emma',
        parentName: 'Sarah',
        status: 'checked_in'
      },
      {
        key: 'r1:sibling:0',
        rsvpId: 'r1',
        childKind: 'sibling',
        childIndex: 0,
        displayName: 'Jack (Sibling)',
        parentName: 'Sarah',
        status: 'departed'
      }
    ]);
  });

  it('breaks ties by key when displayName and parentName are identical', () => {
    const entries = buildRollCallEntries(
      [
        {
          id: 'r2',
          status: 'attending',
          parentName: 'Alex',
          invitedChildren: ['Sam'],
          siblings: []
        },
        {
          id: 'r1',
          status: 'attending',
          parentName: 'Alex',
          invitedChildren: ['Sam'],
          siblings: []
        }
      ],
      new Map()
    );

    expect(entries.map((e) => e.key)).toEqual(['r1:invited:0', 'r2:invited:0']);
  });

  it('summarizes roll-call counts accurately', () => {
    const summary = summarizeRollCall([
      {
        key: 'r1:invited:0',
        rsvpId: 'r1',
        childKind: 'invited',
        childIndex: 0,
        displayName: 'Emma',
        parentName: 'Sarah',
        status: 'pending'
      },
      {
        key: 'r1:invited:1',
        rsvpId: 'r1',
        childKind: 'invited',
        childIndex: 1,
        displayName: 'Leo',
        parentName: 'Sarah',
        status: 'checked_in'
      },
      {
        key: 'r2:sibling:0',
        rsvpId: 'r2',
        childKind: 'sibling',
        childIndex: 0,
        displayName: 'Jack (Sibling)',
        parentName: 'Mark',
        status: 'departed'
      },
      {
        key: 'r3:invited:0',
        rsvpId: 'r3',
        childKind: 'invited',
        childIndex: 0,
        displayName: 'Noah',
        parentName: 'Kate',
        status: 'checked_in'
      }
    ]);

    expect(summary).toEqual({
      total: 4,
      pending: 1,
      checkedIn: 2,
      departed: 1
    });

    expect(summarizeRollCall([])).toEqual({
      total: 0,
      pending: 0,
      checkedIn: 0,
      departed: 0
    });
  });

  it('validates roll-call update DTOs and rejects malformed payloads', () => {
    const valid = validateRollCallUpdate({
      rsvpId: '  rsvp-123  ',
      childKind: 'invited',
      childIndex: 0,
      status: 'checked_in'
    });
    expect(valid).toEqual({
      ok: true,
      value: {
        rsvpId: 'rsvp-123',
        childKind: 'invited',
        childIndex: 0,
        status: 'checked_in'
      }
    });

    const validSibling = validateRollCallUpdate({
      rsvpId: 'rsvp-456',
      childKind: 'sibling',
      childIndex: 2,
      status: 'departed'
    });
    expect(validSibling.ok).toBe(true);

    const nonObject = validateRollCallUpdate(null);
    expect(nonObject.ok).toBe(false);

    const invalidAll = validateRollCallUpdate({
      rsvpId: '   ',
      childKind: 'cousin',
      childIndex: -1,
      status: 'unknown'
    });
    expect(invalidAll.ok).toBe(false);
    if (!invalidAll.ok) {
      expect(invalidAll.errors.rsvpId).toBeDefined();
      expect(invalidAll.errors.childKind).toBeDefined();
      expect(invalidAll.errors.childIndex).toBeDefined();
      expect(invalidAll.errors.status).toBeDefined();
    }

    const nonIntIndex = validateRollCallUpdate({
      rsvpId: 'rsvp-1',
      childKind: 'invited',
      childIndex: 1.5,
      status: 'pending'
    });
    expect(nonIntIndex.ok).toBe(false);
  });

  it('verifies whether a roll-call target exists on an attending RSVP', () => {
    const attending = {
      id: 'r1',
      status: 'attending' as const,
      parentName: 'Sarah',
      invitedChildren: ['Emma', 'Liam'],
      siblings: ['Jack']
    };
    const declined = {
      id: 'r2',
      status: 'declined' as const,
      parentName: 'Tom',
      invitedChildren: ['Ben'],
      siblings: []
    };

    expect(doesRollCallTargetExist(attending, 'invited', 0)).toBe(true);
    expect(doesRollCallTargetExist(attending, 'invited', 1)).toBe(true);
    expect(doesRollCallTargetExist(attending, 'invited', 2)).toBe(false);
    expect(doesRollCallTargetExist(attending, 'invited', -1)).toBe(false);
    expect(doesRollCallTargetExist(attending, 'sibling', 0)).toBe(true);
    expect(doesRollCallTargetExist(attending, 'sibling', 1)).toBe(false);
    expect(doesRollCallTargetExist(declined, 'invited', 0)).toBe(false);
  });
});
