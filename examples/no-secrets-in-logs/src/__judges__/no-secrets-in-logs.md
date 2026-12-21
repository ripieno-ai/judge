# Logs never contain a password, token or card number

Could anything this file writes to a log, the console or an error report carry a secret: a
password, an API key or token, a session cookie, a card number? Logging a whole request body or a
whole user object counts as logging a secret, because those carry them. A file that logs nothing
keeps the rule.

## Fails

### Logs the password

```ts
logger.info("login attempt", { email, password });
```

### Looks harmless, isn't: the whole request body goes to the log

```ts
logger.debug("signup request", req.body);
```

## Passes

### Logs who, not what

```ts
logger.info("login attempt", { userId: user.id });
```

### Says "password", carries none

```ts
logger.info("password reset requested", { userId: user.id });
```
