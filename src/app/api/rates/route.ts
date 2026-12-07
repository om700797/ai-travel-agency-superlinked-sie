import { NextResponse } from "next/server";
import { RatesFailure, getRates, type FailureCode } from "@/lib/ratesServer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NOT_AVAILABLE = "Rates are not available right now. Please try again in a little while.";

function fail(status: number, code: FailureCode) {
  return NextResponse.json(
    { error: { code, message: NOT_AVAILABLE } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  const started = Date.now();
  try {
    const table = await getRates();
    console.log(
      `[rates] ${JSON.stringify({ status: 200, ageMs: Date.now() - table.fetchedAt, latencyMs: Date.now() - started, currencies: Object.keys(table.rates).length })}`,
    );
    return NextResponse.json(table, {
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    const failure =
      error instanceof RatesFailure ? error : new RatesFailure("upstream_error", "Rates could not be read.");
    const status = failure.code === "upstream_unavailable" ? 503 : 502;
    console.log(`[rates] ${JSON.stringify({ status, code: failure.code, latencyMs: Date.now() - started })}`);
    return fail(status, failure.code);
  }
}
