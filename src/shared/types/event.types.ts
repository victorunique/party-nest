export type ThemeId = 'boys' | 'girls';

export type BoysVariant = 'dino' | 'racing' | 'aviation' | 'hero' | 'blocks';
export type GirlsVariant = 'dolls' | 'animals' | 'cartoon' | 'flowers' | 'unicorn';
export type ThemeVariant = BoysVariant | GirlsVariant | 'custom';

export type EventTimezone = 'Europe/Dublin' | 'Europe/London';

export type SiblingPolicy =
  | 'invited_only'
  | 'siblings_welcome'
  | 'siblings_approval';

export type EventStatus =
  | 'draft'
  | 'published'
  | 'cancelled'
  | 'completed'
  | 'archived';

export type RsvpCloseReason =
  | 'OPEN'
  | 'EVENT_NOT_PUBLISHED'
  | 'CLOSED_MANUALLY'
  | 'DEADLINE_PASSED'
  | 'CAPACITY_REACHED';

export interface DeadlineEvaluationResult {
  readonly isPubliclyVisible: boolean;
  readonly isRsvpOpen: boolean;
  readonly closeReason: RsvpCloseReason;
  readonly effectiveDeadlineUtc: string | null;
  readonly remainingCapacity: number | null;
}

export interface PartyEvent {
  readonly id: string;
  readonly publicToken: string;
  readonly title: string;
  readonly childName: string;
  readonly turningAge: number;
  readonly themeId: ThemeId;
  readonly themeVariant: ThemeVariant;
  readonly themeConfigJson: string;
  readonly timezone: EventTimezone;
  readonly partyStartAt: string;
  readonly partyEndAt: string;
  readonly dropoffAt: string;
  readonly collectionAt: string;
  readonly scheduleNote: string | null;
  readonly venueName: string;
  readonly venueAddress: string;
  readonly mapUrl: string | null;
  readonly waiverUrl: string | null;
  readonly siblingPolicy: SiblingPolicy;
  readonly maxSiblingsPerRsvp: number;
  readonly rsvpOffsetMinutes: number;
  readonly rsvpManualClosed: boolean;
  readonly maxChildren: number | null;
  readonly expectedInvites: number | null;
  readonly foodInfo: string | null;
  readonly importantInfo: string | null;
  readonly whatsappNumber: string | null;
  readonly showWhatsapp: boolean;
  readonly status: EventStatus;
  readonly importantUpdateNote: string | null;
  readonly piiPurgedAt: string | null;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateEventDto {
  readonly title: string;
  readonly childName: string;
  readonly turningAge: number;
  readonly themeId: ThemeId;
  readonly themeVariant: ThemeVariant;
  readonly themeConfigJson?: string;
  readonly timezone?: EventTimezone;
  readonly partyStartAt: string;
  readonly partyEndAt: string;
  readonly dropoffAt: string;
  readonly collectionAt: string;
  readonly scheduleNote?: string | null;
  readonly venueName: string;
  readonly venueAddress: string;
  readonly mapUrl?: string | null;
  readonly waiverUrl?: string | null;
  readonly siblingPolicy: SiblingPolicy;
  readonly maxSiblingsPerRsvp?: number;
  readonly rsvpOffsetMinutes: number;
  readonly rsvpManualClosed?: boolean;
  readonly maxChildren?: number | null;
  readonly expectedInvites?: number | null;
  readonly foodInfo?: string | null;
  readonly importantInfo?: string | null;
  readonly whatsappNumber?: string | null;
  readonly showWhatsapp?: boolean;
  readonly status?: EventStatus;
  readonly importantUpdateNote?: string | null;
}

export type UpdateEventDto = Partial<CreateEventDto>;

export interface PublicEventView {
  readonly title: string;
  readonly childName: string;
  readonly turningAge: number;
  readonly themeId: ThemeId;
  readonly themeVariant: ThemeVariant;
  readonly customIllustrationUrl: string | null;
  readonly timezone: EventTimezone;
  readonly partyStartAt: string;
  readonly partyEndAt: string;
  readonly dropoffAt: string;
  readonly collectionAt: string;
  readonly scheduleNote: string | null;
  readonly venueName: string;
  readonly venueAddress: string;
  readonly mapUrl: string | null;
  readonly waiverUrl: string | null;
  readonly siblingPolicy: SiblingPolicy;
  readonly maxSiblingsPerRsvp: number;
  readonly foodInfo: string | null;
  readonly importantInfo: string | null;
  readonly whatsappNumber: string | null;
  readonly showWhatsapp: boolean;
  readonly status: EventStatus;
  readonly importantUpdateNote: string | null;
  readonly turnstileSiteKey: string | null;
  readonly rsvpState: DeadlineEvaluationResult;
}
