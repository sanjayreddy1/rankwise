import { describe, expect, it } from "vitest";

import { checkRateLimit } from "@/lib/utils/rateLimiter";

describe("checkRateLimit (rules.md §3)", () => {
  it("allows up to max calls per window, then rejects", () => {
    const a = checkRateLimit("key-a", 2, 60_000);
    const b = checkRateLimit("key-a", 2, 60_000);
    const c = checkRateLimit("key-a", 2, 60_000);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(c.ok).toBe(false);
    expect(c.retryAfterMs).toBeGreaterThan(0);
  });

  it("separates keys", () => {
    const one = checkRateLimit("key-b", 1, 60_000);
    const two = checkRateLimit("key-c", 1, 60_000);
    expect(one.ok).toBe(true);
    expect(two.ok).toBe(true);
  });
});
