import { NextResponse } from "next/server";
import type { PlanRequest } from "@/lib/types";
import { buildPlan, parsePlanRequest } from "@/lib/pricing";
import { savePlan } from "@/lib/store";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "invalid_json", message: "Send a JSON body." } }, { status: 400 });
  }

  let req: PlanRequest;
  try {
    req = parsePlanRequest(body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid plan request";
    return NextResponse.json({ error: { code: "invalid_input", message } }, { status: 400 });
  }

  try {
    const plan = buildPlan(req);
    await savePlan(plan);
    return NextResponse.json({ plan }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not build the plan";
    return NextResponse.json({ error: { code: "plan_failed", message } }, { status: 400 });
  }
}
