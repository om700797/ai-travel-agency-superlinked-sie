import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INDIA_STATES, WORLD_REGIONS } from "@/data/places";
import { attractionVideo, embedSrc } from "@/data/attractionVideos";

/**
 * The two landmark trails the site links to, end to end:
 *   home → World → UAE → Dubai → Burj Khalifa
 *   home → India → Agra → Taj Mahal
 * Each hop has to be a real href with a real target, or the last one lands on
 * the top of a page instead of the place.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const DIRECTORY = read("src/components/PlacesDirectory.tsx");
const HERO = read("src/components/HomeRegionHero.tsx");
const COUNTRY_PAGE = read("src/app/world/[country]/page.tsx");
const CITY_PAGE = read("src/app/india/[state]/[city]/page.tsx");
const PLAYER = read("src/components/AttractionVideo.tsx");

describe("world landmark trail", () => {
  const uae = WORLD_REGIONS.flatMap((r) => r.countries).find((c) => c.slug === "uae");

  it("resolves UAE → Dubai → Burj Khalifa in the data", () => {
    expect(uae, "uae country").toBeTruthy();
    const dubai = uae!.cities.find((c) => c.slug === "dubai");
    expect(dubai, "dubai city").toBeTruthy();
    expect(dubai!.places.map((p) => p.slug)).toContain("burj-khalifa");
  });

  it("anchors the city block and the place with the ids the links use", () => {
    expect(DIRECTORY).toContain("id={`city-${city.slug}`}");
    expect(DIRECTORY).toMatch(/idPrefix=\{`world-\$\{city\.slug\}`\}/);
    expect(DIRECTORY).toContain("id={`${idPrefix}-${place.slug}`}");
  });

  it("offers a jump link per city on the country page", () => {
    expect(COUNTRY_PAGE).toContain("href={`#city-${city.slug}`}");
    expect(COUNTRY_PAGE).toContain("places-jump");
  });

  it("sends the home world card to the Dubai block, not the top of the country", () => {
    expect(HERO).toContain("href={`/world/${city.countrySlug}#city-${city.citySlug}`}");
    expect(HERO).toContain("citySlug: city.slug");
  });

  it("keeps every world city reachable from the home rail", () => {
    const cities = WORLD_REGIONS.flatMap((r) => r.countries.flatMap((c) => c.cities));
    expect(cities.length).toBeGreaterThan(0);
    for (const city of cities) expect(city.slug, city.name).toMatch(/^[a-z0-9-]+$/);
  });
});

describe("india landmark trail", () => {
  it("resolves Uttar Pradesh → Agra → Taj Mahal in the data", () => {
    const up = INDIA_STATES.find((s) => s.slug === "uttar-pradesh");
    expect(up, "uttar-pradesh").toBeTruthy();
    const agra = up!.cities.find((c) => c.slug === "agra");
    expect(agra, "agra").toBeTruthy();
    const taj = agra!.places.find((p) => p.slug === "taj-mahal");
    expect(taj, "taj-mahal").toBeTruthy();
    expect(taj!.officialUrl, "official link").toMatch(/^https:\/\//);
  });

  it("anchors the Agra place list with the id the Taj link uses", () => {
    expect(CITY_PAGE).toContain("idPrefix={`india-${city.slug}`}");
    expect(DIRECTORY).toContain("id={`${idPrefix}-${place.slug}`}");
  });

  it("links Agra from the home India rail", () => {
    expect(HERO).toContain("href={`/india/${city.stateSlug}/${city.slug}`}");
  });
});

describe("landmark videos", () => {
  it("exists for both landmarks and nothing else", () => {
    expect(attractionVideo("agra", "taj-mahal")?.videoId).toBe("KZzgvng_5GE");
    expect(attractionVideo("dubai", "burj-khalifa")?.videoId).toBe("enVn-8GKu6c");
    expect(attractionVideo("shimla", "the-ridge")).toBeUndefined();
  });

  it("gives the player a way to talk back, so a loaded frame is not called playback", () => {
    expect(embedSrc("KZzgvng_5GE", "https://example.test")).toContain("enablejsapi=1");
    expect(embedSrc("KZzgvng_5GE", "https://example.test")).toContain(
      `origin=${encodeURIComponent("https://example.test")}`,
    );
    expect(PLAYER).toContain("postMessage");
    expect(PLAYER).toContain('event: "listening"');
    expect(PLAYER).toContain("https://www.youtube-nocookie.com");
    // The iframe load event may only mean YouTube served an error page.
    expect(PLAYER).toMatch(/onLoad=\{\(\) => setState\(\(prev\) => \(prev === "mounting" \? "mounted" : prev\)\)\}/);
    expect(PLAYER).toMatch(/playerState === 1\) setState\("playing"\)/);
  });

  it("carries a poster on both city templates", () => {
    expect(CITY_PAGE).toContain("videoPoster={city.photo}");
    expect(DIRECTORY).toMatch(/videoPoster=\{city\.photo\}/);
  });
});
