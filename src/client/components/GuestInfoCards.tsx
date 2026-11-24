import React from 'react';
import { formatEnGbDateTime } from '../../core/deadline/deadline.engine';
import { EN_GB_COPY } from '../../shared/constants/copy.en-gb';
import type { PublicEventView } from '../../shared/types/event.types';
import { ThemeIllustration } from '../themes/ThemeIllustration';

export function GuestImportantBanner({ note }: { readonly note: string | null }): React.ReactElement | null {
  if (!note) return null;
  return (
    <div role="status" className="mb-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-amber-950 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Important Update</p>
      <p className="mt-1 text-sm font-semibold">{note}</p>
    </div>
  );
}

export function GuestHeroCard({ event }: { readonly event: PublicEventView }): React.ReactElement {
  return (
    <header className="rounded-3xl border border-[var(--theme-border)] bg-white p-6 text-center shadow-sm">
      <ThemeIllustration variant={event.themeVariant} customIllustrationUrl={event.customIllustrationUrl} />
      <p className="mt-3 text-xs font-extrabold uppercase tracking-widest text-[var(--theme-primary)]">{EN_GB_COPY.youAreInvited}</p>
      <h1 className="mt-1 text-3xl font-extrabold text-[var(--theme-text-primary)]">{event.childName} is turning {event.turningAge}!</h1>
      <p className="mt-1 text-base font-medium text-[var(--theme-text-secondary)]">{event.title}</p>
    </header>
  );
}

function DropoffCollectionGrid(props: { readonly dropoffLabel: string; readonly collectionLabel: string }): React.ReactElement {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div data-testid="dropoff-card" className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-primary-soft)] p-3.5">
        <p className="text-xs font-bold uppercase text-[var(--theme-primary)]">{EN_GB_COPY.dropOffLabel}</p>
        <p className="mt-1 text-2xl font-extrabold text-[var(--theme-text-primary)]">{props.dropoffLabel}</p>
      </div>
      <div data-testid="collection-card" className="rounded-2xl border border-amber-200 bg-[var(--theme-accent-soft)] p-3.5">
        <p className="text-xs font-bold uppercase text-amber-900">{EN_GB_COPY.collectionLabel}</p>
        <p className="mt-1 text-2xl font-extrabold text-[var(--theme-text-primary)]">{props.collectionLabel}</p>
      </div>
    </div>
  );
}

export function GuestScheduleCard({ event, publicToken }: { readonly event: PublicEventView; readonly publicToken: string }): React.ReactElement {
  const startFmt = formatEnGbDateTime(event.partyStartAt, event.timezone);
  const endFmt = formatEnGbDateTime(event.partyEndAt, event.timezone);
  const dropFmt = formatEnGbDateTime(event.dropoffAt, event.timezone);
  const collFmt = formatEnGbDateTime(event.collectionAt, event.timezone);
  const icsHref = `/api/public/events/${encodeURIComponent(publicToken)}/calendar.ics`;

  return (
    <section className="rounded-3xl border border-[var(--theme-border)] bg-white p-5 shadow-sm">
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--theme-text-secondary)]">Party Date</p>
        <p className="text-lg font-extrabold text-[var(--theme-text-primary)]">{startFmt.dateLabel}</p>
        <p className="text-sm text-[var(--theme-text-secondary)]">{EN_GB_COPY.partyHoursLabel}: {startFmt.timeLabel} - {endFmt.timeLabel}</p>
      </div>
      <DropoffCollectionGrid dropoffLabel={dropFmt.timeLabel} collectionLabel={collFmt.timeLabel} />
      {event.scheduleNote && <p className="mt-3 text-sm font-medium text-slate-700">{event.scheduleNote}</p>}
      <a href={icsHref} download={`${event.childName.toLowerCase()}-birthday-party.ics`} className="mt-4 flex w-full items-center justify-center rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100">
        {EN_GB_COPY.addToCalendarButton}
      </a>
    </section>
  );
}

function VenueActionLinks({ event }: { readonly event: PublicEventView }): React.ReactElement {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {event.mapUrl && (
        <a href={event.mapUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800">
          {EN_GB_COPY.openInMapsButton}
        </a>
      )}
      {event.waiverUrl && (
        <a href={event.waiverUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50">
          {EN_GB_COPY.completeWaiverButton}
        </a>
      )}
    </div>
  );
}

export function GuestVenueAndDetailsCard({ event }: { readonly event: PublicEventView }): React.ReactElement {
  return (
    <section className="space-y-4 rounded-3xl border border-[var(--theme-border)] bg-white p-5 shadow-sm">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Venue & Address</p>
        <h2 className="mt-0.5 text-lg font-bold text-slate-900">{event.venueName}</h2>
        <p className="whitespace-pre-line text-sm text-slate-700">{event.venueAddress}</p>
        <VenueActionLinks event={event} />
      </div>
      <div className="space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-700">
        {event.foodInfo && <p><strong className="text-slate-900">{EN_GB_COPY.foodAndDrinksHeading}: </strong>{event.foodInfo}</p>}
        <p className="text-xs italic text-slate-600">{EN_GB_COPY.allergyDisclaimer}</p>
        <p><strong className="text-slate-900">Siblings Policy: </strong>{EN_GB_COPY.siblingPolicyText[event.siblingPolicy]}</p>
        {event.importantInfo && <p><strong className="text-slate-900">{EN_GB_COPY.importantInfoHeading}: </strong>{event.importantInfo}</p>}
      </div>
    </section>
  );
}

export function GuestWhatsappCard({ event }: { readonly event: PublicEventView }): React.ReactElement | null {
  if (!event.showWhatsapp || !event.whatsappNumber) return null;
  const digits = event.whatsappNumber.replace(/[^0-9]/g, '');
  const text = encodeURIComponent(`Hi! Regarding ${event.childName}'s birthday party...`);
  return (
    <section className="rounded-3xl border border-[var(--theme-border)] bg-white p-5 text-center shadow-sm">
      <p className="text-sm font-medium text-slate-700">
        Questions or need to update your RSVP? Host number: <strong className="text-slate-900">{event.whatsappNumber}</strong>
      </p>
      <a href={`https://wa.me/${digits}?text=${text}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex w-full items-center justify-center rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700">
        {EN_GB_COPY.contactWhatsappButton}
      </a>
    </section>
  );
}

export function GuestVictorFooter(): React.ReactElement {
  return (
    <footer data-testid="guest-footer" className="py-6 text-center text-xs font-medium text-slate-500">
      <span className="sm:hidden">{EN_GB_COPY.victorFooterMobile}</span>
      <span className="hidden sm:inline">{EN_GB_COPY.victorFooterDesktop}</span>
    </footer>
  );
}
