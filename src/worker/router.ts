import { jsonError, type WorkerEnv } from './env';
import {
  handleAdminLogin,
  handleAdminLogout,
  handleAdminSessionCheck
} from './handlers/admin-auth.handler';
import {
  handleCreateAdminEvent,
  handleGetAdminEvent,
  handleListAdminEvents,
  handlePurgeEventPii,
  handleRotateEventToken,
  handleUpdateAdminEvent,
  handleUpdateEventStatus
} from './handlers/admin-events.handler';
import {
  handleCreateManualRsvp,
  handleDeleteAdminRsvp,
  handleExportEventCsv,
  handleGetEventStats,
  handleListAdminRsvps,
  handleResetRollCall,
  handleUpdateAdminRsvp,
  handleUpdateRollCallStatus
} from './handlers/admin-rsvps.handler';
import {
  handleGetPublicCalendarIcs,
  handleGetPublicEvent,
  handleSubmitPublicRsvp
} from './handlers/public.handler';
import {
  applySecurityHeaders,
  isAuthenticatedAdmin,
  verifyCsrfOrigin
} from './middleware/security.middleware';
import { listAllEvents } from './repositories/event.repository';
import { purgeEventRsvpPii } from './repositories/rsvp.repository';
import { cleanupExpiredSessionsAndLimits } from './repositories/session.repository';

function matchParam(pathname: string, regex: RegExp): string | null {
  return pathname.match(regex)?.[1] ?? null;
}

async function routePublicApi(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response | null> {
  const calToken = matchParam(pathname, /^\/api\/public\/events\/([^/]+)\/calendar\.ics$/);
  if (method === 'GET' && calToken) return handleGetPublicCalendarIcs(calToken, env, nowUtc);

  const evtToken = matchParam(pathname, /^\/api\/public\/events\/([^/]+)$/);
  if (method === 'GET' && evtToken) return handleGetPublicEvent(evtToken, env, nowUtc);

  const rsvpToken = matchParam(pathname, /^\/api\/public\/events\/([^/]+)\/rsvps$/);
  if (method === 'POST' && rsvpToken) return handleSubmitPublicRsvp(rsvpToken, request, env, nowUtc);

  return null;
}

async function routeAdminEventMutations(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response | null> {
  if (method !== 'POST') return null;
  const statusId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)\/(?:status|publish)$/);
  if (statusId) return handleUpdateEventStatus(statusId, request, env, nowUtc);

  const rotateId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)\/rotate-token$/);
  if (rotateId) return handleRotateEventToken(rotateId, request, env, nowUtc);

  const purgeId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)\/purge-pii$/);
  if (purgeId) return handlePurgeEventPii(purgeId, env, nowUtc);

  return null;
}

async function routeAdminRollCall(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response | null> {
  const rollCallEvtId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)\/roll-call$/);
  if (!rollCallEvtId) return null;
  if (method === 'PUT') return handleUpdateRollCallStatus(rollCallEvtId, request, env, nowUtc);
  if (method === 'DELETE') return handleResetRollCall(rollCallEvtId, env);
  return null;
}

async function routeAdminEventReadsAndRsvps(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response | null> {
  const statsId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)\/stats$/);
  if (method === 'GET' && statsId) return handleGetEventStats(statsId, env);

  const csvId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)\/rsvps\.csv$/);
  if (method === 'GET' && csvId) return handleExportEventCsv(csvId, env);

  const rsvpsEvtId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)\/rsvps$/);
  if (rsvpsEvtId && method === 'GET') return handleListAdminRsvps(rsvpsEvtId, env);
  if (rsvpsEvtId && method === 'POST') return handleCreateManualRsvp(rsvpsEvtId, request, env, nowUtc);

  return routeAdminRollCall(method, pathname, request, env, nowUtc);
}

async function routeAdminEventItem(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response | null> {
  if (pathname === '/api/admin/events') {
    if (method === 'GET') return handleListAdminEvents(env, nowUtc);
    if (method === 'POST') return handleCreateAdminEvent(request, env, nowUtc);
  }
  const evtId = matchParam(pathname, /^\/api\/admin\/events\/([^/]+)$/);
  if (evtId && method === 'GET') return handleGetAdminEvent(evtId, env, nowUtc);
  if (evtId && method === 'PATCH') return handleUpdateAdminEvent(evtId, request, env, nowUtc);
  return null;
}

async function routeAdminRsvpItem(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response | null> {
  const rsvpId = matchParam(pathname, /^\/api\/admin\/rsvps\/([^/]+)$/);
  if (!rsvpId) return null;
  if (method === 'PATCH') return handleUpdateAdminRsvp(rsvpId, request, env, nowUtc);
  if (method === 'DELETE') return handleDeleteAdminRsvp(rsvpId, env);
  return null;
}

async function routeAdminProtectedApi(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response> {
  const res =
    (await routeAdminEventItem(method, pathname, request, env, nowUtc)) ??
    (await routeAdminRsvpItem(method, pathname, request, env, nowUtc)) ??
    (await routeAdminEventMutations(method, pathname, request, env, nowUtc)) ??
    (await routeAdminEventReadsAndRsvps(method, pathname, request, env, nowUtc));
  return res ?? jsonError('EVENT_NOT_FOUND', 'Admin API endpoint not found.', 404);
}

async function routeAdminAuthEndpoints(
  method: string,
  pathname: string,
  request: Request,
  env: WorkerEnv,
  nowUtc: string
): Promise<Response | null> {
  if (pathname === '/api/admin/login' && method === 'POST') return handleAdminLogin(request, env, nowUtc);
  if (pathname === '/api/admin/logout' && method === 'POST') return handleAdminLogout(request, env, nowUtc);
  if (pathname === '/api/admin/session' && method === 'GET') return handleAdminSessionCheck(request, env, nowUtc);
  return null;
}

export async function handleApiRequest(
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  if (!verifyCsrfOrigin(request)) {
    return applySecurityHeaders(jsonError('CSRF_REJECTED', 'Cross-origin request rejected.', 403), true);
  }
  const { pathname } = new URL(request.url);
  const method = request.method.toUpperCase();

  if (pathname.startsWith('/api/public/')) {
    const pubRes = await routePublicApi(method, pathname, request, env, nowUtc);
    return applySecurityHeaders(pubRes ?? jsonError('EVENT_NOT_FOUND', 'Not found.', 404), true);
  }

  const authRes = await routeAdminAuthEndpoints(method, pathname, request, env, nowUtc);
  if (authRes) return applySecurityHeaders(authRes, true);

  if (pathname.startsWith('/api/admin/')) {
    if (!(await isAuthenticatedAdmin(request, env.DB, nowUtc))) {
      return applySecurityHeaders(jsonError('UNAUTHORIZED', 'Admin session required.', 401), true);
    }
    return applySecurityHeaders(await routeAdminProtectedApi(method, pathname, request, env, nowUtc), true);
  }

  return applySecurityHeaders(jsonError('EVENT_NOT_FOUND', 'API endpoint not found.', 404), true);
}

export async function runScheduledCleanup(
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<number> {
  await cleanupExpiredSessionsAndLimits(env.DB, nowUtc);
  const events = await listAllEvents(env.DB);
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  let purgedEvents = 0;

  for (const evt of events) {
    if (!evt.piiPurgedAt && Date.parse(nowUtc) - Date.parse(evt.partyEndAt) >= thirtyDaysMs) {
      await purgeEventRsvpPii(env.DB, evt.id, nowUtc);
      purgedEvents += 1;
    }
  }
  return purgedEvents;
}
