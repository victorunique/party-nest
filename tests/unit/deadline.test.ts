import { describe, expect, it } from 'vitest';
import {
  calculateEffectiveDeadlineUtc,
  evaluateDeadline,
  extractLocalDateAndTime,
  formatEnGbDateTime,
  localDateTimeToUtcIso
} from '../../src/core/deadline/deadline.engine';

describe('Deadline & Lifecycle Engine (TDD)', () => {
  const partyStartAtUtc = '2027-03-14T14:00:00.000Z';

  describe('calculateEffectiveDeadlineUtc', () => {
    it('returns null when rsvpOffsetMinutes is 0 (no automatic deadline)', () => {
      expect(calculateEffectiveDeadlineUtc(partyStartAtUtc, 0)).toBeNull();
    });

    it('calculates 3 hours before (180 minutes)', () => {
      expect(calculateEffectiveDeadlineUtc(partyStartAtUtc, 180)).toBe(
        '2027-03-14T11:00:00.000Z'
      );
    });

    it('calculates 1 day before (1440 minutes)', () => {
      expect(calculateEffectiveDeadlineUtc(partyStartAtUtc, 1440)).toBe(
        '2027-03-13T14:00:00.000Z'
      );
    });

    it('calculates 3 days before (4320 minutes)', () => {
      expect(calculateEffectiveDeadlineUtc(partyStartAtUtc, 4320)).toBe(
        '2027-03-11T14:00:00.000Z'
      );
    });
  });

  describe('evaluateDeadline priority rules', () => {
    it('hides draft and archived events from public and closes RSVP', () => {
      const draftRes = evaluateDeadline({
        eventStatus: 'draft',
        partyStartAtUtc,
        rsvpOffsetMinutes: 0,
        rsvpManualClosed: false,
        maxChildren: null,
        currentConfirmedChildren: 0,
        nowUtc: '2027-03-01T10:00:00.000Z'
      });
      expect(draftRes.isPubliclyVisible).toBe(false);
      expect(draftRes.isRsvpOpen).toBe(false);
      expect(draftRes.closeReason).toBe('EVENT_NOT_PUBLISHED');

      const archivedRes = evaluateDeadline({
        eventStatus: 'archived',
        partyStartAtUtc,
        rsvpOffsetMinutes: 0,
        rsvpManualClosed: false,
        maxChildren: null,
        currentConfirmedChildren: 0,
        nowUtc: '2027-03-01T10:00:00.000Z'
      });
      expect(archivedRes.isPubliclyVisible).toBe(false);
      expect(archivedRes.isRsvpOpen).toBe(false);
      expect(archivedRes.closeReason).toBe('EVENT_NOT_PUBLISHED');
    });

    it('keeps cancelled and completed events publicly visible in read-only mode', () => {
      const cancelledRes = evaluateDeadline({
        eventStatus: 'cancelled',
        partyStartAtUtc,
        rsvpOffsetMinutes: 0,
        rsvpManualClosed: false,
        maxChildren: null,
        currentConfirmedChildren: 0,
        nowUtc: '2027-03-01T10:00:00.000Z'
      });
      expect(cancelledRes.isPubliclyVisible).toBe(true);
      expect(cancelledRes.isRsvpOpen).toBe(false);
      expect(cancelledRes.closeReason).toBe('EVENT_NOT_PUBLISHED');

      const completedRes = evaluateDeadline({
        eventStatus: 'completed',
        partyStartAtUtc,
        rsvpOffsetMinutes: 0,
        rsvpManualClosed: false,
        maxChildren: null,
        currentConfirmedChildren: 0,
        nowUtc: '2027-03-01T10:00:00.000Z'
      });
      expect(completedRes.isPubliclyVisible).toBe(true);
      expect(completedRes.isRsvpOpen).toBe(false);
      expect(completedRes.closeReason).toBe('EVENT_NOT_PUBLISHED');
    });

    it('prioritises manual close over offset = 0', () => {
      const res = evaluateDeadline({
        eventStatus: 'published',
        partyStartAtUtc,
        rsvpOffsetMinutes: 0,
        rsvpManualClosed: true,
        maxChildren: 20,
        currentConfirmedChildren: 5,
        nowUtc: '2027-03-01T10:00:00.000Z'
      });
      expect(res.isPubliclyVisible).toBe(true);
      expect(res.isRsvpOpen).toBe(false);
      expect(res.closeReason).toBe('CLOSED_MANUALLY');
      expect(res.remainingCapacity).toBe(15);
    });

    it('allows RSVP even after party start when offset is 0 and not manually closed', () => {
      const res = evaluateDeadline({
        eventStatus: 'published',
        partyStartAtUtc,
        rsvpOffsetMinutes: 0,
        rsvpManualClosed: false,
        maxChildren: null,
        currentConfirmedChildren: 12,
        nowUtc: '2027-03-14T15:30:00.000Z'
      });
      expect(res.isPubliclyVisible).toBe(true);
      expect(res.isRsvpOpen).toBe(true);
      expect(res.closeReason).toBe('OPEN');
      expect(res.effectiveDeadlineUtc).toBeNull();
      expect(res.remainingCapacity).toBeNull();
    });

    it('closes RSVP at exact effectiveDeadlineUtc boundary when offset > 0', () => {
      const beforeBoundary = evaluateDeadline({
        eventStatus: 'published',
        partyStartAtUtc,
        rsvpOffsetMinutes: 180,
        rsvpManualClosed: false,
        maxChildren: null,
        currentConfirmedChildren: 0,
        nowUtc: '2027-03-14T10:59:59.000Z'
      });
      expect(beforeBoundary.isRsvpOpen).toBe(true);
      expect(beforeBoundary.closeReason).toBe('OPEN');

      const atBoundary = evaluateDeadline({
        eventStatus: 'published',
        partyStartAtUtc,
        rsvpOffsetMinutes: 180,
        rsvpManualClosed: false,
        maxChildren: null,
        currentConfirmedChildren: 0,
        nowUtc: '2027-03-14T11:00:00.000Z'
      });
      expect(atBoundary.isRsvpOpen).toBe(false);
      expect(atBoundary.closeReason).toBe('DEADLINE_PASSED');
    });

    it('closes RSVP when confirmed children reaches or exceeds maxChildren', () => {
      const fullRes = evaluateDeadline({
        eventStatus: 'published',
        partyStartAtUtc,
        rsvpOffsetMinutes: 0,
        rsvpManualClosed: false,
        maxChildren: 15,
        currentConfirmedChildren: 15,
        nowUtc: '2027-03-01T10:00:00.000Z'
      });
      expect(fullRes.isRsvpOpen).toBe(false);
      expect(fullRes.closeReason).toBe('CAPACITY_REACHED');
      expect(fullRes.remainingCapacity).toBe(0);
    });
  });

  describe('formatEnGbDateTime', () => {
    it('formats UTC timestamp in Europe/Dublin timezone with en-GB locale', () => {
      const formatted = formatEnGbDateTime('2027-07-10T13:30:00.000Z', 'Europe/Dublin');
      expect(formatted.dateLabel).toContain('10 July 2027');
      expect(formatted.timeLabel).toBe('14:30');
    });
  });

  describe('extractLocalDateAndTime & localDateTimeToUtcIso (DST-aware)', () => {
    it('round-trips winter time (GMT) in Europe/Dublin accurately', () => {
      const local = extractLocalDateAndTime('2027-03-14T13:50:00.000Z', 'Europe/Dublin');
      expect(local).toEqual({ date: '2027-03-14', time: '13:50' });
      expect(localDateTimeToUtcIso('2027-03-14', '13:50', 'Europe/Dublin')).toBe(
        '2027-03-14T13:50:00.000Z'
      );
    });

    it('round-trips summer time (IST/BST UTC+1) in Europe/Dublin & Europe/London accurately', () => {
      const local = extractLocalDateAndTime('2027-07-10T13:30:00.000Z', 'Europe/Dublin');
      expect(local).toEqual({ date: '2027-07-10', time: '14:30' });
      expect(localDateTimeToUtcIso('2027-07-10', '14:30', 'Europe/Dublin')).toBe(
        '2027-07-10T13:30:00.000Z'
      );
      expect(localDateTimeToUtcIso('2027-07-10', '16:15', 'Europe/London')).toBe(
        '2027-07-10T15:15:00.000Z'
      );
    });
  });
});
