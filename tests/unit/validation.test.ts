import { describe, expect, it } from 'vitest';
import {
  validateAdminRsvpUpsert,
  validateCreateEventDto,
  validatePublicRsvpSubmission
} from '../../src/core/validation/validation.engine';
import type { CreateEventDto } from '../../src/shared/types/event.types';

const VALID_EVENT_DTO: CreateEventDto = {
  title: "Leo's 6th Birthday Party",
  childName: 'Leo',
  turningAge: 6,
  themeId: 'boys',
  themeVariant: 'dino',
  timezone: 'Europe/Dublin',
  partyStartAt: '2027-03-14T14:00:00.000Z',
  partyEndAt: '2027-03-14T16:00:00.000Z',
  dropoffAt: '2027-03-14T13:50:00.000Z',
  collectionAt: '2027-03-14T16:00:00.000Z',
  venueName: 'Jump Zone Sandyford',
  venueAddress: 'Dublin 18',
  siblingPolicy: 'siblings_approval',
  rsvpOffsetMinutes: 0
};

describe('Validation Engine (TDD & High-Assertion Strength)', () => {
  describe('validatePublicRsvpSubmission', () => {
    it('accepts valid multi-child and sibling names and auto-assigns pending under siblings_approval', () => {
      const result = validatePublicRsvpSubmission(
        {
          status: 'attending',
          invitedChildren: ['  Emma ', 'Sophie', 'a'.repeat(50)],
          parentName: " Sarah O'Connor ",
          siblings: [' Jack ', '', 'b'.repeat(50)],
          contact: ' +353 (87) 123-4567 ',
          message: 'x'.repeat(500)
        },
        {
          siblingPolicy: 'siblings_approval',
          maxSiblingsPerRsvp: 2
        }
      );

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.invitedChildren).toEqual(['Emma', 'Sophie', 'a'.repeat(50)]);
        expect(result.value.siblings).toEqual(['Jack', 'b'.repeat(50)]);
        expect(result.value.siblingStatus).toBe('pending');
        expect(result.value.parentName).toBe("Sarah O'Connor");
        expect(result.value.contact).toBe('+353 (87) 123-4567');
        expect(result.value.message).toHaveLength(500);
      }
    });

    it('accepts maximum 5 invited children and 80-char parent name and 30-char phone', () => {
      const res = validatePublicRsvpSubmission(
        {
          status: 'attending',
          invitedChildren: ['C1', 'C2', 'C3', 'C4', 'C5'],
          parentName: 'P'.repeat(80),
          siblings: [],
          contact: '1'.repeat(30),
          message: '   '
        },
        { siblingPolicy: 'invited_only', maxSiblingsPerRsvp: 0 }
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.invitedChildren).toHaveLength(5);
        expect(res.value.siblingStatus).toBe('none');
        expect(res.value.message).toBeNull();
      }
    });

    it('auto-assigns approved siblingStatus under siblings_welcome policy', () => {
      const result = validatePublicRsvpSubmission(
        {
          status: 'attending',
          invitedChildren: ['Leo'],
          parentName: 'David Walsh',
          siblings: ['Noah', 'Lily']
        },
        {
          siblingPolicy: 'siblings_welcome',
          maxSiblingsPerRsvp: 2
        }
      );

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.siblingStatus).toBe('approved');
        expect(result.value.siblings).toEqual(['Noah', 'Lily']);
      }
    });

    it('rejects siblings when policy is invited_only with exact error message', () => {
      const result = validatePublicRsvpSubmission(
        {
          status: 'attending',
          invitedChildren: ['Leo'],
          parentName: 'David Walsh',
          siblings: ['Noah']
        },
        {
          siblingPolicy: 'invited_only',
          maxSiblingsPerRsvp: 0
        }
      );

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.siblings).toBe('This party is for invited children only.');
        expect(result.errors.invitedChildren).toBeUndefined();
      }
    });

    it('rejects empty invitedChildren, >5 invitedChildren, >50 char child name, or HTML brackets', () => {
      const emptyRes = validatePublicRsvpSubmission(
        { status: 'attending', invitedChildren: ['   '], parentName: 'Valid' },
        { siblingPolicy: 'invited_only', maxSiblingsPerRsvp: 0 }
      );
      expect(emptyRes.ok).toBe(false);
      if (!emptyRes.ok) {
        expect(emptyRes.errors.invitedChildren).toBe(
          'Please enter between 1 and 5 valid invited child names (max 50 chars each).'
        );
      }

      const sixKidsRes = validatePublicRsvpSubmission(
        { status: 'attending', invitedChildren: ['1', '2', '3', '4', '5', '6'], parentName: 'Valid' },
        { siblingPolicy: 'invited_only', maxSiblingsPerRsvp: 0 }
      );
      expect(sixKidsRes.ok).toBe(false);
      if (!sixKidsRes.ok) {
        expect(sixKidsRes.errors.invitedChildren).toContain('between 1 and 5');
      }

      const longChildRes = validatePublicRsvpSubmission(
        { status: 'attending', invitedChildren: ['a'.repeat(51)], parentName: 'Valid' },
        { siblingPolicy: 'invited_only', maxSiblingsPerRsvp: 0 }
      );
      expect(longChildRes.ok).toBe(false);

      const htmlChildRes = validatePublicRsvpSubmission(
        { status: 'attending', invitedChildren: ['Leo<script>'], parentName: 'Valid' },
        { siblingPolicy: 'invited_only', maxSiblingsPerRsvp: 0 }
      );
      expect(htmlChildRes.ok).toBe(false);
    });

    it('rejects invalid parentName (empty, >80 chars, or HTML) and invalid contact / message', () => {
      const res1 = validatePublicRsvpSubmission(
        {
          status: 'attending',
          invitedChildren: ['Leo'],
          parentName: '   ',
          contact: '12345abc',
          message: 'x'.repeat(501)
        },
        { siblingPolicy: 'siblings_welcome', maxSiblingsPerRsvp: 2 }
      );
      expect(res1.ok).toBe(false);
      if (!res1.ok) {
        expect(res1.errors.parentName).toBe(
          "Please enter the parent or guardian's name (max 80 chars)."
        );
        expect(res1.errors.contact).toBe('Please enter a valid phone number.');
        expect(res1.errors.message).toBe(
          'Message must be 500 characters or fewer without HTML tags.'
        );
      }

      const res2 = validatePublicRsvpSubmission(
        {
          status: 'attending',
          invitedChildren: ['Leo'],
          parentName: 'P'.repeat(81),
          contact: '1'.repeat(31),
          message: 'bad > tag',
          siblings: ['S1', 'S2', 'S3']
        },
        { siblingPolicy: 'siblings_welcome', maxSiblingsPerRsvp: 2 }
      );
      expect(res2.ok).toBe(false);
      if (!res2.ok) {
        expect(res2.errors.parentName).toBeDefined();
        expect(res2.errors.contact).toBeDefined();
        expect(res2.errors.message).toBeDefined();
        expect(res2.errors.siblings).toBe('You may add up to 2 valid sibling names.');
      }
    });

    it('clears siblings automatically when status is declined', () => {
      const result = validatePublicRsvpSubmission(
        {
          status: 'declined',
          invitedChildren: ['Mia'],
          parentName: 'Claire Byrne',
          siblings: ['ShouldBeCleared']
        },
        {
          siblingPolicy: 'siblings_welcome',
          maxSiblingsPerRsvp: 3
        }
      );

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.siblings).toEqual([]);
        expect(result.value.siblingStatus).toBe('none');
      }
    });
  });

  describe('validateAdminRsvpUpsert', () => {
    it('allows Admin to explicitly override siblingStatus and edit up to 10 siblings', () => {
      const res = validateAdminRsvpUpsert({
        status: 'attending',
        invitedChildren: ['Emma', 'Sophie'],
        parentName: 'Sarah',
        siblings: ['Jack'],
        siblingStatus: 'pending',
        contact: '+35387000111',
        message: 'Updated by host'
      });

      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.siblingStatus).toBe('pending');
        expect(res.value.invitedChildren).toEqual(['Emma', 'Sophie']);
      }

      const defaultSibStatus = validateAdminRsvpUpsert({
        status: 'attending',
        invitedChildren: ['Emma'],
        parentName: 'Sarah',
        siblings: ['Jack'],
        siblingStatus: 'none'
      });
      expect(defaultSibStatus.ok).toBe(true);
      if (defaultSibStatus.ok) {
        expect(defaultSibStatus.value.siblingStatus).toBe('approved');
      }

      const noSibs = validateAdminRsvpUpsert({
        status: 'attending',
        invitedChildren: ['Emma'],
        parentName: 'Sarah',
        siblings: [],
        siblingStatus: 'approved'
      });
      expect(noSibs.ok).toBe(true);
      if (noSibs.ok) {
        expect(noSibs.value.siblingStatus).toBe('none');
      }

      const tooManySibs = validateAdminRsvpUpsert({
        status: 'attending',
        invitedChildren: ['Emma'],
        parentName: 'Sarah',
        siblings: Array.from({ length: 11 }, (_, i) => `Sib${i}`)
      });
      expect(tooManySibs.ok).toBe(false);
      if (!tooManySibs.ok) {
        expect(tooManySibs.errors.siblings).toBe('Please enter valid sibling names (up to 10).');
      }
    });
  });

  describe('validateCreateEventDto boundary assertions', () => {
    it('validates a complete birthday event configuration including turningAge 1 and 18 and offset 0', () => {
      expect(validateCreateEventDto({ ...VALID_EVENT_DTO, turningAge: 1, rsvpOffsetMinutes: 0 }).ok).toBe(true);
      expect(validateCreateEventDto({ ...VALID_EVENT_DTO, turningAge: 18, title: 'T'.repeat(100), childName: 'C'.repeat(50) }).ok).toBe(true);
    });

    it('rejects every individual invalid event field with specific field errors', () => {
      const badTitle = validateCreateEventDto({ ...VALID_EVENT_DTO, title: '   ' });
      expect(badTitle.ok).toBe(false);
      if (!badTitle.ok) expect(badTitle.errors.title).toBe('Event title is required (1-100 chars).');

      const longTitle = validateCreateEventDto({ ...VALID_EVENT_DTO, title: 'T'.repeat(101) });
      expect(longTitle.ok).toBe(false);

      const badChild = validateCreateEventDto({ ...VALID_EVENT_DTO, childName: '' });
      expect(badChild.ok).toBe(false);
      if (!badChild.ok) expect(badChild.errors.childName).toBe('Child first name is required (1-50 chars).');

      const longChild = validateCreateEventDto({ ...VALID_EVENT_DTO, childName: 'C'.repeat(51) });
      expect(longChild.ok).toBe(false);

      const age0 = validateCreateEventDto({ ...VALID_EVENT_DTO, turningAge: 0 });
      expect(age0.ok).toBe(false);
      if (!age0.ok) expect(age0.errors.turningAge).toBe('Turning age must be between 1 and 18.');

      const age19 = validateCreateEventDto({ ...VALID_EVENT_DTO, turningAge: 19 });
      expect(age19.ok).toBe(false);

      const floatAge = validateCreateEventDto({ ...VALID_EVENT_DTO, turningAge: 6.5 });
      expect(floatAge.ok).toBe(false);

      const badVariant = validateCreateEventDto({ ...VALID_EVENT_DTO, themeId: 'boys', themeVariant: 'dolls' });
      expect(badVariant.ok).toBe(false);
      if (!badVariant.ok) {
        expect(badVariant.errors.themeVariant).toBe(
          'Selected illustration variant does not belong to the chosen theme.'
        );
      }

      const badVenue = validateCreateEventDto({ ...VALID_EVENT_DTO, venueName: '  ' });
      expect(badVenue.ok).toBe(false);
      if (!badVenue.ok) expect(badVenue.errors.venueName).toBe('Venue name and address are required.');

      const badAddr = validateCreateEventDto({ ...VALID_EVENT_DTO, venueAddress: '  ' });
      expect(badAddr.ok).toBe(false);

      const equalStartEnd = validateCreateEventDto({
        ...VALID_EVENT_DTO,
        partyStartAt: '2027-03-14T14:00:00.000Z',
        partyEndAt: '2027-03-14T14:00:00.000Z'
      });
      expect(equalStartEnd.ok).toBe(false);
      if (!equalStartEnd.ok) {
        expect(equalStartEnd.errors.partyEndAt).toBe('Party end time must be after start time.');
      }

      const equalDropColl = validateCreateEventDto({
        ...VALID_EVENT_DTO,
        dropoffAt: '2027-03-14T14:00:00.000Z',
        collectionAt: '2027-03-14T14:00:00.000Z'
      });
      expect(equalDropColl.ok).toBe(false);
      if (!equalDropColl.ok) {
        expect(equalDropColl.errors.collectionAt).toBe('Collection time must be after drop-off time.');
      }

      const negOffset = validateCreateEventDto({ ...VALID_EVENT_DTO, rsvpOffsetMinutes: -1 });
      expect(negOffset.ok).toBe(false);
      if (!negOffset.ok) {
        expect(negOffset.errors.rsvpOffsetMinutes).toBe(
          'RSVP deadline offset must be a non-negative integer in minutes.'
        );
      }
    });
  });
});
