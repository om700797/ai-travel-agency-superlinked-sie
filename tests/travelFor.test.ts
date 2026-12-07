import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDIA_STATES, WORLD_REGIONS } from "@/data/places";
import { TRAVEL_CATEGORIES, resolvePick, resolvedPicks } from "@/data/travelFor";
import en from "@/i18n/messages/en.json";
import hi from "@/i18n/messages/hi.json";

const indiaPlaceAnchors = new Set<string>();
for (const state of INDIA_STATES) {
  for (const city of state.cities) {
    for (const place of city.places) {
      indiaPlaceAnchors.add(`/india/${state.slug}/${city.slug}#india-${city.slug}-${place.slug}`);
    }
  }
}

const worldPlaceAnchors = new Set<string>();
for (const region of WORLD_REGIONS) {
  for (const country of region.countries) {
    for (const city of country.cities) {
      for (const place of city.places) {
        worldPlaceAnchors.add(`/world/${country.slug}#world-${city.slug}-${place.slug}`);
      }
    }
  }
}

const SLUGS = [
  "seniors",
  "couples",
  "honeymoon",
  "students",
  "business",
  "families",
  "solo",
  "adventure",
  "women-solo",
  "budget",
] as const;

describe("traveller categories", () => {
  it("ships the ten requested categories with url-safe slugs", () => {
    expect(TRAVEL_CATEGORIES.map((category) => category.slug)).toEqual([...SLUGS]);
    for (const slug of SLUGS) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("resolves every pick to a place that exists in places.ts", () => {
    for (const category of TRAVEL_CATEGORIES) {
      for (const pick of category.picks) {
        expect(resolvePick(pick), `${category.slug} -> ${JSON.stringify(pick.ref)}`).toBeTruthy();
      }
    }
  });

  it("links each pick to a real place anchor on the India or World pages", () => {
    for (const category of TRAVEL_CATEGORIES) {
      for (const pick of resolvedPicks(category)) {
        const known = pick.href.startsWith("/india/") ? indiaPlaceAnchors : worldPlaceAnchors;
        expect(known.has(pick.href), `${category.slug} -> ${pick.href}`).toBe(true);
      }
    }
  });

  it("gives every category ten picks, a mix of India and the world", () => {
    for (const category of TRAVEL_CATEGORIES) {
      const picks = resolvedPicks(category);
      expect(picks.length, category.slug).toBe(10);
      const india = picks.filter((pick) => pick.scope === "india").length;
      const world = picks.filter((pick) => pick.scope === "world").length;
      expect(india, category.slug).toBeGreaterThanOrEqual(5);
      expect(world, category.slug).toBeGreaterThanOrEqual(2);
      expect(new Set(picks.map((pick) => pick.key)).size, category.slug).toBe(10);
    }
  });

  it("writes one short factual line per pick and no fabricated claim", () => {
    for (const category of TRAVEL_CATEGORIES) {
      for (const pick of category.picks) {
        expect(pick.why.trim().length, category.slug).toBeGreaterThan(20);
        expect(pick.why.trim().endsWith("."), `${category.slug}: ${pick.why}`).toBe(true);
      }
    }
    const text = JSON.stringify(TRAVEL_CATEGORIES);
    expect(text).not.toMatch(/₹|€|\$|\bper night\b|\bper person\b|\d\/5|\bstars?\b|\breviews?\b|\bbest\b|\bcheapest\b|\btop rated\b/i);
  });

  it("stores only references and prose — no price, rating, counter or photo field", () => {
    const allowed = new Set(["slug", "icon", "picks", "insurance", "planSteps"]);
    for (const category of TRAVEL_CATEGORIES) {
      for (const key of Object.keys(category)) expect(allowed.has(key), `${category.slug}.${key}`).toBe(true);
      for (const pick of category.picks) {
        expect(Object.keys(pick).sort(), category.slug).toEqual(["ref", "why"]);
      }
    }
  });

  it("keeps official links https-only, or absent", () => {
    for (const category of TRAVEL_CATEGORIES) {
      for (const pick of resolvedPicks(category)) {
        if (!pick.officialUrl) continue;
        expect(pick.officialUrl.startsWith("https://"), `${category.slug} ${pick.officialUrl}`).toBe(true);
      }
    }
  });

  it("points no pick at a Wikipedia, booking or aggregator URL", () => {
    for (const category of TRAVEL_CATEGORIES) {
      for (const pick of resolvedPicks(category)) {
        if (!pick.officialUrl) continue;
        const host = new URL(pick.officialUrl).hostname;
        expect(host, pick.officialUrl).not.toMatch(/wikipedia|tripadvisor|booking\.com|makemytrip|ixigo|yatra/i);
      }
    }
  });

  it("flags travel insurance on seniors and business only", () => {
    const flagged = TRAVEL_CATEGORIES.filter((category) => category.insurance).map((category) => category.slug);
    expect(flagged.sort()).toEqual(["business", "seniors"]);
  });

  it("gives honeymoon a five-step plan and no other category a plan", () => {
    for (const category of TRAVEL_CATEGORIES) {
      if (category.slug === "honeymoon") expect(category.planSteps).toBe(5);
      else expect(category.planSteps, category.slug).toBeUndefined();
    }
  });

  it("adds no photo to either travel-for page", () => {
    for (const path of ["../src/app/travel-for/page.tsx", "../src/app/travel-for/[slug]/page.tsx"]) {
      const source = readFileSync(new URL(path, import.meta.url), "utf8");
      expect(source).not.toContain("PhotoImage");
      expect(source).not.toMatch(/public\/stock/);
    }
  });
});

describe("traveller category labels", () => {
  it("ships English and Hindi copy for every page string", () => {
    const keys = [
      "header.travelFor",
      "travelFor.title",
      "travelFor.eyebrow",
      "travelFor.lede",
      "travelFor.disclaimer",
      "travelFor.listLabel",
      "travelFor.categoryLabel",
      "travelFor.planningLabel",
      "travelFor.picksLabel",
      "travelFor.openCategory",
      "travelFor.openPlace",
      "travelFor.allCategories",
      "travelFor.insuranceTitle",
      "travelFor.insuranceLink",
      "travelFor.planLabel",
      "travelFor.planStep",
      "travelFor.planNote",
      "travelFor.railTitle",
      "travelFor.railLede",
      "travelFor.railAll",
    ];
    for (const key of keys) {
      expect(en[key as keyof typeof en], `en ${key}`).toBeTruthy();
      expect(hi[key as keyof typeof hi], `hi ${key}`).toBeTruthy();
    }
  });

  it("names and introduces every category in both languages", () => {
    for (const category of TRAVEL_CATEGORIES) {
      for (const suffix of ["name", "tagline", "tip.0", "tip.1", "tip.2"]) {
        const key = `travelFor.cat.${category.slug}.${suffix}` as keyof typeof en;
        expect(en[key], `en ${key}`).toBeTruthy();
        expect(hi[key], `hi ${key}`).toBeTruthy();
      }
      if (category.insurance) {
        const key = `travelFor.cat.${category.slug}.insurance` as keyof typeof en;
        expect(en[key], `en ${key}`).toBeTruthy();
        expect(hi[key], `hi ${key}`).toBeTruthy();
      }
      if (category.slug === "honeymoon") {
        for (let index = 0; index < (category.planSteps ?? 0); index += 1) {
          const key = `travelFor.cat.honeymoon.plan.${index}` as keyof typeof en;
          expect(en[key], `en ${key}`).toBeTruthy();
          expect(hi[key], `hi ${key}`).toBeTruthy();
        }
      }
    }
  });
});
