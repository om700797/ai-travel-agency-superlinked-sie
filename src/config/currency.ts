/**
 * Currency rate source. The feed is public and keyless: the server calls
 * Exchange Rate API from the route handler, never the browser.
 *
 * CURRENCY_API_KEY is optional and read on the server only. Leave it unset and
 * the keyless URL below is used as-is; set it and the value is appended to the
 * request inside the route, never bundled for the client.
 */

export const CURRENCY_RATES_URL = "https://open.er-api.com/v6/latest/INR";

/** Optional. Empty means "no key configured" — the keyless feed still works. */
export function currencyApiKey(): string {
  return (process.env.CURRENCY_API_KEY ?? "").trim();
}
