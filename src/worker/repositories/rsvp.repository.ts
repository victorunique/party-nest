import type { ValidatedRsvpData } from '../../core/validation/validation.engine';
import type {
  RsvpRecord,
  RsvpSource,
  RsvpStatus,
  SiblingApprovalStatus
} from '../../shared/types/rsvp.types';

interface RsvpRow {
  readonly id: string;
  readonly event_id: string;
  readonly invited_children_json: string;
  readonly invited_child_count: number;
  readonly parent_name: string;
  readonly status: RsvpStatus;
  readonly siblings_json: string;
  readonly sibling_count: number;
  readonly sibling_status: SiblingApprovalStatus;
  readonly contact: string | null;
  readonly message: string | null;
  readonly source: RsvpSource;
  readonly idempotency_key: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

function mapRowToRsvp(row: RsvpRow): RsvpRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    invitedChildren: JSON.parse(row.invited_children_json) as string[],
    invitedChildCount: Number(row.invited_child_count),
    parentName: row.parent_name,
    status: row.status,
    siblings: JSON.parse(row.siblings_json) as string[],
    siblingCount: Number(row.sibling_count),
    siblingStatus: row.sibling_status,
    contact: row.contact,
    message: row.message,
    source: row.source,
    idempotencyKey: row.idempotency_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function listRsvpsByEventId(
  db: D1Database,
  eventId: string
): Promise<readonly RsvpRecord[]> {
  const res = await db
    .prepare('SELECT * FROM rsvps WHERE event_id = ?1 ORDER BY created_at DESC')
    .bind(eventId)
    .all<RsvpRow>();
  return (res.results ?? []).map(mapRowToRsvp);
}

export async function getRsvpById(db: D1Database, id: string): Promise<RsvpRecord | null> {
  const row = await db.prepare('SELECT * FROM rsvps WHERE id = ?1').bind(id).first<RsvpRow>();
  return row ? mapRowToRsvp(row) : null;
}

export async function findRsvpByIdempotencyKey(
  db: D1Database,
  eventId: string,
  idempotencyKey: string
): Promise<RsvpRecord | null> {
  const row = await db
    .prepare('SELECT * FROM rsvps WHERE event_id = ?1 AND idempotency_key = ?2')
    .bind(eventId, idempotencyKey)
    .first<RsvpRow>();
  return row ? mapRowToRsvp(row) : null;
}

const ATOMIC_INSERT_RSVP_SQL = `
  INSERT INTO rsvps (
    id, event_id, invited_children_json, invited_child_count,
    parent_name, status, siblings_json, sibling_count, sibling_status,
    contact, message, source, idempotency_key, created_at, updated_at
  )
  SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15
  WHERE ?16 = 0
  OR (SELECT e.max_children FROM events e WHERE e.id = ?2) IS NULL
  OR (
    (
      SELECT COALESCE(SUM(
        r.invited_child_count + CASE WHEN r.sibling_status = 'approved' THEN r.sibling_count ELSE 0 END
      ), 0)
      FROM rsvps r
      WHERE r.event_id = ?2 AND r.status = 'attending'
    ) + ?16 <= (SELECT e.max_children FROM events e WHERE e.id = ?2)
  )
`;

function computeImmediateSeatDemand(data: ValidatedRsvpData, enforceCapacity: boolean): number {
  if (!enforceCapacity || data.status !== 'attending') return 0;
  const approvedSibs = data.siblingStatus === 'approved' ? data.siblings.length : 0;
  return data.invitedChildren.length + approvedSibs;
}

export async function insertRsvpAtomic(
  db: D1Database,
  params: {
    readonly eventId: string;
    readonly data: ValidatedRsvpData;
    readonly source: RsvpSource;
    readonly idempotencyKey: string | null;
    readonly enforceCapacity: boolean;
    readonly nowUtc?: string;
  }
): Promise<{ readonly ok: true; readonly record: RsvpRecord } | { readonly ok: false; readonly reason: 'CAPACITY_REACHED' }> {
  const id = crypto.randomUUID();
  const now = params.nowUtc ?? new Date().toISOString();
  const d = params.data;
  const seats = computeImmediateSeatDemand(d, params.enforceCapacity);

  const res = await db
    .prepare(ATOMIC_INSERT_RSVP_SQL)
    .bind(
      id, params.eventId, JSON.stringify(d.invitedChildren), d.invitedChildren.length,
      d.parentName, d.status, JSON.stringify(d.siblings), d.siblings.length, d.siblingStatus,
      d.contact, d.message, params.source, params.idempotencyKey, now, now, seats
    )
    .run();

  if ((res.meta?.changes ?? 0) === 0) {
    return { ok: false, reason: 'CAPACITY_REACHED' };
  }
  return { ok: true, record: (await getRsvpById(db, id))! };
}

const UPDATE_RSVP_SQL = `
  UPDATE rsvps SET
    invited_children_json = ?2, invited_child_count = ?3,
    parent_name = ?4, status = ?5,
    siblings_json = ?6, sibling_count = ?7, sibling_status = ?8,
    contact = ?9, message = ?10, updated_at = ?11
  WHERE id = ?1
`;

export async function updateRsvpRecord(
  db: D1Database,
  id: string,
  data: ValidatedRsvpData,
  nowUtc = new Date().toISOString()
): Promise<RsvpRecord | null> {
  await db
    .prepare(UPDATE_RSVP_SQL)
    .bind(
      id, JSON.stringify(data.invitedChildren), data.invitedChildren.length,
      data.parentName, data.status, JSON.stringify(data.siblings),
      data.siblings.length, data.siblingStatus, data.contact, data.message, nowUtc
    )
    .run();
  return getRsvpById(db, id);
}

export async function deleteRsvpRecord(db: D1Database, id: string): Promise<boolean> {
  const res = await db.prepare('DELETE FROM rsvps WHERE id = ?1').bind(id).run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function purgeEventRsvpPii(
  db: D1Database,
  eventId: string,
  nowUtc = new Date().toISOString()
): Promise<number> {
  const res = await db
    .prepare(
      `UPDATE rsvps
       SET invited_children_json = '["Redacted Child"]',
           parent_name = 'Redacted Parent',
           siblings_json = CASE WHEN sibling_count > 0 THEN '["Redacted Sibling"]' ELSE '[]' END,
           contact = NULL, message = NULL, updated_at = ?2
       WHERE event_id = ?1`
    )
    .bind(eventId, nowUtc)
    .run();
  await db
    .prepare('UPDATE events SET pii_purged_at = ?2, updated_at = ?2 WHERE id = ?1')
    .bind(eventId, nowUtc)
    .run();
  return res.meta?.changes ?? 0;
}
