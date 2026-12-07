import { describe, expect, it } from "vitest";
import { buildPlan, parsePlanRequest } from "@/lib/pricing";
import { PLAN_SCHEMA_VERSION } from "@/lib/types";
import type { PlanRequest, QuoteLegOffer } from "@/lib/types";
import { DESTINATIONS } from "@/data/destinations";

const base: PlanRequest = {
  origin: "delhi",
  destination: "agra",
  date: "2026-12-20",
  nights: 2,
  travellers: 2,
  rooms: 1,
  roundTrip: true,
  mode: "any",
  travellerType: "family",
};

const offersOf = (plan: ReturnType<typeof buildPlan>): QuoteLegOffer[] =>
  plan.legs.flatMap((leg) => leg.offers);

const collectStrings = (value: unknown, out: string[] = []): string[] => {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectStrings(v, out));
  return out;
};

describe("buildPlan is planning-only", () => {
  it("returns legs with advice and provider links, never a fare", () => {
    const plan = buildPlan(base);

    expect(plan.legs.length).toBeGreaterThanOrEqual(5);
    expect(plan.legs[0].step).toBe(1);
    expect(plan.checklist.length).toBeGreaterThan(0);

    for (const offer of offersOf(plan)) {
      expect(offer).not.toHaveProperty("price");
      expect(offer).not.toHaveProperty("duration");
      expect(offer).not.toHaveProperty("badge");
      expect(offer).not.toHaveProperty("per");
    }

    expect(plan).not.toHaveProperty("grandTotal");
    expect(plan).not.toHaveProperty("totals");
    expect(plan).not.toHaveProperty("hotels");
    expect(plan).not.toHaveProperty("mealsPerDay");
    expect(plan).not.toHaveProperty("basis");
  });

  it("never writes a price, a rating, a duration or an availability claim", () => {
    const plan = buildPlan({ ...base, mode: "car" });
    const text = JSON.stringify(plan);

    expect(text).not.toMatch(/₹/);
    expect(text).not.toMatch(/\bRs\.?\s?\d/i);
    expect(text).not.toMatch(/\$\s?\d/);
    expect(text).not.toMatch(/\b\d+\s?(?:km|mins?|minutes?|hrs?|hours?)\b/i);
    expect(text).not.toMatch(/\b(?:save|saving|cheapest|fastest|best price|seats? left|sold out|available now|held for you)\b/i);

    // "stars" / "rating" may only appear inside a sentence that denies them.
    const strings = collectStrings(plan);
    for (const value of strings) {
      if (/\b(?:stars?|rating|rated)\b/i.test(value)) {
        expect(value).toMatch(/\bno\b|\bnot\b|\bnone\b|\bnever\b/i);
      }
    }
  });

  it("only links out to https provider sites", () => {
    const plan = buildPlan(base);
    const links = offersOf(plan).flatMap((offer) => offer.links);

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.url).toMatch(/^https:\/\/[^/\s]+\.[a-z]{2,}/i);
      expect(link.url).not.toMatch(/google\.com\/search|bing\.com\/search/i);
      expect(link.label.length).toBeGreaterThan(0);
    }
  });

  it("matches the offers to the chosen mode", () => {
    const carOnly = buildPlan({ ...base, mode: "car" });
    expect(offersOf(carOnly).some((o) => o.mode === "flight")).toBe(false);

    const trainOnly = buildPlan({ ...base, mode: "train" });
    const trainModes = offersOf(trainOnly).map((o) => o.mode);
    expect(trainModes).toContain("train");
    expect(trainModes).not.toContain("flight");

    const flightOnly = buildPlan({ ...base, mode: "flight" });
    expect(offersOf(flightOnly).some((o) => o.mode === "flight")).toBe(true);
  });

  it("adds the return leg only for a round trip", () => {
    expect(buildPlan({ ...base, roundTrip: true }).legs.some((l) => l.key === "return")).toBe(true);
    expect(buildPlan({ ...base, roundTrip: false }).legs.some((l) => l.key === "return")).toBe(false);
  });

  it("plans a world trip with international airlines and no invented hotel", () => {
    const world = buildPlan({ ...base, destination: "bali" });
    const stay = world.legs.find((l) => l.key === "stay");
    expect(stay?.offers[0].links.some((l) => l.url.startsWith("https://"))).toBe(true);
    expect(world.legs.every((leg) => leg.offers.every((o) => o.mode !== "stay" || o.links.length > 0))).toBe(true);
  });

  it("never offers a coach or a car over water on the long haul", () => {
    for (const slug of ["bali", "singapore", "dubai", "maldives"]) {
      const plan = buildPlan({ ...base, destination: slug, mode: "any" });
      const modes = plan.legs
        .filter((leg) => leg.key === "long-haul")
        .flatMap((leg) => leg.offers.map((o) => o.mode));
      expect(modes, slug).not.toContain("bus");
      expect(modes, slug).not.toContain("cab");
    }
    const nepal = buildPlan({ ...base, destination: "nepal", mode: "any" });
    expect(
      nepal.legs.filter((leg) => leg.key === "long-haul").some((leg) => leg.offers.some((o) => o.mode === "bus")),
    ).toBe(true);
  });

  it("keeps route measurements out of every destination, not just Agra", () => {
    for (const destination of DESTINATIONS) {
      for (const mode of ["any", "car", "train", "bus", "flight"] as const) {
        const plan = buildPlan({ ...base, destination: destination.slug, mode });
        const text = JSON.stringify(plan);
        expect(text, `${destination.slug}/${mode}`).not.toMatch(/\b\d[\d,.]*\s?(?:km|mi)\b/i);
        expect(text, `${destination.slug}/${mode}`).not.toMatch(/\b(?:seats? left|sold out|available now|rooms? held|held for|seat is held)\b/i);
      }
    }
  });

  it("never writes a superlative, an altitude or an auto permit claim", () => {
    for (const destination of DESTINATIONS) {
      const text = JSON.stringify(buildPlan({ ...base, destination: destination.slug, mode: "any" }));
      expect(text, destination.slug).not.toMatch(/best time/i);
      expect(text, destination.slug).not.toMatch(/queen of the hills|2,206|2206/);
      expect(text, destination.slug).not.toMatch(/no permit needed/i);
    }
  });

  it("stamps the plan with the current schema version", () => {
    expect(buildPlan(base).schemaVersion).toBe(PLAN_SCHEMA_VERSION);
  });
});

describe("parsePlanRequest", () => {
  it("clamps the numbers a visitor can type and ignores retired fields", () => {
    const parsed = parsePlanRequest({
      origin: "delhi",
      destination: "agra",
      days: 400,
      nights: 0,
      travellers: 99,
      rooms: 0,
      hotelStars: 5,
      mode: "train",
      travellerType: "senior",
    });

    expect(parsed.nights).toBe(1);
    expect(parsed.travellers).toBe(20);
    expect(parsed.rooms).toBe(1);
    expect(parsed.mode).toBe("train");
    expect(parsed).not.toHaveProperty("hotelStars");
  });

  it("rejects an unknown destination or origin", () => {
    expect(() => parsePlanRequest({ origin: "delhi", destination: "atlantis" })).toThrow();
    expect(() => parsePlanRequest({ origin: "atlantis", destination: "agra" })).toThrow();
  });
});
