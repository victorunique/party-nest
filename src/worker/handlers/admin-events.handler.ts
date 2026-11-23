import { evaluateDeadline } from '../../core/deadline/deadline.engine';
import { calculateEventStats } from '../../core/stats/stats.engine';
import { validateCreateEventDto } from '../../core/validation/validation.engine';
import type {
  CreateEventDto,
  DeadlineEvaluationResult,
  EventStatus,
  PartyEvent,
  UpdateEventDto
} from '../../shared/types/event.types';
import type { EventStatsSummary } from '../../shared/types/rsvp.types';
import { jsonError, jsonSuccess, type WorkerEnv } from '../env';
import {
  createEvent,
  getEventById,
  listAllEvents,
  rotateEventPublicToken,
  updateEvent
} from '../repositories/event.repository';
import { listRsvpsByEventId, purgeEventRsvpPii } from '../repositories/rsvp.repository';

export interface EnrichedPartyEvent extends PartyEvent {
  readonly stats: EventStatsSummary;
  readonly rsvpState: DeadlineEvaluationResult;
}

async function enrichEventWithStats(
  db: D1Database,
  event: PartyEvent,
  nowUtc: string
): Promise<EnrichedPartyEvent> {
  const rsvps = await listRsvpsByEventId(db, event.id);
  const stats = calculateEventStats({ expectedInvites: event.expectedInvites, rsvps });
  const rsvpState = evaluateDeadline({
    eventStatus: event.status,
    partyStartAtUtc: event.partyStartAt,
    rsvpOffsetMinutes: event.rsvpOffsetMinutes,
    rsvpManualClosed: event.rsvpManualClosed,
    maxChildren: event.maxChildren,
    currentConfirmedChildren: stats.totalConfirmedChildren,
    nowUtc
  });
  return { ...event, stats, rsvpState };
}

export async function handleListAdminEvents(
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const events = await listAllEvents(env.DB);
  const enriched = await Promise.all(events.map((e) => enrichEventWithStats(env.DB, e, nowUtc)));
  return jsonSuccess(enriched);
}

export async function handleGetAdminEvent(
  eventId: string,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const event = await getEventById(env.DB, eventId);
  if (!event) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  return jsonSuccess(await enrichEventWithStats(env.DB, event, nowUtc));
}

export async function handleCreateAdminEvent(
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const dto = (await request.json().catch(() => ({}))) as CreateEventDto;
  const validation = validateCreateEventDto(dto);
  if (!validation.ok) {
    return jsonError('INVALID_INPUT', 'Please check the event form fields.', 422, validation.errors);
  }
  const created = await createEvent(env.DB, validation.value, nowUtc);
  return jsonSuccess(await enrichEventWithStats(env.DB, created, nowUtc), 201);
}

export async function handleUpdateAdminEvent(
  eventId: string,
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const existing = await getEventById(env.DB, eventId);
  if (!existing) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const dto = (await request.json().catch(() => ({}))) as UpdateEventDto;
  const validation = validateCreateEventDto({ ...existing, ...dto });
  if (!validation.ok) {
    return jsonError('INVALID_INPUT', 'Please check the updated event fields.', 422, validation.errors);
  }
  const updated = await updateEvent(env.DB, existing, dto, nowUtc);
  return jsonSuccess(await enrichEventWithStats(env.DB, updated, nowUtc));
}

export async function handleUpdateEventStatus(
  eventId: string,
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const existing = await getEventById(env.DB, eventId);
  if (!existing) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const body = (await request.json().catch(() => ({}))) as { readonly status?: EventStatus };
  const validStatuses: readonly EventStatus[] = ['draft', 'published', 'cancelled', 'completed', 'archived'];
  if (!body.status || !validStatuses.includes(body.status)) {
    return jsonError('INVALID_INPUT', 'Invalid event status.', 422);
  }
  const updated = await updateEvent(env.DB, existing, { status: body.status }, nowUtc);
  return jsonSuccess(await enrichEventWithStats(env.DB, updated, nowUtc));
}

export async function handleRotateEventToken(
  eventId: string,
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { readonly confirmInvalidatePrintedQr?: boolean };
  if (!body.confirmInvalidatePrintedQr) {
    return jsonError('INVALID_INPUT', 'Confirmation required to invalidate existing QR codes.', 422);
  }
  const updated = await rotateEventPublicToken(env.DB, eventId, nowUtc);
  if (!updated) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  return jsonSuccess(await enrichEventWithStats(env.DB, updated, nowUtc));
}

export async function handlePurgeEventPii(
  eventId: string,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const existing = await getEventById(env.DB, eventId);
  if (!existing) return jsonError('EVENT_NOT_FOUND', 'Birthday party event not found.', 404);
  const redactedCount = await purgeEventRsvpPii(env.DB, eventId, nowUtc);
  return jsonSuccess({ purged: true, redactedCount });
}
