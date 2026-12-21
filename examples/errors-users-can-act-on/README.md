# An error message tells the user what happened and what to do

[`src/__judges__/errors-users-can-act-on.md`](src/__judges__/errors-users-can-act-on.md) covers every file under `src/`.

When a request fails, an agent shows the user what the code knows:

```ts
toast.error(`Failed to fetch run state (${response.status})`); // fails
```

Or, trying to be friendly, "Oops! Something went wrong." Neither tells the user what happened or what to try next.

[`src/messages.ts`](src/messages.ts) says what happened and what to do, so the agent's judge passes it and the commit message carries:

```
Judge: src/messages.ts errors-users-can-act-on pass @2 "runLoadFailed: "Couldn't load this run. Check your connection, then reload the page.","
```
