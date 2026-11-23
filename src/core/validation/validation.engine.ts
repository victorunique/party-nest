import { isValidVariantForTheme } from '../../shared/constants/themes.constants';
import type { CreateEventDto, SiblingPolicy } from '../../shared/types/event.types';
import type {
  AdminRsvpUpsertDto,
  PublicRsvpSubmitDto,
  RsvpStatus,
  SiblingApprovalStatus
} from '../../shared/types/rsvp.types';
import {
  extractCustomIllustrationUrl,
  validateCustomImageDataUrl
} from './image-upload.engine';

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly errors: Readonly<Record<string, string>> };

export interface ValidatedRsvpData {
  readonly status: RsvpStatus;
  readonly invitedChildren: readonly string[];
  readonly parentName: string;
  readonly siblings: readonly string[];
  readonly siblingStatus: SiblingApprovalStatus;
  readonly contact: string | null;
  readonly message: string | null;
}

const UNSAFE_HTML_REGEX = /[<>]/;

function sanitizeNameArray(rawList: readonly string[] | undefined): string[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((n) => String(n).trim()).filter((n) => n.length > 0);
}

function toOptionalTrimmed(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function hasInvalidPersonName(names: readonly string[], maxLen = 50): boolean {
  return names.some((n) => n.length > maxLen || UNSAFE_HTML_REGEX.test(n));
}

function isValidChildNameList(names: readonly string[], min: number, max: number): boolean {
  return names.length >= min && names.length <= max && !hasInvalidPersonName(names);
}

function isValidTextLen(text: string, min: number, max: number): boolean {
  return text.length >= min && text.length <= max && !UNSAFE_HTML_REGEX.test(text);
}

function validateCommonRsvpFields(
  invitedChildren: readonly string[],
  parentName: string,
  contact: string | null,
  message: string | null
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!isValidChildNameList(invitedChildren, 1, 5)) {
    errors.invitedChildren = 'Please enter between 1 and 5 valid invited child names (max 50 chars each).';
  }
  if (!isValidTextLen(parentName, 1, 80)) {
    errors.parentName = "Please enter the parent or guardian's name (max 80 chars).";
  }
  if (contact !== null && (contact.length > 30 || !/^[0-9+\-\s()]+$/.test(contact))) {
    errors.contact = 'Please enter a valid phone number.';
  }
  if (message !== null && !isValidTextLen(message, 0, 500)) {
    errors.message = 'Message must be 500 characters or fewer without HTML tags.';
  }
  return errors;
}

function validatePublicSiblings(
  status: RsvpStatus,
  siblings: readonly string[],
  policy: SiblingPolicy,
  maxSiblings: number,
  errors: Record<string, string>
): void {
  if (status !== 'attending' || siblings.length === 0) return;
  if (policy === 'invited_only') {
    errors.siblings = 'This party is for invited children only.';
  } else if (!isValidChildNameList(siblings, 0, maxSiblings)) {
    errors.siblings = `You may add up to ${maxSiblings} valid sibling names.`;
  }
}

function derivePublicSiblingStatus(
  status: RsvpStatus,
  siblings: readonly string[],
  policy: SiblingPolicy
): SiblingApprovalStatus {
  if (status === 'declined' || siblings.length === 0) return 'none';
  return policy === 'siblings_welcome' ? 'approved' : 'pending';
}

export function validatePublicRsvpSubmission(
  dto: PublicRsvpSubmitDto,
  policyConfig: { readonly siblingPolicy: SiblingPolicy; readonly maxSiblingsPerRsvp: number }
): ValidationResult<ValidatedRsvpData> {
  const invitedChildren = sanitizeNameArray(dto.invitedChildren);
  const parentName = String(dto.parentName ?? '').trim();
  const siblings = dto.status === 'declined' ? [] : sanitizeNameArray(dto.siblings);
  const contact = toOptionalTrimmed(dto.contact);
  const message = toOptionalTrimmed(dto.message);

  const errors = validateCommonRsvpFields(invitedChildren, parentName, contact, message);
  validatePublicSiblings(dto.status, siblings, policyConfig.siblingPolicy, policyConfig.maxSiblingsPerRsvp, errors);
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      status: dto.status,
      invitedChildren,
      parentName,
      siblings,
      siblingStatus: derivePublicSiblingStatus(dto.status, siblings, policyConfig.siblingPolicy),
      contact,
      message
    }
  };
}

function resolveAdminSiblingStatus(
  siblings: readonly string[],
  requested: SiblingApprovalStatus | undefined
): SiblingApprovalStatus {
  if (siblings.length === 0) return 'none';
  return requested && requested !== 'none' ? requested : 'approved';
}

export function validateAdminRsvpUpsert(
  dto: AdminRsvpUpsertDto
): ValidationResult<ValidatedRsvpData> {
  const invitedChildren = sanitizeNameArray(dto.invitedChildren);
  const parentName = String(dto.parentName ?? '').trim();
  const siblings = dto.status === 'declined' ? [] : sanitizeNameArray(dto.siblings);
  const contact = toOptionalTrimmed(dto.contact);
  const message = toOptionalTrimmed(dto.message);

  const errors = validateCommonRsvpFields(invitedChildren, parentName, contact, message);
  if (!isValidChildNameList(siblings, 0, 10)) {
    errors.siblings = 'Please enter valid sibling names (up to 10).';
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      status: dto.status,
      invitedChildren,
      parentName,
      siblings,
      siblingStatus: resolveAdminSiblingStatus(siblings, dto.siblingStatus),
      contact,
      message
    }
  };
}

function validateThemeAndCustomImage(dto: CreateEventDto, errors: Record<string, string>): void {
  if (!isValidVariantForTheme(dto.themeId, dto.themeVariant)) {
    errors.themeVariant = 'Selected illustration variant does not belong to the chosen theme.';
    return;
  }
  const customImgUrl = extractCustomIllustrationUrl(dto.themeConfigJson);
  if (dto.themeVariant === 'custom' && !customImgUrl) {
    errors.themeVariant = 'Please upload a custom image or select a preset illustration.';
  } else if (customImgUrl) {
    const check = validateCustomImageDataUrl(customImgUrl);
    if (!check.ok) errors.themeVariant = check.error;
  }
}

function validateEventIdentityFields(dto: CreateEventDto, errors: Record<string, string>): void {
  if (!isValidTextLen(String(dto.title ?? '').trim(), 1, 100)) {
    errors.title = 'Event title is required (1-100 chars).';
  }
  if (!isValidTextLen(String(dto.childName ?? '').trim(), 1, 50)) {
    errors.childName = 'Child first name is required (1-50 chars).';
  }
  if (!Number.isInteger(dto.turningAge) || dto.turningAge < 1 || dto.turningAge > 18) {
    errors.turningAge = 'Turning age must be between 1 and 18.';
  }
  validateThemeAndCustomImage(dto, errors);
}

function validateEventTimingAndVenue(dto: CreateEventDto, errors: Record<string, string>): void {
  if (!dto.venueName?.trim() || !dto.venueAddress?.trim()) {
    errors.venueName = 'Venue name and address are required.';
  }
  if (Date.parse(dto.partyEndAt) <= Date.parse(dto.partyStartAt)) {
    errors.partyEndAt = 'Party end time must be after start time.';
  }
  if (Date.parse(dto.collectionAt) <= Date.parse(dto.dropoffAt)) {
    errors.collectionAt = 'Collection time must be after drop-off time.';
  }
  if (!Number.isInteger(dto.rsvpOffsetMinutes) || dto.rsvpOffsetMinutes < 0) {
    errors.rsvpOffsetMinutes = 'RSVP deadline offset must be a non-negative integer in minutes.';
  }
}

export function validateCreateEventDto(dto: CreateEventDto): ValidationResult<CreateEventDto> {
  const errors: Record<string, string> = {};
  validateEventIdentityFields(dto, errors);
  validateEventTimingAndVenue(dto, errors);
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: dto };
}
