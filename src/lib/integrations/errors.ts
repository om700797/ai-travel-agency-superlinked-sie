/**
 * One error shape for every integration route: `{ error: { code, message, details? } }`.
 *
 * Codes are stable and part of the contract in openapi.yaml. Nothing from an
 * upstream provider, and no stack trace, ever reaches the response: the message
 * here is written for a visitor, the operator detail is logged server-side.
 */

export type IntegrationErrorCode =
  | "bad_request"
  | "validation_failed"
  | "idempotency_key_required"
  | "idempotency_conflict"
  | "idempotency_in_progress"
  | "not_configured"
  | "provider_unavailable"
  | "provider_error"
  | "signature_invalid"
  | "timestamp_invalid"
  | "payload_too_large";

const STATUS: Record<IntegrationErrorCode, number> = {
  bad_request: 400,
  validation_failed: 422,
  idempotency_key_required: 400,
  idempotency_conflict: 409,
  idempotency_in_progress: 409,
  not_configured: 503,
  provider_unavailable: 503,
  provider_error: 502,
  signature_invalid: 401,
  timestamp_invalid: 400,
  payload_too_large: 413,
};

const MESSAGE: Record<IntegrationErrorCode, string> = {
  bad_request: "The request could not be read.",
  validation_failed: "Please check the fields marked in the response.",
  idempotency_key_required: "Send an Idempotency-Key header with this request.",
  idempotency_conflict: "This Idempotency-Key was already used for a different request body.",
  idempotency_in_progress: "A request with this Idempotency-Key is still being processed.",
  not_configured: "This provider is not connected yet. Nothing was charged and nothing was booked.",
  provider_unavailable: "The provider could not be reached. Please try again shortly.",
  provider_error: "The provider rejected the request.",
  signature_invalid: "The webhook signature did not match.",
  timestamp_invalid: "The webhook timestamp is missing or outside the accepted window.",
  payload_too_large: "The request body is larger than this endpoint accepts.",
};

export class IntegrationError extends Error {
  readonly code: IntegrationErrorCode;
  readonly status: number;
  readonly details?: Record<string, string>;

  constructor(code: IntegrationErrorCode, details?: Record<string, string>, message?: string) {
    super(message ?? MESSAGE[code]);
    this.name = "IntegrationError";
    this.code = code;
    this.status = STATUS[code];
    this.details = details;
  }
}

export function errorBody(error: IntegrationError) {
  return {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    },
  };
}
