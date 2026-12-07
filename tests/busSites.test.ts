import { describe, expect, it } from "vitest";
import {
  BUS_SITE_COUNT,
  BUS_SITE_REGIONS,
  filterBusSiteRegions,
  siteDomain,
} from "@/data/busSites";
import {
  BUS_PLATFORMS_INDIA,
  BUS_PLATFORMS_INTERNATIONAL,
  BUS_PRIVATE_OPERATORS,
  BUS_STATE_TRANSPORT,
  PROVIDER_URLS,
} from "@/data/providers";

const ALL_SITES = BUS_SITE_REGIONS.flatMap((region) => region.sites);

const existingDomains = new Set(
  [
    ...BUS_PRIVATE_OPERATORS,
    ...BUS_STATE_TRANSPORT,
    ...BUS_PLATFORMS_INDIA,
    ...BUS_PLATFORMS_INTERNATIONAL,
    ...Object.values(PROVIDER_URLS).map((url) => ({ url })),
  ]
    .filter((provider) => provider.url)
    .map((provider) => siteDomain(provider.url!)),
);

describe("more bus sites", () => {
  it("keeps every link on https", () => {
    for (const site of ALL_SITES) {
      expect(new URL(site.url).protocol).toBe("https:");
    }
    const domains = ALL_SITES.map((site) => siteDomain(site.url));
    expect(new Set(domains).size).toBe(domains.length);
  });

  it("keeps the WBTC link exactly as given", () => {
    const byName = (name: string) => ALL_SITES.find((site) => site.name === name)?.url;
    expect(byName("SBSTC – West Bengal")).toBeUndefined();
    expect(byName("WBTC – West Bengal")).toBe("https://wbtconline.in/");
  });

  it("does not repeat a domain already listed under platforms or operators", () => {
    for (const site of ALL_SITES) {
      expect(existingDomains.has(siteDomain(site.url))).toBe(false);
    }
    const names = ALL_SITES.map((site) => site.name);
    expect(names).not.toContain("Busbud");
    expect(names).not.toContain("FlixBus");
    expect(names).not.toContain("redBus India");
    expect(names).not.toContain("VRL Travels");
  });

  it("keeps domains that only look similar", () => {
    const byName = (name: string) => ALL_SITES.find((site) => site.name === name)?.url;
    expect(byName("redBus Global")).toBe("https://redbus.com/");
    expect(byName("FlixBus India")).toBe("https://flixbus.in/");
    expect(byName("redBus Malaysia")).toBe("https://redbus.my/");
  });

  it("groups the verified list into eleven regions", () => {
    expect(BUS_SITE_REGIONS.map((region) => region.id)).toEqual([
      "international-platforms",
      "india-platforms",
      "india-operators",
      "india-rtc",
      "usa-canada",
      "europe",
      "asia",
      "middle-east",
      "latin-america",
      "africa",
      "australia-nz",
    ]);
    expect(BUS_SITE_COUNT).toBe(ALL_SITES.length);
    expect(BUS_SITE_COUNT).toBe(221);
  });

  it("filters by name and by country, dropping empty regions", () => {
    const japan = filterBusSiteRegions("japan");
    expect(japan).toHaveLength(1);
    expect(japan[0].id).toBe("asia");
    expect(japan[0].sites.map((site) => site.name)).toContain("Willer Travel");

    const morocco = filterBusSiteRegions("morocco");
    expect(morocco[0].sites.map((site) => site.name)).toEqual(["CTM", "Markoub", "Supratours"]);

    expect(filterBusSiteRegions("zzzzz")).toEqual([]);
    expect(filterBusSiteRegions("")).toBe(BUS_SITE_REGIONS);
  });
});
