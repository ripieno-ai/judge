# A missing setting stops the app; it is never covered with a default

Does this file read every required setting (an environment variable, a config key) so that a
missing value stops the app with a clear message? A default that only fits one machine fails: a
localhost URL, a test key, an empty string. A default that is right everywhere, such as a page size
or a timeout, is fine. A file that reads no settings keeps the rule.

## Fails

### Falls back to localhost

```ts
const apiUrl = process.env.API_URL ?? "http://localhost:3000";
```

### Looks checked, isn't: warns, then connects to the local database anyway

```ts
if (!process.env.DATABASE_URL) console.warn("DATABASE_URL is not set, using the local database");
export const db = connect(process.env.DATABASE_URL ?? "postgres://localhost/dev");
```

## Passes

### Stops when the setting is missing

```ts
const apiUrl = process.env.API_URL;
if (!apiUrl) throw new Error("API_URL is not set");
```

### Looks like a fallback, is a real default

```ts
const pageSize = Number(process.env.PAGE_SIZE ?? 50);
```
