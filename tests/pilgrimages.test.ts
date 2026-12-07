import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDIA_STATES, WORLD_REGIONS } from "@/data/places";
import { BUS_STATE_TRANSPORT } from "@/data/providers";
import {
  ACTIVE_FAITHS,
  FAITHS,
  PILGRIMAGES,
  PILGRIMAGE_COUNT,
  pilgrimagesByFaith,
} from "@/data/pilgrimages";
import en from "@/i18n/messages/en.json";
import hi from "@/i18n/messages/hi.json";

const indiaCityKeys = new Set<string>();
const indiaPlaceAnchors = new Set<string>();
for (const state of INDIA_STATES) {
  for (const city of state.cities) {
    indiaCityKeys.add(`${state.slug}/${city.slug}`);
    for (const place of city.places) {
      indiaPlaceAnchors.add(`${state.slug}/${city.slug}/#india-${city.slug}-${place.slug}`);
    }
  }
}

const worldCountryKeys = new Set<string>();
const worldPlaceAnchors = new Set<string>();
for (const region of WORLD_REGIONS) {
  for (const country of region.countries) {
    worldCountryKeys.add(country.slug);
    for (const city of country.cities) {
      for (const place of city.places) {
        worldPlaceAnchors.add(`${country.slug}/#world-${city.slug}-${place.slug}`);
      }
    }
  }
}

const resolves = (href: string) => {
  if (!href.startsWith("/")) return false;
  const [path, hash] = href.split("#");
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "india") {
    if (parts.length === 3 && !hash) return indiaCityKeys.has(`${parts[1]}/${parts[2]}`);
    if (parts.length === 3 && hash) return indiaPlaceAnchors.has(`${parts[1]}/${parts[2]}/#${hash}`);
    return false;
  }
  if (parts[0] === "world") {
    if (parts.length === 2 && !hash) return worldCountryKeys.has(parts[1]);
    if (parts.length === 2 && hash) return worldPlaceAnchors.has(`${parts[1]}/#${hash}`);
    return false;
  }
  return false;
};

const ALLOWED_OFFICIAL_HOSTS = new Set([
  "www.haj.gov.sa",
  "www.lumbinidevtrust.gov.np",
  "ntb.gov.np",
  "www.vatican.va",
  "www.visittheusa.com",
  "www.visitsingapore.com",
  "www.visitsaudi.com",
  "www.visitmaldives.com",
  "www.visitdubai.com",
  "www.visitbritain.com",
  "www.tourismthailand.org",
  "www.srilanka.travel",
  "www.myswitzerland.com",
  "www.malaysia.travel",
  "www.keralatourism.org",
  "www.japan.travel",
  "www.italia.it",
  "www.indonesia.travel",
  "www.france.fr",
  "karnatakatourism.org",
  "www.tajmahal.gov.in",
  "www.tourism.rajasthan.gov.in",
  "www.tamilnadutourism.tn.gov.in",
  "www.goatourism.gov.in",
  "wbtourism.gov.in",
  "uttarakhandtourism.gov.in",
  "uptourism.gov.in",
  "sikkimtourism.gov.in",
  "punjabtourism.punjab.gov.in",
  "meghalaya.gov.in",
  "www.rsrtconline.rajasthan.gov.in",
  "uptransport.upsdc.gov.in",
  "utconline.uk.gov.in",
  "www.hrtchp.com",
  "jandktourism.jk.gov.in",
  "himachaltourism.gov.in",
  "delhitourism.gov.in",
  "andamantourism.gov.in",
  "maharashtratourism.gov.in",
  "irdai.gov.in",
  "bimabharosa.irdai.gov.in",
  "policyholder.gov.in",
]);

const officialLinks = () => {
  const links: (readonly [string, string | undefined])[] = [];
  for (const state of INDIA_STATES) {
    links.push([state.slug, state.officialUrl]);
    for (const city of state.cities) {
      for (const place of city.places) links.push([`${state.slug}/${place.slug}`, place.officialUrl]);
    }
  }
  for (const region of WORLD_REGIONS) {
    for (const country of region.countries) {
      links.push([country.slug, country.officialUrl]);
      for (const city of country.cities) {
        for (const place of city.places) links.push([`${country.slug}/${place.slug}`, place.officialUrl]);
      }
    }
  }
  return links;
};

describe("pilgrimage directory", () => {
  it("lists a real set of entries across the six faiths", () => {
    expect(PILGRIMAGE_COUNT).toBeGreaterThanOrEqual(25);
    expect(ACTIVE_FAITHS).toEqual(FAITHS);
    for (const faith of FAITHS) {
      expect(pilgrimagesByFaith(faith).length, faith).toBeGreaterThan(0);
    }
  });

  it("keeps slugs unique and url-safe", () => {
    const slugs = PILGRIMAGES.map((pilgrimage) => pilgrimage.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug, slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("gives every entry a name, location and one factual line", () => {
    for (const pilgrimage of PILGRIMAGES) {
      expect(pilgrimage.name.trim().length, pilgrimage.slug).toBeGreaterThan(2);
      expect(pilgrimage.location.trim().length, pilgrimage.slug).toBeGreaterThan(2);
      expect(pilgrimage.description.trim().length, pilgrimage.slug).toBeGreaterThan(20);
      expect(pilgrimage.description.trim().endsWith("."), pilgrimage.slug).toBe(true);
    }
  });

  it("links every internal place to a page and anchor that exists", () => {
    for (const pilgrimage of PILGRIMAGES) {
      for (const link of pilgrimage.links ?? []) {
        expect(resolves(link.href), `${pilgrimage.slug} -> ${link.href}`).toBe(true);
      }
    }
  });

  it("uses https only, on known official hosts", () => {
    const checked = [
      ...PILGRIMAGES.map((item) => [item.slug, item.officialUrl] as const),
      ...officialLinks(),
    ];
    for (const [slug, url] of checked) {
      if (!url) continue;
      expect(url.startsWith("https://"), slug).toBe(true);
      const host = new URL(url).hostname;
      expect(ALLOWED_OFFICIAL_HOSTS.has(host), `${slug} ${host}`).toBe(true);
    }
  });

  it("never points at welcomenepal.com", () => {
    const sources = ["../src/data/places.ts", "../src/data/pilgrimages.ts"];
    for (const path of sources) {
      const source = readFileSync(new URL(path, import.meta.url), "utf8");
      expect(source, path).not.toContain("welcomenepal.com");
    }
    expect(JSON.stringify([...INDIA_STATES, ...WORLD_REGIONS, ...PILGRIMAGES])).not.toContain("welcomenepal.com");
  });

  it("never points at the retired megtourism, rsrtc or upsrtc hosts", () => {
    const sources = [
      "../src/data/places.ts",
      "../src/data/providers.ts",
      "../src/data/services.ts",
      "../src/data/busSites.ts",
    ];
    for (const path of sources) {
      const source = readFileSync(new URL(path, import.meta.url), "utf8");
      expect(source, path).not.toMatch(/megtourism\.gov\.in|(?<!online\.)rsrtc\.rajasthan\.gov\.in/);
      expect(source, path).not.toMatch(/upsrtc\.up\.gov\.in|onlineupsrtc\.co\.in/);
    }
    expect(JSON.stringify(BUS_STATE_TRANSPORT)).toContain("uptransport.upsdc.gov.in");
  });

  it("links state road transport only over https on an allowed host", () => {
    for (const operator of BUS_STATE_TRANSPORT) {
      const url = operator.url ?? "";
      expect(url.startsWith("https://"), operator.name).toBe(true);
      const host = new URL(url).hostname;
      expect(ALLOWED_OFFICIAL_HOSTS.has(host), `${operator.name} ${host}`).toBe(true);
    }
  });

  it("stores no price, rating, review or visitor count", () => {
    const fields = new Set(["price", "fare", "rating", "reviews", "stars", "visitors", "cost", "fee", "image", "photo"]);
    for (const pilgrimage of PILGRIMAGES) {
      for (const key of Object.keys(pilgrimage)) expect(fields.has(key), `${pilgrimage.slug}.${key}`).toBe(false);
    }
    const text = JSON.stringify(PILGRIMAGES);
    expect(text).not.toMatch(/₹|€|\$|\bper night\b|\bper person\b|\d\/5|\bstars?\b|\breviews?\b/i);
  });

  it("sends Hajj and Umrah to the Saudi ministry portal and tells the reader to check dates there", () => {
    for (const slug of ["hajj", "umrah"]) {
      const pilgrimage = PILGRIMAGES.find((item) => item.slug === slug);
      expect(pilgrimage, slug).toBeTruthy();
      expect(pilgrimage?.officialUrl).toBe("https://www.haj.gov.sa");
      expect(pilgrimage?.note ?? "").toMatch(/official portal/i);
      expect(pilgrimage?.note ?? "").toMatch(/Nothing is booked on this site/i);
      expect(pilgrimage?.sites?.join(" ")).toMatch(/Masjid al-Haram/);
      expect(pilgrimage?.sites?.join(" ")).toMatch(/Al-Masjid an-Nabawi/);
    }
  });

  it("does not add a photo to any pilgrimage entry", () => {
    const source = readFileSync(new URL("../src/app/pilgrimages/page.tsx", import.meta.url), "utf8");
    expect(source).not.toContain("PhotoImage");
    expect(source).not.toMatch(/public\/stock/);
  });
});

describe("pilgrimage labels", () => {
  it("ships English and Hindi header and page copy", () => {
    for (const key of [
      "header.pilgrimages",
      "pilgrimages.eyebrow",
      "pilgrimages.title",
      "pilgrimages.lede",
      "pilgrimages.disclaimer",
      "pilgrimages.sitesLabel",
    ]) {
      expect(en[key as keyof typeof en], key).toBeTruthy();
      expect(hi[key as keyof typeof hi], key).toBeTruthy();
    }
    for (const faith of FAITHS) {
      const key = `pilgrimages.faith.${faith}` as keyof typeof en;
      expect(en[key], key).toBeTruthy();
      expect(hi[key], key).toBeTruthy();
    }
  });
});
