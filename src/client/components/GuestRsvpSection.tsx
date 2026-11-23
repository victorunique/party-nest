import React, { useState } from 'react';
import { formatEnGbDateTime } from '../../core/deadline/deadline.engine';
import { EN_GB_COPY } from '../../shared/constants/copy.en-gb';
import type { PublicEventView } from '../../shared/types/event.types';
import type { PublicRsvpSubmitDto, RsvpRecord, RsvpStatus } from '../../shared/types/rsvp.types';
import { DynamicNameListInput } from './DynamicNameListInput';
import { TurnstileWidget } from './TurnstileWidget';

export function GuestReadOnlyCard({ event }: { readonly event: PublicEventView }): React.ReactElement {
  const isFull = event.rsvpState.closeReason === 'CAPACITY_REACHED';
  const isCancelled = event.status === 'cancelled';
  const title = isCancelled ? 'This party has been cancelled.' : isFull ? EN_GB_COPY.readOnlyFullTitle : EN_GB_COPY.readOnlyClosedTitle;

  return (
    <section data-testid="rsvp-readonly-card" className="rounded-3xl border-2 border-slate-200 bg-white p-6 text-center shadow-sm">
      <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-700">{isFull ? EN_GB_COPY.readOnlyFullBody : EN_GB_COPY.readOnlyClosedBody}</p>
    </section>
  );
}

function SubmissionSummaryBox({ record }: { readonly record: RsvpRecord }): React.ReactElement {
  return (
    <div className="space-y-1 rounded-2xl bg-slate-50 p-4 text-sm text-slate-800">
      <p><strong>Response:</strong> {record.status === 'attending' ? 'Attending' : 'Declined'}</p>
      <p><strong>Invited Children ({record.invitedChildCount}):</strong> {record.invitedChildren.join(', ')}</p>
      {record.siblingCount > 0 && <p><strong>Siblings ({record.siblingCount}):</strong> {record.siblings.join(', ')} ({record.siblingStatus})</p>}
      <p><strong>Parent / Guardian:</strong> {record.parentName}</p>
    </div>
  );
}

export function GuestSubmissionSuccessCard({
  event, record, publicToken
}: {
  readonly event: PublicEventView; readonly record: RsvpRecord; readonly publicToken: string;
}): React.ReactElement {
  const names = record.invitedChildren.join(' & ');
  const heading = record.status === 'attending'
    ? `Yay! We've received your RSVP and can't wait to celebrate with ${names}!`
    : `Thank you for letting us know. We'll miss ${names}!`;
  const icsUrl = `/api/public/events/${encodeURIComponent(publicToken)}/calendar.ics`;

  return (
    <section data-testid="rsvp-success-card" className="space-y-4 rounded-3xl border-2 border-emerald-300 bg-white p-6 shadow-sm">
      <div className="text-center">
        <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">RSVP Confirmed</span>
        <h2 className="mt-2 text-xl font-extrabold text-slate-900">{heading}</h2>
      </div>
      <SubmissionSummaryBox record={record} />
      {record.status === 'attending' && (
        <a href={icsUrl} download={`${event.childName.toLowerCase()}-birthday-party.ics`} className="flex w-full items-center justify-center rounded-2xl bg-[var(--theme-primary)] px-4 py-3 text-sm font-bold text-white">
          {EN_GB_COPY.addToCalendarButton}
        </a>
      )}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">{EN_GB_COPY.postSubmitChangeNotice}</div>
    </section>
  );
}

function ChoiceToggleButtons(props: { readonly status: RsvpStatus | null; readonly onSelect: (s: RsvpStatus) => void }): React.ReactElement {
  const yesCls = props.status === 'attending' ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white' : 'border-slate-300 bg-white text-slate-900';
  const noCls = props.status === 'declined' ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-900';
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <button type="button" data-testid="choice-accept" onClick={() => props.onSelect('attending')} className={`min-h-12 rounded-2xl border-2 px-4 py-3 text-base font-bold ${yesCls}`}>
        {EN_GB_COPY.acceptChoice}
      </button>
      <button type="button" data-testid="choice-decline" onClick={() => props.onSelect('declined')} className={`min-h-12 rounded-2xl border-2 px-4 py-3 text-base font-bold ${noCls}`}>
        {EN_GB_COPY.declineChoice}
      </button>
    </div>
  );
}

function ParentNameInputField(props: {
  readonly value: string;
  readonly onChange: (v: string) => void;
  readonly error?: string;
}): React.ReactElement {
  return (
    <div>
      <label htmlFor="parent-name-input" className="block text-sm font-semibold text-slate-800">{EN_GB_COPY.parentNameLabel} *</label>
      <input
        id="parent-name-input" type="text" value={props.value} maxLength={80} placeholder="e.g. Sarah O'Connor"
        onChange={(e) => props.onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900"
      />
      {props.error && <p role="alert" className="mt-1 text-sm font-medium text-rose-600">{props.error}</p>}
    </div>
  );
}

function ContactAndMessageInputs(props: {
  readonly showContact: boolean;
  readonly contact: string;
  readonly setContact: (v: string) => void;
  readonly message: string;
  readonly setMessage: (v: string) => void;
}): React.ReactElement {
  return (
    <div className="space-y-3">
      {props.showContact && (
        <div>
          <label htmlFor="contact-input" className="block text-sm font-semibold text-slate-800">{EN_GB_COPY.mobileNumberLabel}</label>
          <input
            id="contact-input" type="tel" inputMode="tel" value={props.contact} maxLength={30} placeholder="e.g. +353 87 123 4567"
            onChange={(e) => props.setContact(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900"
          />
        </div>
      )}
      <div>
        <label htmlFor="message-input" className="block text-sm font-semibold text-slate-800">{EN_GB_COPY.messageLabel}</label>
        <textarea
          id="message-input" rows={3} maxLength={500} value={props.message} placeholder="Any note for the host..."
          onChange={(e) => props.setMessage(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900"
        />
      </div>
    </div>
  );
}

interface FormDraftState {
  readonly invitedChildren: readonly string[];
  readonly setInvitedChildren: (v: readonly string[]) => void;
  readonly siblings: readonly string[];
  readonly setSiblings: (v: readonly string[]) => void;
  readonly parentName: string;
  readonly setParentName: (v: string) => void;
  readonly contact: string;
  readonly setContact: (v: string) => void;
  readonly message: string;
  readonly setMessage: (v: string) => void;
}

function RsvpExpandedFields(props: {
  readonly event: PublicEventView;
  readonly status: RsvpStatus;
  readonly draft: FormDraftState;
  readonly fieldErrors: Readonly<Record<string, string>>;
}): React.ReactElement {
  const showSibs = props.status === 'attending' && props.event.siblingPolicy !== 'invited_only';
  const sibBadge = props.event.siblingPolicy === 'siblings_approval' ? 'Subject to host confirmation' : undefined;
  const { draft } = props;

  return (
    <div className="space-y-4 border-t border-slate-200 pt-4">
      <DynamicNameListInput
        idPrefix="invited-child" label={`${EN_GB_COPY.invitedChildFieldLabel} *`}
        names={draft.invitedChildren} minItems={1} maxItems={5}
        addButtonLabel={EN_GB_COPY.addInvitedChildButton} placeholderPrefix="Invited Child First Name"
        error={props.fieldErrors.invitedChildren} onChange={draft.setInvitedChildren}
      />
      {showSibs && (
        <DynamicNameListInput
          idPrefix="sibling-name" label={EN_GB_COPY.siblingFieldLabel} badgeText={sibBadge}
          names={draft.siblings} minItems={0} maxItems={props.event.maxSiblingsPerRsvp}
          addButtonLabel={EN_GB_COPY.addSiblingButton} placeholderPrefix="Sibling First Name"
          error={props.fieldErrors.siblings} onChange={draft.setSiblings}
        />
      )}
      <ParentNameInputField value={draft.parentName} onChange={draft.setParentName} error={props.fieldErrors.parentName} />
      <ContactAndMessageInputs showContact={props.status === 'attending'} contact={draft.contact} setContact={draft.setContact} message={draft.message} setMessage={draft.setMessage} />
    </div>
  );
}

function useRsvpFormDraft(): FormDraftState {
  const [invitedChildren, setInvitedChildren] = useState<readonly string[]>(['']);
  const [siblings, setSiblings] = useState<readonly string[]>([]);
  const [parentName, setParentName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  return { invitedChildren, setInvitedChildren, siblings, setSiblings, parentName, setParentName, contact, setContact, message, setMessage };
}

function formatDeadlineHint(event: PublicEventView): string {
  const utc = event.rsvpState.effectiveDeadlineUtc;
  return utc ? `Please RSVP by ${formatEnGbDateTime(utc, event.timezone).fullLabel}` : 'RSVPs are currently open';
}

function buildPublicRsvpDto(
  status: RsvpStatus,
  draft: FormDraftState,
  idempotencyKey: string,
  turnstileToken: string | null
): PublicRsvpSubmitDto {
  return {
    status, invitedChildren: draft.invitedChildren, parentName: draft.parentName,
    siblings: status === 'attending' ? draft.siblings : [],
    contact: draft.contact || null, message: draft.message || null,
    idempotencyKey, turnstileToken: turnstileToken ?? 'dev-bypass-token'
  };
}

function SubmitButtonAndAlert(props: {
  readonly isSubmitting: boolean;
  readonly isWaitingTurnstile: boolean;
  readonly apiError: string | null;
}): React.ReactElement {
  const disabled = props.isSubmitting || props.isWaitingTurnstile;
  const label = props.isSubmitting
    ? 'Sending RSVP...'
    : props.isWaitingTurnstile
      ? 'Completing security check...'
      : 'Send RSVP';
  return (
    <>
      {props.apiError && (
        <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm font-semibold text-rose-800">
          {props.apiError}
        </div>
      )}
      <button type="submit" disabled={disabled} data-testid="submit-rsvp-btn" className="min-h-12 w-full rounded-2xl bg-[var(--theme-primary)] px-5 py-3.5 text-base font-extrabold text-white disabled:opacity-60">
        {label}
      </button>
    </>
  );
}

export interface GuestRsvpFormCardProps {
  readonly event: PublicEventView;
  readonly onSubmitRsvp: (dto: PublicRsvpSubmitDto) => Promise<void>;
  readonly isSubmitting: boolean;
  readonly apiError: string | null;
  readonly fieldErrors: Readonly<Record<string, string>>;
}

export function GuestRsvpFormCard(props: GuestRsvpFormCardProps): React.ReactElement {
  const [status, setStatus] = useState<RsvpStatus | null>(null);
  const draft = useRsvpFormDraft();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const requiresTurnstile = Boolean(props.event.turnstileSiteKey);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (status) await props.onSubmitRsvp(buildPublicRsvpDto(status, draft, idempotencyKey, turnstileToken));
  };

  return (
    <section className="rounded-3xl border border-[var(--theme-border)] bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-xl font-extrabold text-slate-900">{EN_GB_COPY.rsvpQuestion}</h2>
        <p className="text-xs font-semibold text-slate-600">{formatDeadlineHint(props.event)}</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ChoiceToggleButtons status={status} onSelect={setStatus} />
        {status && <RsvpExpandedFields event={props.event} status={status} draft={draft} fieldErrors={props.fieldErrors} />}
        {status && <TurnstileWidget siteKey={props.event.turnstileSiteKey} onToken={setTurnstileToken} />}
        {status && <SubmitButtonAndAlert isSubmitting={props.isSubmitting} isWaitingTurnstile={requiresTurnstile && !turnstileToken} apiError={props.apiError} />}
      </form>
    </section>
  );
}
