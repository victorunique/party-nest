export type RsvpStatus = 'attending' | 'declined';

export type SiblingApprovalStatus = 'none' | 'approved' | 'pending' | 'declined';

export type RsvpSource = 'web_public' | 'admin_manual';

export interface RsvpRecord {
  readonly id: string;
  readonly eventId: string;
  readonly invitedChildren: readonly string[];
  readonly invitedChildCount: number;
  readonly parentName: string;
  readonly status: RsvpStatus;
  readonly siblings: readonly string[];
  readonly siblingCount: number;
  readonly siblingStatus: SiblingApprovalStatus;
  readonly contact: string | null;
  readonly message: string | null;
  readonly source: RsvpSource;
  readonly idempotencyKey: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PublicRsvpSubmitDto {
  readonly status: RsvpStatus;
  readonly invitedChildren: readonly string[];
  readonly parentName: string;
  readonly siblings?: readonly string[];
  readonly contact?: string | null;
  readonly message?: string | null;
  readonly idempotencyKey?: string | null;
  readonly turnstileToken?: string | null;
}

export interface AdminRsvpUpsertDto {
  readonly status: RsvpStatus;
  readonly invitedChildren: readonly string[];
  readonly parentName: string;
  readonly siblings?: readonly string[];
  readonly siblingStatus?: SiblingApprovalStatus;
  readonly contact?: string | null;
  readonly message?: string | null;
}

export interface EventStatsSummary {
  readonly totalResponses: number;
  readonly attendingFamilies: number;
  readonly declinedFamilies: number;
  readonly invitedChildrenCount: number;
  readonly approvedSiblingsCount: number;
  readonly pendingSiblingsCount: number;
  readonly totalConfirmedChildren: number;
  readonly awaitingReplies: number | null;
  readonly confirmedChildrenNames: readonly string[];
}
