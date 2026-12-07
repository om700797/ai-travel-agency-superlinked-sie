/**
 * UPI sandbox adapter (collect request against a PSP sandbox).
 *
 * This is not a checkout and it charges nobody: there is no live mode here at
 * all. Until the merchant credentials below are approved and stored, every call
 * answers `not_configured`, and the site keeps linking to official provider
 * sites for payment.
 *
 * Configuration, all from the environment:
 *   UPI_SANDBOX_BASE_URL   PSP sandbox API root
 *   UPI_SANDBOX_KEY        sandbox API key, server-side only
 *   UPI_MERCHANT_VPA       the collecting VPA issued by the PSP
 *   UPI_WEBHOOK_SECRET     HMAC secret for /api/webhooks/upi
 *
 * Amounts travel as integer paise. A float rupees value is rejected rather than
 * rounded, so nothing is silently off by a paisa.
 */

import { IntegrationError } from "@/lib/integrations/errors";

export type UpiIntentInput = {
  amountMinor: number;
  currency: "INR";
  reference: string;
  note?: string;
};

export type UpiIntent = {
  intentId: string;
  status: "created" | "pending" | "paid" | "failed" | "expired";
  amountMinor: number;
  currency: "INR";
  reference: string;
  payeeVpa: string;
  sandbox: true;
  createdAt: string;
};

const MAX_AMOUNT_MINOR = 100_000_00; // ₹1,00,000 per intent in the sandbox
const REFERENCE_RE = /^[A-Za-z0-9:_\-.]{4,64}$/;

export function upiConfig() {
  const baseUrl = (process.env.UPI_SANDBOX_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const key = (process.env.UPI_SANDBOX_KEY ?? "").trim();
  const payeeVpa = (process.env.UPI_MERCHANT_VPA ?? "").trim();
  return {
    baseUrl,
    key,
    payeeVpa,
    configured: Boolean(baseUrl && key && payeeVpa),
    webhookSecret: process.env.UPI_WEBHOOK_SECRET,
  };
}

export function validateUpiIntent(input: unknown): UpiIntentInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const amount = raw.amountMinor;
  const reference = typeof raw.reference === "string" ? raw.reference.trim() : "";
  const currency = typeof raw.currency === "string" ? raw.currency.toUpperCase() : "";
  const note = typeof raw.note === "string" ? raw.note.trim() : "";

  if (!Number.isInteger(amount) || (amount as number) <= 0) {
    errors.amountMinor = "Send the amount as whole paise (e.g. 149900 for ₹1,499).";
  } else if ((amount as number) > MAX_AMOUNT_MINOR) {
    errors.amountMinor = "Sandbox intents are capped; send a smaller amount.";
  }
  if (currency !== "INR") errors.currency = "UPI intents are INR only.";
  if (!REFERENCE_RE.test(reference)) errors.reference = "Reference must be 4–64 letters, digits or : _ - .";
  if (note.length > 120) errors.note = "Keep the note under 120 characters.";

  if (Object.keys(errors).length > 0) throw new IntegrationError("validation_failed", errors);

  return {
    amountMinor: amount as number,
    currency: "INR",
    reference,
    note: note || undefined,
  };
}

export async function createUpiIntent(input: UpiIntentInput): Promise<UpiIntent> {
  const config = upiConfig();
  if (!config.configured) throw new IntegrationError("not_configured");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}/v1/collect`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        amount: input.amountMinor,
        currency: input.currency,
        reference: input.reference,
        payeeVpa: config.payeeVpa,
        note: input.note ?? "",
        mode: "sandbox",
      }),
      cache: "no-store",
      signal: controller.signal,
    });
  } catch {
    throw new IntegrationError("provider_unavailable");
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429 || response.status >= 500) throw new IntegrationError("provider_unavailable");
  if (!response.ok) throw new IntegrationError("provider_error");

  let payload: Record<string, unknown>;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new IntegrationError("provider_error");
  }

  const intentId = typeof payload.intentId === "string" ? payload.intentId : "";
  if (!intentId) throw new IntegrationError("provider_error");

  const status = typeof payload.status === "string" ? payload.status : "created";
  const allowed: UpiIntent["status"][] = ["created", "pending", "paid", "failed", "expired"];
  if (!allowed.includes(status as UpiIntent["status"])) throw new IntegrationError("provider_error");

  return {
    intentId,
    status: status as UpiIntent["status"],
    amountMinor: input.amountMinor,
    currency: "INR",
    reference: input.reference,
    payeeVpa: config.payeeVpa,
    sandbox: true,
    createdAt: new Date().toISOString(),
  };
}
