import { describe, expect, it } from 'vitest';
import { generateEventIcs } from '../../src/core/calendar/calendar.engine';
import { serializeRsvpsToCsv } from '../../src/core/csv/csv.engine';
import {
  constantTimeEqual,
  generatePublicToken,
  hashPasscodeWithSalt,
  sha256Hex,
  verifyPasscodeHash
} from '../../src/core/crypto/crypto.engine';

describe('Calendar (.ics), CSV, and Crypto Core Modules (TDD)', () => {
  describe('generateEventIcs', () => {
    it('produces exact RFC 5545 iCalendar lines with escaped characters and optional scheduleNote', () => {
      const icsWithNote = generateEventIcs({
        id: 'evt-123',
        title: "Leo's 6th; Birthday, Party\\Fun",
        childName: 'Leo',
        turningAge: 6,
        timezone: 'Europe/Dublin',
        partyStartAt: '2027-03-14T14:00:00.000Z',
        partyEndAt: '2027-03-14T16:00:00.000Z',
        dropoffAt: '2027-03-14T13:50:00.000Z',
        collectionAt: '2027-03-14T16:00:00.000Z',
        scheduleNote: 'Arrive early, bring socks; enjoy!',
        venueName: 'Jump Zone',
        venueAddress: 'Sandyford, Dublin 18'
      });

      const lines = icsWithNote.split('\r\n');
      expect(lines[0]).toBe('BEGIN:VCALENDAR');
      expect(lines[1]).toBe('VERSION:2.0');
      expect(lines[2]).toBe('PRODID:-//Victor//Birthday Party Invitation//EN-GB');
      expect(lines[3]).toBe('CALSCALE:GREGORIAN');
      expect(lines[4]).toBe('METHOD:PUBLISH');
      expect(lines[5]).toBe('BEGIN:VEVENT');
      expect(lines[6]).toBe('UID:party-evt-123@partynest.local');
      expect(lines[7]).toBe('DTSTAMP:20270314T140000Z');
      expect(lines[8]).toBe('DTSTART:20270314T140000Z');
      expect(lines[9]).toBe('DTEND:20270314T160000Z');
      expect(lines[10]).toBe("SUMMARY:Leo's 6th Birthday - Leo's 6th\\; Birthday\\, Party\\\\Fun");
      expect(lines[11]).toBe('LOCATION:Jump Zone\\, Sandyford\\, Dublin 18');
      expect(lines[12]).toBe(
        'DESCRIPTION:Leo is turning 6!\\nDrop-off Time: 13:50\\nCollection Time: 16:00\\nNote: Arrive early\\, bring socks\\; enjoy!'
      );
      expect(lines[13]).toBe('END:VEVENT');
      expect(lines[14]).toBe('END:VCALENDAR');

      const icsWithoutNote = generateEventIcs({
        id: 'evt-456',
        title: 'Simple Party',
        childName: 'Mia',
        turningAge: 5,
        timezone: 'Europe/London',
        partyStartAt: '2027-03-14T14:00:00.000Z',
        partyEndAt: '2027-03-14T16:00:00.000Z',
        dropoffAt: '2027-03-14T14:00:00.000Z',
        collectionAt: '2027-03-14T16:00:00.000Z',
        scheduleNote: null,
        venueName: 'Hall',
        venueAddress: 'London'
      });
      expect(icsWithoutNote).not.toContain('Note:');
    });
  });

  describe('serializeRsvpsToCsv', () => {
    it('exports multi-child and sibling names and neutralises all CSV formula injection prefixes', () => {
      const csv = serializeRsvpsToCsv([
        {
          id: 'rsvp-1',
          eventId: 'evt-1',
          invitedChildren: ['Emma', 'Sophie'],
          invitedChildCount: 2,
          parentName: '=cmd|"/c calc"!A0',
          status: 'attending',
          siblings: ['Jack', 'Noah'],
          siblingCount: 2,
          siblingStatus: 'approved',
          contact: '+35387123456',
          message: '@malicious',
          source: 'web_public',
          idempotencyKey: null,
          createdAt: '2026-11-23T10:00:00.000Z',
          updatedAt: '2026-11-23T10:00:00.000Z'
        },
        {
          id: 'rsvp-2',
          eventId: 'evt-1',
          invitedChildren: ['Leo'],
          invitedChildCount: 1,
          parentName: '-minus',
          status: 'declined',
          siblings: [],
          siblingCount: 0,
          siblingStatus: 'none',
          contact: null,
          message: null,
          source: 'admin_manual',
          idempotencyKey: null,
          createdAt: '2026-11-23T11:00:00.000Z',
          updatedAt: '2026-11-23T11:00:00.000Z'
        }
      ]);

      const lines = csv.split('\n');
      expect(lines[0]).toBe(
        'Status,Invited Children,Invited Count,Siblings,Sibling Count,Sibling Approval,Parent / Guardian,Contact,Message,Source,Submitted At (UTC)'
      );
      expect(lines[1]).toBe(
        '"attending","Emma; Sophie",2,"Jack; Noah",2,"approved","\'=cmd|""/c calc""!A0","\'+35387123456","\'@malicious","web_public","2026-11-23T10:00:00.000Z"'
      );
      expect(lines[2]).toBe(
        '"declined","Leo",1,"",0,"none","\'-minus","","","admin_manual","2026-11-23T11:00:00.000Z"'
      );
    });
  });

  describe('Crypto Engine', () => {
    it('generates URL-safe 128-bit+ public tokens without collisions', () => {
      const t1 = generatePublicToken();
      const t2 = generatePublicToken(16);
      expect(t1).toHaveLength(24);
      expect(t2).toHaveLength(16);
      expect(t1).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(t1).not.toBe(t2);
    });

    it('hashes and verifies passcodes in constant time', async () => {
      const hashRecord = await hashPasscodeWithSalt('MySecretPartyPass2027!', 'fixed-salt');
      expect(await verifyPasscodeHash('MySecretPartyPass2027!', hashRecord)).toBe(true);
      expect(await verifyPasscodeHash('WrongPasscode', hashRecord)).toBe(false);
    });

    it('computes deterministic SHA-256 hex digest and tests edge cases', async () => {
      const digest = await sha256Hex('party-nest-token');
      expect(digest).toHaveLength(64);
      expect(constantTimeEqual('abc', 'abc')).toBe(true);
      expect(constantTimeEqual('abc', 'abd')).toBe(false);
      expect(constantTimeEqual('ab', 'abc')).toBe(false);
      expect(await verifyPasscodeHash('plain', 'plain')).toBe(true);
      expect(await verifyPasscodeHash('short', 'longer-string')).toBe(false);
      expect(await verifyPasscodeHash('x', 'sha256$malformed')).toBe(false);
      expect(await verifyPasscodeHash('x', 'sha256$$digest')).toBe(false);
    });
  });
});
