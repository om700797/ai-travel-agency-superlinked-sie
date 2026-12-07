import { describe, expect, it } from "vitest";
import { TRAIN_SITE_COUNT, TRAIN_SITE_REGIONS, filterTrainSiteRegions } from "@/data/trainSites";

const allSites = TRAIN_SITE_REGIONS.flatMap((region) => region.sites);
const host = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, "");

describe("train directory", () => {
  it("lists every operator and platform from the request, region by region", () => {
    expect(TRAIN_SITE_REGIONS.map((region) => [region.id, region.sites.length])).toEqual([
      ["international-platforms", 19],
      ["india-platforms", 8],
      ["national-operators", 43],
      ["europe-operators", 74],
      ["asia-operators", 22],
      ["middle-east", 7],
      ["latin-america", 8],
      ["africa", 18],
      ["oceania", 12],
    ]);
    expect(TRAIN_SITE_COUNT).toBe(211);
  });

  it("keeps every link on https and never repeats a host", () => {
    for (const site of allSites) {
      expect(site.url.startsWith("https://"), site.name).toBe(true);
    }
    const hosts = allSites.map((site) => host(site.url));
    expect(new Set(hosts).size).toBe(hosts.length);
  });

  it("skips IRCTC because that domain is already on /trains", () => {
    const names = allSites.map((site) => site.name);
    expect(names).not.toContain("IRCTC");
    expect(names).toContain("IRCTC Tourism");
    expect(names).toContain("Indian Railways");
  });

  it("uses exactly the requested domains", () => {
    const byName = new Map(allSites.map((site) => [site.name, site.url]));
    expect(byName.get("Trainline")).toBe("https://thetrainline.com/");
    expect(byName.get("Rail Europe")).toBe("https://raileurope.com/");
    expect(byName.get("Trip.com Trains")).toBe("https://trip.com/");
    expect(byName.get("IRCTC Tourism")).toBe("https://irctctourism.com/");
    expect(byName.get("Kolkata Metro Railway")).toBe("https://mtp.indianrailways.gov.in/");
    expect(byName.get("ÖBB")).toBeUndefined();
    expect(byName.get("Austrian Federal Railways (ÖBB)")).toBe("https://oebb.at/");
    expect(byName.get("LNER")).toBe("https://lner.co.uk/");
    expect(byName.get("Korail")).toBe("https://letskorail.com/");
    expect(byName.get("SR (SRT High-Speed Rail)")).toBe("https://korail.com/");
    expect(byName.get("Kenya Railways")).toBe("https://krc.co.ke/");
    expect(byName.get("KiwiRail")).toBe("https://kiwirail.co.nz/");
  });

  it("filters by name, country and region", () => {
    expect(filterTrainSiteRegions("")).toHaveLength(9);
    expect(
      filterTrainSiteRegions("trainline").flatMap((region) => region.sites).map((site) => site.name),
    ).toEqual(["Trainline"]);
    const japan = filterTrainSiteRegions("japan").flatMap((region) => region.sites);
    expect(japan.map((site) => site.name)).toEqual([
      "JR Shikoku",
      "Odakyu Electric Railway",
    ]);
    const uk = filterTrainSiteRegions("UK").flatMap((region) => region.sites);
    expect(uk.map((site) => site.name)).toContain("LNER");
    expect(uk.map((site) => site.name)).toContain("Translink Northern Ireland");
    const india = filterTrainSiteRegions("india");
    expect(india.map((region) => region.id)).toEqual(["india-platforms", "national-operators"]);
    expect(india.flatMap((region) => region.sites).map((site) => site.name)).toContain(
      "MakeMyTrip Trains",
    );
    expect(filterTrainSiteRegions("europe").map((region) => region.id)).toEqual([
      "international-platforms",
      "europe-operators",
    ]);
    expect(filterTrainSiteRegions("no such railway")).toEqual([]);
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
