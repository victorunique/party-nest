import React, { useState } from 'react';
import { ALL_THEME_VARIANTS } from '../../shared/constants/themes.constants';
import type {
  PublicEventView,
  SiblingPolicy,
  ThemeId,
  ThemeVariant
} from '../../shared/types/event.types';
import type { PublicRsvpSubmitDto, RollCallEntry, RsvpRecord } from '../../shared/types/rsvp.types';
import { ConfirmedChildrenRollCall } from '../components/ConfirmedChildrenRollCall';
import { GuestInvitationView } from './GuestInvitePage';

const INITIAL_SANDBOX_ROLL_CALL: readonly RollCallEntry[] = [
  { key: 'sb-1:invited:0', rsvpId: 'sb-1', childKind: 'invited', childIndex: 0, displayName: 'Emma', parentName: 'Sarah', status: 'pending' },
  { key: 'sb-1:sibling:0', rsvpId: 'sb-1', childKind: 'sibling', childIndex: 0, displayName: 'Jack (Sibling)', parentName: 'Sarah', status: 'checked_in' },
  { key: 'sb-2:invited:0', rsvpId: 'sb-2', childKind: 'invited', childIndex: 0, displayName: 'Leo', parentName: 'Claire', status: 'departed' }
];

const SANDBOX_BASE_EVENT: Omit<PublicEventView, 'themeId' | 'themeVariant' | 'siblingPolicy' | 'rsvpState'> = {
  title: "Leo's 6th Birthday Adventure",
  childName: 'Leo',
  turningAge: 6,
  customIllustrationUrl: null,
  timezone: 'Europe/Dublin',
  partyStartAt: '2027-03-14T14:00:00.000Z',
  partyEndAt: '2027-03-14T16:00:00.000Z',
  dropoffAt: '2027-03-14T13:50:00.000Z',
  collectionAt: '2027-03-14T16:00:00.000Z',
  scheduleNote: 'Please arrive 10 mins early for grip socks.',
  venueName: 'Jump Zone Sandyford',
  venueAddress: '78 Furze Rd, Sandyford Business Park, Dublin 18',
  mapUrl: 'https://maps.google.com',
  waiverUrl: 'https://jumpzone.ie/waiver',
  foodInfo: 'Pizza, fruit platter, and juice boxes.',
  importantInfo: 'Grip socks are mandatory for all jumpers.',
  whatsappNumber: '+353 87 123 4567',
  showWhatsapp: true,
  status: 'published',
  importantUpdateNote: null,
  turnstileSiteKey: null
};

function buildSandboxMockEvent(params: {
  readonly themeId: ThemeId;
  readonly themeVariant: ThemeVariant;
  readonly siblingPolicy: SiblingPolicy;
  readonly isRsvpOpen: boolean;
}): PublicEventView {
  return {
    ...SANDBOX_BASE_EVENT,
    themeId: params.themeId,
    themeVariant: params.themeVariant,
    siblingPolicy: params.siblingPolicy,
    rsvpState: {
      isPubliclyVisible: true,
      isRsvpOpen: params.isRsvpOpen,
      closeReason: params.isRsvpOpen ? 'OPEN' : 'DEADLINE_PASSED',
      effectiveDeadlineUtc: '2027-03-13T14:00:00.000Z',
      remainingCapacity: 10
    }
  };
}

function buildSandboxSubmittedRecord(dto: PublicRsvpSubmitDto): RsvpRecord {
  const invited = dto.invitedChildren.filter((n) => n.trim().length > 0);
  const sibs = (dto.siblings ?? []).filter((n) => n.trim().length > 0);
  return {
    id: 'sandbox-rsvp-1', eventId: 'sandbox-evt',
    invitedChildren: invited, invitedChildCount: invited.length,
    parentName: dto.parentName, status: dto.status,
    siblings: sibs, siblingCount: sibs.length,
    contact: dto.contact ?? null, message: dto.message ?? null,
    source: 'web_public', idempotencyKey: null,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  };
}

function SandboxVariantChips(props: {
  readonly themeVariant: ThemeVariant;
  readonly onSelectTheme: (id: ThemeId, variant: ThemeVariant) => void;
}): React.ReactElement {
  return (
    <>
      {ALL_THEME_VARIANTS.map((v) => (
        <button
          key={v.id} type="button" onClick={() => props.onSelectTheme(v.themeId, v.id)}
          className={`rounded-lg px-2.5 py-1 font-bold ${props.themeVariant === v.id ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-300'}`}
        >
          {v.themeId}: {v.label}
        </button>
      ))}
    </>
  );
}

function SandboxToolbar(props: {
  readonly themeVariant: ThemeVariant;
  readonly siblingPolicy: SiblingPolicy;
  readonly onSelectTheme: (id: ThemeId, variant: ThemeVariant) => void;
  readonly onToggleOpen: () => void;
  readonly onChangePolicy: (p: SiblingPolicy) => void;
}): React.ReactElement {
  return (
    <div className="border-b border-slate-700 bg-slate-900 px-4 py-3 text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-extrabold uppercase tracking-wider text-amber-400">UI Sandbox Mode</span>
        <div className="flex flex-wrap gap-2">
          <SandboxVariantChips themeVariant={props.themeVariant} onSelectTheme={props.onSelectTheme} />
          <button type="button" onClick={props.onToggleOpen} className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-slate-950">Toggle Open / Read-Only</button>
          <select value={props.siblingPolicy} aria-label="Sandbox sibling policy" onChange={(e) => props.onChangePolicy(e.target.value as SiblingPolicy)} className="rounded-lg bg-slate-800 px-2 py-1 font-bold text-white">
            <option value="invited_only">Invited Only</option>
            <option value="siblings_welcome">Siblings Welcome</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function SandboxRollCallPreview(): React.ReactElement {
  const [sandboxRollCall, setSandboxRollCall] = useState<readonly RollCallEntry[]>(INITIAL_SANDBOX_ROLL_CALL);
  return (
    <div className="mx-auto max-w-4xl px-4 pt-4">
      <ConfirmedChildrenRollCall
        entries={sandboxRollCall}
        onToggleStatus={async (entry, nextStatus) => {
          setSandboxRollCall((prev) => prev.map((c) => (c.key === entry.key ? { ...c, status: nextStatus } : c)));
        }}
        onResetAll={async () => {
          setSandboxRollCall((prev) => prev.map((c) => ({ ...c, status: 'pending' })));
        }}
      />
    </div>
  );
}

export function ComponentSandboxPage(): React.ReactElement {
  const [themeId, setThemeId] = useState<ThemeId>('boys');
  const [themeVariant, setThemeVariant] = useState<ThemeVariant>('dino');
  const [siblingPolicy, setSiblingPolicy] = useState<SiblingPolicy>('siblings_welcome');
  const [isRsvpOpen, setIsRsvpOpen] = useState(true);
  const [submittedRecord, setSubmittedRecord] = useState<RsvpRecord | null>(null);
  const mockEvent = buildSandboxMockEvent({ themeId, themeVariant, siblingPolicy, isRsvpOpen });

  return (
    <div>
      <SandboxToolbar
        themeVariant={themeVariant} siblingPolicy={siblingPolicy}
        onSelectTheme={(id, variant) => { setThemeId(id); setThemeVariant(variant); }}
        onToggleOpen={() => { setIsRsvpOpen(!isRsvpOpen); setSubmittedRecord(null); }}
        onChangePolicy={setSiblingPolicy}
      />
      <SandboxRollCallPreview />
      <GuestInvitationView
        event={mockEvent} publicToken="sandbox-demo-token" submittedRecord={submittedRecord}
        onSubmitRsvp={async (dto) => setSubmittedRecord(buildSandboxSubmittedRecord(dto))}
        isSubmitting={false} apiError={null} fieldErrors={{}}
      />
    </div>
  );
}
