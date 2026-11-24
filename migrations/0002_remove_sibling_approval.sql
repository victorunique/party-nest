-- Normalize legacy sibling_policy and sibling_status values after removing sibling approval workflow
UPDATE events
SET sibling_policy = 'siblings_welcome'
WHERE sibling_policy = 'siblings_approval';

UPDATE rsvps
SET sibling_status = 'approved'
WHERE status = 'attending' AND sibling_count > 0 AND sibling_status != 'approved';

UPDATE rsvps
SET sibling_status = 'none'
WHERE (status != 'attending' OR sibling_count = 0) AND sibling_status != 'none';
