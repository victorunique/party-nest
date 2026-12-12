import { buildRollCallKey } from '../../core/roll-call/roll-call.engine';
import type {
  RollCallChildKind,
  RollCallStatus,
  UpdateRollCallStatusDto
} from '../../shared/types/rsvp.types';

interface RollCallRow {
  readonly rsvp_id: string;
  readonly child_kind: RollCallChildKind;
  readonly child_index: number;
  readonly status: RollCallStatus;
}

export async function listRollCallStatusesByEventId(
  db: D1Database,
  eventId: string
): Promise<ReadonlyMap<string, RollCallStatus>> {
  const res = await db
    .prepare(
      'SELECT rsvp_id, child_kind, child_index, status FROM roll_call_statuses WHERE event_id = ?1'
    )
    .bind(eventId)
    .all<RollCallRow>();

  const statusMap = new Map<string, RollCallStatus>();
  for (const row of res.results ?? []) {
    const key = buildRollCallKey(row.rsvp_id, row.child_kind, Number(row.child_index));
    statusMap.set(key, row.status);
  }
  return statusMap;
}

const UPSERT_ROLL_CALL_SQL = `
  INSERT INTO roll_call_statuses (event_id, rsvp_id, child_kind, child_index, status, updated_at)
  VALUES (?1, ?2, ?3, ?4, ?5, ?6)
  ON CONFLICT(event_id, rsvp_id, child_kind, child_index)
  DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at
`;

export async function upsertRollCallStatus(
  db: D1Database,
  eventId: string,
  dto: UpdateRollCallStatusDto,
  nowUtc = new Date().toISOString()
): Promise<void> {
  await db
    .prepare(UPSERT_ROLL_CALL_SQL)
    .bind(eventId, dto.rsvpId, dto.childKind, dto.childIndex, dto.status, nowUtc)
    .run();
}

export async function resetEventRollCallStatuses(
  db: D1Database,
  eventId: string
): Promise<number> {
  const res = await db
    .prepare('DELETE FROM roll_call_statuses WHERE event_id = ?1')
    .bind(eventId)
    .run();
  return res.meta?.changes ?? 0;
}
