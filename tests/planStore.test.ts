import { describe, expect, it } from "vitest";
import { planFromStored } from "@/lib/store";
import { buildPlan } from "@/lib/pricing";
import { PLAN_SCHEMA_VERSION, type PlanRequest } from "@/lib/types";
import { withoutMeasurements } from "@/lib/format";

const base: PlanRequest = {
  origin: "delhi",
  destination: "shimla",
  date: "2026-12-22",
  nights: 4,
  travellers: 2,
  rooms: 1,
  roundTrip: true,
  mode: "any",
  travellerType: "family",
};

const legacyPlan = {
  id: "plan_legacy",
  createdAt: "2026-11-20T10:00:00.000Z",
  request: base,
  originName: "Delhi",
  destinationName: "Shimla",
  destinationSlug: "shimla",
  date: "2026-12-22",
  grandTotal: 48200,
  savings: 0.1,
  legs: [
    {
      step: 1,
      key: "outbound",
      title: "Delhi to Shimla",
      from: "Delhi",
      to: "Shimla",
      description: "IndiGo 6E-234, dep 07:10, 1h 25m, 2,140 km",
      advice: ["Seats held for 20 minutes"],
      offers: [
        {
          id: "outbound-1",
          mode: "flight",
          title: "IndiGo 6E-234",
          operator: "IndiGo",
          detail: "07:10 departure, 08:35 arrival, 1h 25m",
          price: 5400,
          badge: "Cheapest",
          roomsHeld: 2,
          links: [{ label: "IndiGo", url: "https://www.goindigo.in" }],
        },
      ],
    },
  ],
  roomsHeld: 2,
  checklist: ["Carry a photo ID"],
  notes: ["Fares are checked on the provider site"],
};

describe("planFromStored", () => {
  it("refuses a plan written before the planning-only contract", () => {
    expect(planFromStored(legacyPlan)).toBeNull();
    expect(planFromStored({ ...legacyPlan, schemaVersion: PLAN_SCHEMA_VERSION - 1 })).toBeNull();
  });

  it("refuses the pre-fix records that baked old claims into their own text", () => {
    const preFix = {
      ...legacyPlan,
      schemaVersion: PLAN_SCHEMA_VERSION - 1,
      legs: [
        {
          ...legacyPlan.legs[0],
          description: "The Queen of the Hills at 2,206 m. Mall Road for the evening.",
          advice: ["Check the weather before the drive"],
        },
      ],
      checklist: ["Carry a photo ID", "No permit needed for Indian nationals", "Best time for Shimla: March to June"],
    };
    expect(planFromStored(preFix)).toBeNull();
  });

  it("cannot publish an old claim even inside a current-version record", () => {
    const stored = {
      ...legacyPlan,
      schemaVersion: PLAN_SCHEMA_VERSION,
      legs: [
        {
          ...legacyPlan.legs[0],
          description: "Best route via Kufri, 16 km. Mall Road for the evening.",
          advice: ["Best time for Shimla: March to June", "Carry a warm layer for the evening"],
        },
      ],
      checklist: ["No permit needed for Indian nationals", "Carry a photo ID"],
      notes: ["One booking covers the whole group"],
    };
    const plan = planFromStored(stored);
    expect(plan).not.toBeNull();

    const text = JSON.stringify(plan);
    expect(text).not.toMatch(/best time|best route|permit|one booking|16 km|queen of the hills/i);
    expect(plan?.legs[0].advice).toEqual(["Carry a warm layer for the evening"]);
    expect(plan?.checklist).toEqual(["Carry a photo ID"]);
    expect(plan?.notes).toEqual([]);
    expect(plan?.legs[0].description).toBe("");
  });

  it("drops every field the planner may not publish", () => {
    const stored = {
      ...legacyPlan,
      schemaVersion: PLAN_SCHEMA_VERSION,
      legs: [
        {
          ...legacyPlan.legs[0],
          description: "Morning departure for the hills",
          advice: ["Carry a light jacket"],
        },
      ],
    };
    const plan = planFromStored(stored);
    expect(plan).not.toBeNull();

    const text = JSON.stringify(plan);
    expect(text).not.toMatch(/price|grandTotal|savings|badge|roomsHeld|cheapest|held/i);
    expect(plan?.legs[0].offers[0]).not.toHaveProperty("price");
    expect(plan?.legs[0].offers[0]).not.toHaveProperty("badge");
    expect(plan?.legs[0].offers[0]).not.toHaveProperty("roomsHeld");
    expect(plan?.legs[0].advice[0]).toBe("Carry a light jacket");
  });

  it("round-trips a plan this build produced, minus nothing it needs", () => {
    const plan = buildPlan(base);
    const restored = planFromStored(JSON.parse(JSON.stringify(plan)));

    expect(restored?.id).toBe(plan.id);
    expect(restored?.legs.length).toBe(plan.legs.length);
    expect(restored?.legs[0].offers[0].links).toEqual(plan.legs[0].offers[0].links);
  });

  it("rejects junk instead of rendering it", () => {
    expect(planFromStored(null)).toBeNull();
    expect(planFromStored("plan")).toBeNull();
    expect(planFromStored({ ...legacyPlan, schemaVersion: PLAN_SCHEMA_VERSION, request: { mode: "teleport" } })).toBeNull();
  });
});

describe("withoutMeasurements", () => {
  it("removes a distance or a travel time but keeps the advice", () => {
    expect(withoutMeasurements("Morning drive to Kufri (16 km), pony ride optional.")).toBe(
      "Morning drive to Kufri, pony ride optional.",
    );
    expect(withoutMeasurements("Drive 190 km, overnight Barkot.")).toBe("Drive, overnight Barkot.");
    expect(withoutMeasurements("A 45 mins walk to the temple.")).toBe("A walk to the temple.");
    expect(withoutMeasurements("Evening aarti, overnight stay.")).toBe("Evening aarti, overnight stay.");
  });

  it("removes an altitude in metres or feet but keeps the advice", () => {
    expect(withoutMeasurements("The Queen of the Hills at 2,206 m. Mall Road for the evening.")).toBe(
      "The Queen of the Hills at. Mall Road for the evening.",
    );
    expect(withoutMeasurements("Viewpoint sits 8,000 feet above the valley.")).toBe(
      "Viewpoint sits above the valley.",
    );
  });

  it("leaves a sentence with no numbers untouched", () => {
    const line = "Sunrise at the ridge, then a slow breakfast on Mall Road.";
    expect(withoutMeasurements(line)).toBe(line);
  });
});
