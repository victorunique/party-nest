import { serializeRsvpsToCsv } from '../../core/csv/csv.engine';
import {
  buildRollCallEntries,
  doesRollCallTargetExist,
  validateRollCallUpdate
} from '../../core/roll-call/roll-call.engine';
import { calculateEventStats } from '../../core/stats/stats.engine';
import { validateAdminRsvpUpsert } from '../../core/validation/validation.engine';
import type { AdminRsvpUpsertDto, RollCallEntry, RsvpRecord } from '../../shared/types/rsvp.types';
import { jsonError, jsonSuccess, type WorkerEnv } from '../env';
import { getEventById } from '../repositories/event.repository';
import {
  listRollCallStatusesByEventId,
  resetEventRollCallStatuses,
  upsertRollCallStatus
} from '../repositories/roll-call.repository';
import {
  deleteRsvpRecord,
  getRsvpById,
  insertRsvpAtomic,
  listRsvpsByEventId,
  updateRsvpRecord
} from '../repositories/rsvp.repository';

async function loadEventRollCall(
  db: D1Database,
  eventId: string,
  rsvps: readonly RsvpRecord[]
): Promise<readonly RollCallEntry[]> {
  const statusMap = await listRollCallStatusesByEventId(db, eventId);
  return buildRollCallEntries(rsvps, statusMap);
}

export async function handleGetEventStats(eventId: string, env: WorkerEnv): Promise<Response> {
  const event = await getEventById(env.DB, eventId);
  if (!event) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const rsvps = await listRsvpsByEventId(env.DB, eventId);
  const stats = calculateEventStats({ expectedInvites: event.expectedInvites, rsvps });
  return jsonSuccess(stats);
}

export async function handleListAdminRsvps(eventId: string, env: WorkerEnv): Promise<Response> {
  const event = await getEventById(env.DB, eventId);
  if (!event) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const rsvps = await listRsvpsByEventId(env.DB, eventId);
  const stats = calculateEventStats({ expectedInvites: event.expectedInvites, rsvps });
  const rollCall = await loadEventRollCall(env.DB, eventId, rsvps);
  return jsonSuccess({ rsvps, stats, rollCall });
}

export async function handleUpdateRollCallStatus(
  eventId: string,
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const event = await getEventById(env.DB, eventId);
  if (!event) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const body = await request.json().catch(() => null);
  const validation = validateRollCallUpdate(body);
  if (!validation.ok) {
    return jsonError('INVALID_INPUT', 'Invalid roll-call status update.', 422, validation.errors);
  }
  const rsvp = await getRsvpById(env.DB, validation.value.rsvpId);
  if (!rsvp || rsvp.eventId !== eventId || !doesRollCallTargetExist(rsvp, validation.value.childKind, validation.value.childIndex)) {
    return jsonError('RSVP_NOT_FOUND', 'Confirmed child not found for this event.', 404);
  }
  await upsertRollCallStatus(env.DB, eventId, validation.value, nowUtc);
  const rsvps = await listRsvpsByEventId(env.DB, eventId);
  return jsonSuccess({ rollCall: await loadEventRollCall(env.DB, eventId, rsvps) });
}

export async function handleResetRollCall(eventId: string, env: WorkerEnv): Promise<Response> {
  const event = await getEventById(env.DB, eventId);
  if (!event) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  await resetEventRollCallStatuses(env.DB, eventId);
  const rsvps = await listRsvpsByEventId(env.DB, eventId);
  return jsonSuccess({ rollCall: await loadEventRollCall(env.DB, eventId, rsvps) });
}

export async function handleExportEventCsv(eventId: string, env: WorkerEnv): Promise<Response> {
  const event = await getEventById(env.DB, eventId);
  if (!event) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const rsvps = await listRsvpsByEventId(env.DB, eventId);
  const csv = serializeRsvpsToCsv(rsvps);
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="rsvps-${event.childName.toLowerCase()}-${event.id.slice(0, 8)}.csv"`
    }
  });
}

export async function handleCreateManualRsvp(
  eventId: string,
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const event = await getEventById(env.DB, eventId);
  if (!event) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const dto = (await request.json().catch(() => ({}))) as AdminRsvpUpsertDto;
  const validation = validateAdminRsvpUpsert(dto);
  if (!validation.ok) {
    return jsonError('INVALID_INPUT', 'Please check the RSVP fields.', 422, validation.errors);
  }
  const inserted = await insertRsvpAtomic(env.DB, {
    eventId,
    data: validation.value,
    source: 'admin_manual',
    idempotencyKey: null,
    enforceCapacity: false,
    nowUtc
  });
  if (!inserted.ok) return jsonError('CAPACITY_REACHED', 'Event capacity reached.', 409);
  return jsonSuccess(inserted.record, 201);
}

function mergeAdminRsvpDto(
  existing: RsvpRecord,
  dto: Partial<AdminRsvpUpsertDto>
): AdminRsvpUpsertDto {
  return {
    status: dto.status ?? existing.status,
    invitedChildren: dto.invitedChildren ?? existing.invitedChildren,
    parentName: dto.parentName ?? existing.parentName,
    siblings: dto.siblings ?? existing.siblings,
    contact: dto.contact === undefined ? existing.contact : dto.contact,
    message: dto.message === undefined ? existing.message : dto.message
  };
}

export async function handleUpdateAdminRsvp(
  rsvpId: string,
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const existing = await getRsvpById(env.DB, rsvpId);
  if (!existing) return jsonError('RSVP_NOT_FOUND', 'RSVP record not found.', 404);
  const dto = (await request.json().catch(() => ({}))) as Partial<AdminRsvpUpsertDto>;
  const validation = validateAdminRsvpUpsert(mergeAdminRsvpDto(existing, dto));
  if (!validation.ok) {
    return jsonError('INVALID_INPUT', 'Please check the updated RSVP fields.', 422, validation.errors);
  }
  const updated = await updateRsvpRecord(env.DB, rsvpId, validation.value, nowUtc);
  return jsonSuccess(updated);
}

export async function handleDeleteAdminRsvp(rsvpId: string, env: WorkerEnv): Promise<Response> {
  const deleted = await deleteRsvpRecord(env.DB, rsvpId);
  if (!deleted) return jsonError('RSVP_NOT_FOUND', 'RSVP record not found.', 404);
  return jsonSuccess({ deleted: true });
}
