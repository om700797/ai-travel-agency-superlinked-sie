import { NextResponse } from "next/server";
import { rateLimit, visitorKey } from "@/lib/aiGuard";
import { SIE_MODELS, extractTrip, isSieConfigured, rankDestinations } from "@/lib/sie";

/**
 * One trip sentence in, one typed trip card plus ranked real destinations
 * out. Both stages are live SIE calls and the response carries the model
 * names and latency so a demo can prove it.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TEXT = 700;

function fail(status: number, code: string, message: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json(
    { error: { code, message }, ...extra },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json", "The request body is not valid JSON.");
  }

  const text = typeof (body as { text?: unknown } | null)?.text === "string" ? (body as { text: string }).text.trim() : "";
  if (!text) return fail(400, "bad_request", "Send { text } with the traveller's sentence.");
  if (text.length > MAX_TEXT) {
    return fail(400, "bad_request", `Keep the sentence under ${MAX_TEXT} characters.`, {
      maxChars: MAX_TEXT,
    });
  }

  if (!isSieConfigured()) {
    return fail(503, "not_configured", "SIE_API_KEY is not set on this server, so no SIE call was made.");
  }

  const limit = rateLimit("sie", visitorKey(request), { windowMs: 60_000, max: 12 });
  if (!limit.allowed) {
    return fail(429, "rate_limited", "Please wait a moment before another SIE request.", {
      retryAfter: limit.retryAfter,
    });
  }

  const started = Date.now();
  try {
    const extracted = await extractTrip(text);
    const ranked = await rankDestinations(text, 5);
    return NextResponse.json(
      {
        text,
        models: {
          extract: extracted.model,
          rerank: ranked.model,
          requested: SIE_MODELS,
        },
        tripCard: extracted.card,
        entities: extracted.entities,
        matches: ranked.matches,
        confident: ranked.confident,
        threshold: ranked.threshold,
        latency: {
          extractMs: extracted.latencyMs,
          rerankMs: ranked.latencyMs,
          totalMs: Date.now() - started,
        },
        at: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return fail(
      502,
      "sie_error",
      error instanceof Error ? error.message : "The SIE request failed.",
      { latency: { totalMs: Date.now() - started }, at: new Date().toISOString() },
    );
  }
}
