import { NextResponse } from "next/server";
import { IntegrationError, errorBody } from "@/lib/integrations/errors";
import { withIdempotency } from "@/lib/integrations/idempotency";
import { parseWebhookEvent, verifySignature } from "@/lib/integrations/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Supplier -> us. Receipt is acknowledged only after the signature, the
 * timestamp window and the event id all check out; the same event id is
 * processed once and then replayed as a no-op.
 */
export async function POST(request: Request) {
  const started = Date.now();
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-signature") ?? request.headers.get("x-webhook-signature");

    verifySignature({
      rawBody,
      signatureHeader: signature,
      secret: process.env.FLIGHT_WEBHOOK_SECRET,
    });

    const event = parseWebhookEvent(rawBody);

    const { body, replayed } = await withIdempotency(
      "webhook.flights",
      `evt-${event.id}`,
      { type: event.type, data: event.data },
      async () => ({
        status: 200,
        body: {
          received: true,
          eventId: event.id,
          type: event.type,
          processedAt: new Date().toISOString(),
        },
      }),
    );

    console.log(
      `[webhooks.flights] ${JSON.stringify({
        route: "/api/webhooks/flights",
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
      `[webhooks.flights] ${JSON.stringify({
        route: "/api/webhooks/flights",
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
