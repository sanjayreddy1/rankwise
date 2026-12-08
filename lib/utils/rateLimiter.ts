/** Simple in-memory sliding-window rate limiter (rules.md §3). */
export interface RateLimitCheck {
  ok: boolean;
  retryAfterMs?: number;
  resetMs?: number;
}

interface Bucket {
  windowStart: number;
  count: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export function checkRateLimit(
  key: string,
  max: number,
  windowMs: number,
): RateLimitCheck {
  const now = Date.now();

  if (buckets.size >= MAX_BUCKETS) {
    for (const [k, b] of buckets) {
      if (now - b.windowStart >= windowMs) buckets.delete(k);
    }
  }

  const bucket = buckets.get(key) ?? { windowStart: now, count: 0 };
  if (now - bucket.windowStart >= windowMs) {
    bucket.windowStart = now;
    bucket.count = 0;
  }

  if (bucket.count >= max) {
    buckets.set(key, bucket);
    return {
      ok: false,
      retryAfterMs: Math.max(0, windowMs - (now - bucket.windowStart)),
    };
  }

  bucket.count += 1;
  buckets.set(key, bucket);
  return {
    ok: true,
    resetMs: Math.max(0, windowMs - (now - bucket.windowStart)),
  };
}
