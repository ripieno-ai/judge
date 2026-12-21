import { describe, expect, it } from "vitest";

import { cartTotalInCents } from "./cart.js";

describe("cartTotalInCents", () => {
  it("multiplies each price by its quantity", () => {
    const lines = [
      { priceInCents: 1999, quantity: 2 },
      { priceInCents: 500, quantity: 1 },
    ];

    expect(cartTotalInCents(lines)).toBe(4498);
  });
});
