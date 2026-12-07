import { NextResponse } from "next/server";
import { SIE_MODELS, SIE_TIMEOUT_MS, extractTrip, isSieConfigured, rankDestinations } from "@/lib/sie";

/**
 * Live proof that SIE is reachable: one tiny extract call and one tiny score
 * call, both real. Nothing is faked.
 *
 * The result is cached in this server process for 10 minutes so traffic
 * (including bots) cannot drain the SIE quota: every number reported below is
 * from a real call, it is just up to 10 minutes old, and `checkedAt` says when
 * that call happened. A failed check is remembered for only 60 seconds so a
 * transient SIE outage is retried quickly. Concurrent requests share one
 * in-flight check, so a burst makes at most one pair of calls. Successful
 * responses are edge-cached for 10 minutes, failures for 60 seconds.
 *
 * Set HEALTH_REFRESH_KEY on the server and send it as `x-health-key` to force
 * a live check that skips the cache; without that header the cache is used.
 */

const SUCCESS_TTL_MS = 10 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;

const SUCCESS_CACHE_CONTROL = "public, s-maxage=600, stale-while-revalidate=600";
const FAILURE_CACHE_CONTROL = "public, s-maxage=60";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type HealthBody = {
  configured: boolean;
  extractOk: boolean;
  scoreOk: boolean;
  models: typeof SIE_MODELS;
  timeoutMs?: number;
  extract?: { model: string; entities: number; latencyMs: number };
  score?: { model: string; items: number; topScore: number | null; latencyMs: number };
  errors?: Record<string, string>;
  error?: { code: "not_configured"; message: string };
  checkedAt: string;
  totalLatencyMs?: number;
};

type HealthResult = { status: number; body: HealthBody };

let cached: { at: number; result: HealthResult } | null = null;
let inFlight: Promise<HealthResult> | null = null;

async function runCheck(): Promise<HealthResult> {
  const started = Date.now();

  const out: HealthBody = {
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
  out.totalLatencyMs = Date.now() - started;
  return { status: ok ? 200 : 502, body: out };
}

function hasRefreshKey(request: Request): boolean {
  const expected = process.env.HEALTH_REFRESH_KEY?.trim();
  if (!expected) return false;
  return request.headers.get("x-health-key") === expected;
}

export async function GET(request: Request) {
  const configured = isSieConfigured();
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
      { status: 503, headers: { "Cache-Control": FAILURE_CACHE_CONTROL } },
    );
  }

  const refresh = hasRefreshKey(request);

  if (!refresh && cached) {
    const age = Date.now() - cached.at;
    const ttl = cached.result.status === 200 ? SUCCESS_TTL_MS : FAILURE_TTL_MS;
    if (age < ttl) {
      const ok = cached.result.status === 200;
      return NextResponse.json(
        { ...cached.result.body, cached: true, cacheAgeSeconds: Math.floor(age / 1000) },
        {
          status: cached.result.status,
          headers: {
            "Cache-Control": ok ? SUCCESS_CACHE_CONTROL : FAILURE_CACHE_CONTROL,
            "X-Health-Cache": "hit",
          },
        },
      );
    }
  }

  // One shared promise: a burst makes at most one pair of SIE calls.
  if (!inFlight) {
    inFlight = runCheck()
      .then((result) => {
        cached = { at: Date.now(), result };
        return result;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  const result = await inFlight;

  return NextResponse.json(result.body, {
    status: result.status,
    headers: {
      "Cache-Control": result.status === 200 ? SUCCESS_CACHE_CONTROL : FAILURE_CACHE_CONTROL,
      "X-Health-Cache": refresh ? "refresh" : "miss",
    },
  });
}
