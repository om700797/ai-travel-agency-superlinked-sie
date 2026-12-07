/** Public, keyless provider. The browser never calls it directly any more. */
import { CURRENCY_RATES_URL, currencyApiKey } from "@/config/currency";

export const RATES_UPSTREAM = CURRENCY_RATES_URL;
export const RATES_TTL_MS = 60 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 8_000;

export type RatesPayload = {
  base: string;
  rates: Record<string, number>;
  updatedAtUtc: string;
  fetchedAt: number;
};

type UpstreamPayload = {
  result?: string;
  base_code?: string;
  time_last_update_utc?: string;
  rates?: Record<string, number>;
};

export type FailureCode = "upstream_unavailable" | "upstream_error" | "no_rates";

export class RatesFailure extends Error {
  constructor(
    readonly code: FailureCode,
    message: string,
  ) {
    super(message);
  }
}

let cached: RatesPayload | null = null;
let inFlight: Promise<RatesPayload> | null = null;

export function resetRatesCache(): void {
  cached = null;
  inFlight = null;
}

function usable(payload: UpstreamPayload): RatesPayload | null {
  const rates = payload.rates;
  if (!rates || typeof rates.INR !== "number" || !Number.isFinite(rates.INR) || rates.INR <= 0) {
    return null;
  }
  return {
    base: payload.base_code ?? "INR",
    rates,
    updatedAtUtc: payload.time_last_update_utc ?? "",
    fetchedAt: 0,
  };
}

async function fromUpstream(): Promise<RatesPayload> {
  const key = currencyApiKey();
  const url = key
    ? `${RATES_UPSTREAM}${RATES_UPSTREAM.includes("?") ? "&" : "?"}apikey=${encodeURIComponent(key)}`
    : RATES_UPSTREAM;
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new RatesFailure(
      "upstream_unavailable",
      timedOut ? "Rates provider timed out." : "Rates provider could not be reached.",
    );
  }
  if (!response.ok) {
    throw new RatesFailure("upstream_error", `Rates provider answered ${response.status}.`);
  }

  let payload: UpstreamPayload;
  try {
    payload = (await response.json()) as UpstreamPayload;
  } catch {
    throw new RatesFailure("upstream_error", "Rates provider sent a body that was not JSON.");
  }
  if (payload.result && payload.result !== "success") {
    throw new RatesFailure("upstream_error", `Rates provider reported ${payload.result}.`);
  }

  const table = usable(payload);
  if (!table) throw new RatesFailure("no_rates", "Rates provider sent no usable table.");
  return table;
}

/** One hour of server-side caching, with a single upstream call when it expires. */
export async function getRates(now = Date.now()): Promise<RatesPayload> {
  if (cached && now - cached.fetchedAt < RATES_TTL_MS) return cached;
  if (!inFlight) {
    inFlight = fromUpstream()
      .then((table) => {
        cached = { ...table, fetchedAt: now };
        return cached;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}
