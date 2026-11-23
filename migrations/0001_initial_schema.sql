PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    public_token TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    child_name TEXT NOT NULL,
    turning_age INTEGER NOT NULL CHECK (turning_age BETWEEN 1 AND 18),
    theme_id TEXT NOT NULL CHECK (theme_id IN ('boys', 'girls')),
    theme_variant TEXT NOT NULL,
    theme_config_json TEXT NOT NULL DEFAULT '{}',
    timezone TEXT NOT NULL DEFAULT 'Europe/Dublin'
        CHECK (timezone IN ('Europe/Dublin', 'Europe/London')),
    party_start_at TEXT NOT NULL,
    party_end_at TEXT NOT NULL,
    dropoff_at TEXT NOT NULL,
    collection_at TEXT NOT NULL,
    schedule_note TEXT,
    venue_name TEXT NOT NULL,
    venue_address TEXT NOT NULL,
    map_url TEXT,
    waiver_url TEXT,
    sibling_policy TEXT NOT NULL DEFAULT 'invited_only'
        CHECK (sibling_policy IN ('invited_only', 'siblings_welcome', 'siblings_approval')),
    max_siblings_per_rsvp INTEGER NOT NULL DEFAULT 3 CHECK (max_siblings_per_rsvp BETWEEN 0 AND 10),
    rsvp_offset_minutes INTEGER NOT NULL DEFAULT 0 CHECK (rsvp_offset_minutes >= 0),
    rsvp_manual_closed INTEGER NOT NULL DEFAULT 0 CHECK (rsvp_manual_closed IN (0, 1)),
    max_children INTEGER CHECK (max_children IS NULL OR max_children > 0),
    expected_invites INTEGER CHECK (expected_invites IS NULL OR expected_invites > 0),
    food_info TEXT,
    important_info TEXT,
    whatsapp_number TEXT,
    show_whatsapp INTEGER NOT NULL DEFAULT 1 CHECK (show_whatsapp IN (0, 1)),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'cancelled', 'completed', 'archived')),
    important_update_note TEXT,
    pii_purged_at TEXT,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_public_token ON events(public_token);
CREATE INDEX IF NOT EXISTS idx_events_status_start ON events(status, party_start_at DESC);

CREATE TABLE IF NOT EXISTS rsvps (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    invited_children_json TEXT NOT NULL,
    invited_child_count INTEGER NOT NULL CHECK (invited_child_count >= 1),
    parent_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('attending', 'declined')),
    siblings_json TEXT NOT NULL DEFAULT '[]',
    sibling_count INTEGER NOT NULL DEFAULT 0 CHECK (sibling_count >= 0),
    sibling_status TEXT NOT NULL DEFAULT 'none'
        CHECK (sibling_status IN ('none', 'approved', 'pending', 'declined')),
    contact TEXT,
    message TEXT,
    source TEXT NOT NULL DEFAULT 'web_public'
        CHECK (source IN ('web_public', 'admin_manual')),
    idempotency_key TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(event_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_rsvps_event_created ON rsvps(event_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rsvps_event_status ON rsvps(event_id, status);

CREATE TABLE IF NOT EXISTS admin_sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    ip_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_hash ON admin_sessions(token_hash);

CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key TEXT PRIMARY KEY,
    attempt_count INTEGER NOT NULL DEFAULT 1,
    window_expires_at TEXT NOT NULL
);
