/**
 * Signed webhook verification, in the shape providers actually send:
 *
 *   X-Signature: t=<unix-seconds>,v1=<hex hmac-sha256(secret, `${t}.${rawBody}`)>
 *
 * Rules enforced here:
 * - the raw body is what gets signed, so the route reads `request.text()` first
 *   and parses JSON afterwards; a re-serialised body would not match.
 * - the timestamp must be within the tolerance (5 minutes by default), which is
 *   what stops a captured request being replayed later.
 * - comparisons are timing-safe and every advertised v1 signature is tried, so a
 *   secret can be rotated while both values are valid.
 * - a missing secret is a server misconfiguration: the webhook is refused, never
 *   accepted unverified.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { IntegrationError } from "@/lib/integrations/errors";

const DEFAULT_TOLERANCE_SECONDS = 300;
const MAX_BODY_BYTES = 256 * 1024;

export type VerifyOptions = {
  rawBody: string;
  signatureHeader: string | null;
  secret: string | undefined;
  toleranceSeconds?: number;
  now?: number;
};

export function signPayload(secret: string, rawBody: string, timestamp: number): string {
  const digest = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function verifySignature(options: VerifyOptions): void {
  const { rawBody, signatureHeader, secret } = options;
  const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
  const now = options.now ?? Date.now();

  if (!secret) throw new IntegrationError("signature_invalid");
  if (!signatureHeader) throw new IntegrationError("signature_invalid");
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    throw new IntegrationError("payload_too_large");
  }

  const parts = signatureHeader.split(",").map((part) => part.trim());
  const timestampPart = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3).toLowerCase())
    .filter(Boolean);

  if (!timestampPart || !/^\d{1,12}$/.test(timestampPart)) {
    throw new IntegrationError("timestamp_invalid");
  }
  const timestamp = Number(timestampPart);
  if (Math.abs(now / 1000 - timestamp) > tolerance) {
    throw new IntegrationError("timestamp_invalid");
  }
  if (signatures.length === 0) throw new IntegrationError("signature_invalid");

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const matches = signatures.some((candidate) => safeEqualHex(candidate, expected));
  if (!matches) throw new IntegrationError("signature_invalid");
}

export type WebhookEvent = {
  id: string;
  type: string;
  data: Record<string, unknown>;
};

/** A webhook without a stable event id cannot be de-duplicated, so it is refused. */
export function parseWebhookEvent(rawBody: string): WebhookEvent {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    throw new IntegrationError("bad_request", undefined, "Webhook bodies must be JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new IntegrationError("bad_request", undefined, "Webhook bodies must be a JSON object.");
  }
  const event = parsed as Record<string, unknown>;
  const id = typeof event.id === "string" ? event.id.trim() : "";
  const type = typeof event.type === "string" ? event.type.trim() : "";
  const data = event.data && typeof event.data === "object" && !Array.isArray(event.data)
    ? (event.data as Record<string, unknown>)
    : {};

  if (!id || id.length > 200) {
    throw new IntegrationError("validation_failed", { id: "Every webhook event needs a stable id." });
  }
  if (!type) {
    throw new IntegrationError("validation_failed", { type: "Every webhook event needs a type." });
  }
  return { id, type, data };
}
