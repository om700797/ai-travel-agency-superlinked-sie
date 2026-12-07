import { NextResponse } from "next/server";
import { flightConfig } from "@/lib/integrations/flightSupplier";
import { upiConfig } from "@/lib/integrations/upi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * What the server side is actually wired to. Booleans only — no key, no host,
 * no secret fragment — so the page and the operator can tell whether a provider
 * is connected without leaking configuration.
 */
export async function GET() {
  const flights = flightConfig();
  const upi = upiConfig();
  return NextResponse.json(
    {
      flights: { configured: flights.configured, mode: flights.configured ? flights.mode : "sandbox" },
      upi: { configured: upi.configured, mode: "sandbox" },
      payments: { live: false, note: "No live charge path exists in this build." },
      checkedAt: new Date().toISOString(),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
