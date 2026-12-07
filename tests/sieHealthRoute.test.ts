import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Pins the /api/sie/health caching contract: a real check once, then the same
 * real result reused for 10 minutes (60 seconds when it failed), one shared
 * check for a burst, and edge cache headers that let Vercel absorb repeats.
 * The SIE calls themselves are stubbed here because this test is about the
 * cache; the route still calls SIE for real in production.
 */

vi.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number; headers?: Record<string, string> }) => ({
      status: init?.status ?? 200,
      headers: new Headers(init?.headers ?? {}),
      json: async () => body,
    }),
  },
}));

const extractTrip = vi.fn();
const rankDestinations = vi.fn();
let configured = true;

vi.mock("@/lib/sie", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/sie")>();
  return {
    ...actual,
    isSieConfigured: () => configured,
    extractTrip: (...args: unknown[]) => extractTrip(...args),
    rankDestinations: (...args: unknown[]) => rankDestinations(...args),
  };
});

const OK_EXTRACT = {
  model: "urchade/gliner_multi-v2.1",
  entities: [{ text: "Jaipur", label: "destination", score: 0.93 }],
  latencyMs: 310,
};
const OK_RANK = {
  model: "Qwen/Qwen3-Reranker-4B",
  matches: [{ id: "agra", score: 0.91 }],
  latencyMs: 420,
};

async function loadRoute() {
  vi.resetModules();
  const route = await import("@/app/api/sie/health/route");
  return route.GET;
}

function request(headers: Record<string, string> = {}) {
  return new Request("https://example.test/api/sie/health", { headers });
}

async function bodyOf(response: Awaited<ReturnType<Awaited<ReturnType<typeof loadRoute>>>>) {
  return (await response.json()) as Record<string, unknown>;
}

beforeEach(() => {
  configured = true;
  extractTrip.mockReset().mockResolvedValue(OK_EXTRACT);
  rankDestinations.mockReset().mockResolvedValue(OK_RANK);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T10:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
  delete process.env.HEALTH_REFRESH_KEY;
});

describe("GET /api/sie/health caching", () => {
  it("makes one real pair of calls and serves it for 10 minutes", async () => {
    const GET = await loadRoute();

    const first = await GET(request());
    const firstBody = await bodyOf(first);
    expect(first.status).toBe(200);
    expect(first.headers.get("Cache-Control")).toBe("public, s-maxage=600, stale-while-revalidate=600");
    expect(firstBody).toMatchObject({ configured: true, extractOk: true, scoreOk: true });
    expect(firstBody.cached).toBeUndefined();

    vi.setSystemTime(new Date("2026-12-07T10:05:00.000Z"));
    const second = await GET(request());
    const secondBody = await bodyOf(second);
    expect(second.status).toBe(200);
    expect(secondBody.cached).toBe(true);
    expect(secondBody.cacheAgeSeconds).toBe(300);
    expect(secondBody.checkedAt).toBe(firstBody.checkedAt);
    expect(extractTrip).toHaveBeenCalledTimes(1);
    expect(rankDestinations).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-12-07T10:10:01.000Z"));
    const third = await bodyOf(await GET(request()));
    expect(third.cached).toBeUndefined();
    expect(extractTrip).toHaveBeenCalledTimes(2);
  });

  it("keeps the full JSON shape on a cached hit", async () => {
    const GET = await loadRoute();
    await GET(request());
    const body = await bodyOf(await GET(request()));
    for (const field of ["configured", "extractOk", "scoreOk", "models", "extract", "score", "checkedAt", "totalLatencyMs"]) {
      expect(body).toHaveProperty(field);
    }
    expect(body.models).toEqual({ extract: "urchade/gliner_multi-v2.1", rerank: "Qwen/Qwen3-Reranker-4B" });
    expect(body.errors).toBeUndefined();
  });

  it("remembers a failed check for only 60 seconds", async () => {
    extractTrip.mockRejectedValue(new Error("SIE said 503"));
    const GET = await loadRoute();

    const first = await GET(request());
    expect(first.status).toBe(502);
    expect(first.headers.get("Cache-Control")).toBe("public, s-maxage=60");
    const firstBody = await bodyOf(first);
    expect(firstBody).toMatchObject({ extractOk: false, scoreOk: true });
    expect((firstBody.errors as Record<string, string>).extract).toContain("503");

    vi.setSystemTime(new Date("2026-12-07T10:00:59.000Z"));
    const cachedBody = await bodyOf(await GET(request()));
    expect(cachedBody.cached).toBe(true);
    expect(extractTrip).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-12-07T10:01:01.000Z"));
    extractTrip.mockResolvedValue(OK_EXTRACT);
    const freshBody = await bodyOf(await GET(request()));
    expect(freshBody.cached).toBeUndefined();
    expect(freshBody.extractOk).toBe(true);
    expect(extractTrip).toHaveBeenCalledTimes(2);
  });

  it("shares one in-flight check across a burst", async () => {
    let release: (value: typeof OK_EXTRACT) => void = () => {};
    extractTrip.mockImplementation(
      () => new Promise((resolve) => {
        release = resolve;
      }),
    );
    const GET = await loadRoute();

    const burst = [GET(request()), GET(request()), GET(request()), GET(request()), GET(request())];
    release(OK_EXTRACT);
    const bodies = await Promise.all((await Promise.all(burst)).map((response) => response.json()));

    expect(extractTrip).toHaveBeenCalledTimes(1);
    expect(rankDestinations).toHaveBeenCalledTimes(1);
    expect(new Set(bodies.map((body) => (body as { checkedAt: string }).checkedAt)).size).toBe(1);
    for (const body of bodies) expect((body as { cached?: boolean }).cached).toBeUndefined();
  });

  it("bypasses the cache only for the configured refresh key", async () => {
    process.env.HEALTH_REFRESH_KEY = "s3cret";
    const GET = await loadRoute();
    await GET(request());

    const ignored = await bodyOf(await GET(request({ "x-health-key": "guess" })));
    expect(ignored.cached).toBe(true);
    expect(extractTrip).toHaveBeenCalledTimes(1);

    const forced = await GET(request({ "x-health-key": "s3cret" }));
    expect(forced.headers.get("X-Health-Cache")).toBe("refresh");
    expect((await bodyOf(forced)).cached).toBeUndefined();
    expect(extractTrip).toHaveBeenCalledTimes(2);

    delete process.env.HEALTH_REFRESH_KEY;
    const after = await bodyOf(await GET(request({ "x-health-key": "s3cret" })));
    expect(after.cached).toBe(true);
  });

  it("reports not configured without calling SIE", async () => {
    configured = false;
    const GET = await loadRoute();
    const response = await GET(request());
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("public, s-maxage=60");
    expect(await bodyOf(response)).toMatchObject({ configured: false, extractOk: false, scoreOk: false });
    expect(extractTrip).not.toHaveBeenCalled();
  });
});
