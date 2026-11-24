import { generatePublicToken } from '../../core/crypto/crypto.engine';
import type {
  CreateEventDto,
  EventStatus,
  EventTimezone,
  PartyEvent,
  ThemeId,
  ThemeVariant,
  UpdateEventDto
} from '../../shared/types/event.types';

interface EventRow {
  readonly id: string;
  readonly public_token: string;
  readonly title: string;
  readonly child_name: string;
  readonly turning_age: number;
  readonly theme_id: ThemeId;
  readonly theme_variant: ThemeVariant;
  readonly theme_config_json: string;
  readonly timezone: EventTimezone;
  readonly party_start_at: string;
  readonly party_end_at: string;
  readonly dropoff_at: string;
  readonly collection_at: string;
  readonly schedule_note: string | null;
  readonly venue_name: string;
  readonly venue_address: string;
  readonly map_url: string | null;
  readonly waiver_url: string | null;
  readonly sibling_policy: string;
  readonly max_siblings_per_rsvp: number;
  readonly rsvp_offset_minutes: number;
  readonly rsvp_manual_closed: number;
  readonly max_children: number | null;
  readonly expected_invites: number | null;
  readonly food_info: string | null;
  readonly important_info: string | null;
  readonly whatsapp_number: string | null;
  readonly show_whatsapp: number;
  readonly status: EventStatus;
  readonly important_update_note: string | null;
  readonly pii_purged_at: string | null;
  readonly version: number;
  readonly created_at: string;
  readonly updated_at: string;
}

const CREATE_EVENT_DEFAULTS: Required<
  Pick<
    CreateEventDto,
    | 'themeConfigJson'
    | 'timezone'
    | 'scheduleNote'
    | 'mapUrl'
    | 'waiverUrl'
    | 'maxSiblingsPerRsvp'
    | 'rsvpManualClosed'
    | 'maxChildren'
    | 'expectedInvites'
    | 'foodInfo'
    | 'importantInfo'
    | 'whatsappNumber'
    | 'showWhatsapp'
    | 'status'
    | 'importantUpdateNote'
  >
> = {
  themeConfigJson: '{}',
  timezone: 'Europe/Dublin',
  scheduleNote: null,
  mapUrl: null,
  waiverUrl: null,
  maxSiblingsPerRsvp: 3,
  rsvpManualClosed: false,
  maxChildren: null,
  expectedInvites: null,
  foodInfo: null,
  importantInfo: null,
  whatsappNumber: null,
  showWhatsapp: true,
  status: 'draft',
  importantUpdateNote: null
};

function mapRowIdentity(row: EventRow): Pick<
  PartyEvent,
  | 'id'
  | 'publicToken'
  | 'title'
  | 'childName'
  | 'turningAge'
  | 'themeId'
  | 'themeVariant'
  | 'themeConfigJson'
  | 'timezone'
  | 'partyStartAt'
  | 'partyEndAt'
  | 'dropoffAt'
  | 'collectionAt'
  | 'scheduleNote'
> {
  return {
    id: row.id, publicToken: row.public_token, title: row.title,
    childName: row.child_name, turningAge: Number(row.turning_age),
    themeId: row.theme_id, themeVariant: row.theme_variant,
    themeConfigJson: row.theme_config_json, timezone: row.timezone,
    partyStartAt: row.party_start_at, partyEndAt: row.party_end_at,
    dropoffAt: row.dropoff_at, collectionAt: row.collection_at,
    scheduleNote: row.schedule_note
  };
}

function mapRowToEvent(row: EventRow): PartyEvent {
  return {
    ...mapRowIdentity(row),
    venueName: row.venue_name, venueAddress: row.venue_address,
    mapUrl: row.map_url, waiverUrl: row.waiver_url,
    siblingPolicy: row.sibling_policy === 'invited_only' ? 'invited_only' : 'siblings_welcome',
    maxSiblingsPerRsvp: Number(row.max_siblings_per_rsvp),
    rsvpOffsetMinutes: Number(row.rsvp_offset_minutes),
    rsvpManualClosed: row.rsvp_manual_closed === 1,
    maxChildren: row.max_children !== null ? Number(row.max_children) : null,
    expectedInvites: row.expected_invites !== null ? Number(row.expected_invites) : null,
    foodInfo: row.food_info, importantInfo: row.important_info,
    whatsappNumber: row.whatsapp_number, showWhatsapp: row.show_whatsapp === 1,
    status: row.status, importantUpdateNote: row.important_update_note,
    piiPurgedAt: row.pii_purged_at, version: Number(row.version),
    createdAt: row.created_at, updatedAt: row.updated_at
  };
}

export async function listAllEvents(db: D1Database): Promise<readonly PartyEvent[]> {
  const res = await db
    .prepare('SELECT * FROM events ORDER BY party_start_at DESC, created_at DESC')
    .all<EventRow>();
  return (res.results ?? []).map(mapRowToEvent);
}

export async function getEventById(db: D1Database, id: string): Promise<PartyEvent | null> {
  const row = await db.prepare('SELECT * FROM events WHERE id = ?1').bind(id).first<EventRow>();
  return row ? mapRowToEvent(row) : null;
}

export async function getEventByPublicToken(
  db: D1Database,
  publicToken: string
): Promise<PartyEvent | null> {
  const row = await db
    .prepare('SELECT * FROM events WHERE public_token = ?1')
    .bind(publicToken)
    .first<EventRow>();
  return row ? mapRowToEvent(row) : null;
}

const INSERT_EVENT_SQL = `
  INSERT INTO events (
    id, public_token, title, child_name, turning_age, theme_id, theme_variant, theme_config_json,
    timezone, party_start_at, party_end_at, dropoff_at, collection_at, schedule_note,
    venue_name, venue_address, map_url, waiver_url, sibling_policy, max_siblings_per_rsvp,
    rsvp_offset_minutes, rsvp_manual_closed, max_children, expected_invites,
    food_info, important_info, whatsapp_number, show_whatsapp, status,
    important_update_note, created_at, updated_at
  ) VALUES (
    ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14,
    ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?25, ?26, ?27, ?28, ?29, ?30, ?31, ?32
  )
`;

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

function normalizeCreateDto(dto: CreateEventDto): Required<CreateEventDto> {
  const merged = {
    ...CREATE_EVENT_DEFAULTS,
    ...stripUndefined(dto as unknown as Record<string, unknown>)
  } as Required<CreateEventDto>;
  return {
    ...merged,
    title: merged.title.trim(),
    childName: merged.childName.trim(),
    venueName: merged.venueName.trim(),
    venueAddress: merged.venueAddress.trim()
  };
}

function toEventColumnParams(n: Required<CreateEventDto>): unknown[] {
  return [
    n.title, n.childName, n.turningAge, n.themeId, n.themeVariant, n.themeConfigJson,
    n.timezone, n.partyStartAt, n.partyEndAt, n.dropoffAt, n.collectionAt, n.scheduleNote,
    n.venueName, n.venueAddress, n.mapUrl, n.waiverUrl, n.siblingPolicy, n.maxSiblingsPerRsvp,
    n.rsvpOffsetMinutes, n.rsvpManualClosed ? 1 : 0, n.maxChildren, n.expectedInvites,
    n.foodInfo, n.importantInfo, n.whatsappNumber, n.showWhatsapp ? 1 : 0, n.status,
    n.importantUpdateNote
  ];
}

export async function createEvent(
  db: D1Database,
  dto: CreateEventDto,
  nowUtc = new Date().toISOString()
): Promise<PartyEvent> {
  const id = crypto.randomUUID();
  const publicToken = generatePublicToken();
  const cols = toEventColumnParams(normalizeCreateDto(dto));
  await db.prepare(INSERT_EVENT_SQL).bind(id, publicToken, ...cols, nowUtc, nowUtc).run();
  return (await getEventById(db, id))!;
}

const UPDATE_EVENT_SQL = `
  UPDATE events SET
    title = ?2, child_name = ?3, turning_age = ?4, theme_id = ?5, theme_variant = ?6, theme_config_json = ?7,
    timezone = ?8, party_start_at = ?9, party_end_at = ?10, dropoff_at = ?11, collection_at = ?12,
    schedule_note = ?13, venue_name = ?14, venue_address = ?15, map_url = ?16, waiver_url = ?17,
    sibling_policy = ?18, max_siblings_per_rsvp = ?19, rsvp_offset_minutes = ?20,
    rsvp_manual_closed = ?21, max_children = ?22, expected_invites = ?23,
    food_info = ?24, important_info = ?25, whatsapp_number = ?26, show_whatsapp = ?27,
    status = ?28, important_update_note = ?29, version = version + 1, updated_at = ?30
  WHERE id = ?1
`;

export async function updateEvent(
  db: D1Database,
  existing: PartyEvent,
  dto: UpdateEventDto,
  nowUtc = new Date().toISOString()
): Promise<PartyEvent> {
  const cols = toEventColumnParams(normalizeCreateDto({ ...existing, ...dto }));
  await db.prepare(UPDATE_EVENT_SQL).bind(existing.id, ...cols, nowUtc).run();
  return (await getEventById(db, existing.id))!;
}

export async function rotateEventPublicToken(
  db: D1Database,
  id: string,
  nowUtc = new Date().toISOString()
): Promise<PartyEvent | null> {
  const newToken = generatePublicToken();
  await db
    .prepare('UPDATE events SET public_token = ?2, version = version + 1, updated_at = ?3 WHERE id = ?1')
    .bind(id, newToken, nowUtc)
    .run();
  return getEventById(db, id);
}
