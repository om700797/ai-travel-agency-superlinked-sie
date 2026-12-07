import { describe, expect, it } from "vitest";
import { FLIGHT_SITE_COUNT, FLIGHT_SITE_REGIONS, filterFlightSiteRegions } from "@/data/flightSites";
import { siteDomain } from "@/data/siteDirectory";
import { AIRLINES_DOMESTIC, AIRLINES_INTERNATIONAL } from "@/data/providers";

const allSites = FLIGHT_SITE_REGIONS.flatMap((region) => region.sites);

describe("flight directory", () => {
  it("lists every platform and airline that is not already on /flights", () => {
    expect(FLIGHT_SITE_REGIONS.map((region) => [region.id, region.sites.length])).toEqual([
      ["international-platforms", 37],
      ["india-platforms", 10],
      ["india-airlines", 3],
      ["north-america", 13],
      ["europe", 33],
      ["middle-east", 15],
      ["asia-pacific", 21],
      ["latin-america", 16],
      ["africa", 16],
      ["oceania", 9],
      ["additional-asia", 6],
    ]);
    expect(FLIGHT_SITE_COUNT).toBe(179);
  });

  it("keeps every link on https and never repeats a domain", () => {
    for (const site of allSites) {
      expect(site.url.startsWith("https://"), site.name).toBe(true);
    }
    const domains = allSites.map((site) => siteDomain(site.url));
    expect(new Set(domains).size).toBe(domains.length);
  });

  it("never repeats a domain that is already on the /flights page", () => {
    const pageDomains = new Set(
      [...AIRLINES_DOMESTIC, ...AIRLINES_INTERNATIONAL]
        .filter((airline) => airline.url)
        .map((airline) => siteDomain(airline.url!)),
    );
    for (const site of allSites) {
      expect(pageDomains.has(siteDomain(site.url)), site.url).toBe(false);
    }
    expect(allSites.some((site) => site.name === "SpiceJet")).toBe(false);
    expect(allSites.some((site) => site.name === "Singapore Airlines")).toBe(false);
  });

  it("carries the requested platforms and airlines", () => {
    const names = new Set(allSites.map((site) => site.name));
    for (const name of [
      "Expedia",
      "Skyscanner",
      "MakeMyTrip",
      "Lufthansa",
      "Qantas",
      "Pakistan International Airlines",
    ]) {
      expect(names.has(name), name).toBe(true);
    }
    const expedia = allSites.find((site) => site.name === "Expedia");
    expect(expedia?.url).toBe("https://expedia.com/");
    expect(allSites.find((site) => site.name === "T'way Air")?.url).toBe("https://trinityairways.com/");
  });

  it("filters by name, country and region", () => {
    expect(filterFlightSiteRegions("")).toHaveLength(11);
    expect(filterFlightSiteRegions("expedia").flatMap((r) => r.sites).map((s) => s.name)).toEqual([
      "Expedia",
    ]);
    const japan = filterFlightSiteRegions("japan").flatMap((region) => region.sites);
    expect(japan.every((site) => site.country === "Japan" || site.name.includes("Japan"))).toBe(true);
    expect(japan.map((site) => site.name)).toContain("Japan Airlines");
    const middleEast = filterFlightSiteRegions("middle east airlines");
    expect(middleEast.map((region) => region.id)).toEqual(["middle-east"]);
    expect(filterFlightSiteRegions("no such carrier")).toEqual([]);
  });

  it("carries no fare, rating or availability field at all", () => {
    for (const site of allSites) {
      expect(Object.keys(site).sort(), site.name).toEqual(
        Object.keys(site).includes("country")
          ? ["country", "name", "url"]
          : ["name", "url"],
      );
      expect(/₹|\$\s?\d|\brating\b/i.test(`${site.name} ${site.url}`), site.name).toBe(false);
    }
  });
});
