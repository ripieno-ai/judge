# A test never mocks the code it is testing

Does every test in this file run the real code it is named for, mocking only what sits around it
(the network, the clock, another service)? A test that replaces the code under test with a mock, or
only checks what its own mock returns, passes whatever the code does. A file with no tests keeps
the rule.

## Fails

### Mocks the function it tests

```ts
vi.mock("./cart.js", () => ({ cartTotalInCents: () => 3998 }));

it("totals the cart", () => {
  expect(cartTotalInCents(lines)).toBe(3998);
});
```

### Looks real, isn't: spies on the code under test and checks the spy

```ts
it("sends the welcome email", async () => {
  const send = vi.spyOn(mailer, "sendWelcome").mockResolvedValue(undefined);
  await mailer.sendWelcome(user);
  expect(send).toHaveBeenCalledWith(user);
});
```

## Passes

### Real code, real answer

```ts
it("totals the cart", () => {
  expect(cartTotalInCents([{ priceInCents: 1999, quantity: 2 }])).toBe(3998);
});
```

### Looks mocked, isn't: only the mail transport around it is a fake

```ts
it("sends the welcome email", async () => {
  const transport = { send: vi.fn().mockResolvedValue(undefined) };
  await sendWelcome(transport, user);
  expect(transport.send).toHaveBeenCalledWith(expect.objectContaining({ to: user.email }));
});
```
