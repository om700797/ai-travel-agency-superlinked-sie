import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WORLD_REGIONS } from "@/data/places";

/**
 * Two home/directory rules a future edit could quietly undo:
 * - the hero carries no counter strip (no invented numbers on the page);
 * - a card without a photo shows the place's own name on a clean champagne
 *   panel, never a pin icon that reads as a broken image.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

const HERO = read("src/components/HomeRegionHero.tsx");
const DIRECTORY = read("src/components/PlacesDirectory.tsx");
const CSS = read("src/app/console.css");
const EN = JSON.parse(read("src/i18n/messages/en.json"));
const HI = JSON.parse(read("src/i18n/messages/hi.json"));

describe("home hero has no counter strip", () => {
  it("renders no fact list and no stat numbers", () => {
    expect(HERO).not.toMatch(/cx-facts/);
    expect(HERO).not.toMatch(/formatNumber|BUS_SITE_COUNT|DESTINATIONS\.length/);
  });

  it("drops the counter strings from both locales", () => {
    for (const key of ["home.factDestinations", "home.factBusSites", "home.factNoFares"]) {
      expect(EN, `en ${key}`).not.toHaveProperty(key);
      expect(HI, `hi ${key}`).not.toHaveProperty(key);
    }
  });

  it("leaves no styling for the removed strip", () => {
    expect(CSS).not.toMatch(/\.cx-facts/);
  });

  it("keeps no count in the destination band copy", () => {
    for (const [name, messages] of [
      ["en", EN],
      ["hi", HI],
    ] as const) {
      const body = messages["home.bandBody"] as string;
      expect(body, name).not.toMatch(/\{\s*count\s*\}|\d/);
    }
  });
});

describe("photo-less cards", () => {
  it("show the place name and no pin icon", () => {
    expect(DIRECTORY).toMatch(/places-card__plate-name/);
    const plate = DIRECTORY.slice(
      DIRECTORY.indexOf("places-card__media--plate"),
      DIRECTORY.indexOf("places-card__body"),
    );
    expect(plate).not.toMatch(/Icon name="pin"/);
    expect(DIRECTORY).not.toMatch(/places-card__plate-mark|places-card__plate-rule/);
  });

  it("style the name as serif italic on the champagne panel", () => {
    const start = CSS.indexOf(".places-card__plate-name {");
    expect(start).toBeGreaterThan(-1);
    const block = CSS.slice(start, CSS.indexOf("}", start));
    expect(block).toMatch(/font-style:\s*italic/);
    expect(block).toMatch(/font-family:\s*var\(--font-display\)/);
  });

  it("keep one copy of the name: the body title only with a photo", () => {
    expect(DIRECTORY).toMatch(/\{area\.photo \? \(\s*<Link className="places-card__title/);
    expect(DIRECTORY).toMatch(/\{city\.photo \? \(\s*<Link className="places-card__title/);
  });
});

describe("world country photos", () => {
  const countries = WORLD_REGIONS.flatMap((region) => region.countries);

  it("has photo-less countries, and each shows no borrowed photo", () => {
    const withoutPhoto = countries.filter((c) => !c.photo);
    expect(withoutPhoto.length).toBeGreaterThan(0);
    expect(withoutPhoto.map((c) => c.name)).toContain("Saudi Arabia");
    for (const c of withoutPhoto) expect(c.photo ?? null, c.name).toBeNull();
  });

  it("never lets two countries share one photo file", () => {
    const used = countries.map((c) => c.photo).filter(Boolean) as string[];
    expect(new Set(used).size, "duplicate country photo").toBe(used.length);
  });

  it("keeps every stated photo on a real file in the repo", () => {
    for (const c of countries) {
      if (!c.photo) continue;
      expect(c.photo.startsWith("/"), c.name).toBe(true);
      const file = join(process.cwd(), "public", c.photo.replace(/^\//, ""));
      expect(() => readFileSync(file), `${c.name} ${c.photo}`).not.toThrow();
    }
  });
});

/**
 * The redesign trimmed the home page; these tools must stay one click away from
 * it (a tile on the page and an entry in the header's More panel), and both
 * locales must label them, or the tile renders its raw i18n key.
 */
const HOME = read("src/app/page.tsx");
const HEADER = read("src/components/SiteHeader.tsx");

describe("home hero photo starts loading on first paint", () => {
  it("marks the hero image eager and high priority", () => {
    // lazy inside a <picture> left the phone hero blank until a scroll;
    // an above-the-fold hero must never wait for the lazy observer.
    const start = HERO.indexOf("home-hero__frame");
    const frame = HERO.slice(start, HERO.indexOf("</div>", start));
    expect(frame).toMatch(/<PhotoImage/);
    expect(frame).toMatch(/\bpriority\b/);
  });

  it("opens on the front-on Taj Mahal photo, with no text over it", () => {
    // Owner decision (Dec 2026): the home hero returns to the Taj, front on.
    // The photo is already in public/ and runs full width at its own 3:2
    // ratio; the headline and caption sit below the frame, never on it.
    expect(HERO).toMatch(/\/wonders\/taj-mahal-front\.jpg/);
    const frameStart = HERO.indexOf("home-hero__frame--stage");
    const frameEnd = HERO.indexOf("</div>", frameStart);
    const frame = HERO.slice(frameStart, frameEnd);
    expect(frame).toContain("PhotoImage");
    expect(frame).not.toMatch(/<(h1|p|span|figcaption)/);
    const copyStart = HERO.indexOf("home-hero__copy");
    expect(copyStart).toBeGreaterThan(frameEnd);
    expect(HERO).not.toMatch(/cx-hero__caption/);
    const file = join(process.cwd(), "public", "wonders/taj-mahal-front.jpg");
    expect(() => readFileSync(file)).not.toThrow();
    const ratio = CSS.slice(CSS.indexOf(".home-hero__frame--stage"), CSS.indexOf("}", CSS.indexOf(".home-hero__frame--stage")));
    expect(ratio).toMatch(/aspect-ratio:\s*3\s*\/\s*2/);
  });
});

describe("home keeps every travel tool reachable", () => {
  const tools = ["/flights", "/trains", "/hotels", "/buses", "/cars", "/flight-status", "/packages", "/documents"];

  it("lists every tool as a home tile", () => {
    for (const href of tools) expect(HOME, href).toContain(`href: "${href}"`);
  });

  it("links destination browsing and live tools from the header", () => {
    for (const href of ["/destinations", "/trains", "/flight-status"]) {
      expect(HEADER, href).toContain(`href: "${href}"`);
    }
  });

  it("labels the tiles in both locales", () => {
    const keys = ["header.trains", "header.flightStatus", "home.svcNote.trains", "home.svcNote.flightStatus"];
    for (const key of keys) {
      expect(EN[key], `en ${key}`).toBeTruthy();
      expect(HI[key], `hi ${key}`).toBeTruthy();
      expect(HI[key], `hi ${key} not translated`).not.toBe(EN[key]);
    }
    for (const key of ["header.trains", "header.flightStatus"]) expect(HOME, key).toContain(`"${key}"`);
  });
});
