import type {
  RollCallChildKind,
  RollCallEntry,
  RollCallStatus,
  RollCallSummary,
  RsvpStatus,
  UpdateRollCallStatusDto
} from '../../shared/types/rsvp.types';
import type { ValidationResult } from '../validation/validation.engine';

export interface RsvpRecordForRollCall {
  readonly id: string;
  readonly status: RsvpStatus;
  readonly parentName: string;
  readonly invitedChildren: readonly string[];
  readonly siblings: readonly string[];
}

const VALID_CHILD_KINDS: readonly RollCallChildKind[] = ['invited', 'sibling'];
const VALID_ROLL_CALL_STATUSES: readonly RollCallStatus[] = ['pending', 'checked_in', 'departed'];

const NEXT_STATUS_MAP: Readonly<Record<RollCallStatus, RollCallStatus>> = {
  pending: 'checked_in',
  checked_in: 'departed',
  departed: 'pending'
};

export function buildRollCallKey(
  rsvpId: string,
  childKind: RollCallChildKind,
  childIndex: number
): string {
  return `${rsvpId}:${childKind}:${childIndex}`;
}

export function getNextRollCallStatus(current: RollCallStatus): RollCallStatus {
  return NEXT_STATUS_MAP[current];
}

function createEntry(
  rsvp: RsvpRecordForRollCall,
  childKind: RollCallChildKind,
  childIndex: number,
  displayName: string,
  statusMap: ReadonlyMap<string, RollCallStatus>
): RollCallEntry {
  const key = buildRollCallKey(rsvp.id, childKind, childIndex);
  return {
    key,
    rsvpId: rsvp.id,
    childKind,
    childIndex,
    displayName,
    parentName: rsvp.parentName,
    status: statusMap.get(key) ?? 'pending'
  };
}

function compareRollCallEntries(a: RollCallEntry, b: RollCallEntry): number {
  const nameDiff = a.displayName.localeCompare(b.displayName, 'en-GB');
  if (nameDiff !== 0) return nameDiff;
  const parentDiff = a.parentName.localeCompare(b.parentName, 'en-GB');
  if (parentDiff !== 0) return parentDiff;
  return a.key.localeCompare(b.key, 'en-GB');
}

export function buildRollCallEntries(
  rsvps: readonly RsvpRecordForRollCall[],
  statusMap: ReadonlyMap<string, RollCallStatus>
): readonly RollCallEntry[] {
  const entries: RollCallEntry[] = [];
  for (const rsvp of rsvps) {
    if (rsvp.status !== 'attending') continue;
    rsvp.invitedChildren.forEach((child, idx) => {
      entries.push(createEntry(rsvp, 'invited', idx, child, statusMap));
    });
    rsvp.siblings.forEach((sib, idx) => {
      entries.push(createEntry(rsvp, 'sibling', idx, `${sib} (Sibling)`, statusMap));
    });
  }
  return entries.sort(compareRollCallEntries);
}

export function summarizeRollCall(entries: readonly RollCallEntry[]): RollCallSummary {
  let pending = 0;
  let checkedIn = 0;
  let departed = 0;

  for (const entry of entries) {
    if (entry.status === 'checked_in') checkedIn += 1;
    else if (entry.status === 'departed') departed += 1;
    else pending += 1;
  }

  return {
    total: entries.length,
    pending,
    checkedIn,
    departed
  };
}

export function doesRollCallTargetExist(
  rsvp: RsvpRecordForRollCall,
  childKind: RollCallChildKind,
  childIndex: number
): boolean {
  if (rsvp.status !== 'attending' || childIndex < 0) return false;
  const list = childKind === 'invited' ? rsvp.invitedChildren : rsvp.siblings;
  return childIndex < list.length;
}

function validateRollCallFields(raw: Record<string, unknown>): Record<string, string> {
  const errors: Record<string, string> = {};
  if (typeof raw.rsvpId !== 'string' || raw.rsvpId.trim().length === 0) {
    errors.rsvpId = 'Valid RSVP ID is required.';
  }
  if (!VALID_CHILD_KINDS.includes(raw.childKind as RollCallChildKind)) {
    errors.childKind = 'Child kind must be invited or sibling.';
  }
  if (typeof raw.childIndex !== 'number' || !Number.isInteger(raw.childIndex) || raw.childIndex < 0) {
    errors.childIndex = 'Child index must be a non-negative integer.';
  }
  if (!VALID_ROLL_CALL_STATUSES.includes(raw.status as RollCallStatus)) {
    errors.status = 'Status must be pending, checked_in, or departed.';
  }
  return errors;
}

export function validateRollCallUpdate(dto: unknown): ValidationResult<UpdateRollCallStatusDto> {
  if (!dto || typeof dto !== 'object') {
    return { ok: false, errors: { body: 'Invalid roll-call update payload.' } };
  }
  const raw = dto as Record<string, unknown>;
  const errors = validateRollCallFields(raw);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      rsvpId: (raw.rsvpId as string).trim(),
      childKind: raw.childKind as RollCallChildKind,
      childIndex: raw.childIndex as number,
      status: raw.status as RollCallStatus
    }
  };
}
