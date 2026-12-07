import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/flight-status/route";

function call(search = "") {
  return GET(new Request(`http://localhost/api/flight-status${search}`));
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.AVIATIONSTACK_ACCESS_KEY;
});

describe("flight status route", () => {
  it("answers 503 with a clear message when the key is missing", async () => {
    delete process.env.AVIATIONSTACK_ACCESS_KEY;
    const response = await call("?flight=AI101");
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error.code).toBe("not_configured");
    expect(body.error.message).toBe("Live flight status is not configured yet.");
    expect(body.flights).toBeUndefined();
  });

  it("rejects a bad flight number without calling the provider", async () => {
    process.env.AVIATIONSTACK_ACCESS_KEY = "unit-test-key";
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const response = await call("?flight=NOT-A-FLIGHT");
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("invalid_flight_number");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a half-filled airport pair", async () => {
    process.env.AVIATIONSTACK_ACCESS_KEY = "unit-test-key";
    const response = await call("?from=DEL");
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("invalid_airport");
  });

  it("calls Aviationstack server-side with the key and normalises the answer", async () => {
    process.env.AVIATIONSTACK_ACCESS_KEY = "unit-test-key";
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL) =>
      new Response(
        JSON.stringify({
          data: [
            {
              flight_date: "2026-11-28",
              flight_status: "active",
              airline: { name: "Air India" },
              flight: { iata: "AI101", number: "101" },
              departure: {
                airport: "Indira Gandhi International",
                iata: "DEL",
                scheduled: "2026-11-28T02:10:00+00:00",
                terminal: "3",
                gate: "12A",
                delay: 15,
              },
              arrival: {
                airport: "Chhatrapati Shivaji Maharaj International",
                iata: "BOM",
                scheduled: "2026-11-28T04:20:00+00:00",
                terminal: "2",
                gate: null,
                delay: null,
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchSpy);

    const response = await call("?flight=AI101");
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.flights).toHaveLength(1);
    expect(body.flights[0]).toMatchObject({
      airline: "Air India",
      flightNumber: "AI101",
      status: "active",
      departure: { iata: "DEL", delayMinutes: 15 },
      arrival: { iata: "BOM" },
    });

    const requested = new URL(String(fetchSpy.mock.calls[0][0]));
    expect(requested.origin + requested.pathname).toBe("https://api.aviationstack.com/v1/flights");
    expect(requested.searchParams.get("access_key")).toBe("unit-test-key");
    expect(requested.searchParams.get("flight_iata")).toBe("AI101");
    expect(JSON.stringify(body)).not.toContain("unit-test-key");
  });
});
