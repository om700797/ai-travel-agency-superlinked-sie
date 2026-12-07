import { describe, expect, it } from "vitest";
import {
  PACKAGE_SITE_COUNT,
  PACKAGE_SITE_REGIONS,
  filterPackageSiteRegions,
} from "@/data/packageSites";

const allSites = PACKAGE_SITE_REGIONS.flatMap((region) => region.sites);
const host = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, "");

describe("tour & package directory", () => {
  it("lists every requested operator, region by region", () => {
    expect(PACKAGE_SITE_REGIONS.map((region) => [region.id, region.sites.length])).toEqual([
      ["international-platforms", 30],
      ["india", 26],
      ["usa-canada", 15],
      ["uk-europe", 36],
      ["middle-east", 8],
      ["east-southeast-asia", 24],
      ["latin-america", 14],
      ["africa", 24],
      ["australia-new-zealand", 18],
    ]);
    expect(PACKAGE_SITE_COUNT).toBe(195);
    expect(allSites).toHaveLength(195);
  });

  it("keeps every link on https and never repeats a host", () => {
    for (const site of allSites) {
      expect(site.url.startsWith("https://"), site.name).toBe(true);
    }
    const hosts = allSites.map((site) => host(site.url));
    expect(new Set(hosts).size).toBe(hosts.length);
  });

  it("uses exactly the requested domains", () => {
    const byName = new Map(allSites.map((site) => [site.name, site.url]));
    expect(byName.get("TourRadar")).toBe("https://tourradar.com/");
    expect(byName.get("National Geographic Expeditions")).toBe("https://nationalgeographic.com/");
    expect(byName.get("Thomas Cook India")).toBe("https://thomascook.in/");
    expect(byName.get("Akbar Holidays")).toBe("https://akbartravels.com/");
    expect(byName.get("TUI")).toBe("https://tui.co.uk/");
    expect(byName.get("ÖGER TOURS")).toBe("https://oeger.de/");
    expect(byName.get("Jazeera Airways Holidays")).toBe("https://jazeeraairways.com/");
    expect(byName.get("Trip.com")).toBe("https://trip.com/");
    expect(byName.get("Klook")).toBe("https://klook.com/");
    expect(byName.get("Best Day")).toBe("https://bestday.com.mx/");
    expect(byName.get("Dunes & Beyond")).toBe("https://dunesbeyond.com/");
    expect(byName.get("Scenic")).toBe("https://scenic.cruises/");
  });

  it("filters by name, country and region", () => {
    expect(filterPackageSiteRegions("")).toHaveLength(9);
    expect(
      filterPackageSiteRegions("tourradar").flatMap((region) => region.sites).map((site) => site.name),
    ).toEqual(["TourRadar"]);
    expect(
      filterPackageSiteRegions("japan").flatMap((region) => region.sites).map((site) => site.name),
    ).toEqual(["JTB", "H.I.S. Travel", "Nippon Travel Agency", "Hankyu Travel International"]);
    expect(filterPackageSiteRegions("europe").map((region) => region.id)).toEqual(["uk-europe"]);
    expect(filterPackageSiteRegions("india").map((region) => region.id)).toEqual(["india"]);
    expect(filterPackageSiteRegions("no such tour")).toEqual([]);
  });

  it("carries no fare, rating or availability field at all", () => {
    for (const site of allSites) {
      expect(Object.keys(site).sort(), site.name).toEqual(
        Object.keys(site).includes("country") ? ["country", "name", "url"] : ["name", "url"],
      );
      expect(/₹|\$\s?\d|\brating\b/i.test(`${site.name} ${site.url}`), site.name).toBe(false);
    }
  });
});
