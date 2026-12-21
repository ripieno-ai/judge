import { describe, expect, it } from "vitest";

import { sign, TokenExpired, verify } from "./token.js";

describe("verify", () => {
  it("returns the user of a valid token", async () => {
    const token = sign({ userId: "u1" }, { expiresInSeconds: 60 });

    await expect(verify(token)).resolves.toEqual({ userId: "u1" });
  });

  it("rejects an expired token", async () => {
    const token = sign({ userId: "u1" }, { expiresInSeconds: -1 });

    await expect(verify(token)).rejects.toThrow(TokenExpired);
  });
});
