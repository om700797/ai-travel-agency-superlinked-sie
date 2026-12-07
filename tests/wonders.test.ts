import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WONDERS, WONDER_NUMERALS, wonderBySlug } from "@/data/wonders";
import { DESTINATIONS } from "@/data/destinations";
import { IMAGE_CREDITS } from "@/data/imageCredits";
import { en, hi } from "@/i18n/messages";

const catalogs = { en, hi };

const keys = (wonder: (typeof WONDERS)[number]) => [
  wonder.nameKey,
  wonder.placeKey,
  wonder.blurbKey,
  wonder.reachKey,
  wonder.link.labelKey,
  wonder.image.altKey,
];

describe("wonders data", () => {
  it("lists the seven wonders plus the honorary eighth, in order", () => {
    expect(WONDERS.map((w) => w.slug)).toEqual([
      "taj-mahal",
      "great-wall-of-china",
      "petra",
      "christ-the-redeemer",
      "machu-picchu",
      "chichen-itza",
      "colosseum",
      "great-pyramid-of-giza",
    ]);
    expect(WONDER_NUMERALS).toHaveLength(WONDERS.length);
  });

  it("only the Great Pyramid carries the honorary label", () => {
    expect(WONDERS.filter((w) => w.honorary).map((w) => w.slug)).toEqual([
      "great-pyramid-of-giza",
    ]);
  });

  it("gives every wonder a name, place, blurb, reach line and alt text in both locales", () => {
    for (const wonder of WONDERS) {
      for (const key of keys(wonder)) {
        expect(en[key], `en ${key}`).toBeTruthy();
        expect(hi[key], `hi ${key}`).toBeTruthy();
      }
    }
  });

  it("keeps exactly one verified https link per wonder, no repeats", () => {
    const urls = WONDERS.map((w) => w.link.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) {
      expect(url.startsWith("https://")).toBe(true);
      expect(new URL(url).hostname).toBe("whc.unesco.org");
    }
  });

  it("points every wonder at its own /wonders photo, credited from the supplied data", () => {
    expect(WONDERS).toHaveLength(8);
    for (const wonder of WONDERS) {
      if (wonder.slug === "taj-mahal") {
        expect(wonder.image.src).toBe("/wonders/taj-mahal-4k.jpg");
        expect(wonder.image.generated).toBe(true);
        expect(wonder.image.photographer).toBe("AI-generated image");
        expect(wonder.image.sourceName).toBe("AI-generated");
        expect(existsSync(join(process.cwd(), "public", wonder.image.src))).toBe(true);
        continue;
      }
      expect(wonder.image.src).toBe(`/wonders/${wonder.slug}.jpg`);
      expect(wonder.image.generated).toBeUndefined();
      expect(wonder.image.photographer).toBeTruthy();
      expect(wonder.image.sourceName).toMatch(/^(Unsplash|Pexels)$/);
      expect(wonder.image.sourceUrl.startsWith("https://")).toBe(true);
      expect(wonder.image.licence).toMatch(/License$/);
    }
  });

  it("publishes no price, fare, timing or live claim in any wonders copy", () => {
    const banned = /₹|\bnight\b|\/ night|\bbook now\b|\blive\b|ticket|timing|\bprice\b/i;
    for (const wonder of WONDERS) {
      for (const key of keys(wonder)) {
        for (const [locale, catalog] of Object.entries(catalogs)) {
          expect(banned.test(catalog[key] ?? ""), `${locale} ${key}`).toBe(false);
        }
      }
    }
  });

  it("links the Taj Mahal to the Agra guide that already exists", () => {
    const taj = wonderBySlug("taj-mahal");
    expect(taj?.destinationSlug).toBe("agra");
    expect(DESTINATIONS.some((d) => d.slug === "agra")).toBe(true);
  });

  it("returns undefined for unknown slugs", () => {
    expect(wonderBySlug("atlantis")).toBeUndefined();
  });
});

describe("wonders photo credits", () => {
  it("lists every wonder photo with its photographer and source from the data", () => {
    for (const wonder of WONDERS) {
      const credit = IMAGE_CREDITS.find((c) => c.file === wonder.image.src);
      expect(credit, wonder.slug).toBeDefined();
      expect(credit?.artist).toBe(wonder.image.photographer);
      expect(credit?.license).toBe(wonder.image.licence);
      expect(credit?.source).toBe(wonder.image.sourceUrl);
      expect(credit?.sourceName).toBe(wonder.image.sourceName);
    }
  });

  it("lists each photo once, and nothing the site no longer shows", () => {
    const files = IMAGE_CREDITS.map((c) => c.file);
    expect(new Set(files).size).toBe(files.length);
    for (const file of files) {
      const onDisk = existsSync(join(process.cwd(), "public", file.replace(/^\//, "")));
      expect(onDisk, file).toBe(true);
    }
    // Removed photo: not credited any more, and not used anywhere.
    expect(files).not.toContain("/stock-v3/taj-front-capture2805.jpg");
  });

  it("puts the uploaded AI Taj on both the Agra hero and the Taj wonder, labelled honestly", () => {
    const agra = DESTINATIONS.find((d) => d.slug === "agra");
    const taj = wonderBySlug("taj-mahal");
    expect(agra?.image).toBe("/wonders/taj-mahal-4k.jpg");
    expect(taj?.image.src).toBe("/wonders/taj-mahal-4k.jpg");
    expect(taj?.image.generated).toBe(true);
    expect(taj?.image.sourceUrl).toBe("");
    for (const file of [agra!.image, taj!.image.src]) {
      const credit = IMAGE_CREDITS.find((c) => c.file === file);
      expect(credit, file).toBeDefined();
      expect(credit?.generated).toBe(true);
      expect(credit?.artist).toBe("AI-generated image");
      expect(credit?.sourceName).toBe("AI-generated");
      expect(credit?.source).toBe("");
    }
    // No stale photo credit is left behind for the files this replaced.
    expect(IMAGE_CREDITS.some((c) => c.file === "/wonders/taj-mahal.jpg")).toBe(false);
    expect(IMAGE_CREDITS.some((c) => c.file === "/wonders/taj-mahal-front.jpg")).toBe(false);
  });
});
