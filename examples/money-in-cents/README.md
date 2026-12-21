# Money is counted in whole cents, never in floating point

[`src/__judges__/money-in-cents.md`](src/__judges__/money-in-cents.md) covers every file under
`src/`.

`0.1 + 0.2` is `0.30000000000000004`. Rounding at the end looks like a fix and is not one:

```ts
const total = Math.round(price * quantity * 100) / 100; // fails: still computed in floats
```

[`src/cart.ts`](src/cart.ts) keeps prices in whole cents and only divides by 100 to show a price,
so the agent's judge passes it and the commit message carries:

```
Judge: src/cart.ts money-in-cents pass @8 "total + line.priceInCents * line.quantity"
```
