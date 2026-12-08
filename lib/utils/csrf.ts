import { TypedError } from "@/lib/errors";

/**
 * CSRF protection for state-changing routes (security.md §8). Browsers
 * always send `Origin` on cross-site POSTs, so comparing the Origin host to
 * the Host header blocks cross-site writes. Server-to-server calls without
 * an Origin header are allowed (nothing to compare).
 */
export function assertSameOrigin(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const origin = request.headers.get("origin");
  if (origin === null) return;

  const hostHeader = request.headers.get("host");
  try {
    const originHost = new URL(origin).host;
    if (hostHeader !== null && originHost !== hostHeader) {
      throw new TypedError("CSRF_ERROR", "Cross-site request blocked", 403);
    }
  } catch (err) {
    if (err instanceof TypedError) throw err;
    throw new TypedError("CSRF_ERROR", "Cross-site request blocked", 403);
  }
}
