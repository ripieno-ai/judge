# A test proves what its name says

Does every test in this file assert the behaviour its name claims, so that it would fail if that
behaviour broke? A test with no assertion, one that only checks a value is defined or truthy, or
one whose assertion is never awaited, fails. Checking that a function was called is enough only
when making that call is the behaviour the name claims. A file with no tests keeps the rule.

## Fails

### The name says "rejects", the assertion says "returns something"

```ts
it("rejects an expired token", async () => {
  const result = await verify(expiredToken);
  expect(result).toBeDefined();
});
```

### Looks right, isn't: the assertion is not awaited, so the test ends before it runs

```ts
it("rejects an expired token", () => {
  expect(verify(expiredToken)).rejects.toThrow(TokenExpired);
});
```

## Passes

### Asserts the rejection the name describes

```ts
it("rejects an expired token", async () => {
  await expect(verify(expiredToken)).rejects.toThrow(TokenExpired);
});
```

### Looks like it only checks a call, but the call is the behaviour

```ts
it("records the sign-in in the audit log", async () => {
  const audit = { record: vi.fn() };
  await signIn({ audit }, credentials);
  expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ type: "sign_in" }));
});
```
