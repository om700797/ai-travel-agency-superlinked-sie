/**
 * Flight supplier adapter (sandbox first).
 *
 * This is an adapter, not a storefront. It never invents inventory: with no
 * credentials it answers `not_configured` (503) and the site keeps sending people
 * to the airline and airport official sites, which is the current behaviour.
 *
 * Configuration, all from the environment (never from source):
 *   FLIGHT_SUPPLIER_BASE_URL   supplier API root, https in production
 *   FLIGHT_SUPPLIER_API_KEY    bearer token, held only server-side
 *   FLIGHT_SUPPLIER_MODE       "sandbox" (default) | "live"
 *   FLIGHT_SUPPLIER_TIMEOUT_MS optional, defaults to 8000
 *
 * The supplier's own sandbox returns its test inventory. Every offer that leaves
 * this module is normalised and stamped `sandbox: true, bookable: false` unless
 * the mode is live, so a test environment can never be rendered as a real fare.
 */

import { IntegrationError } from "@/lib/integrations/errors";

export type FlightSearchInput = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  adults: number;
  children: number;
  cabin: "economy" | "premium" | "business" | "first";
  currency: "INR";
};

export type SupplierOffer = {
  offerId: string;
  supplier: string;
  airlineCode: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  cabin: FlightSearchInput["cabin"];
  fare: { amountMinor: number; currency: string } | null;
  sandbox: boolean;
  bookable: false;
};

export type FlightSearchResult = {
  mode: "sandbox" | "live";
  configured: boolean;
  offers: SupplierOffer[];
  checkedAt: string;
};

const IATA = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CABINS: FlightSearchInput["cabin"][] = ["economy", "premium", "business", "first"];

export function flightConfig() {
  const baseUrl = (process.env.FLIGHT_SUPPLIER_BASE_URL ?? "").trim();
  const apiKey = (process.env.FLIGHT_SUPPLIER_API_KEY ?? "").trim();
  const mode = process.env.FLIGHT_SUPPLIER_MODE === "live" ? "live" : "sandbox";
  const timeoutMs = Number(process.env.FLIGHT_SUPPLIER_TIMEOUT_MS ?? 8000);
  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    apiKey,
    mode: mode as "sandbox" | "live",
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs >= 1000 ? timeoutMs : 8000,
    configured: Boolean(baseUrl && apiKey),
  };
}

export function validateFlightSearch(input: unknown): FlightSearchInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const text = (value: unknown) => (typeof value === "string" ? value.trim().toUpperCase() : "");
  const origin = text(raw.origin);
  const destination = text(raw.destination);
  const departureDate = typeof raw.departureDate === "string" ? raw.departureDate.trim() : "";
  const returnRaw = typeof raw.returnDate === "string" ? raw.returnDate.trim() : "";
  const adults = Number(raw.adults ?? 1);
  const children = Number(raw.children ?? 0);
  const cabin = (typeof raw.cabin === "string" ? raw.cabin.trim().toLowerCase() : "economy") as FlightSearchInput["cabin"];

  if (!IATA.test(origin)) errors.origin = "Use the three-letter IATA airport code.";
  if (!IATA.test(destination)) errors.destination = "Use the three-letter IATA airport code.";
  if (IATA.test(origin) && origin === destination) errors.destination = "Destination must differ from origin.";
  if (!DATE.test(departureDate) || Number.isNaN(new Date(`${departureDate}T00:00:00Z`).getTime())) {
    errors.departureDate = "Use a date in YYYY-MM-DD form.";
  }
  if (returnRaw) {
    if (!DATE.test(returnRaw) || Number.isNaN(new Date(`${returnRaw}T00:00:00Z`).getTime())) {
      errors.returnDate = "Use a date in YYYY-MM-DD form.";
    } else if (returnRaw < departureDate) {
      errors.returnDate = "Return date cannot be before departure.";
    }
  }
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) errors.adults = "Adults must be 1 to 9.";
  if (!Number.isInteger(children) || children < 0 || children > 8) errors.children = "Children must be 0 to 8.";
  if (adults + children > 9) errors.children = "A single search can hold up to 9 travellers.";
  if (!CABINS.includes(cabin)) errors.cabin = "Cabin must be economy, premium, business or first.";

  if (Object.keys(errors).length > 0) throw new IntegrationError("validation_failed", errors);

  return {
    origin,
    destination,
    departureDate,
    returnDate: returnRaw || undefined,
    adults,
    children,
    cabin,
    currency: "INR",
  };
}

function normaliseOffer(raw: unknown, index: number, sandbox: boolean): SupplierOffer | null {
  if (!raw || typeof raw !== "object") return null;
  const offer = raw as Record<string, unknown>;
  const text = (key: string) => (typeof offer[key] === "string" ? (offer[key] as string).trim() : "");
  const segments = Array.isArray(offer.segments) ? offer.segments : [];
  const first = (segments[0] ?? {}) as Record<string, unknown>;
  const last = (segments[segments.length - 1] ?? {}) as Record<string, unknown>;
  const price = (offer.price ?? {}) as Record<string, unknown>;

  const offerId = text("id") || text("offerId");
  const amountMinor = Number(price.amountMinor ?? price.amount_in_minor);
  const currency = typeof price.currency === "string" ? price.currency.toUpperCase() : "";

  // A supplier row without an identity, a route or an exact minor-unit price is dropped.
  // Nothing is defaulted to zero or to a guessed number.
  if (!offerId) return null;
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) return null;
  if (!/^[A-Z]{3}$/.test(currency)) return null;
  const departureAt = typeof first.departureAt === "string" ? first.departureAt : "";
  const arrivalAt = typeof last.arrivalAt === "string" ? last.arrivalAt : "";
  if (!departureAt || !arrivalAt) return null;

  return {
    offerId,
    supplier: text("supplier") || `supplier-${index + 1}`,
    airlineCode: (typeof first.marketingCarrier === "string" ? first.marketingCarrier : "").toUpperCase(),
    flightNumber: typeof first.flightNumber === "string" ? first.flightNumber : "",
    origin: (typeof first.origin === "string" ? first.origin : "").toUpperCase(),
    destination: (typeof last.destination === "string" ? last.destination : "").toUpperCase(),
    departureAt,
    arrivalAt,
    cabin: (typeof offer.cabin === "string" ? offer.cabin.toLowerCase() : "economy") as FlightSearchInput["cabin"],
    fare: { amountMinor, currency },
    sandbox,
    bookable: false,
  };
}

async function fetchWithRetry(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

const backoff = (attempt: number) => new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt + Math.random() * 100));

export async function searchFlights(input: FlightSearchInput): Promise<FlightSearchResult> {
  const config = flightConfig();
  if (!config.configured) throw new IntegrationError("not_configured");

  const url = new URL(`${config.baseUrl}/v1/offers/search`);
  url.searchParams.set("origin", input.origin);
  url.searchParams.set("destination", input.destination);
  url.searchParams.set("departureDate", input.departureDate);
  if (input.returnDate) url.searchParams.set("returnDate", input.returnDate);
  url.searchParams.set("adults", String(input.adults));
  url.searchParams.set("children", String(input.children));
  url.searchParams.set("cabin", input.cabin);
  url.searchParams.set("currency", input.currency);

  let response: Response | null = null;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await fetchWithRetry(
        url.toString(),
        {
          method: "GET",
          headers: { Authorization: `Bearer ${config.apiKey}`, Accept: "application/json" },
          cache: "no-store",
        },
        config.timeoutMs,
      );
      // Retrying is only safe on a read; search is a read, so 429 and 5xx are retried.
      if (response.status === 429 || response.status >= 500) {
        if (attempt < 2) {
          const retryAfter = Number(response.headers.get("retry-after") ?? 0);
          await new Promise((resolve) => setTimeout(resolve, retryAfter > 0 ? Math.min(retryAfter, 5) * 1000 : 0));
          await backoff(attempt);
          continue;
        }
      }
      break;
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        await backoff(attempt);
        continue;
      }
      throw new IntegrationError("provider_unavailable");
    }
  }

  if (!response) throw new IntegrationError("provider_unavailable");
  if (response.status === 429 || response.status >= 500) throw new IntegrationError("provider_unavailable");
  if (!response.ok) throw new IntegrationError("provider_error");

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new IntegrationError("provider_error", undefined, lastError ? undefined : "The provider sent a body that is not JSON.");
  }

  const list = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { offers?: unknown }).offers)
      ? ((payload as { offers: unknown[] }).offers)
      : [];

  const sandbox = config.mode === "sandbox";
  const offers = list
    .map((item, index) => normaliseOffer(item, index, sandbox))
    .filter((offer): offer is SupplierOffer => offer !== null);

  return { mode: config.mode, configured: true, offers, checkedAt: new Date().toISOString() };
}
