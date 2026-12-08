import { describe, expect, it } from "vitest";

import { assertSameOrigin } from "@/lib/utils/csrf";

function req(method: string, origin: string | null, host: string | null): Request {
  const headers = new Headers();
  if (origin !== null) headers.set("origin", origin);
  if (host !== null) headers.set("host", host);
  return new Request("http://localhost:3000/api/interview/x", { method, headers });
}

describe("assertSameOrigin (CSRF protection, security.md §8)", () => {
  it("allows safe methods and requests without Origin", () => {
    expect(() => assertSameOrigin(req("GET", null, null))).not.toThrow();
    expect(() => assertSameOrigin(req("HEAD", null, null))).not.toThrow();
    expect(() => assertSameOrigin(req("OPTIONS", null, null))).not.toThrow();
  });

  it("allows same-origin state-changing requests", () => {
    expect(() =>
      assertSameOrigin(req("POST", "http://localhost:3000", "localhost:3000")),
    ).not.toThrow();
  });

  it("blocks cross-site requests", () => {
    expect(() =>
      assertSameOrigin(req("POST", "https://evil.example.com", "localhost:3000")),
    ).toThrow(/Cross-site/);
  });

  it("blocks malformed origin headers", () => {
    expect(() =>
      assertSameOrigin(req("POST", "not a url", "localhost:3000")),
    ).toThrow(/Cross-site/);
  });
});
