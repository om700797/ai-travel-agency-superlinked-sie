export type RateTable = {
  base: string;
  rates: Record<string, number>;
  /** The API's `time_last_update_utc`, kept as the raw server string. */
  updatedAtUtc: string;
  fetchedAt: number;
};

/** Same-origin route that talks to the provider and caches for an hour. */
export const RATES_ENDPOINT = "/api/rates";
export const RATES_CACHE_KEY = "mlai.fx.usd.v1";
export const RATES_TTL_MS = 60 * 60 * 1000;

type ApiPayload = {
  base?: string;
  rates?: Record<string, number>;
  updatedAtUtc?: string;
};

export function isFresh(table: RateTable | null, now = Date.now()): table is RateTable {
  return !!table && now - table.fetchedAt < RATES_TTL_MS;
}

export function readCachedRates(now = Date.now()): RateTable | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RateTable;
    if (typeof parsed?.rates?.INR !== "number" || typeof parsed.fetchedAt !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedRates(table: RateTable): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(table));
  } catch {
    // Storage can be full or blocked; the converter still works from memory.
  }
}

export async function fetchRates(signal?: AbortSignal): Promise<RateTable> {
  const response = await fetch(`${RATES_ENDPOINT}?t=${Date.now()}`, {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Rates request failed with ${response.status}`);
  const payload = (await response.json()) as ApiPayload;
  const rates = payload.rates;
  if (!rates || typeof rates.INR !== "number") throw new Error("Rates response had no usable table");
  return {
    base: payload.base ?? "INR",
    rates,
    updatedAtUtc: payload.updatedAtUtc ?? "",
    fetchedAt: Date.now(),
  };
}

/** Everything is quoted against the table base, so a cross rate is a simple division. */
export function crossRate(table: RateTable, from: string, to: string): number | null {
  const fromRate = table.rates[from];
  const toRate = table.rates[to];
  if (typeof fromRate !== "number" || typeof toRate !== "number" || fromRate === 0) return null;
  return toRate / fromRate;
}

export function convert(table: RateTable, amount: number, from: string, to: string): number | null {
  const rate = crossRate(table, from, to);
  if (rate === null || !Number.isFinite(amount)) return null;
  return amount * rate;
}

export function formatRate(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const digits = value < 0.01 ? 6 : value < 1 ? 4 : value < 1000 ? 3 : 2;
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  });
}

export function formatAmount(value: number, code: string): string {
  if (!Number.isFinite(value)) return "—";
  const digits = Math.abs(value) >= 1000 ? 2 : Math.abs(value) >= 1 ? 2 : 4;
  return `${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  })} ${code}`;
}

export function formatUpdatedAt(value: string): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
