import { NextResponse } from "next/server";
import {
  NOT_CONFIGURED,
  ZARVIS,
  ZARVIS_LIVE_CONSTRAINTS,
  ZARVIS_LOCKED_SETUP,
  ZARVIS_SETUP_CONFIG,
  isZarvisConfigured,
} from "@/config/ai";
import { rateLimit, visitorKey } from "@/lib/aiGuard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function fail(status: number, code: string, message: string, headers?: HeadersInit) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

type AuthTokenResponse = { name?: string };

function isoIn(seconds: number): string {
  return new Date(Date.now() + seconds * 1000).toISOString();
}

function trace(entry: Record<string, unknown>) {
  console.log(`[ai:zarvis] ${JSON.stringify(entry)}`);
}

/**
 * Mints a short-lived, single-use Live API token at
 * POST https://generativelanguage.googleapis.com/v1beta/auth_tokens
 * (x-goog-api-key). The real GEMINI_API_KEY never leaves the server.
 *
 * The token is locked to the server-side model and system instruction via
 * liveConnectConstraints (https://ai.google.dev/gemini-api/docs/ephemeral-tokens),
 * so the browser cannot swap the assistant's rules. An API revision that does
 * not accept the field answers 400/404/422; we retry once without it and let
 * the connection setup carry the same server-issued values.
 */
async function mintToken(apiKey: string, lockSetup: boolean): Promise<Response> {
  const payload: Record<string, unknown> = {
    uses: 1,
    newSessionExpireTime: isoIn(ZARVIS.newSessionExpireSeconds),
    expireTime: isoIn(ZARVIS.sessionExpireSeconds),
  };
  if (lockSetup) payload.liveConnectConstraints = ZARVIS_LIVE_CONSTRAINTS;

  return fetch(ZARVIS.tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });
}

export async function POST(request: Request) {
  const started = Date.now();
  if (!isZarvisConfigured()) {
    return fail(503, NOT_CONFIGURED.code, NOT_CONFIGURED.message);
  }

  const limit = rateLimit("zarvis", visitorKey(request), ZARVIS.rateLimit);
  if (!limit.allowed) {
    return fail(429, "rate_limited", "Please wait — only a few Zarvis sessions are allowed per minute.", {
      "Retry-After": String(limit.retryAfter),
    });
  }

  const apiKey = process.env[ZARVIS.apiKeyEnv]!;
  let locked = true;
  let response: Response;
  try {
    response = await mintToken(apiKey, true);
    if (response.status === 400 || response.status === 404 || response.status === 422) {
      // Field not supported by this API revision yet: fall back to a plain token.
      locked = false;
      response = await mintToken(apiKey, false);
    }
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    trace({ status: timedOut ? 504 : 502, latencyMs: Date.now() - started });
    return fail(
      timedOut ? 504 : 502,
      timedOut ? "timeout" : "upstream_unreachable",
      "Could not connect to Gemini. Please try again in a little while.",
    );
  }

  if (!response.ok) {
    // Never echo the upstream body: it can contain key fragments.
    trace({ status: response.status, latencyMs: Date.now() - started });
    return fail(
      response.status === 403 || response.status === 401 ? 502 : 502,
      "provider_error",
      "Could not create a Zarvis token. Please try again in a little while.",
    );
  }

  const data = (await response.json()) as AuthTokenResponse;
  if (!data.name) {
    trace({ status: 502, reason: "no_token", latencyMs: Date.now() - started });
    return fail(502, "provider_error", "No Zarvis token was received. Please try again in a little while.");
  }

  trace({ status: 200, locked, latencyMs: Date.now() - started, token: "ephemeral" });

  return NextResponse.json(
    {
      token: data.name,
      model: ZARVIS.model,
      websocketUrl: ZARVIS.websocketUrl,
      // A locked token still needs a setup message, but it may only name the model.
      setup: locked ? { ...ZARVIS_LOCKED_SETUP } : { ...ZARVIS_SETUP_CONFIG },
      expiresAt: isoIn(ZARVIS.newSessionExpireSeconds),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  return NextResponse.json({ configured: isZarvisConfigured(), model: ZARVIS.model });
}
