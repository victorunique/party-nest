import React, { useEffect, useState } from 'react';
import type { PublicEventView } from '../../shared/types/event.types';
import type { PublicRsvpSubmitDto, RsvpRecord } from '../../shared/types/rsvp.types';
import { ApiClientError, apiClient } from '../api/client';
import {
  GuestHeroCard,
  GuestImportantBanner,
  GuestScheduleCard,
  GuestVenueAndDetailsCard,
  GuestVictorFooter,
  GuestWhatsappCard
} from '../components/GuestInfoCards';
import {
  GuestReadOnlyCard,
  GuestRsvpFormCard,
  GuestSubmissionSuccessCard
} from '../components/GuestRsvpSection';

function GuestRightColumn(props: {
  readonly event: PublicEventView;
  readonly publicToken: string;
  readonly submittedRecord: RsvpRecord | null;
  readonly onSubmitRsvp: (dto: PublicRsvpSubmitDto) => Promise<void>;
  readonly isSubmitting: boolean;
  readonly apiError: string | null;
  readonly fieldErrors: Readonly<Record<string, string>>;
}): React.ReactElement {
  return (
    <div className="space-y-4 lg:col-span-5">
      {props.submittedRecord ? (
        <GuestSubmissionSuccessCard event={props.event} record={props.submittedRecord} publicToken={props.publicToken} />
      ) : props.event.rsvpState.isRsvpOpen ? (
        <GuestRsvpFormCard
          event={props.event} onSubmitRsvp={props.onSubmitRsvp}
          isSubmitting={props.isSubmitting} apiError={props.apiError} fieldErrors={props.fieldErrors}
        />
      ) : (
        <GuestReadOnlyCard event={props.event} />
      )}
      <GuestWhatsappCard event={props.event} />
    </div>
  );
}

export function GuestInvitationView(props: {
  readonly event: PublicEventView;
  readonly publicToken: string;
  readonly submittedRecord: RsvpRecord | null;
  readonly onSubmitRsvp: (dto: PublicRsvpSubmitDto) => Promise<void>;
  readonly isSubmitting: boolean;
  readonly apiError: string | null;
  readonly fieldErrors: Readonly<Record<string, string>>;
}): React.ReactElement {
  return (
    <div data-theme={props.event.themeId} data-variant={props.event.themeVariant} style={{ background: 'var(--theme-bg-gradient)' }} className="min-h-screen px-4 py-6 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-5xl">
        <GuestImportantBanner note={props.event.importantUpdateNote} />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
            <GuestHeroCard event={props.event} />
            <GuestScheduleCard event={props.event} publicToken={props.publicToken} />
            <GuestVenueAndDetailsCard event={props.event} />
          </div>
          <GuestRightColumn {...props} />
        </div>
        <GuestVictorFooter />
      </div>
    </div>
  );
}

function NotFoundGuestView(): React.ReactElement {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">Invitation Link Unavailable</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        This birthday party invitation link is either not published yet or no longer active.
      </p>
      <GuestVictorFooter />
    </div>
  );
}

async function handleSubmissionError(
  err: unknown,
  publicToken: string,
  setApiError: (s: string) => void,
  setFieldErrors: (f: Readonly<Record<string, string>>) => void,
  setEvent: (e: PublicEventView) => void
): Promise<void> {
  if (!(err instanceof ApiClientError)) {
    setApiError('Unable to submit RSVP. Please check your connection.');
    return;
  }
  setApiError(err.detail.message);
  if (err.detail.fields) setFieldErrors(err.detail.fields);
  if (err.detail.code === 'RSVP_CLOSED' || err.detail.code === 'CAPACITY_REACHED') {
    const refreshed = await apiClient.getPublicEvent(publicToken).catch(() => null);
    if (refreshed) setEvent(refreshed);
  }
}

function useGuestEventLoader(publicToken: string): {
  readonly event: PublicEventView | null;
  readonly setEvent: (e: PublicEventView) => void;
  readonly notFound: boolean;
} {
  const [event, setEvent] = useState<PublicEventView | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    apiClient
      .getPublicEvent(publicToken)
      .then((data) => {
        setEvent(data);
        document.title = `${data.childName}'s ${data.turningAge}th Birthday Invitation`;
      })
      .catch(() => setNotFound(true));
  }, [publicToken]);

  return { event, setEvent, notFound };
}

export function GuestInvitePage({ publicToken }: { readonly publicToken: string }): React.ReactElement {
  const { event, setEvent, notFound } = useGuestEventLoader(publicToken);
  const [submittedRecord, setSubmittedRecord] = useState<RsvpRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Readonly<Record<string, string>>>({});

  const handleRsvpSubmit = async (dto: PublicRsvpSubmitDto): Promise<void> => {
    setIsSubmitting(true);
    setApiError(null);
    setFieldErrors({});
    try {
      setSubmittedRecord(await apiClient.submitPublicRsvp(publicToken, dto));
    } catch (err) {
      await handleSubmissionError(err, publicToken, setApiError, setFieldErrors, setEvent);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (notFound) return <NotFoundGuestView />;
  if (!event) return <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6"><p className="text-sm font-semibold text-slate-600">Loading your party invitation...</p></div>;

  return (
    <GuestInvitationView
      event={event} publicToken={publicToken} submittedRecord={submittedRecord}
      onSubmitRsvp={handleRsvpSubmit} isSubmitting={isSubmitting} apiError={apiError} fieldErrors={fieldErrors}
    />
  );
}
