import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { POST as flightsSearch } from "@/app/api/integrations/flights/search/route";
import { POST as upiIntents } from "@/app/api/integrations/upi/intents/route";
import { GET as integrationStatus } from "@/app/api/integrations/status/route";
import { POST as flightsWebhook } from "@/app/api/webhooks/flights/route";
import { POST as upiWebhook } from "@/app/api/webhooks/upi/route";
import { signPayload } from "@/lib/integrations/webhook";
import { validateFlightSearch } from "@/lib/integrations/flightSupplier";
import { validateUpiIntent } from "@/lib/integrations/upi";

const ENV_KEYS = [
  "FLIGHT_SUPPLIER_BASE_URL",
  "FLIGHT_SUPPLIER_API_KEY",
  "FLIGHT_SUPPLIER_MODE",
  "UPI_SANDBOX_BASE_URL",
  "UPI_SANDBOX_KEY",
  "UPI_MERCHANT_VPA",
  "FLIGHT_WEBHOOK_SECRET",
  "UPI_WEBHOOK_SECRET",
];

let storeDir = "";
const saved: Record<string, string | undefined> = {};

beforeEach(async () => {
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  storeDir = await fs.mkdtemp(path.join(os.tmpdir(), "integrations-"));
  process.env.INTEGRATIONS_STORE_DIR = storeDir;
});

afterEach(async () => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  delete process.env.INTEGRATIONS_STORE_DIR;
  await fs.rm(storeDir, { recursive: true, force: true });
  vi.unstubAllGlobals();
});

function jsonRequest(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const flightBody = {
  origin: "DEL",
  destination: "DXB",
  departureDate: "2026-12-20",
  adults: 1,
  children: 0,
  cabin: "economy",
};

describe("flight adapter without credentials", () => {
  it("answers not_configured and invents no inventory", async () => {
    const response = await flightsSearch(jsonRequest("http://local/api/integrations/flights/search", flightBody));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error.code).toBe("not_configured");
    expect(body).not.toHaveProperty("offers");
    expect(JSON.stringify(body)).not.toMatch(/INR|amountMinor/);
  });

  it("reports configuration state without leaking values", async () => {
    const response = await integrationStatus();
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.flights).toEqual({ configured: false, mode: "sandbox" });
    expect(body.upi).toEqual({ configured: false, mode: "sandbox" });
    expect(body.payments.live).toBe(false);
    expect(JSON.stringify(body)).not.toMatch(/baseUrl|apiKey|vpa|secret/i);
  });
});

describe("flight search validation", () => {
  it("rejects a non-IATA airport with a field error", () => {
    expect(() => validateFlightSearch({ ...flightBody, origin: "Delhi" })).toThrowError(/check the fields/i);
  });

  it("rejects the same origin and destination", () => {
    expect(() => validateFlightSearch({ ...flightBody, destination: "DEL" })).toThrow();
  });

  it("rejects a return date before departure", () => {
    expect(() => validateFlightSearch({ ...flightBody, returnDate: "2026-12-01" })).toThrow();
  });

  it("rejects more than nine travellers", () => {
    expect(() => validateFlightSearch({ ...flightBody, adults: 9, children: 1 })).toThrow();
  });
});

describe("flight adapter with a sandbox supplier", () => {
  beforeEach(() => {
    process.env.FLIGHT_SUPPLIER_BASE_URL = "https://supplier.sandbox.example";
    process.env.FLIGHT_SUPPLIER_API_KEY = "test-key";
    process.env.FLIGHT_SUPPLIER_MODE = "sandbox";
  });

  it("normalises offers, stamps them sandbox and never bookable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            offers: [
              {
                id: "ofr_1",
                supplier: "sandbox-air",
                cabin: "economy",
                price: { amountMinor: 1845000, currency: "INR" },
                segments: [
                  { marketingCarrier: "AI", flightNumber: "AI915", origin: "DEL", departureAt: "2026-12-20T04:10:00Z" },
                  { destination: "DXB", arrivalAt: "2026-12-20T06:40:00Z" },
                ],
              },
              // No price -> dropped, never defaulted to zero.
              {
                id: "ofr_2",
                price: {},
                segments: [{ origin: "DEL", departureAt: "2026-12-20T09:00:00Z" }],
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const response = await flightsSearch(jsonRequest("http://local/api/integrations/flights/search", flightBody));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.mode).toBe("sandbox");
    expect(body.bookable).toBe(false);
    expect(body.offers).toHaveLength(1);
    expect(body.offers[0]).toMatchObject({
      offerId: "ofr_1",
      airlineCode: "AI",
      origin: "DEL",
      destination: "DXB",
      fare: { amountMinor: 1845000, currency: "INR" },
      sandbox: true,
      bookable: false,
    });
  });

  it("maps an upstream 500 to provider_unavailable after retries", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 500, headers: { "retry-after": "0" } }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await flightsSearch(jsonRequest("http://local/api/integrations/flights/search", flightBody));
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("provider_unavailable");
    expect(fetchMock.mock.calls.length).toBeGreaterThan(1);
  }, 20000);

  it("treats an upstream 401 as provider_error without retrying", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await flightsSearch(jsonRequest("http://local/api/integrations/flights/search", flightBody));
    expect(response.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("UPI sandbox intents", () => {
  const intent = { amountMinor: 149900, currency: "INR", reference: "trip-agra-0001" };

  it("requires an Idempotency-Key", async () => {
    const response = await upiIntents(jsonRequest("http://local/api/integrations/upi/intents", intent));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("idempotency_key_required");
  });

  it("rejects float rupees and a non-INR currency", () => {
    expect(() => validateUpiIntent({ amountMinor: 1499.5, currency: "INR", reference: "trip-agra-0001" })).toThrow();
    expect(() => validateUpiIntent({ amountMinor: 149900, currency: "USD", reference: "trip-agra-0001" })).toThrow();
    expect(() => validateUpiIntent({ amountMinor: -1, currency: "INR", reference: "trip-agra-0001" })).toThrow();
  });

  it("answers not_configured when the sandbox PSP is absent", async () => {
    const response = await upiIntents(
      jsonRequest("http://local/api/integrations/upi/intents", intent, { "idempotency-key": "intent-key-0001" }),
    );
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("not_configured");
  });

  it("creates once, then replays the same intent for a repeated key", async () => {
    process.env.UPI_SANDBOX_BASE_URL = "https://psp.sandbox.example";
    process.env.UPI_SANDBOX_KEY = "test-key";
    process.env.UPI_MERCHANT_VPA = "merchant@sandbox";
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ intentId: "int_123", status: "pending" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const headers = { "idempotency-key": "intent-key-0001" };
    const first = await upiIntents(jsonRequest("http://local/api/integrations/upi/intents", intent, headers));
    expect(first.status).toBe(201);
    const firstBody = await first.json();
    expect(firstBody.intent).toMatchObject({ intentId: "int_123", sandbox: true, payeeVpa: "merchant@sandbox" });
    expect(firstBody.bookable).toBe(false);

    const second = await upiIntents(jsonRequest("http://local/api/integrations/upi/intents", intent, headers));
    expect(second.status).toBe(201);
    expect(second.headers.get("idempotency-replayed")).toBe("true");
    expect(await second.json()).toEqual(firstBody);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses the same key with a different body", async () => {
    process.env.UPI_SANDBOX_BASE_URL = "https://psp.sandbox.example";
    process.env.UPI_SANDBOX_KEY = "test-key";
    process.env.UPI_MERCHANT_VPA = "merchant@sandbox";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ intentId: "int_123", status: "pending" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    const headers = { "idempotency-key": "intent-key-0002" };
    await upiIntents(jsonRequest("http://local/api/integrations/upi/intents", intent, headers));
    const conflicting = await upiIntents(
      jsonRequest("http://local/api/integrations/upi/intents", { ...intent, amountMinor: 9900 }, headers),
    );
    expect(conflicting.status).toBe(409);
    expect((await conflicting.json()).error.code).toBe("idempotency_conflict");
  });
});

describe("signed webhooks", () => {
  const event = { id: "evt_9001", type: "intent.paid", data: { intentId: "int_123" } };

  async function send(route: typeof flightsWebhook, body: string, signature: string | null) {
    return route(
      new Request("http://local/webhook", {
        method: "POST",
        headers: { "content-type": "application/json", ...(signature ? { "x-signature": signature } : {}) },
        body,
      }),
    );
  }

  it("rejects a call with no secret configured", async () => {
    const body = JSON.stringify(event);
    const signature = signPayload("anything", body, Math.floor(Date.now() / 1000));
    const response = await send(flightsWebhook, body, signature);
    expect(response.status).toBe(401);
  });

  it("rejects a forged signature", async () => {
    process.env.FLIGHT_WEBHOOK_SECRET = "whsec_test";
    const body = JSON.stringify(event);
    const response = await send(flightsWebhook, body, signPayload("wrong-secret", body, Math.floor(Date.now() / 1000)));
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("signature_invalid");
  });

  it("rejects a stale timestamp even with a valid signature", async () => {
    process.env.FLIGHT_WEBHOOK_SECRET = "whsec_test";
    const body = JSON.stringify(event);
    const signature = signPayload("whsec_test", body, Math.floor(Date.now() / 1000) - 3600);
    const response = await send(flightsWebhook, body, signature);
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("timestamp_invalid");
  });

  it("accepts a valid signature and de-duplicates the event id", async () => {
    process.env.FLIGHT_WEBHOOK_SECRET = "whsec_test";
    const body = JSON.stringify(event);
    const signature = signPayload("whsec_test", body, Math.floor(Date.now() / 1000));

    const first = await send(flightsWebhook, body, signature);
    expect(first.status).toBe(200);
    expect((await first.json()).eventId).toBe("evt_9001");

    const again = await send(flightsWebhook, body, signature);
    expect(again.status).toBe(200);
    expect(again.headers.get("idempotency-replayed")).toBe("true");
  });

  it("requires data.intentId on the UPI webhook", async () => {
    process.env.UPI_WEBHOOK_SECRET = "whsec_upi";
    const body = JSON.stringify({ id: "evt_1", type: "intent.paid", data: {} });
    const signature = signPayload("whsec_upi", body, Math.floor(Date.now() / 1000));
    const response = await send(upiWebhook, body, signature);
    expect(response.status).toBe(422);
  });

  it("accepts a UPI settlement event", async () => {
    process.env.UPI_WEBHOOK_SECRET = "whsec_upi";
    const body = JSON.stringify(event);
    const signature = signPayload("whsec_upi", body, Math.floor(Date.now() / 1000));
    const response = await send(upiWebhook, body, signature);
    expect(response.status).toBe(200);
    expect((await response.json()).intentId).toBe("int_123");
  });
});
