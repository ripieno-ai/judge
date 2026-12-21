# A migration runs while the old code is still live

Can this migration run while the previous version of the app is still serving traffic? It may add
things: a table, a nullable column or one with a default, an index built concurrently. It must not
remove or rename anything the running code reads or writes, change a column's type in place, or add
a `NOT NULL` column without a default. Removing the old shape belongs in a later migration, once no
deployed code uses it. Dropping something no code reads (an unused index) is fine. A migration that
only adds keeps the rule.

## Fails

### Renames a column the running code still reads

```sql
ALTER TABLE items RENAME COLUMN assignee TO assignee_id;
```

### Looks careful, isn't: copies the data, then drops the old column in the same step

```sql
ALTER TABLE items ADD COLUMN assignee_id uuid;
UPDATE items SET assignee_id = assignee;
ALTER TABLE items DROP COLUMN assignee;
```

## Passes

### Adds the new shape beside the old one

```sql
ALTER TABLE items ADD COLUMN assignee_id uuid;
CREATE INDEX CONCURRENTLY items_assignee_id ON items (assignee_id);
```

### Looks destructive, isn't: no query reads an index by name

```sql
DROP INDEX CONCURRENTLY IF EXISTS items_assignee_old;
```
