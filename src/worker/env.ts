import type { ApiErrorCode, ApiErrorResponse, ApiSuccessResponse } from '../shared/types/api.types';

export interface WorkerEnv {
  readonly DB: D1Database;
  readonly ASSETS?: Fetcher;
  readonly ADMIN_PASSCODE_HASH?: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly TURNSTILE_SITE_KEY?: string;
  readonly ENVIRONMENT?: string;
}

export function jsonSuccess<T>(
  data: T,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  const payload: ApiSuccessResponse<T> = { data };
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders
    }
  });
}

export function jsonError(
  code: ApiErrorCode,
  message: string,
  status: number,
  fields?: Readonly<Record<string, string>>,
  extraHeaders: Record<string, string> = {}
): Response {
  const payload: ApiErrorResponse = {
    error: fields ? { code, message, fields } : { code, message }
  };
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders
    }
  });
}
