import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "@/lib/utils/passwords";

describe("passwords (security.md §1: bcrypt)", () => {
  it("hash + verify roundtrip", () => {
    const hash = hashPassword("s3cret-password");
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(verifyPassword("s3cret-password", hash)).toBe(true);
    expect(verifyPassword("wrong-password", hash)).toBe(false);
  }, 15000);
});
