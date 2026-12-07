import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number; headers?: Record<string, string> }) => ({
      status: init?.status ?? 200,
      headers: new Headers(init?.headers ?? {}),
      json: async () => body,
    }),
  },
}));

const UPSTREAM_OK = {
  result: "success",
  base_code: "INR",
  time_last_update_utc: "Fri, 29 Nov 2026 00:00:01 +0000",
  rates: { INR: 1, USD: 0.0119, EUR: 0.011 },
};

function stubFetch(impl: () => Promise<unknown>) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (input: string) => {
    calls.push(String(input));
    return impl();
  });
  return calls;
}

async function loadRoute() {
  vi.resetModules();
  const route = await import("@/app/api/rates/route");
  const server = await import("@/lib/ratesServer");
  server.resetRatesCache();
  return { ...server, GET: route.GET };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GET /api/rates", () => {
  it("fetches the keyless INR upstream and passes its rates through unchanged", async () => {
    const route = await loadRoute();
    const calls = stubFetch(async () => ({ ok: true, status: 200, json: async () => UPSTREAM_OK }));

    const response = await route.GET();
    const body = await response.json();

    expect(calls).toHaveLength(1);
    expect(calls[0]).toBe("https://open.er-api.com/v6/latest/INR");
    expect(calls[0]).not.toMatch(/key=/i);
    expect(response.status).toBe(200);
    expect(body.rates).toEqual(UPSTREAM_OK.rates);
    expect(body.base).toBe("INR");
    expect(body.updatedAtUtc).toBe(UPSTREAM_OK.time_last_update_utc);
    expect(typeof body.fetchedAt).toBe("number");
  });

  it("serves from cache for an hour instead of calling the provider again", async () => {
    const route = await loadRoute();
    const calls = stubFetch(async () => ({ ok: true, status: 200, json: async () => UPSTREAM_OK }));

    const first = await route.getRates(1_000_000);
    expect(calls).toHaveLength(1);

    const second = await route.getRates(1_000_000 + route.RATES_TTL_MS - 1);
    expect(calls).toHaveLength(1);
    expect(second).toBe(first);

    await route.getRates(1_000_000 + route.RATES_TTL_MS + 1);
    expect(calls).toHaveLength(2);
  });

  it("marks the response cacheable for an hour at the edge", async () => {
    const route = await loadRoute();
    stubFetch(async () => ({ ok: true, status: 200, json: async () => UPSTREAM_OK }));

    const response = await route.GET();
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=3600");
  });

  it("answers 502 with a structured error and no invented rates when the provider errors", async () => {
    const route = await loadRoute();
    stubFetch(async () => ({ ok: false, status: 500, json: async () => ({}) }));

    const response = await route.GET();
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.error.code).toBe("upstream_error");
    expect(body.error.message).toMatch(/not available/i);
    expect(body).not.toHaveProperty("rates");
  });

  it("answers 502 when the provider sends no usable INR table", async () => {
    const route = await loadRoute();
    stubFetch(async () => ({ ok: true, status: 200, json: async () => ({ result: "success", rates: { USD: 1 } }) }));

    const response = await route.GET();
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.error.code).toBe("no_rates");
    expect(body).not.toHaveProperty("rates");
  });

  it("answers 503 when the provider cannot be reached, and recovers after that", async () => {
    const route = await loadRoute();
    let reachable = false;
    stubFetch(async () => {
      if (!reachable) throw new TypeError("fetch failed");
      return { ok: true, status: 200, json: async () => UPSTREAM_OK };
    });

    const failed = await route.GET();
    expect(failed.status).toBe(503);
    expect((await failed.json()).error.code).toBe("upstream_unavailable");

    reachable = true;
    const recovered = await route.GET();
    expect(recovered.status).toBe(200);
    expect((await recovered.json()).rates.INR).toBe(1);
  });
});
