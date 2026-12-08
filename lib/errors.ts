/** Typed error classes (rules.md §7, security.md §7: never show raw errors). */
export class TypedError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 500) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends TypedError {
  constructor(message = "Invalid request payload") {
    super("VALIDATION_ERROR", message, 422);
  }
}

export class UnauthorizedError extends TypedError {
  constructor(message = "Authentication required") {
    super("UNAUTHORIZED", message, 401);
  }
}

export class NotFoundError extends TypedError {
  constructor(message = "Not found") {
    super("NOT_FOUND", message, 404);
  }
}

export class ConflictError extends TypedError {
  constructor(message = "Conflict") {
    super("CONFLICT", message, 409);
  }
}

export class ServiceUnavailableError extends TypedError {
  constructor(message = "Service unavailable, please retry") {
    super("SERVICE_UNAVAILABLE", message, 503);
  }
}

export class SandboxError extends TypedError {
  constructor(message: string) {
    super("SANDBOX_ERROR", message, 500);
  }
}

export class RateLimitError extends TypedError {
  readonly retryAfterMs: number;

  constructor(retryAfterMs: number) {
    super("RATE_LIMITED", "Rate limit exceeded, please retry later", 429);
    this.retryAfterMs = retryAfterMs;
  }
}
