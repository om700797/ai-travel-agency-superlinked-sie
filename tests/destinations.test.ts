import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DESTINATIONS, destinationsByRegion } from "@/data/destinations";
import { heroAspect } from "@/data/heroAspect";

describe("destinations", () => {
  it("gives Agra the uploaded Taj Mahal image, credited as AI-generated", () => {
    const agra = DESTINATIONS.find((d) => d.slug === "agra");
    expect(agra).toBeDefined();
    expect(agra!.name).toBe("Agra");
    expect(agra!.region).toBe("India");
    expect(agra!.image).toBe("/wonders/taj-mahal-4k.jpg");
    expect(agra!.imageCredit).toBe("Taj Mahal · AI-generated image");
  });

  it("lists India destinations in alphabetical order", () => {
    const names = destinationsByRegion("India").map((d) => d.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("lists World destinations in alphabetical order", () => {
    const names = destinationsByRegion("World").map((d) => d.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("keeps every destination's slug unique and its photo file on disk", () => {
    const slugs = DESTINATIONS.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const d of DESTINATIONS) {
      expect(d.image).toMatch(/^\/(stock-v3|stock-v4|wonders)\/.+\.jpg$/);
      expect(existsSync(join(process.cwd(), "public", d.image)), d.image).toBe(true);
      if (d.imageWide) {
        expect(d.imageWide).toMatch(/^\/wonders\/.+\.jpg$/);
        expect(existsSync(join(process.cwd(), "public", d.imageWide)), d.imageWide).toBe(true);
      }
    }
  });

  it("gives Agra a separate landscape hero for wide screens", () => {
    const agra = DESTINATIONS.find((d) => d.slug === "agra");
    expect(agra!.imageWide).toBe("/wonders/taj-mahal-wide.jpg");
    expect(heroAspect(agra!.imageWide!)).toBeCloseTo(16 / 9, 3);
    const portraitOnly = DESTINATIONS.filter((d) => d.slug !== "agra" && d.imageWide);
    expect(portraitOnly).toEqual([]);
  });

  it("keeps both Taj hero masters inside the byte budget", () => {
    const budget: Record<string, number> = {
      "/wonders/taj-mahal-wide.jpg": 1_500_000,
      "/wonders/taj-mahal-4k.jpg": 2_000_000,
    };
    for (const [file, max] of Object.entries(budget)) {
      const { size } = statSync(join(process.cwd(), "public", file));
      expect(size, `${file} is ${size} bytes`).toBeLessThan(max);
    }
  });
});
