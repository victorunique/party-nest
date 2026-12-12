CREATE TABLE IF NOT EXISTS roll_call_statuses (
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    rsvp_id TEXT NOT NULL REFERENCES rsvps(id) ON DELETE CASCADE,
    child_kind TEXT NOT NULL CHECK (child_kind IN ('invited', 'sibling')),
    child_index INTEGER NOT NULL CHECK (child_index >= 0),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'checked_in', 'departed')),
    updated_at TEXT NOT NULL,
    PRIMARY KEY (event_id, rsvp_id, child_kind, child_index)
);

CREATE INDEX IF NOT EXISTS idx_roll_call_event ON roll_call_statuses(event_id);
