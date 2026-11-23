import React from 'react';
import {
  extractLocalDateAndTime,
  localDateTimeToUtcIso
} from '../../core/deadline/deadline.engine';
import type { CreateEventDto, EventTimezone } from '../../shared/types/event.types';

type UpdateFieldFn = <K extends keyof CreateEventDto>(key: K, val: CreateEventDto[K]) => void;

function updateSingleDateAcrossTimes(
  form: CreateEventDto,
  newDate: string,
  tz: EventTimezone,
  onBatchUpdate: (patch: Partial<CreateEventDto>) => void
): void {
  const startT = extractLocalDateAndTime(form.partyStartAt, tz).time;
  const endT = extractLocalDateAndTime(form.partyEndAt, tz).time;
  const dropT = extractLocalDateAndTime(form.dropoffAt, tz).time;
  const collT = extractLocalDateAndTime(form.collectionAt, tz).time;
  onBatchUpdate({
    partyStartAt: localDateTimeToUtcIso(newDate, startT, tz),
    partyEndAt: localDateTimeToUtcIso(newDate, endT, tz),
    dropoffAt: localDateTimeToUtcIso(newDate, dropT, tz),
    collectionAt: localDateTimeToUtcIso(newDate, collT, tz)
  });
}

function TimeInputField(props: {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (val: string) => void;
}): React.ReactElement {
  return (
    <div>
      <label htmlFor={props.id} className="block text-xs font-bold uppercase text-slate-600">{props.label}</label>
      <input
        id={props.id} type="time" value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
      />
    </div>
  );
}

function PartyDateAndHoursRow(props: {
  readonly form: CreateEventDto;
  readonly tz: EventTimezone;
  readonly dateStr: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly update: UpdateFieldFn;
  readonly onBatchUpdate: (patch: Partial<CreateEventDto>) => void;
}): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div>
        <label htmlFor="evt-party-date" className="block text-xs font-bold uppercase text-slate-600">Party Date *</label>
        <input
          id="evt-party-date" type="date" value={props.dateStr}
          onChange={(e) => { if (e.target.value) updateSingleDateAcrossTimes(props.form, e.target.value, props.tz, props.onBatchUpdate); }}
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
        />
      </div>
      <TimeInputField id="evt-start-time" label="Party Start Time *" value={props.startTime} onChange={(t) => props.update('partyStartAt', localDateTimeToUtcIso(props.dateStr, t, props.tz))} />
      <TimeInputField id="evt-end-time" label="Party End Time *" value={props.endTime} onChange={(t) => props.update('partyEndAt', localDateTimeToUtcIso(props.dateStr, t, props.tz))} />
    </div>
  );
}

export function ScheduleTimingSection(props: {
  readonly form: CreateEventDto;
  readonly update: UpdateFieldFn;
  readonly onBatchUpdate: (patch: Partial<CreateEventDto>) => void;
}): React.ReactElement {
  const tz = props.form.timezone ?? 'Europe/Dublin';
  const startLoc = extractLocalDateAndTime(props.form.partyStartAt, tz);
  const endLoc = extractLocalDateAndTime(props.form.partyEndAt, tz);
  const dropLoc = extractLocalDateAndTime(props.form.dropoffAt, tz);
  const collLoc = extractLocalDateAndTime(props.form.collectionAt, tz);

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Date & Drop-off / Collection Times ({tz})</p>
      <PartyDateAndHoursRow form={props.form} tz={tz} dateStr={startLoc.date} startTime={startLoc.time} endTime={endLoc.time} update={props.update} onBatchUpdate={props.onBatchUpdate} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TimeInputField id="evt-dropoff-time" label="Drop-off Time *" value={dropLoc.time} onChange={(t) => props.update('dropoffAt', localDateTimeToUtcIso(startLoc.date, t, tz))} />
        <TimeInputField id="evt-collection-time" label="Collection Time *" value={collLoc.time} onChange={(t) => props.update('collectionAt', localDateTimeToUtcIso(startLoc.date, t, tz))} />
      </div>
      <div>
        <label htmlFor="evt-schedule-note" className="block text-xs font-bold uppercase text-slate-600">Schedule Note (optional)</label>
        <input id="evt-schedule-note" type="text" value={props.form.scheduleNote ?? ''} placeholder="e.g. Please arrive 10 mins early for grip socks" onChange={(e) => props.update('scheduleNote', e.target.value.trim() ? e.target.value : null)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
      </div>
    </div>
  );
}

function ExternalLinksRow(props: { readonly form: CreateEventDto; readonly update: UpdateFieldFn }): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="evt-map-url" className="block text-xs font-bold uppercase text-slate-600">Map Link (optional)</label>
        <input id="evt-map-url" type="url" value={props.form.mapUrl ?? ''} placeholder="https://maps.google.com/..." onChange={(e) => props.update('mapUrl', e.target.value.trim() ? e.target.value : null)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="evt-waiver-url" className="block text-xs font-bold uppercase text-slate-600">Venue Waiver Link (optional)</label>
        <input id="evt-waiver-url" type="url" value={props.form.waiverUrl ?? ''} placeholder="Leave blank to hide waiver button" onChange={(e) => props.update('waiverUrl', e.target.value.trim() ? e.target.value : null)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
      </div>
    </div>
  );
}

function OptionalTextareaField(props: {
  readonly id: string;
  readonly label: string;
  readonly maxLength: number;
  readonly placeholder: string;
  readonly value: string | null | undefined;
  readonly onChange: (val: string | null) => void;
}): React.ReactElement {
  return (
    <div>
      <label htmlFor={props.id} className="block text-xs font-bold uppercase text-slate-600">{props.label}</label>
      <textarea
        id={props.id} rows={2} maxLength={props.maxLength} value={props.value ?? ''} placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value.trim() ? e.target.value : null)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
      />
    </div>
  );
}

export function VenueLinksAndNotesSection(props: {
  readonly form: CreateEventDto;
  readonly update: UpdateFieldFn;
}): React.ReactElement {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Venue Links & Party Details</p>
      <ExternalLinksRow form={props.form} update={props.update} />
      <OptionalTextareaField id="evt-food-info" label="Food & Drinks (optional)" maxLength={500} placeholder="Leave blank if not needed, e.g. Pizza, fruit platter, and juice boxes." value={props.form.foodInfo} onChange={(v) => props.update('foodInfo', v)} />
      <OptionalTextareaField id="evt-important-info" label="Important Information (optional)" maxLength={800} placeholder="Leave blank if not needed, e.g. Grip socks are mandatory." value={props.form.importantInfo} onChange={(v) => props.update('importantInfo', v)} />
      <div>
        <label htmlFor="evt-update-note" className="block text-xs font-bold uppercase text-slate-600">Important Update Banner (optional)</label>
        <input id="evt-update-note" type="text" value={props.form.importantUpdateNote ?? ''} placeholder="Shown at top of invite if you change date/venue later" onChange={(e) => props.update('importantUpdateNote', e.target.value.trim() ? e.target.value : null)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
      </div>
    </div>
  );
}
