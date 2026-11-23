export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'RATE_LIMITED'
  | 'EVENT_NOT_FOUND'
  | 'RSVP_NOT_FOUND'
  | 'RSVP_CLOSED'
  | 'CAPACITY_REACHED'
  | 'TURNSTILE_FAILED'
  | 'INVALID_INPUT'
  | 'CSRF_REJECTED'
  | 'INTERNAL_ERROR';

export interface ApiErrorDetail {
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly fields?: Readonly<Record<string, string>>;
}

export interface ApiErrorResponse {
  readonly error: ApiErrorDetail;
}

export interface ApiSuccessResponse<T> {
  readonly data: T;
}
