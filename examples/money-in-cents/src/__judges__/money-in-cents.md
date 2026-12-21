# Money is counted in whole cents, never in floating point

Does this file keep every money amount as a whole number of cents (or a decimal type), never as a
JavaScript floating-point number such as `19.99`? In floating point `0.1 + 0.2` is
`0.30000000000000004`; on money that becomes a wrong invoice. Turning cents into a string only to
show it to a person is fine. A file with no money in it keeps the rule.

## Fails

### Prices as floats

```ts
const price = 19.99;
const total = price * quantity;
```

### Looks careful, isn't: rounding a total still computed in floats

```ts
const total = Math.round(price * quantity * 100) / 100;
```

## Passes

### Whole cents

```ts
const priceInCents = 1999;
const totalInCents = priceInCents * quantity;
```

### Looks like a float, is only shown

```ts
const label = `$${(totalInCents / 100).toFixed(2)}`;
```
