import { verifyPasscodeHash } from '../../core/crypto/crypto.engine';
import { jsonError, jsonSuccess, type WorkerEnv } from '../env';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  extractSessionToken,
  getClientIpHash,
  isAuthenticatedAdmin
} from '../middleware/security.middleware';
import {
  checkAndIncrementRateLimit,
  createAdminSession,
  revokeAdminSessionToken
} from '../repositories/session.repository';

const DEFAULT_DEV_PASSCODE = 'PartyNest2027!';
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

export async function handleAdminLogin(
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const ipHash = await getClientIpHash(request);
  const allowed = await checkAndIncrementRateLimit(
    env.DB,
    `login:${ipHash}`,
    MAX_LOGIN_ATTEMPTS,
    LOGIN_WINDOW_MS,
    nowUtc
  );
  if (!allowed) {
    return jsonError('RATE_LIMITED', 'Too many sign-in attempts. Please wait 15 minutes.', 429);
  }

  const body = (await request.json().catch(() => ({}))) as { readonly passcode?: string };
  const candidate = String(body.passcode ?? '');
  const expectedRecord = env.ADMIN_PASSCODE_HASH ?? DEFAULT_DEV_PASSCODE;
  const verified = await verifyPasscodeHash(candidate, expectedRecord);

  if (!verified) {
    return jsonError('UNAUTHORIZED', 'Invalid admin passcode.', 401);
  }

  const session = await createAdminSession(env.DB, ipHash, nowUtc);
  return jsonSuccess(
    { authenticated: true, expiresAt: session.expiresAt },
    200,
    { 'Set-Cookie': buildSessionCookie(session.rawToken) }
  );
}

export async function handleAdminLogout(
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const rawToken = extractSessionToken(request);
  if (rawToken) {
    await revokeAdminSessionToken(env.DB, rawToken, nowUtc);
  }
  return jsonSuccess(
    { authenticated: false },
    200,
    { 'Set-Cookie': buildClearSessionCookie() }
  );
}

export async function handleAdminSessionCheck(
  request: Request,
  env: WorkerEnv,
  nowUtc = new Date().toISOString()
): Promise<Response> {
  const authenticated = await isAuthenticatedAdmin(request, env.DB, nowUtc);
  return jsonSuccess({ authenticated });
}
