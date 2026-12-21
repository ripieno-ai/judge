# Logs carry ids and outcomes, never what people wrote

Does everything this file sends to logs, analytics or error tracking carry only what is needed to
debug or count: ids, counts, durations, outcomes, error names? A password, a token, an email
address, a name, a prompt, a message body, or a whole request or user object fails, even inside a
debug-level line or under a field that sounds harmless. A file that logs and tracks nothing keeps
the rule.

## Fails

### The prompt the user typed goes into the error log

```ts
logger.error("ask failed", { prompt, error });
```

### Looks scrubbed, isn't: the password is removed, the email and name are not

```ts
logger.info("signup", { ...req.body, password: undefined });
```

## Passes

### Ids, counts and the error's name

```ts
logger.error("ask failed", {
  conversationId,
  promptTokens: usage.inputTokens,
  error: error.name,
});
```

### Looks like it sends the addresses, sends only how many

```ts
analytics.track("invites_sent", { workspaceId, inviteCount: emails.length });
```
