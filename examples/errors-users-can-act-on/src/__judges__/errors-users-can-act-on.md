# An error message tells the user what happened and what to do

Does every message in this file that a user will read when something fails tell them, in the
product's words, what happened and what they can do next? A message that shows the system's inside
(a status code, an exception message, a service or table name) or only says that something went
wrong fails, however polite it is. A reference id given for support, next to a real explanation,
is fine. A file with no messages for users keeps the rule.

## Fails

### Shows the user the system's inside

```ts
toast.error(`Failed to fetch run state (${response.status})`);
```

### Looks friendly, isn't: says nothing about what happened or what to try

```ts
toast.error("Oops! Something went wrong. Please try again later.");
```

## Passes

### What happened, and what to do

```ts
toast.error("Couldn't load this run. Check your connection, then reload the page.");
```

### Looks technical, isn't: the code is a reference for support, after a real explanation

```ts
toast.error(
  `Your card was declined. Try another card, or ask your bank why. (Reference: ${paymentId})`,
);
```
