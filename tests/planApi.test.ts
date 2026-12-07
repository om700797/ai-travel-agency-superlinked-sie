import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PLAN_SCHEMA_VERSION } from "@/lib/types";

vi.mock("next/server", () => {
  class NextResponse extends Response {
    static json(body: unknown, init?: ResponseInit) {
      return new NextResponse(JSON.stringify(body), {
        ...init,
        headers: { "content-type": "application/json", ...(init?.headers as Record<string, string>) },
      });
    }
  }
  return { NextResponse };
});

/** Anything a planning-only page may never say, whatever the input. */
const FORBIDDEN =
  /one booking covers|best route|fixed,? written rate|prepaid|app cab|pre-booked|vistara|rooms? held|savings|\u20b9|\bper night\b|\d+\s?stars?\b/i;

const collectStrings = (value: unknown, out: string[] = []): string[] => {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectStrings(item, out));
  return out;
};

const BODY = {
  origin: "delhi",
  destination: "shimla",
  date: "2026-12-20",
  nights: 3,
  travellers: 2,
  rooms: 1,
  roundTrip: true,
  mode: "any",
  travellerType: "family",
};

let tempDir = "";
let originalCwd = "";
let post: (request: Request) => Promise<Response>;
let download: (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>;

beforeAll(async () => {
  originalCwd = process.cwd();
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "plan-api-"));
  process.chdir(tempDir);
  ({ POST: post } = await import("@/app/api/plan/route"));
  ({ GET: download } = await import("@/app/api/itinerary/[id]/download/route"));
});

afterAll(async () => {
  process.chdir(originalCwd);
  await fs.rm(tempDir, { recursive: true, force: true });
});

const submit = (body: unknown) =>
  post(new Request("http://127.0.0.1/api/plan", { method: "POST", body: JSON.stringify(body) }));

const fetchDownload = (id: string) => download(new Request(`http://127.0.0.1/api/itinerary/${id}/download`), {
  params: Promise.resolve({ id }),
});

describe("POST /api/plan", () => {
  it("persists a planning-only plan and answers 201", async () => {
    const response = await submit(BODY);
    expect(response.status).toBe(201);

    const { plan } = await response.json();
    expect(plan.schemaVersion).toBe(PLAN_SCHEMA_VERSION);
    expect(plan.id).toMatch(/^plan_[0-9a-f]+$/);
    expect(plan.date).toBe("2026-12-20");
    expect(plan.request.nights).toBe(3);

    const stored = JSON.parse(await fs.readFile(path.join(tempDir, ".data", "plans.json"), "utf8"));
    expect(stored.some((entry: { id: string }) => entry.id === plan.id)).toBe(true);
  });

  it("never puts a supplier claim in the plan it returns", async () => {
    const { plan } = await (await submit(BODY)).json();
    for (const value of collectStrings(plan)) {
      expect(value, value).not.toMatch(FORBIDDEN);
    }
  });

  it("rejects a body that is not JSON with 400", async () => {
    const response = await post(
      new Request("http://127.0.0.1/api/plan", { method: "POST", body: "{not json" }),
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("invalid_json");
  });

  it("rejects an unknown destination with a structured 400", async () => {
    const response = await submit({ ...BODY, destination: "atlantis" });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("invalid_input");
    expect(body.error.message).toMatch(/destination/i);
  });
});

describe("GET /api/itinerary/[id]/download", () => {
  it("serves the same plan with the user's inputs and no supplier claims", async () => {
    const { plan } = await (await submit(BODY)).json();
    const response = await fetchDownload(plan.id);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain(`itinerary-${plan.id}.html`);
    const html = await response.text();

    expect(html).toContain("3 nights");
    expect(html).toContain("2 traveller(s)");
    expect(html).toContain("In Shimla");
    expect(html).toContain("Planning only.");
    for (const value of collectStrings(plan)) {
      expect(html).not.toContain(value.match(FORBIDDEN)?.[0] ?? "__never__");
    }
    expect(html).not.toMatch(FORBIDDEN);
  });

  it("refuses a legacy stored plan that still carries synthetic claims", async () => {
    const legacy = {
      id: "plan_8ebd6fcc",
      schemaVersion: 2,
      createdAt: "2026-12-01T05:00:46.000Z",
      request: BODY,
      originName: "Delhi NCR",
      destinationName: "Shimla",
      destinationSlug: "shimla",
      date: "2026-12-01",
      legs: [
        {
          step: 3,
          key: "long-haul",
          title: "Drive",
          from: "Delhi",
          to: "Shimla",
          description: "One booking covers the whole group.",
          advice: ["Fixed, written rate at the counter."],
          offers: [{ id: "x", mode: "cab", title: "Vistara", operator: "Ola, Uber", detail: "", links: [] }],
        },
      ],
      checklist: [],
      notes: [],
    };
    await fs.mkdir(path.join(tempDir, ".data"), { recursive: true });
    await fs.writeFile(path.join(tempDir, ".data", "plans.json"), JSON.stringify([legacy]), "utf8");

    const response = await fetchDownload("plan_8ebd6fcc");
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("not_found");
  });

  it("answers 404 for an id that is not stored", async () => {
    const response = await fetchDownload("plan_00000000");
    expect(response.status).toBe(404);
  });
});
