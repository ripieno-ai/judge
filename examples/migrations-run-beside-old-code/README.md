# A migration runs while the old code is still live

[`migrations/__judges__/migrations-run-beside-old-code.md`](migrations/__judges__/migrations-run-beside-old-code.md) covers every file under `migrations/`.

Asked to rename a column, an agent renames it, updates the code, and the tests pass against the new schema:

```sql
ALTER TABLE items RENAME COLUMN assignee TO assignee_id; -- fails
```

During the deploy the previous version of the app is still serving traffic, and it still reads `assignee`. The safe way adds the new shape first and removes the old one in a later migration.

[`migrations/0042_add_assignee_id.sql`](migrations/0042_add_assignee_id.sql) only adds, so the agent's judge passes it and the commit message carries:

```
Judge: migrations/0042_add_assignee_id.sql migrations-run-beside-old-code pass @2 "ALTER TABLE items ADD COLUMN assignee_id uuid;"
```
