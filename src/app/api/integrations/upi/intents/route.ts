import { NextResponse } from "next/server";
import { IntegrationError, errorBody } from "@/lib/integrations/errors";
import { readIdempotencyKey, withIdempotency } from "@/lib/integrations/idempotency";
import { createUpiIntent, validateUpiIntent } from "@/lib/integrations/upi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const started = Date.now();
  try {
    const key = readIdempotencyKey(request);

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      throw new IntegrationError("bad_request");
    }

    const input = validateUpiIntent(payload);
    const { status, body, replayed } = await withIdempotency("upi.intent", key, input, async () => {
      const intent = await createUpiIntent(input);
      return { status: 201, body: { intent, bookable: false, sandbox: true } };
    });

    console.log(
      `[integrations.upi] ${JSON.stringify({
        route: "/api/integrations/upi/intents",
        status,
        replayed,
        latencyMs: Date.now() - started,
      })}`,
    );

    return NextResponse.json(body, {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Idempotency-Key": key,
        ...(replayed ? { "Idempotency-Replayed": "true" } : {}),
      },
    });
  } catch (error) {
    const failure = error instanceof IntegrationError ? error : new IntegrationError("provider_error");
    console.log(
      `[integrations.upi] ${JSON.stringify({
        route: "/api/integrations/upi/intents",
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
