import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const IATA = /^[A-Z]{3}$/;
const FLIGHT_NUMBER = /^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/;
const UPSTREAM = "https://api.aviationstack.com/v1/flights";
const TIMEOUT_MS = 8000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

type Result = {
  flightDate: string | null;
  status: string | null;
  airline: string | null;
  flightNumber: string | null;
  departure: Endpoint;
  arrival: Endpoint;
};

type Endpoint = {
  airport: string | null;
  iata: string | null;
  scheduled: string | null;
  terminal: string | null;
  gate: string | null;
  delayMinutes: number | null;
};

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

function takeToken(ip: string) {
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT_MAX) return false;
  bucket.count += 1;
  return true;
}

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null;
}

function endpoint(raw: unknown): Endpoint {
  const source = (raw ?? {}) as Record<string, unknown>;
  const delay = source.delay;
  return {
    airport: text(source.airport),
    iata: text(source.iata),
    scheduled: text(source.scheduled),
    terminal: text(source.terminal),
    gate: text(source.gate),
    delayMinutes: typeof delay === "number" ? delay : null,
  };
}

function normalise(raw: unknown): Result {
  const flight = (raw ?? {}) as Record<string, unknown>;
  const airline = (flight.airline ?? {}) as Record<string, unknown>;
  const code = (flight.flight ?? {}) as Record<string, unknown>;
  const number = text(code.iata) ?? [text(code.icao), text(code.number)].filter(Boolean).join("");
  return {
    flightDate: text(flight.flight_date),
    status: text(flight.flight_status),
    airline: text(airline.name),
    flightNumber: number || null,
    departure: endpoint(flight.departure),
    arrival: endpoint(flight.arrival),
  };
}

export async function GET(request: Request) {
  const apiKey = process.env.AVIATIONSTACK_ACCESS_KEY;

  if (!apiKey) {
    return fail(
      503,
      "not_configured",
      "Live flight status is not configured yet.",
    );
  }

  const params = new URL(request.url).searchParams;
  const flight = (params.get("flight") ?? "").trim().toUpperCase().replace(/\s+/g, "");
  const from = (params.get("from") ?? "").trim().toUpperCase();
  const to = (params.get("to") ?? "").trim().toUpperCase();

  const byFlight = flight.length > 0;
  const byRoute = from.length > 0 || to.length > 0;

  if ((byFlight && byRoute) || (!byFlight && !byRoute)) {
    return fail(
      400,
      "invalid_query",
      "Send either a flight number or both airport codes.",
    );
  }
  if (byFlight && !FLIGHT_NUMBER.test(flight)) {
    return fail(400, "invalid_flight_number", "Flight numbers look like AI101 or 6E2043.");
  }
  if (byRoute && (!IATA.test(from) || !IATA.test(to))) {
    return fail(400, "invalid_airport", "Airport codes are three letters, for example DEL or BOM.");
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!takeToken(ip)) {
    return fail(429, "rate_limited", "Too many lookups. Try again in a minute.");
  }

  const upstream = new URL(UPSTREAM);
  upstream.searchParams.set("access_key", apiKey);
  if (byFlight) upstream.searchParams.set("flight_iata", flight);
  else {
    upstream.searchParams.set("dep_iata", from);
    upstream.searchParams.set("arr_iata", to);
  }
  upstream.searchParams.set("limit", "10");

  let response: Response;
  try {
    response = await fetch(upstream, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return fail(502, "upstream_unreachable", "Flight data service did not answer. Try again shortly.");
  }

  if (!response.ok) {
    return fail(502, "upstream_error", "Flight data service returned an error. Try again shortly.");
  }

  let payload: { data?: unknown[]; error?: unknown };
  try {
    payload = (await response.json()) as { data?: unknown[]; error?: unknown };
  } catch {
    return fail(502, "upstream_error", "Flight data service returned an unreadable answer.");
  }

  if (payload.error) {
    return fail(502, "upstream_error", "Flight data service rejected the lookup.");
  }

  const flights = Array.isArray(payload.data) ? payload.data.slice(0, 10).map(normalise) : [];

  return NextResponse.json(
    { query: byFlight ? { flight } : { from, to }, flights, fetchedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
