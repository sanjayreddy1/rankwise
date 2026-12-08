export interface ApiErrorPayload {
  error?: { code?: string; message?: string };
}

/** Client-side fetch helper: throws typed Error with the server message. */
export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ApiErrorPayload | null;
    throw new Error(data?.error?.message ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}
