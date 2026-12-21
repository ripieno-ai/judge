# Every outside call has a time limit, every loop of them an end

Does every call this file makes to something outside the process (an HTTP API, a model, a child
process) have a time limit, and does every loop or retry around such calls have an upper bound of
its own (attempts, turns, tokens or cost)? A `fetch` without a signal, or a loop that ends only
when the other side says it is done, fails. A file that makes no outside call keeps the rule.

## Fails

### Waits for as long as the other side takes

```ts
const response = await fetch(`${baseUrl}/v1/status`);
```

### Looks bounded, isn't: each call times out, the loop around them never does

```ts
let reply = await model.complete(messages, { signal: AbortSignal.timeout(30_000) });
while (reply.wantsTool) {
  messages.push(await runTool(reply.toolCall));
  reply = await model.complete(messages, { signal: AbortSignal.timeout(30_000) });
}
```

## Passes

### A timeout on the request

```ts
const response = await fetch(`${baseUrl}/v1/status`, { signal: AbortSignal.timeout(10_000) });
```

### Looks open-ended, isn't: the loop stops after a fixed number of turns

```ts
let reply = await model.complete(messages, { signal: AbortSignal.timeout(30_000) });
for (let turn = 0; turn < MAX_TOOL_TURNS && reply.wantsTool; turn++) {
  messages.push(await runTool(reply.toolCall));
  reply = await model.complete(messages, { signal: AbortSignal.timeout(30_000) });
}
if (reply.wantsTool) throw new ToolTurnLimit(MAX_TOOL_TURNS);
```
