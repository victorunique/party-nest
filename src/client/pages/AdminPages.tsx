import React, { useEffect, useState } from 'react';
import { formatEnGbDateTime } from '../../core/deadline/deadline.engine';
import { EN_GB_COPY } from '../../shared/constants/copy.en-gb';
import type { CreateEventDto } from '../../shared/types/event.types';
import type {
  AdminRsvpUpsertDto,
  EventStatsSummary,
  RollCallEntry,
  RollCallStatus,
  RsvpRecord
} from '../../shared/types/rsvp.types';
import { apiClient, type EnrichedAdminEvent } from '../api/client';
import { AdminEventEditorForm, getDefaultCreateEventDto } from '../components/AdminEventEditor';
import { AdminQrCenter } from '../components/AdminQrCenter';
import { AdminRsvpEditModal } from '../components/AdminRsvpEditModal';
import { ConfirmedChildrenRollCall } from '../components/ConfirmedChildrenRollCall';

function AdminLoginForm(props: {
  readonly passcode: string;
  readonly setPasscode: (v: string) => void;
  readonly error: string | null;
  readonly loading: boolean;
  readonly onSubmit: (e: React.FormEvent) => Promise<void>;
}): React.ReactElement {
  return (
    <form onSubmit={props.onSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="admin-passcode" className="block text-sm font-semibold text-slate-800">{EN_GB_COPY.loginPrompt}</label>
        <input id="admin-passcode" type="password" value={props.passcode} onChange={(e) => props.setPasscode(e.target.value)} placeholder="Enter passcode..." className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base" />
      </div>
      {props.error && <p role="alert" className="text-sm font-semibold text-rose-600">{props.error}</p>}
      <button type="submit" disabled={props.loading} data-testid="admin-login-btn" className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-blue-700">
        {props.loading ? 'Signing in...' : EN_GB_COPY.unlockButton}
      </button>
    </form>
  );
}

export function AdminLoginPage(props: { readonly onAuthenticated: () => void }): React.ReactElement {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiClient.loginAdmin(passcode);
      props.onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid passcode');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">Host Access</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">{EN_GB_COPY.adminTitle}</h1>
        <AdminLoginForm passcode={passcode} setPasscode={setPasscode} error={error} loading={loading} onSubmit={handleSubmit} />
      </div>
    </div>
  );
}

function DashboardHeader(props: { readonly onNewParty: () => void; readonly onLogout: () => Promise<void> }): React.ReactElement {
  return (
    <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold text-slate-900">{EN_GB_COPY.adminTitle}</h1>
        <div className="flex items-center gap-2">
          <button type="button" data-testid="new-party-btn" onClick={props.onNewParty} className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-700">{EN_GB_COPY.createPartyButton}</button>
          <button type="button" onClick={props.onLogout} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700">Sign Out</button>
        </div>
      </div>
    </header>
  );
}

function EventMiniStatsBar({ stats }: { readonly stats: EventStatsSummary }): React.ReactElement {
  return (
    <div className="grid grid-cols-4 gap-2 rounded-2xl bg-slate-50 p-3 text-center">
      <div><p className="text-[11px] font-bold text-slate-500">Attending</p><p className="text-base font-extrabold text-emerald-700">{stats.attendingFamilies}</p></div>
      <div><p className="text-[11px] font-bold text-slate-500">Declined</p><p className="text-base font-extrabold text-slate-700">{stats.declinedFamilies}</p></div>
      <div><p className="text-[11px] font-bold text-slate-500">Children</p><p className="text-base font-extrabold text-blue-700">{stats.totalConfirmedChildren}</p></div>
      <div><p className="text-[11px] font-bold text-slate-500">Siblings</p><p className="text-base font-extrabold text-purple-700">{stats.siblingsCount}</p></div>
    </div>
  );
}

function EventSummaryActions(props: { readonly evt: EnrichedAdminEvent; readonly onNavigate: (p: string) => void }): React.ReactElement {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => props.onNavigate(`/admin/events/${props.evt.id}`)} className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white">Manage & View RSVPs</button>
      <button type="button" onClick={() => props.onNavigate(`/admin/events/${props.evt.id}/qr`)} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800">QR Code & Link</button>
      <a href={`/invite/${props.evt.publicToken}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-blue-700">Preview Guest Page</a>
    </div>
  );
}

function AdminEventSummaryCard(props: { readonly evt: EnrichedAdminEvent; readonly onNavigate: (path: string) => void }): React.ReactElement {
  const { evt } = props;
  const openBadge = evt.rsvpState.isRsvpOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800';

  return (
    <div data-testid={`event-card-${evt.id}`} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold uppercase text-slate-700">{evt.status} · {evt.themeId} ({evt.themeVariant})</span>
          <h3 className="mt-1 text-lg font-extrabold text-slate-900">{evt.title}</h3>
          <p className="text-xs text-slate-600">{formatEnGbDateTime(evt.partyStartAt, evt.timezone).fullLabel} · {evt.venueName}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${openBadge}`}>{evt.rsvpState.isRsvpOpen ? 'RSVPs Open' : 'RSVPs Closed'}</span>
      </div>
      <EventMiniStatsBar stats={evt.stats} />
      <EventSummaryActions evt={evt} onNavigate={props.onNavigate} />
    </div>
  );
}

export function AdminEventListPage(props: { readonly onNavigate: (path: string) => void; readonly onLogout: () => Promise<void> }): React.ReactElement {
  const [events, setEvents] = useState<readonly EnrichedAdminEvent[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => { apiClient.listAdminEvents().then(setEvents).catch(() => {}); }, []);

  const q = search.toLowerCase();
  const filtered = events.filter((e) => e.title.toLowerCase().includes(q) || e.childName.toLowerCase().includes(q));

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader onNewParty={() => props.onNavigate('/admin/events/new')} onLogout={props.onLogout} />
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900">Birthday Parties ({filtered.length})</h2>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by child or party title..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm sm:w-72" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((evt) => <AdminEventSummaryCard key={evt.id} evt={evt} onNavigate={props.onNavigate} />)}
        </div>
      </main>
    </div>
  );
}

export function AdminNewEventPage(props: { readonly onNavigate: (path: string) => void }): React.ReactElement {
  const [saving, setSaving] = useState(false);

  const handleCreate = async (dto: CreateEventDto): Promise<void> => {
    setSaving(true);
    try {
      const created = await apiClient.createAdminEvent(dto);
      props.onNavigate(`/admin/events/${created.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-4">
        <button type="button" onClick={() => props.onNavigate('/admin')} className="text-xs font-bold text-blue-600 hover:underline">← Back to All Parties</button>
        <h1 className="text-2xl font-extrabold text-slate-900">Create a Birthday Party</h1>
        <AdminEventEditorForm initialDto={getDefaultCreateEventDto()} isSaving={saving} onSave={handleCreate} />
      </div>
    </div>
  );
}

function EventStatsKpiGrid({ stats }: { readonly stats: EventStatsSummary }): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-bold uppercase text-slate-500">Total Responses</p>
        <p data-testid="stat-total-responses" className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalResponses}</p>
        <p className="text-xs text-slate-600">{stats.attendingFamilies} Attending · {stats.declinedFamilies} Declined</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-bold uppercase text-slate-500">Confirmed Children</p>
        <p data-testid="stat-confirmed-children" className="mt-1 text-2xl font-extrabold text-blue-700">{stats.totalConfirmedChildren}</p>
        <p className="text-xs text-slate-600">{stats.invitedChildrenCount} Invited + {stats.siblingsCount} Siblings</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-bold uppercase text-slate-500">Awaiting Replies</p>
        <p className="mt-1 text-2xl font-extrabold text-slate-700">{stats.awaitingReplies ?? 'Unknown'}</p>
        <p className="text-xs text-slate-600">Estimated gap</p>
      </div>
    </div>
  );
}

function RsvpSiblingsRow({ rsvp }: { readonly rsvp: RsvpRecord }): React.ReactElement | null {
  if (rsvp.siblingCount === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <span className="font-bold text-slate-700">Siblings ({rsvp.siblingCount}):</span>
      {rsvp.siblings.map((s, idx) => <span key={`${s}-${idx}`} className="rounded-md bg-purple-50 px-2 py-0.5 font-bold text-purple-900">{s}</span>)}
    </div>
  );
}

function RsvpCardHeader(props: {
  readonly rsvp: RsvpRecord;
  readonly onEdit: (r: RsvpRecord) => void;
  readonly onDelete: (id: string) => Promise<void>;
}): React.ReactElement {
  const { rsvp } = props;
  const badgeCls = rsvp.status === 'attending' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800';
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${badgeCls}`}>{rsvp.status}</span>
        <span className="ml-2 text-sm font-extrabold text-slate-900">Parent: {rsvp.parentName}</span>
        {rsvp.contact && <span className="ml-2 text-xs font-semibold text-slate-600">({rsvp.contact})</span>}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" data-testid={`edit-rsvp-btn-${rsvp.id}`} onClick={() => props.onEdit(rsvp)} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-slate-800 hover:bg-slate-100">Edit RSVP</button>
        <button type="button" onClick={() => props.onDelete(rsvp.id)} className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-700">Delete</button>
      </div>
    </div>
  );
}

function AdminRsvpCardItem(props: {
  readonly rsvp: RsvpRecord;
  readonly onEdit: (r: RsvpRecord) => void;
  readonly onDelete: (id: string) => Promise<void>;
}): React.ReactElement {
  const { rsvp } = props;
  return (
    <div data-testid={`rsvp-row-${rsvp.id}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
      <RsvpCardHeader rsvp={rsvp} onEdit={props.onEdit} onDelete={props.onDelete} />
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <span className="font-bold text-slate-700">Invited Children ({rsvp.invitedChildCount}):</span>
        {rsvp.invitedChildren.map((c, idx) => <span key={`${c}-${idx}`} className="rounded-md bg-blue-50 px-2 py-0.5 font-bold text-blue-900">{c}</span>)}
      </div>
      <RsvpSiblingsRow rsvp={rsvp} />
      {rsvp.message && <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">“{rsvp.message}”</p>}
    </div>
  );
}

function matchesRsvpQuery(r: RsvpRecord, q: string): boolean {
  return (
    r.parentName.toLowerCase().includes(q) ||
    r.invitedChildren.some((c) => c.toLowerCase().includes(q)) ||
    r.siblings.some((s) => s.toLowerCase().includes(q))
  );
}

function RsvpSearchAndActionsBar(props: {
  readonly eventId: string;
  readonly search: string;
  readonly setSearch: (v: string) => void;
  readonly onOpenNewModal: () => void;
}): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <input type="search" value={props.search} onChange={(e) => props.setSearch(e.target.value)} placeholder="Search child, sibling, or parent name..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm sm:w-80" />
      <div className="flex flex-wrap gap-2">
        <button type="button" data-testid="add-manual-rsvp-btn" onClick={props.onOpenNewModal} className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white">+ Add Manual RSVP</button>
        <a href={`/api/admin/events/${props.eventId}/rsvps.csv`} download className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700">Export CSV</a>
      </div>
    </div>
  );
}

interface RollCallHandlers {
  readonly onToggleRollCall: (entry: RollCallEntry, nextStatus: RollCallStatus) => Promise<void>;
  readonly onResetRollCall: () => Promise<void>;
}

function AdminRsvpsTabView(props: RollCallHandlers & {
  readonly event: EnrichedAdminEvent;
  readonly rsvps: readonly RsvpRecord[];
  readonly rollCall: readonly RollCallEntry[];
  readonly onOpenNewModal: () => void;
  readonly onEditRsvp: (r: RsvpRecord) => void;
  readonly onRefresh: () => Promise<void>;
}): React.ReactElement {
  const [search, setSearch] = useState('');
  const filtered = props.rsvps.filter((r) => matchesRsvpQuery(r, search.toLowerCase()));

  return (
    <div className="space-y-6">
      <EventStatsKpiGrid stats={props.event.stats} />
      <ConfirmedChildrenRollCall entries={props.rollCall} onToggleStatus={props.onToggleRollCall} onResetAll={props.onResetRollCall} />
      <RsvpSearchAndActionsBar eventId={props.event.id} search={search} setSearch={setSearch} onOpenNewModal={props.onOpenNewModal} />
      <div className="space-y-3">
        {filtered.map((r) => (
          <AdminRsvpCardItem
            key={r.id} rsvp={r} onEdit={props.onEditRsvp}
            onDelete={async (id) => { await apiClient.deleteAdminRsvp(id); await props.onRefresh(); }}
          />
        ))}
      </div>
    </div>
  );
}

const EVENT_STATUS_BADGE_MAP: Record<string, string> = {
  published: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  completed: 'bg-blue-100 text-blue-800 border-blue-200',
  archived: 'bg-slate-200 text-slate-700 border-slate-300'
};

function DetailTopBar(props: { readonly event: EnrichedAdminEvent; readonly onBack: () => void; readonly onPublish: () => Promise<void> }): React.ReactElement {
  const statusCls = EVENT_STATUS_BADGE_MAP[props.event.status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  const rsvpCls = props.event.rsvpState.isRsvpOpen
    ? 'bg-blue-50 text-blue-800 border-blue-200'
    : 'bg-amber-50 text-amber-800 border-amber-200';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <button type="button" onClick={props.onBack} className="text-xs font-bold text-blue-600 hover:underline">← Back to All Parties</button>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-extrabold text-slate-900">{props.event.title}</h1>
          <span data-testid="event-status-badge" className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${statusCls}`}>{props.event.status}</span>
          <span data-testid="event-rsvp-state-badge" className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${rsvpCls}`}>{props.event.rsvpState.isRsvpOpen ? 'RSVPs Open' : 'RSVPs Closed'}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {props.event.status === 'draft' && (
          <button type="button" data-testid="publish-party-btn" onClick={props.onPublish} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white">Publish Party</button>
        )}
        <a href={`/invite/${props.event.publicToken}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800">Open Guest Page</a>
      </div>
    </div>
  );
}

function DetailTabHeader(props: { readonly tab: 'rsvps' | 'edit' | 'qr'; readonly setTab: (t: 'rsvps' | 'edit' | 'qr') => void }): React.ReactElement {
  return (
    <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
      {(['rsvps', 'edit', 'qr'] as const).map((t) => (
        <button
          key={t} type="button" data-testid={`tab-${t}`} onClick={() => props.setTab(t)}
          className={`rounded-xl px-4 py-2 text-xs font-extrabold uppercase ${props.tab === t ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700'}`}
        >
          {t === 'rsvps' ? 'Overview & RSVPs' : t === 'edit' ? 'Edit Party & Theme' : 'QR Code & Link'}
        </button>
      ))}
    </div>
  );
}

function DetailTabContent(props: RollCallHandlers & {
  readonly tab: 'rsvps' | 'edit' | 'qr';
  readonly event: EnrichedAdminEvent;
  readonly rsvps: readonly RsvpRecord[];
  readonly rollCall: readonly RollCallEntry[];
  readonly savingEvent: boolean;
  readonly setSavingEvent: (v: boolean) => void;
  readonly setTab: (t: 'rsvps' | 'edit' | 'qr') => void;
  readonly setEditingRsvp: (v: RsvpRecord | null | 'new') => void;
  readonly refreshAll: () => Promise<void>;
}): React.ReactElement {
  if (props.tab === 'edit') {
    const handleSaveEvt = async (dto: CreateEventDto): Promise<void> => {
      props.setSavingEvent(true);
      try { await apiClient.updateAdminEvent(props.event.id, dto); await props.refreshAll(); props.setTab('rsvps'); }
      finally { props.setSavingEvent(false); }
    };
    return <AdminEventEditorForm initialDto={props.event} isSaving={props.savingEvent} onSave={handleSaveEvt} />;
  }
  if (props.tab === 'qr') {
    return <AdminQrCenter event={props.event} onRotateToken={async () => { await apiClient.rotateEventToken(props.event.id); await props.refreshAll(); }} />;
  }
  return <AdminRsvpsTabView event={props.event} rsvps={props.rsvps} rollCall={props.rollCall} onToggleRollCall={props.onToggleRollCall} onResetRollCall={props.onResetRollCall} onOpenNewModal={() => props.setEditingRsvp('new')} onEditRsvp={props.setEditingRsvp} onRefresh={props.refreshAll} />;
}

function useRollCallMutations(
  eventId: string,
  rollCall: readonly RollCallEntry[],
  setRollCall: React.Dispatch<React.SetStateAction<readonly RollCallEntry[]>>
): RollCallHandlers {
  const onToggleRollCall = async (entry: RollCallEntry, nextStatus: RollCallStatus): Promise<void> => {
    const prev = rollCall;
    setRollCall(prev.map((item) => (item.key === entry.key ? { ...item, status: nextStatus } : item)));
    try {
      const updated = await apiClient.updateRollCallStatus(eventId, {
        rsvpId: entry.rsvpId, childKind: entry.childKind, childIndex: entry.childIndex, status: nextStatus
      });
      setRollCall(updated.rollCall);
    } catch (err) {
      setRollCall(prev);
      throw err;
    }
  };
  const onResetRollCall = async (): Promise<void> => {
    const updated = await apiClient.resetRollCall(eventId);
    setRollCall(updated.rollCall);
  };
  return { onToggleRollCall, onResetRollCall };
}

function useEventDetailPoller(eventId: string): RollCallHandlers & {
  readonly event: EnrichedAdminEvent | null;
  readonly rsvps: readonly RsvpRecord[];
  readonly rollCall: readonly RollCallEntry[];
  readonly refreshAll: () => Promise<void>;
} {
  const [event, setEvent] = useState<EnrichedAdminEvent | null>(null);
  const [rsvps, setRsvps] = useState<readonly RsvpRecord[]>([]);
  const [rollCall, setRollCall] = useState<readonly RollCallEntry[]>([]);

  const refreshAll = async (): Promise<void> => {
    const [evtData, rsvpData] = await Promise.all([apiClient.getAdminEvent(eventId), apiClient.listEventRsvps(eventId)]);
    setEvent(evtData);
    setRsvps(rsvpData.rsvps);
    setRollCall(rsvpData.rollCall);
  };

  useEffect(() => {
    refreshAll().catch(() => {});
    const timer = setInterval(() => refreshAll().catch(() => {}), 20000);
    return () => clearInterval(timer);
  }, [eventId]);

  const handlers = useRollCallMutations(eventId, rollCall, setRollCall);
  return { event, rsvps, rollCall, refreshAll, ...handlers };
}

export function AdminEventDetailPage(props: {
  readonly eventId: string;
  readonly initialTab?: 'rsvps' | 'edit' | 'qr';
  readonly onNavigate: (path: string) => void;
}): React.ReactElement {
  const { event, rsvps, rollCall, onToggleRollCall, onResetRollCall, refreshAll } = useEventDetailPoller(props.eventId);
  const [tab, setTab] = useState<'rsvps' | 'edit' | 'qr'>(props.initialTab ?? 'rsvps');
  const [editingRsvp, setEditingRsvp] = useState<RsvpRecord | null | 'new'>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  if (!event) return <div className="p-8 text-sm font-semibold text-slate-600">Loading event dashboard...</div>;

  const handleSaveModal = async (dto: AdminRsvpUpsertDto): Promise<void> => {
    if (editingRsvp === 'new') await apiClient.createManualRsvp(event.id, dto);
    else if (editingRsvp) await apiClient.updateAdminRsvp(editingRsvp.id, dto);
    setEditingRsvp(null);
    await refreshAll();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <DetailTopBar event={event} onBack={() => props.onNavigate('/admin')} onPublish={async () => { await apiClient.updateEventStatus(event.id, 'published'); await refreshAll(); }} />
        <DetailTabHeader tab={tab} setTab={setTab} />
        <DetailTabContent tab={tab} event={event} rsvps={rsvps} rollCall={rollCall} onToggleRollCall={onToggleRollCall} onResetRollCall={onResetRollCall} savingEvent={savingEvent} setSavingEvent={setSavingEvent} setTab={setTab} setEditingRsvp={setEditingRsvp} refreshAll={refreshAll} />
        {editingRsvp && <AdminRsvpEditModal initialRecord={editingRsvp === 'new' ? null : editingRsvp} onClose={() => setEditingRsvp(null)} onSave={handleSaveModal} />}
      </div>
    </div>
  );
}
