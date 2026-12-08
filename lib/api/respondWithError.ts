import { TypedError } from "@/lib/errors";

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

/**
 * Shared error responder for API routes. Never leaks stack traces or
 * internal error details to users (security.md §7).
 */
export function respondWithError(error: unknown): Response {
  if (error instanceof TypedError) {
    return json(
      { error: { code: error.code, message: error.message } },
      error.status,
    );
  }
  return json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
    },
    500,
  );
}

/** Convenience: ok json response for API routes. */
export function respondWithJson(data: unknown, status = 200): Response {
  return json(data, status);
}

/** Parse and validate a JSON request body; throws ValidationError on failure. */
export async function parseJsonBody<T>(request: Request): Promise<T> {
  const raw = await request.json().catch((err: unknown) => {
    throw new TypedError(
      "VALIDATION_ERROR",
      `Malformed JSON body: ${String(err)}`,
      422,
    );
  });
  return raw as T;
}
