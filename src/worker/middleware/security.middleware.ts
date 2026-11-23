import { sha256Hex } from '../../core/crypto/crypto.engine';
import { verifyAdminSessionToken } from '../repositories/session.repository';

export const SESSION_COOKIE_NAME = 'partynest_session';

export const ADMIN_NO_STORE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Pragma': 'no-cache'
};

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive'
};

export function extractSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) {
    return null;
  }
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const [key, val] = pair.trim().split('=');
    if (key === SESSION_COOKIE_NAME && val) {
      return decodeURIComponent(val);
    }
  }
  return null;
}

export function buildSessionCookie(rawToken: string, maxAgeSeconds = 43200): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export async function isAuthenticatedAdmin(
  request: Request,
  db: D1Database,
  nowUtc = new Date().toISOString()
): Promise<boolean> {
  const rawToken = extractSessionToken(request);
  if (!rawToken) {
    return false;
  }
  return verifyAdminSessionToken(db, rawToken, nowUtc);
}

export async function getClientIpHash(request: Request): Promise<string> {
  const ip =
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For') ??
    '127.0.0.1';
  return sha256Hex(`ip-salt-v4:${ip}`);
}

export function verifyCsrfOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const origin = request.headers.get('Origin');
  if (!origin) {
    return true;
  }
  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(origin);
    return reqUrl.host === originUrl.host;
  } catch {
    return false;
  }
}

export function applySecurityHeaders(response: Response, isNoStore = false): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  if (isNoStore) {
    for (const [k, v] of Object.entries(ADMIN_NO_STORE_HEADERS)) {
      headers.set(k, v);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
