import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  INDIA_STATES,
  PLACES_TOTAL,
  WORLD_COUNTRIES,
  WORLD_REGIONS,
  countPlaces,
  indiaCityBySlug,
  worldCityBySlug,
  type Area,
} from "@/data/places";

const FORBIDDEN_KEY = /price|rating|review|cost|fare|discount|counter|booked|availability/i;

function walkKeys(value: unknown, path = "$"): string[] {
  if (Array.isArray(value)) return value.flatMap((entry, index) => walkKeys(entry, `${path}[${index}]`));
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => [
      `${path}.${key}`,
      ...walkKeys(child, `${path}.${key}`),
    ]);
  }
  return [path];
}

function citySlugs(areas: Area[]): string[] {
  return areas.flatMap((area) => area.cities.map((city) => city.slug));
}

describe("places data — structure", () => {
  it("covers at least the 17 India states the brief lists", () => {
    const required = [
      "rajasthan",
      "uttar-pradesh",
      "uttarakhand",
      "himachal-pradesh",
      "jammu-and-kashmir",
      "ladakh",
      "punjab",
      "delhi",
      "maharashtra",
      "goa",
      "kerala",
      "tamil-nadu",
      "karnataka",
      "west-bengal",
      "sikkim",
      "meghalaya",
      "andaman-and-nicobar",
    ];
    const present = INDIA_STATES.map((state) => state.slug);
    for (const slug of required) expect(present).toContain(slug);
  });

  it("gives every India state 3 to 6 cities", () => {
    for (const state of INDIA_STATES) {
      expect(state.cities.length, `${state.slug} cities`).toBeGreaterThanOrEqual(3);
      expect(state.cities.length, `${state.slug} cities`).toBeLessThanOrEqual(6);
    }
  });

  it("covers the 15 world countries the brief lists", () => {
    const required = [
      "uae",
      "thailand",
      "singapore",
      "malaysia",
      "indonesia",
      "nepal",
      "sri-lanka",
      "maldives",
      "japan",
      "france",
      "italy",
      "united-kingdom",
      "usa",
      "switzerland",
      "saudi-arabia",
    ];
    const present = WORLD_COUNTRIES.map((country) => country.slug);
    for (const slug of required) expect(present).toContain(slug);
  });

  it("keeps every area, city and place non-empty", () => {
    const areas = [...INDIA_STATES, ...WORLD_COUNTRIES];
    for (const area of areas) {
      expect(area.name.trim().length, `${area.slug} name`).toBeGreaterThan(0);
      for (const city of area.cities) {
        expect(city.name.trim().length, `${area.slug}/${city.slug} name`).toBeGreaterThan(0);
        expect(city.places.length, `${area.slug}/${city.slug} places`).toBeGreaterThan(0);
        for (const place of city.places) {
          expect(place.name.trim().length, `${city.slug}/${place.slug} name`).toBeGreaterThan(0);
          expect(place.description.trim().length, `${city.slug}/${place.slug} description`).toBeGreaterThan(10);
        }
      }
    }
  });
});

describe("places data — locations resolve", () => {
  it("resolves every India place through its state and city", () => {
    for (const state of INDIA_STATES) {
      for (const city of state.cities) {
        const found = indiaCityBySlug(state.slug, city.slug);
        expect(found?.state.slug).toBe(state.slug);
        expect(found?.city.slug).toBe(city.slug);
        expect(found?.city.places.length).toBe(city.places.length);
      }
    }
  });

  it("resolves every world place through its country and city", () => {
    for (const country of WORLD_COUNTRIES) {
      for (const city of country.cities) {
        const found = worldCityBySlug(country.slug, city.slug);
        expect(found?.country.slug).toBe(country.slug);
        expect(found?.city.slug).toBe(city.slug);
      }
    }
  });

  it("does not resolve slugs that belong to another state or country", () => {
    expect(indiaCityBySlug("goa", "jaipur")).toBeUndefined();
    expect(worldCityBySlug("japan", "paris")).toBeUndefined();
    expect(indiaCityBySlug("nope", "jaipur")).toBeUndefined();
    expect(worldCityBySlug("nope", "dubai")).toBeUndefined();
  });
});

describe("places data — no duplicates", () => {
  it("has unique India state slugs and unique city slugs inside each state", () => {
    expect(new Set(INDIA_STATES.map((state) => state.slug)).size).toBe(INDIA_STATES.length);
    for (const state of INDIA_STATES) {
      expect(new Set(state.cities.map((city) => city.slug)).size, `${state.slug} cities`).toBe(state.cities.length);
    }
  });

  it("has unique world country slugs (across regions) and city slugs inside each country", () => {
    expect(new Set(WORLD_COUNTRIES.map((country) => country.slug)).size).toBe(WORLD_COUNTRIES.length);
    expect(new Set(WORLD_REGIONS.map((region) => region.slug)).size).toBe(WORLD_REGIONS.length);
    for (const country of WORLD_COUNTRIES) {
      expect(new Set(country.cities.map((city) => city.slug)).size, `${country.slug} cities`).toBe(
        country.cities.length,
      );
    }
  });

  it("has no duplicate place path and no duplicate place slug inside a city", () => {
    const paths = new Set<string>();
    const areas = [...INDIA_STATES, ...WORLD_COUNTRIES];
    for (const area of areas) {
      for (const city of area.cities) {
        const seen = new Set<string>();
        for (const place of city.places) {
          expect(seen.has(place.slug), `duplicate place ${area.slug}/${city.slug}/${place.slug}`).toBe(false);
          seen.add(place.slug);
          const path = `${area.slug}/${city.slug}/${place.slug}`;
          expect(paths.has(path), `duplicate path ${path}`).toBe(false);
          paths.add(path);
        }
      }
    }
    expect(paths.size).toBe(PLACES_TOTAL.places);
  });
});

describe("places data — editorial rules", () => {
  it("never stores a price, rating, review or counter field", () => {
    const keys = [
      ...walkKeys(INDIA_STATES),
      ...walkKeys(WORLD_REGIONS),
    ];
    const offenders = keys.filter((key) => FORBIDDEN_KEY.test(key.split(".").pop() ?? ""));
    expect(offenders).toEqual([]);
  });

  it("only uses https official links and never a placeholder", () => {
    const urls: Array<{ where: string; url: string }> = [];
    const areas = [...INDIA_STATES, ...WORLD_COUNTRIES];
    for (const area of areas) {
      if (area.officialUrl) urls.push({ where: area.slug, url: area.officialUrl });
      for (const city of area.cities) {
        for (const place of city.places) {
          if (place.officialUrl) urls.push({ where: `${area.slug}/${city.slug}/${place.slug}`, url: place.officialUrl });
        }
      }
    }
    expect(urls.length).toBeGreaterThan(10);
    for (const { where, url } of urls) {
      expect(url.startsWith("https://"), `${where} is https`).toBe(true);
      expect(url.includes(" "), `${where} has no space`).toBe(false);
      expect(url.includes("example."), `${where} is not a placeholder`).toBe(false);
    }
  });

  it("points every photo at a file that exists in public/", () => {
    const areas = [...INDIA_STATES, ...WORLD_COUNTRIES];
    for (const area of areas) {
      if (area.photo) {
        expect(area.photo.startsWith("/"), `${area.slug} photo is a public path`).toBe(true);
        expect(existsSync(join(process.cwd(), "public", area.photo)), `${area.photo} exists`).toBe(true);
      }
      for (const city of area.cities) {
        if (city.photo) {
          expect(existsSync(join(process.cwd(), "public", city.photo)), `${city.photo} exists`).toBe(true);
        }
      }
    }
  });

  it("reports counts that match the tree", () => {
    const indiaCities = INDIA_STATES.reduce((total, state) => total + state.cities.length, 0);
    const indiaPlaces = INDIA_STATES.reduce((total, state) => total + countPlaces(state), 0);
    const worldPlaces = WORLD_COUNTRIES.reduce((total, country) => total + countPlaces(country), 0);

    expect(PLACES_TOTAL.indiaStates).toBe(INDIA_STATES.length);
    expect(PLACES_TOTAL.indiaCities).toBe(indiaCities);
    expect(PLACES_TOTAL.worldCountries).toBe(WORLD_COUNTRIES.length);
    expect(PLACES_TOTAL.worldCities).toBe(citySlugs(WORLD_COUNTRIES).length);
    expect(PLACES_TOTAL.places).toBe(indiaPlaces + worldPlaces);
  });
});
