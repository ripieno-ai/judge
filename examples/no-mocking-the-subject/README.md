# A test never mocks the code it is testing

[`src/__judges__/no-mocking-the-subject.md`](src/__judges__/no-mocking-the-subject.md) covers every
file under `src/`.

Asked to add a test, an agent sometimes mocks the very function the test is about. The test passes
whatever the code does:

```ts
vi.mock("./cart.js", () => ({ cartTotalInCents: () => 3998 }));

it("totals the cart", () => {
  expect(cartTotalInCents(lines)).toBe(3998); // fails: this only tests the mock
});
```

Mocking what sits around the code (the network, the clock, a mail transport) is fine.

[`src/cart.test.ts`](src/cart.test.ts) calls the real `cartTotalInCents` and checks a total it
works out by hand, so the agent's judge passes it and the commit message carries:

```
Judge: src/cart.test.ts no-mocking-the-subject pass @12 "expect(cartTotalInCents(lines)).toBe(4498);"
```
