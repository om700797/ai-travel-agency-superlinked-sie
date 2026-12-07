import { NextResponse } from "next/server";
import { IntegrationError, errorBody } from "@/lib/integrations/errors";
import { validateFlightSearch, searchFlights } from "@/lib/integrations/flightSupplier";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const started = Date.now();
  try {
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      throw new IntegrationError("bad_request");
    }

    const input = validateFlightSearch(payload);
    const result = await searchFlights(input);

    console.log(
      `[integrations.flights] ${JSON.stringify({
        route: "/api/integrations/flights/search",
        status: 200,
        mode: result.mode,
        offers: result.offers.length,
        latencyMs: Date.now() - started,
      })}`,
    );

    return NextResponse.json(
      {
        mode: result.mode,
        configured: result.configured,
        bookable: false,
        offers: result.offers,
        checkedAt: result.checkedAt,
      },
      { status: 200, headers: { "Cache-Control": "no-store", "X-Integration-Mode": result.mode } },
    );
  } catch (error) {
    const failure = error instanceof IntegrationError ? error : new IntegrationError("provider_error");
    console.log(
      `[integrations.flights] ${JSON.stringify({
        route: "/api/integrations/flights/search",
        status: failure.status,
        code: failure.code,
        latencyMs: Date.now() - started,
      })}`,
    );
    return NextResponse.json(errorBody(failure), {
      status: failure.status,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
