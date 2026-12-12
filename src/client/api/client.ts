import type { ApiErrorDetail } from '../../shared/types/api.types';
import type {
  CreateEventDto,
  DeadlineEvaluationResult,
  EventStatus,
  PartyEvent,
  PublicEventView,
  UpdateEventDto
} from '../../shared/types/event.types';
import type {
  AdminRsvpUpsertDto,
  EventStatsSummary,
  PublicRsvpSubmitDto,
  RollCallEntry,
  RsvpRecord,
  UpdateRollCallStatusDto
} from '../../shared/types/rsvp.types';

export interface EnrichedAdminEvent extends PartyEvent {
  readonly stats: EventStatsSummary;
  readonly rsvpState: DeadlineEvaluationResult;
}

export class ApiClientError extends Error {
  readonly detail: ApiErrorDetail;
  readonly status: number;

  constructor(detail: ApiErrorDetail, status: number) {
    super(detail.message);
    this.detail = detail;
    this.status = status;
  }
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(path, { ...init, headers });
  const body = (await res.json()) as { data?: T; error?: ApiErrorDetail };
  if (!res.ok || body.error) {
    throw new ApiClientError(
      body.error ?? { code: 'INTERNAL_ERROR', message: 'Request failed' },
      res.status
    );
  }
  return body.data as T;
}

export const apiClient = {
  checkAdminSession(): Promise<{ authenticated: boolean }> {
    return requestJson('/api/admin/session');
  },
  loginAdmin(passcode: string): Promise<{ authenticated: boolean; expiresAt: string }> {
    return requestJson('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode })
    });
  },
  logoutAdmin(): Promise<{ authenticated: boolean }> {
    return requestJson('/api/admin/logout', { method: 'POST' });
  },
  listAdminEvents(): Promise<readonly EnrichedAdminEvent[]> {
    return requestJson('/api/admin/events');
  },
  getAdminEvent(id: string): Promise<EnrichedAdminEvent> {
    return requestJson(`/api/admin/events/${encodeURIComponent(id)}`);
  },
  createAdminEvent(dto: CreateEventDto): Promise<EnrichedAdminEvent> {
    return requestJson('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify(dto)
    });
  },
  updateAdminEvent(id: string, dto: UpdateEventDto): Promise<EnrichedAdminEvent> {
    return requestJson(`/api/admin/events/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(dto)
    });
  },
  updateEventStatus(id: string, status: EventStatus): Promise<EnrichedAdminEvent> {
    return requestJson(`/api/admin/events/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      body: JSON.stringify({ status })
    });
  },
  rotateEventToken(id: string): Promise<EnrichedAdminEvent> {
    return requestJson(`/api/admin/events/${encodeURIComponent(id)}/rotate-token`, {
      method: 'POST',
      body: JSON.stringify({ confirmInvalidatePrintedQr: true })
    });
  },
  purgeEventPii(id: string): Promise<{ purged: boolean; redactedCount: number }> {
    return requestJson(`/api/admin/events/${encodeURIComponent(id)}/purge-pii`, {
      method: 'POST'
    });
  },
  listEventRsvps(
    eventId: string
  ): Promise<{ rsvps: readonly RsvpRecord[]; stats: EventStatsSummary; rollCall: readonly RollCallEntry[] }> {
    return requestJson(`/api/admin/events/${encodeURIComponent(eventId)}/rsvps`);
  },
  updateRollCallStatus(
    eventId: string,
    dto: UpdateRollCallStatusDto
  ): Promise<{ rollCall: readonly RollCallEntry[] }> {
    return requestJson(`/api/admin/events/${encodeURIComponent(eventId)}/roll-call`, {
      method: 'PUT',
      body: JSON.stringify(dto)
    });
  },
  resetRollCall(eventId: string): Promise<{ rollCall: readonly RollCallEntry[] }> {
    return requestJson(`/api/admin/events/${encodeURIComponent(eventId)}/roll-call`, {
      method: 'DELETE'
    });
  },
  createManualRsvp(eventId: string, dto: AdminRsvpUpsertDto): Promise<RsvpRecord> {
    return requestJson(`/api/admin/events/${encodeURIComponent(eventId)}/rsvps`, {
      method: 'POST',
      body: JSON.stringify(dto)
    });
  },
  updateAdminRsvp(rsvpId: string, dto: Partial<AdminRsvpUpsertDto>): Promise<RsvpRecord> {
    return requestJson(`/api/admin/rsvps/${encodeURIComponent(rsvpId)}`, {
      method: 'PATCH',
      body: JSON.stringify(dto)
    });
  },
  deleteAdminRsvp(rsvpId: string): Promise<{ deleted: boolean }> {
    return requestJson(`/api/admin/rsvps/${encodeURIComponent(rsvpId)}`, {
      method: 'DELETE'
    });
  },
  getPublicEvent(token: string): Promise<PublicEventView> {
    return requestJson(`/api/public/events/${encodeURIComponent(token)}`);
  },
  submitPublicRsvp(token: string, dto: PublicRsvpSubmitDto): Promise<RsvpRecord> {
    return requestJson(`/api/public/events/${encodeURIComponent(token)}/rsvps`, {
      method: 'POST',
      body: JSON.stringify(dto)
    });
  }
};
