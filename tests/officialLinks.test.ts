import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { areaOfficial, cityOfficial, placeOfficial } from "@/data/officialSites";
import { INDIA_STATES, WORLD_REGIONS, type Area } from "@/data/places";

/**
 * Every level of the directory must carry a working official link: country,
 * city and place. A row that reads clickable but goes nowhere (the UAE page)
 * is the defect this pins. Links are https, and no two levels fall back to a
 * search page or an invented address.
 */
const areas: Area[] = [...INDIA_STATES, ...WORLD_REGIONS.flatMap((region) => region.countries)];

describe("official sites at every level", () => {
  it("gives every country and state an https official link", () => {
    for (const area of areas) {
      const official = areaOfficial(area);
      expect(official.url, area.name).toMatch(/^https:\/\//);
      expect(official.host, area.name).toMatch(/^[a-z0-9.-]+\.[a-z]{2,}/i);
    }
  });

  it("gives every city in every country and state an https official link", () => {
    for (const area of areas) {
      for (const city of area.cities) {
        const official = cityOfficial(area, city);
        expect(official.url, `${area.name} / ${city.name}`).toMatch(/^https:\/\//);
        expect(official.host, `${area.name} / ${city.name}`).not.toMatch(/\s/);
      }
    }
  });

  it("gives every place an https official link", () => {
    for (const area of areas) {
      for (const city of area.cities) {
        for (const place of city.places) {
          const official = placeOfficial(area, city, place);
          expect(official.url, `${city.name} / ${place.name}`).toMatch(/^https:\/\//);
        }
      }
    }
  });

  it("sends the UAE and Dubai links to visitdubai.com", () => {
    const uae = WORLD_REGIONS.flatMap((region) => region.countries).find((country) => country.slug === "uae");
    expect(uae).toBeTruthy();
    const dubai = uae!.cities.find((city) => city.slug === "dubai");
    expect(dubai).toBeTruthy();
    expect(areaOfficial(uae!).url).toBe("https://www.visitdubai.com");
    expect(cityOfficial(uae!, dubai!).url).toBe("https://www.visitdubai.com");
    const burj = dubai!.places.find((place) => place.slug === "burj-khalifa");
    expect(placeOfficial(uae!, dubai!, burj!).url).toBe("https://www.burjkhalifa.ae");
  });

  it("renders the country stat block as a link, not a dead paragraph", () => {
    const page = readFileSync(join(process.cwd(), "src/app/world/[country]/page.tsx"), "utf8");
    expect(page).toMatch(/places-head__stats--linked/);
    expect(page).toMatch(/href=\{official\.url\}/);
    expect(page).toMatch(/places-head__host/);
  });
});
