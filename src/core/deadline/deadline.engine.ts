import type {
  DeadlineEvaluationResult,
  EventStatus,
  EventTimezone,
  RsvpCloseReason
} from '../../shared/types/event.types';

export interface DeadlineEvaluationInput {
  readonly eventStatus: EventStatus;
  readonly partyStartAtUtc: string;
  readonly rsvpOffsetMinutes: number;
  readonly rsvpManualClosed: boolean;
  readonly maxChildren: number | null;
  readonly currentConfirmedChildren: number;
  readonly nowUtc: string;
}

export interface FormattedEnGbDateTime {
  readonly dateLabel: string;
  readonly timeLabel: string;
  readonly fullLabel: string;
}

export function calculateEffectiveDeadlineUtc(
  partyStartAtUtc: string,
  rsvpOffsetMinutes: number
): string | null {
  if (rsvpOffsetMinutes <= 0) {
    return null;
  }
  const startMs = Date.parse(partyStartAtUtc);
  const deadlineMs = startMs - rsvpOffsetMinutes * 60_000;
  return new Date(deadlineMs).toISOString();
}

export function calculateRemainingCapacity(
  maxChildren: number | null,
  currentConfirmedChildren: number
): number | null {
  if (maxChildren === null) {
    return null;
  }
  return Math.max(0, maxChildren - currentConfirmedChildren);
}

function determineCloseReason(
  input: DeadlineEvaluationInput,
  effectiveDeadlineUtc: string | null,
  remainingCapacity: number | null
): RsvpCloseReason {
  if (input.eventStatus !== 'published') {
    return 'EVENT_NOT_PUBLISHED';
  }
  if (input.rsvpManualClosed) {
    return 'CLOSED_MANUALLY';
  }
  if (effectiveDeadlineUtc !== null && Date.parse(input.nowUtc) >= Date.parse(effectiveDeadlineUtc)) {
    return 'DEADLINE_PASSED';
  }
  if (remainingCapacity !== null && remainingCapacity <= 0) {
    return 'CAPACITY_REACHED';
  }
  return 'OPEN';
}

export function evaluateDeadline(input: DeadlineEvaluationInput): DeadlineEvaluationResult {
  const isPubliclyVisible =
    input.eventStatus !== 'draft' && input.eventStatus !== 'archived';
  const effectiveDeadlineUtc = calculateEffectiveDeadlineUtc(
    input.partyStartAtUtc,
    input.rsvpOffsetMinutes
  );
  const remainingCapacity = calculateRemainingCapacity(
    input.maxChildren,
    input.currentConfirmedChildren
  );
  const closeReason = determineCloseReason(input, effectiveDeadlineUtc, remainingCapacity);

  return {
    isPubliclyVisible,
    isRsvpOpen: closeReason === 'OPEN',
    closeReason,
    effectiveDeadlineUtc,
    remainingCapacity
  };
}

export function formatEnGbDateTime(
  utcIso: string,
  timezone: EventTimezone
): FormattedEnGbDateTime {
  const date = new Date(utcIso);
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timezone
  }).format(date);

  const timeLabel = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: timezone
  }).format(date);

  return {
    dateLabel,
    timeLabel,
    fullLabel: `${dateLabel} at ${timeLabel}`
  };
}
