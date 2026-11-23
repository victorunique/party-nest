import React, { useState } from 'react';
import {
  calculateEffectiveDeadlineUtc,
  formatEnGbDateTime
} from '../../core/deadline/deadline.engine';
import {
  BOYS_VARIANTS,
  GIRLS_VARIANTS,
  getDefaultVariant
} from '../../shared/constants/themes.constants';
import type {
  CreateEventDto,
  EventStatus,
  EventTimezone,
  SiblingPolicy,
  ThemeId,
  ThemeVariant
} from '../../shared/types/event.types';
import { ThemeIllustration } from '../themes/ThemeIllustration';
import { ScheduleTimingSection, VenueLinksAndNotesSection } from './AdminEventExtraFields';

const DEFAULT_CREATE_EVENT_DTO: CreateEventDto = {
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
  scheduleNote: null,
  venueName: 'Jump Zone Sandyford',
  venueAddress: '78 Furze Rd, Sandyford Business Park, Dublin 18',
  mapUrl: null,
  waiverUrl: null,
  siblingPolicy: 'siblings_approval',
  maxSiblingsPerRsvp: 3,
  rsvpOffsetMinutes: 1440,
  rsvpManualClosed: false,
  maxChildren: 20,
  expectedInvites: null,
  foodInfo: null,
  importantInfo: null,
  whatsappNumber: '+353 87 123 4567',
  showWhatsapp: true,
  status: 'draft',
  importantUpdateNote: null
};

export function getDefaultCreateEventDto(): CreateEventDto {
  return { ...DEFAULT_CREATE_EVENT_DTO };
}

function ThemeModeButtons(props: {
  readonly themeId: ThemeId;
  readonly onChangeTheme: (id: ThemeId, variant: ThemeVariant) => void;
}): React.ReactElement {
  const boysCls = props.themeId === 'boys' ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white text-slate-800';
  const girlsCls = props.themeId === 'girls' ? 'border-pink-600 bg-pink-600 text-white' : 'border-slate-300 bg-white text-slate-800';
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" data-testid="theme-btn-boys" onClick={() => props.onChangeTheme('boys', getDefaultVariant('boys'))} className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold ${boysCls}`}>Boys Style (Blue)</button>
      <button type="button" data-testid="theme-btn-girls" onClick={() => props.onChangeTheme('girls', getDefaultVariant('girls'))} className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold ${girlsCls}`}>Girls Style (Pink)</button>
    </div>
  );
}

function ThemePickerSection(props: {
  readonly themeId: ThemeId;
  readonly themeVariant: ThemeVariant;
  readonly onChangeTheme: (id: ThemeId, variant: ThemeVariant) => void;
}): React.ReactElement {
  const variants = props.themeId === 'boys' ? BOYS_VARIANTS : GIRLS_VARIANTS;
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Party Theme & Illustration Preset</p>
      <ThemeModeButtons themeId={props.themeId} onChangeTheme={props.onChangeTheme} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {variants.map((v) => (
          <button
            key={v.id} type="button" data-testid={`variant-btn-${v.id}`}
            onClick={() => props.onChangeTheme(props.themeId, v.id)}
            className={`rounded-xl border p-2.5 text-left ${props.themeVariant === v.id ? 'border-slate-900 bg-white ring-2 ring-slate-900/10' : 'border-slate-200 bg-white/70'}`}
          >
            <p className="text-xs font-extrabold text-slate-900">{v.label}</p>
            <p className="text-[11px] text-slate-500">{v.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

const OFFSET_PRESETS = [
  { label: 'No deadline (0)', val: 0 },
  { label: '3 hours before', val: 180 },
  { label: '1 day before', val: 1440 },
  { label: '3 days before', val: 4320 }
] as const;

function CustomHoursOffsetInput(props: { readonly onChangeMinutes: (m: number) => void }): React.ReactElement {
  const [customHours, setCustomHours] = useState(12);
  return (
    <div className="flex items-center gap-1">
      <input
        id="rsvp-offset-select" type="number" min={1} max={720} value={customHours}
        aria-label="Custom deadline hours before party start"
        onChange={(e) => {
          const hrs = Math.max(1, Number(e.target.value) || 1);
          setCustomHours(hrs);
          props.onChangeMinutes(hrs * 60);
        }}
        className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
      />
      <span className="text-xs font-semibold text-slate-600">hours before</span>
    </div>
  );
}

function DeadlineOffsetSelector(props: {
  readonly offsetMinutes: number;
  readonly partyStartAt: string;
  readonly timezone: EventTimezone;
  readonly onChange: (minutes: number) => void;
}): React.ReactElement {
  const effectiveUtc = calculateEffectiveDeadlineUtc(props.partyStartAt, props.offsetMinutes);
  const previewText = effectiveUtc
    ? `RSVPs will automatically close on ${formatEnGbDateTime(effectiveUtc, props.timezone).fullLabel}`
    : 'No automatic time deadline (RSVPs remain open until manually closed)';

  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <label htmlFor="rsvp-offset-select" className="block text-xs font-bold uppercase text-slate-600">RSVP Deadline (Relative to Party Start)</label>
      <div className="flex flex-wrap gap-2">
        {OFFSET_PRESETS.map((item) => (
          <button
            key={item.val} type="button" data-testid={`offset-btn-${item.val}`} onClick={() => props.onChange(item.val)}
            className={`rounded-xl px-3 py-2 text-xs font-bold ${props.offsetMinutes === item.val ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}
          >
            {item.label}
          </button>
        ))}
        <CustomHoursOffsetInput onChangeMinutes={props.onChange} />
      </div>
      <p data-testid="effective-deadline-preview" className="text-xs font-semibold text-blue-700">{previewText}</p>
    </div>
  );
}

function TitleAndStatusRow(props: {
  readonly form: CreateEventDto;
  readonly update: <K extends keyof CreateEventDto>(key: K, val: CreateEventDto[K]) => void;
}): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="sm:col-span-2">
        <label htmlFor="evt-title" className="block text-xs font-bold uppercase text-slate-600">Event Title *</label>
        <input id="evt-title" type="text" value={props.form.title} onChange={(e) => props.update('title', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="evt-status" className="block text-xs font-bold uppercase text-slate-600">Event Status</label>
        <select id="evt-status" value={props.form.status ?? 'draft'} onChange={(e) => props.update('status', e.target.value as EventStatus)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>
    </div>
  );
}

function ChildAndTimezoneRow(props: {
  readonly form: CreateEventDto;
  readonly update: <K extends keyof CreateEventDto>(key: K, val: CreateEventDto[K]) => void;
}): React.ReactElement {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div>
        <label htmlFor="evt-child" className="block text-xs font-bold uppercase text-slate-600">Child First Name *</label>
        <input id="evt-child" type="text" value={props.form.childName} onChange={(e) => props.update('childName', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="evt-age" className="block text-xs font-bold uppercase text-slate-600">Turning Age *</label>
        <input id="evt-age" type="number" min={1} max={18} value={props.form.turningAge} onChange={(e) => props.update('turningAge', Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="evt-tz" className="block text-xs font-bold uppercase text-slate-600">Timezone</label>
        <select id="evt-tz" value={props.form.timezone ?? 'Europe/Dublin'} onChange={(e) => props.update('timezone', e.target.value as EventTimezone)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="Europe/Dublin">Europe/Dublin</option>
          <option value="Europe/London">Europe/London</option>
        </select>
      </div>
    </div>
  );
}

function VenueAddressRow(props: {
  readonly form: CreateEventDto;
  readonly update: <K extends keyof CreateEventDto>(key: K, val: CreateEventDto[K]) => void;
}): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="evt-venue" className="block text-xs font-bold uppercase text-slate-600">Venue Name *</label>
        <input id="evt-venue" type="text" value={props.form.venueName} onChange={(e) => props.update('venueName', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="evt-addr" className="block text-xs font-bold uppercase text-slate-600">Venue Address *</label>
        <input id="evt-addr" type="text" value={props.form.venueAddress} onChange={(e) => props.update('venueAddress', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
    </div>
  );
}

function ExpectedInvitesAndWhatsappRow(props: {
  readonly form: CreateEventDto;
  readonly update: <K extends keyof CreateEventDto>(key: K, val: CreateEventDto[K]) => void;
}): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="evt-expected-invites" className="block text-xs font-bold uppercase text-slate-600">Expected Invites (optional)</label>
        <input id="evt-expected-invites" type="number" min={1} value={props.form.expectedInvites ?? ''} placeholder="Leave blank for Unknown" onChange={(e) => props.update('expectedInvites', e.target.value ? Number(e.target.value) : null)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="evt-whatsapp" className="block text-xs font-bold uppercase text-slate-600">Host WhatsApp Number</label>
        <input id="evt-whatsapp" type="text" value={props.form.whatsappNumber ?? ''} placeholder="+353 87 123 4567" onChange={(e) => props.update('whatsappNumber', e.target.value.trim() ? e.target.value : null)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>
    </div>
  );
}

function PolicyAndWhatsappRow(props: {
  readonly form: CreateEventDto;
  readonly update: <K extends keyof CreateEventDto>(key: K, val: CreateEventDto[K]) => void;
}): React.ReactElement {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="evt-sibling-policy" className="block text-xs font-bold uppercase text-slate-600">Sibling Policy</label>
          <select id="evt-sibling-policy" value={props.form.siblingPolicy} onChange={(e) => props.update('siblingPolicy', e.target.value as SiblingPolicy)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="invited_only">Invited Children Only</option>
            <option value="siblings_welcome">Siblings Welcome</option>
            <option value="siblings_approval">Siblings Subject to Approval</option>
          </select>
        </div>
        <div>
          <label htmlFor="evt-max-siblings" className="block text-xs font-bold uppercase text-slate-600">Max Siblings / Family</label>
          <input id="evt-max-siblings" type="number" min={0} max={10} value={props.form.maxSiblingsPerRsvp ?? 3} onChange={(e) => props.update('maxSiblingsPerRsvp', Math.max(0, Math.min(10, Number(e.target.value) || 0)))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="evt-max-children" className="block text-xs font-bold uppercase text-slate-600">Max Children Capacity</label>
          <input id="evt-max-children" type="number" min={1} value={props.form.maxChildren ?? ''} placeholder="No limit" onChange={(e) => props.update('maxChildren', e.target.value ? Number(e.target.value) : null)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
      </div>
      <ExpectedInvitesAndWhatsappRow form={props.form} update={props.update} />
    </div>
  );
}

function ManualCloseCheckbox(props: {
  readonly checked: boolean;
  readonly onChange: (v: boolean) => void;
}): React.ReactElement {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
      <div>
        <p className="text-sm font-bold text-slate-900">Manually Close RSVPs</p>
        <p className="text-xs text-slate-600">Overrides deadline offset and switches guest page to read-only.</p>
      </div>
      <input id="evt-manual-close" type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} className="h-5 w-5 accent-slate-900" />
    </div>
  );
}

function LiveMobileGuestPreview({ form }: { readonly form: CreateEventDto }): React.ReactElement {
  return (
    <div data-theme={form.themeId} style={{ background: 'var(--theme-bg-gradient)' }} className="rounded-3xl border-4 border-slate-800 p-4 shadow-lg">
      <p className="mb-2 text-center text-xs font-bold uppercase text-slate-500">Live Mobile Guest Preview</p>
      <div className="rounded-2xl bg-white p-4 text-center shadow-sm">
        <ThemeIllustration variant={form.themeVariant} />
        <p className="mt-2 text-xs font-extrabold uppercase text-[var(--theme-primary)]">You're Invited!</p>
        <h3 className="text-xl font-extrabold text-slate-900">{form.childName} is turning {form.turningAge}!</h3>
        <p className="text-xs text-slate-600">{form.title}</p>
        <p className="mt-2 text-xs font-bold text-slate-800">{form.venueName}</p>
      </div>
    </div>
  );
}

export interface AdminEventEditorFormProps {
  readonly initialDto: CreateEventDto;
  readonly isSaving: boolean;
  readonly onSave: (dto: CreateEventDto) => Promise<void>;
}

export function AdminEventEditorForm(props: AdminEventEditorFormProps): React.ReactElement {
  const [form, setForm] = useState<CreateEventDto>(props.initialDto);
  const update = <K extends keyof CreateEventDto>(key: K, val: CreateEventDto[K]): void => { setForm((prev) => ({ ...prev, [key]: val })); };
  const batchUpdate = (patch: Partial<CreateEventDto>): void => { setForm((prev) => ({ ...prev, ...patch })); };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={async (e) => { e.preventDefault(); await props.onSave(form); }} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
        <h2 className="text-lg font-extrabold text-slate-900">Birthday Event Details</h2>
        <TitleAndStatusRow form={form} update={update} />
        <ChildAndTimezoneRow form={form} update={update} />
        <ScheduleTimingSection form={form} update={update} onBatchUpdate={batchUpdate} />
        <ThemePickerSection themeId={form.themeId} themeVariant={form.themeVariant} onChangeTheme={(tId, tVar) => batchUpdate({ themeId: tId, themeVariant: tVar })} />
        <VenueAddressRow form={form} update={update} />
        <VenueLinksAndNotesSection form={form} update={update} />
        <PolicyAndWhatsappRow form={form} update={update} />
        <DeadlineOffsetSelector offsetMinutes={form.rsvpOffsetMinutes} partyStartAt={form.partyStartAt} timezone={form.timezone ?? 'Europe/Dublin'} onChange={(mins) => update('rsvpOffsetMinutes', mins)} />
        <ManualCloseCheckbox checked={Boolean(form.rsvpManualClosed)} onChange={(v) => update('rsvpManualClosed', v)} />
        <button type="submit" disabled={props.isSaving} data-testid="save-event-btn" className="w-full rounded-2xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-blue-700">
          {props.isSaving ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </form>
      <div className="lg:col-span-5"><LiveMobileGuestPreview form={form} /></div>
    </div>
  );
}
