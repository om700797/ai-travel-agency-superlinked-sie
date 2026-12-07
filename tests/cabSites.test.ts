import { describe, expect, it } from "vitest";
import { CAB_SITE_COUNT, CAB_SITE_REGIONS, filterCabSiteRegions } from "@/data/cabSites";

const allSites = CAB_SITE_REGIONS.flatMap((region) => region.sites);
const host = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, "");

describe("cab directory", () => {
  it("lists every requested platform, region by region", () => {
    expect(CAB_SITE_REGIONS.map((region) => [region.id, region.sites.length])).toEqual([
      ["international-platforms", 23],
      ["india", 16],
      ["usa-canada", 16],
      ["uk-europe", 34],
      ["middle-east", 10],
      ["east-southeast-asia", 30],
      ["latin-america", 5],
      ["africa", 8],
      ["oceania", 15],
    ]);
    expect(CAB_SITE_COUNT).toBe(157);
  });

  it("keeps every link on https and never repeats a host", () => {
    for (const site of allSites) {
      expect(site.url.startsWith("https://"), site.name).toBe(true);
    }
    const hosts = allSites.map((site) => host(site.url));
    expect(new Set(hosts).size).toBe(hosts.length);
  });

  it("drops a domain that is already a card on /cars", () => {
    expect(allSites.map((site) => site.name)).not.toContain("Savaari Car Rentals");
    expect(allSites.map((site) => host(site.url))).not.toContain("savaari.com");
    expect(allSites).toHaveLength(CAB_SITE_COUNT);
  });

  it("uses exactly the requested domains", () => {
    const byName = new Map(allSites.map((site) => [site.name, site.url]));
    expect(byName.get("Uber")).toBe("https://uber.com/");
    expect(byName.get("Bolt")).toBe("https://bolt.eu/");
    expect(byName.get("Ola Cabs")).toBe("https://olacabs.com/");
    expect(byName.get("BlaBlaCar")).toBe("https://blablacar.com/");
    expect(byName.get("BlaBlaCar India")).toBe("https://blablacar.in/");
    expect(byName.get("Yandex Go")).toBe("https://go.yandex/");
    expect(byName.get("S'hail")).toBe("https://rta.ae/");
    expect(byName.get("DiDi Japan")).toBe("https://didimobility.co.jp/");
    expect(byName.get("Amap / Gaode")).toBe("https://amap.com/");
    expect(byName.get("99")).toBe("https://99app.com/");
    expect(byName.get("Auckland Co-op Taxis")).toBe("https://cooptaxi.co.nz/");
  });

  it("filters by name, country and region", () => {
    expect(filterCabSiteRegions("")).toHaveLength(9);
    expect(
      filterCabSiteRegions("uber").flatMap((region) => region.sites).map((site) => site.name),
    ).toEqual(["Uber"]);
    expect(
      filterCabSiteRegions("japan").flatMap((region) => region.sites).map((site) => site.name),
    ).toEqual(["GO Taxi Japan", "DiDi Japan"]);
    expect(filterCabSiteRegions("europe").map((region) => region.id)).toEqual(["uk-europe"]);
    expect(filterCabSiteRegions("india").map((region) => region.id)).toEqual(["india"]);
    expect(filterCabSiteRegions("no such ride")).toEqual([]);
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
