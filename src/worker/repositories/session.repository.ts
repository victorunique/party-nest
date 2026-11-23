import { generatePublicToken, sha256Hex } from '../../core/crypto/crypto.engine';

const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

export async function createAdminSession(
  db: D1Database,
  ipHash: string,
  nowUtc = new Date().toISOString()
): Promise<{ readonly rawToken: string; readonly expiresAt: string }> {
  const id = crypto.randomUUID();
  const rawToken = generatePublicToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.parse(nowUtc) + SESSION_DURATION_MS).toISOString();

  await db
    .prepare(
      `INSERT INTO admin_sessions (id, token_hash, ip_hash, created_at, expires_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`
    )
    .bind(id, tokenHash, ipHash, nowUtc, expiresAt)
    .run();

  return { rawToken, expiresAt };
}

export async function verifyAdminSessionToken(
  db: D1Database,
  rawToken: string,
  nowUtc = new Date().toISOString()
): Promise<boolean> {
  const tokenHash = await sha256Hex(rawToken);
  const row = await db
    .prepare(
      `SELECT id FROM admin_sessions
       WHERE token_hash = ?1 AND revoked_at IS NULL AND expires_at > ?2`
    )
    .bind(tokenHash, nowUtc)
    .first<{ readonly id: string }>();

  return Boolean(row);
}

export async function revokeAdminSessionToken(
  db: D1Database,
  rawToken: string,
  nowUtc = new Date().toISOString()
): Promise<void> {
  const tokenHash = await sha256Hex(rawToken);
  await db
    .prepare('UPDATE admin_sessions SET revoked_at = ?2 WHERE token_hash = ?1')
    .bind(tokenHash, nowUtc)
    .run();
}

const RESET_BUCKET_SQL = `
  INSERT INTO rate_limits (bucket_key, attempt_count, window_expires_at)
  VALUES (?1, 1, ?2)
  ON CONFLICT(bucket_key) DO UPDATE SET attempt_count = 1, window_expires_at = ?2
`;

export async function checkAndIncrementRateLimit(
  db: D1Database,
  bucketKey: string,
  maxAttempts: number,
  windowMs: number,
  nowUtc = new Date().toISOString()
): Promise<boolean> {
  const existing = await db
    .prepare('SELECT attempt_count, window_expires_at FROM rate_limits WHERE bucket_key = ?1')
    .bind(bucketKey)
    .first<{ readonly attempt_count: number; readonly window_expires_at: string }>();

  const windowExpiresAt = new Date(Date.parse(nowUtc) + windowMs).toISOString();
  if (!existing || Date.parse(existing.window_expires_at) <= Date.parse(nowUtc)) {
    await db.prepare(RESET_BUCKET_SQL).bind(bucketKey, windowExpiresAt).run();
    return true;
  }
  if (existing.attempt_count >= maxAttempts) return false;
  await db
    .prepare('UPDATE rate_limits SET attempt_count = attempt_count + 1 WHERE bucket_key = ?1')
    .bind(bucketKey)
    .run();
  return true;
}

export async function cleanupExpiredSessionsAndLimits(
  db: D1Database,
  nowUtc = new Date().toISOString()
): Promise<void> {
  await db
    .prepare('DELETE FROM admin_sessions WHERE expires_at <= ?1 OR revoked_at IS NOT NULL')
    .bind(nowUtc)
    .run();
  await db
    .prepare('DELETE FROM rate_limits WHERE window_expires_at <= ?1')
    .bind(nowUtc)
    .run();
}
