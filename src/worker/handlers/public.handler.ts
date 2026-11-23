import { generateEventIcs } from '../../core/calendar/calendar.engine';
import { evaluateDeadline } from '../../core/deadline/deadline.engine';
import { calculateEventStats } from '../../core/stats/stats.engine';
import { extractCustomIllustrationUrl } from '../../core/validation/image-upload.engine';
import { validatePublicRsvpSubmission } from '../../core/validation/validation.engine';
import type {
  DeadlineEvaluationResult,
  PartyEvent,
  PublicEventView
} from '../../shared/types/event.types';
import type { PublicRsvpSubmitDto } from '../../shared/types/rsvp.types';
import { jsonError, jsonSuccess, type WorkerEnv } from '../env';
import { getEventByPublicToken } from '../repositories/event.repository';
import {
  findRsvpByIdempotencyKey,
  insertRsvpAtomic,
  listRsvpsByEventId
} from '../repositories/rsvp.repository';
import { verifyTurnstileToken } from '../services/turnstile.service';

export interface ResolvedPublicEvent {
  readonly event: PartyEvent;
  readonly rsvpState: DeadlineEvaluationResult;
}

function toPublicEventView(
  e: PartyEvent,
  rsvpState: DeadlineEvaluationResult,
  turnstileSiteKey: string | null
): PublicEventView {
  return {
    title: e.title, childName: e.childName, turningAge: e.turningAge,
    themeId: e.themeId, themeVariant: e.themeVariant,
    customIllustrationUrl: extractCustomIllustrationUrl(e.themeConfigJson),
    timezone: e.timezone,
    partyStartAt: e.partyStartAt, partyEndAt: e.partyEndAt,
    dropoffAt: e.dropoffAt, collectionAt: e.collectionAt,
    scheduleNote: e.scheduleNote, venueName: e.venueName, venueAddress: e.venueAddress,
    mapUrl: e.mapUrl, waiverUrl: e.waiverUrl, siblingPolicy: e.siblingPolicy,
    maxSiblingsPerRsvp: e.maxSiblingsPerRsvp, foodInfo: e.foodInfo,
    importantInfo: e.importantInfo,
    whatsappNumber: e.showWhatsapp ? e.whatsappNumber : null,
    showWhatsapp: e.showWhatsapp, status: e.status,
    importantUpdateNote: e.importantUpdateNote, turnstileSiteKey, rsvpState
  };
}

async function resolvePublicEventAndState(
  token: string,
  env: WorkerEnv,
  nowUtc: string
): Promise<ResolvedPublicEvent | null> {
  const event = await getEventByPublicToken(env.DB, token);
  if (!event) return null;
  const rsvps = await listRsvpsByEventId(env.DB, event.id);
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
  return { event, rsvpState };
}

export async function handleGetPublicEvent(
  token: string,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const resolved = await resolvePublicEventAndState(token, env, nowUtc);
  if (!resolved || !resolved.rsvpState.isPubliclyVisible) {
    return jsonError('EVENT_NOT_FOUND', 'This invitation link is not active.', 404);
  }
  const isProdSecret = Boolean(
    env.TURNSTILE_SECRET_KEY && !env.TURNSTILE_SECRET_KEY.startsWith('1x0000000000000000000000000000000AA')
  );
  const siteKey = isProdSecret ? (env.TURNSTILE_SITE_KEY ?? null) : null;
  return jsonSuccess(toPublicEventView(resolved.event, resolved.rsvpState, siteKey));
}

export async function handleGetPublicCalendarIcs(
  token: string,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const resolved = await resolvePublicEventAndState(token, env, nowUtc);
  if (!resolved || !resolved.rsvpState.isPubliclyVisible) {
    return jsonError('EVENT_NOT_FOUND', 'This invitation link is not active.', 404);
  }
  const ics = generateEventIcs(resolved.event);
  return new Response(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${resolved.event.childName.toLowerCase()}-birthday-party.ics"`
    }
  });
}

function buildClosedRsvpErrorResponse(rsvpState: DeadlineEvaluationResult): Response {
  const isFull = rsvpState.closeReason === 'CAPACITY_REACHED';
  return jsonError(
    isFull ? 'CAPACITY_REACHED' : 'RSVP_CLOSED',
    isFull
      ? 'We have reached the maximum number of children for this venue.'
      : 'Online RSVPs are now closed. Please contact the host directly via WhatsApp.',
    isFull ? 409 : 403
  );
}

async function persistPublicRsvp(
  event: PartyEvent,
  dto: PublicRsvpSubmitDto,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response> {
  const validation = validatePublicRsvpSubmission(dto, {
    siblingPolicy: event.siblingPolicy,
    maxSiblingsPerRsvp: event.maxSiblingsPerRsvp
  });
  if (!validation.ok) {
    return jsonError('INVALID_INPUT', 'Please check the fields below.', 422, validation.errors);
  }
  const inserted = await insertRsvpAtomic(env.DB, {
    eventId: event.id,
    data: validation.value,
    source: 'web_public',
    idempotencyKey: dto.idempotencyKey ?? null,
    enforceCapacity: true,
    nowUtc
  });
  if (!inserted.ok) {
    return jsonError(
      'CAPACITY_REACHED',
      'Not enough remaining spots for this number of children. Please contact the host.',
      409
    );
  }
  return jsonSuccess(inserted.record, 201);
}

export async function handleSubmitPublicRsvp(
  token: string,
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const dto = (await request.json().catch(() => ({}))) as PublicRsvpSubmitDto;
  if (!(await verifyTurnstileToken(dto.turnstileToken, env.TURNSTILE_SECRET_KEY))) {
    return jsonError('TURNSTILE_FAILED', 'Security verification failed. Please refresh and try again.', 400);
  }
  const resolved = await resolvePublicEventAndState(token, env, nowUtc);
  if (!resolved || !resolved.rsvpState.isPubliclyVisible) {
    return jsonError('EVENT_NOT_FOUND', 'This invitation link is not active.', 404);
  }
  if (dto.idempotencyKey) {
    const existing = await findRsvpByIdempotencyKey(env.DB, resolved.event.id, dto.idempotencyKey);
    if (existing) return jsonSuccess(existing, 200);
  }
  if (!resolved.rsvpState.isRsvpOpen) {
    return buildClosedRsvpErrorResponse(resolved.rsvpState);
  }
  return persistPublicRsvp(resolved.event, dto, env, nowUtc);
}
