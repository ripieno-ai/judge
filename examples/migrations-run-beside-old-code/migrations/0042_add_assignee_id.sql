-- assignee stays until no deployed code reads it; 0043 drops it.
ALTER TABLE items ADD COLUMN assignee_id uuid;
CREATE INDEX CONCURRENTLY items_assignee_id ON items (assignee_id);
