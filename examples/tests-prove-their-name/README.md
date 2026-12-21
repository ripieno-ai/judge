# A test proves what its name says

[`src/__judges__/tests-prove-their-name.md`](src/__judges__/tests-prove-their-name.md) covers every file under `src/`.

Asked to add a test, an agent sometimes writes one whose name promises more than its assertion checks:

```ts
it("rejects an expired token", async () => {
  const result = await verify(expiredToken);
  expect(result).toBeDefined(); // fails: passes whether the token is rejected or not
});
```

The test is green and counts towards coverage, and it proves nothing. An assertion that is never awaited is the quieter version of the same thing.

[`src/token.test.ts`](src/token.test.ts) asserts the rejection its name describes, so the agent's judge passes it and the commit message carries:

```
Judge: src/token.test.ts tests-prove-their-name pass @15 "await expect(verify(token)).rejects.toThrow(TokenExpired);"
```
