/**
 * Error envelope, matching docs/04-technical/api/openapi.yaml
 * `ErrorEnvelope`: { success: false, error: { code, message, details?, timestamp } }.
 *
 * Codes used by this slice:
 * - ERR_VALIDATION (400)            bad request body / query
 * - ERR_MAILBOX_TOKEN_INVALID (401) missing or wrong X-Mailbox-Token
 * - ERR_MAILBOX_NOT_FOUND (404)     unknown mailbox id
 * - ERR_MAILBOX_CONFLICT (409)      address already exists
 * - ERR_MAILBOX_EXPIRED (410)       mailbox past expires_at
 * - ERR_STALWART_COMMUNICATION (502) Stalwart JMAP unreachable / bad response
 * - ERR_DOMAIN_NOT_CONFIGURED (500) pilot domain missing or not ACTIVE in DB
 * - ERR_INTERNAL (500)              anything else
 */

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validationError(message: string, details?: unknown): ApiError {
  return new ApiError(400, "ERR_VALIDATION", message, details);
}

export function notFoundError(message = "Mailbox not found"): ApiError {
  return new ApiError(404, "ERR_MAILBOX_NOT_FOUND", message);
}

export function conflictError(message: string): ApiError {
  return new ApiError(409, "ERR_MAILBOX_CONFLICT", message);
}

export function expiredError(message = "Mailbox has expired"): ApiError {
  return new ApiError(410, "ERR_MAILBOX_EXPIRED", message);
}

export function tokenInvalidError(message = "Invalid or missing mailbox token"): ApiError {
  return new ApiError(401, "ERR_MAILBOX_TOKEN_INVALID", message);
}

export function stalwartError(message: string, details?: unknown): ApiError {
  return new ApiError(502, "ERR_STALWART_COMMUNICATION", message, details);
}

export function errorEnvelope(err: ApiError): {
  success: false;
  error: { code: string; message: string; details?: unknown; timestamp: string };
} {
  return {
    success: false,
    error: {
      code: err.code,
      message: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
      timestamp: new Date().toISOString(),
    },
  };
}
