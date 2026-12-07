import { NextResponse } from "next/server";
import { IntegrationError, errorBody } from "@/lib/integrations/errors";
import { withIdempotency } from "@/lib/integrations/idempotency";
import { parseWebhookEvent, verifySignature } from "@/lib/integrations/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SETTLED = new Set(["intent.paid", "intent.failed", "intent.expired"]);

/**
 * PSP -> us for UPI sandbox events. Same rules as the flights webhook plus a
 * type allowlist: an unknown event type is acknowledged but not acted on, so a
 * PSP adding an event never breaks the endpoint.
 */
export async function POST(request: Request) {
  const started = Date.now();
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-signature") ?? request.headers.get("x-webhook-signature");

    verifySignature({
      rawBody,
      signatureHeader: signature,
      secret: process.env.UPI_WEBHOOK_SECRET,
    });

    const event = parseWebhookEvent(rawBody);
    const intentId = typeof event.data.intentId === "string" ? event.data.intentId : "";
    if (!intentId) {
      throw new IntegrationError("validation_failed", { "data.intentId": "Required for UPI events." });
    }
    if (!SETTLED.has(event.type) && !event.type.startsWith("intent.")) {
      throw new IntegrationError("validation_failed", { type: "Unknown UPI event type." });
    }

    const { body, replayed } = await withIdempotency(
      "webhook.upi",
      `evt-${event.id}`,
      { type: event.type, data: event.data },
      async () => ({
        status: 200,
        body: {
          received: true,
          eventId: event.id,
          intentId,
          type: event.type,
          sandbox: true,
          processedAt: new Date().toISOString(),
        },
      }),
    );

    console.log(
      `[webhooks.upi] ${JSON.stringify({
        route: "/api/webhooks/upi",
        status: 200,
        type: event.type,
        replayed,
        latencyMs: Date.now() - started,
      })}`,
    );

    return NextResponse.json(body, {
      status: 200,
      headers: { "Cache-Control": "no-store", ...(replayed ? { "Idempotency-Replayed": "true" } : {}) },
    });
  } catch (error) {
    const failure = error instanceof IntegrationError ? error : new IntegrationError("bad_request");
    console.log(
      `[webhooks.upi] ${JSON.stringify({
        route: "/api/webhooks/upi",
        status: failure.status,
        code: failure.code,
        latencyMs: Date.now() - started,
      })}`,
    );
    return NextResponse.json(errorBody(failure), {
      status: failure.status,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
