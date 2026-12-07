import { describe, expect, it } from "vitest";
import { HOTEL_SITE_COUNT, HOTEL_SITE_REGIONS, filterHotelSiteRegions } from "@/data/hotelSites";

const allSites = HOTEL_SITE_REGIONS.flatMap((region) => region.sites);
const host = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, "");

describe("hotel directory", () => {
  it("lists every platform and chain from the request, region by region", () => {
    expect(HOTEL_SITE_REGIONS.map((region) => [region.id, region.sites.length])).toEqual([
      ["international-platforms", 47],
      ["india-platforms", 19],
      ["global-chains", 47],
      ["india-chains", 27],
      ["regional", 141],
    ]);
    expect(HOTEL_SITE_COUNT).toBe(281);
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
    expect(byName.get("Booking.com")).toBe("https://booking.com/");
    expect(byName.get("Agoda")).toBe("https://agoda.com/");
    expect(byName.get("Skyscanner Hotels")).toBe("https://skyscanner.net/");
    expect(byName.get("Airbnb India")).toBe("https://airbnb.co.in/");
    expect(byName.get("Taj Hotels")).toBe("https://tajhotels.com/");
    expect(byName.get("Royal Tulip India")).toBe("https://goldentulip.com/");
    expect(byName.get("City Express by Marriott")).toBe("https://cityexpress.marriott.com/");
    expect(byName.get("Lastminute Australia")).toBe("https://expedia.com.au/");
    expect(byName.get("&Beyond")).toBe("https://andbeyond.com/");
  });

  it("filters by name, country and region", () => {
    expect(filterHotelSiteRegions("")).toHaveLength(5);
    expect(
      filterHotelSiteRegions("agoda").flatMap((region) => region.sites).map((site) => site.name),
    ).toEqual(["Agoda"]);
    const japan = filterHotelSiteRegions("japan").flatMap((region) => region.sites);
    expect(japan.length).toBeGreaterThan(5);
    expect(japan.every((site) => site.country === "Japan" || site.name.includes("Japan"))).toBe(
      true,
    );
    expect(japan.map((site) => site.name)).toContain("Hoshino Resorts");
    const india = filterHotelSiteRegions("india");
    expect(india.map((region) => region.id)).toEqual(["india-platforms", "india-chains"]);
    const indiaNames = india.flatMap((region) => region.sites).map((site) => site.name);
    expect(indiaNames).toContain("MakeMyTrip");
    expect(indiaNames).toContain("The Oberoi Hotels & Resorts");
    expect(indiaNames).toContain("Royal Tulip India");
    expect(filterHotelSiteRegions("global hotel chains").map((region) => region.id)).toEqual([
      "global-chains",
    ]);
    expect(filterHotelSiteRegions("no such hotel")).toEqual([]);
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
