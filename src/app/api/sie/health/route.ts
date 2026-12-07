import { NextResponse } from "next/server";
import { SIE_MODELS, SIE_TIMEOUT_MS, extractTrip, isSieConfigured, rankDestinations } from "@/lib/sie";

/**
 * Live proof that SIE is reachable: one tiny extract call and one tiny score
 * call, both real. Nothing is cached or faked; when SIE fails the error is
 * returned as-is.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSieConfigured();
  const started = Date.now();
  if (!configured) {
    return NextResponse.json(
      {
        configured: false,
        extractOk: false,
        scoreOk: false,
        models: SIE_MODELS,
        timeoutMs: SIE_TIMEOUT_MS,
        error: { code: "not_configured", message: "SIE_API_KEY is not set on this server." },
        checkedAt: new Date().toISOString(),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const out: {
    configured: true;
    extractOk: boolean;
    scoreOk: boolean;
    models: typeof SIE_MODELS;
    timeoutMs: number;
    extract?: { model: string; entities: number; latencyMs: number };
    score?: { model: string; items: number; topScore: number | null; latencyMs: number };
    errors?: Record<string, string>;
    checkedAt: string;
  } = {
    configured: true,
    extractOk: false,
    scoreOk: false,
    models: SIE_MODELS,
    timeoutMs: SIE_TIMEOUT_MS,
    checkedAt: new Date().toISOString(),
  };

  try {
    const result = await extractTrip("Jaipur in December");
    out.extractOk = true;
    out.extract = { model: result.model, entities: result.entities.length, latencyMs: result.latencyMs };
  } catch (error) {
    out.errors = { ...(out.errors ?? {}), extract: error instanceof Error ? error.message : String(error) };
  }

  try {
    const result = await rankDestinations("Taj Mahal in Agra", 2);
    out.scoreOk = true;
    out.score = {
      model: result.model,
      items: result.matches.length,
      topScore: result.matches[0]?.score ?? null,
      latencyMs: result.latencyMs,
    };
  } catch (error) {
    out.errors = { ...(out.errors ?? {}), score: error instanceof Error ? error.message : String(error) };
  }

  const ok = out.extractOk && out.scoreOk;
  return NextResponse.json(
    { ...out, totalLatencyMs: Date.now() - started },
    { status: ok ? 200 : 502, headers: { "Cache-Control": "no-store" } },
  );
}
