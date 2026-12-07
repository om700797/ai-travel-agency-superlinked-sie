import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { IMAGE_CREDITS } from "@/data/imageCredits";

const ROOT = join(__dirname, "..");

const SOURCES = [
  "src/data/destinations.ts",
  "src/data/fixtures.ts",
  "src/data/wonders.ts",
];

function jpegSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file);
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    const isSof =
      marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSof) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error(`${file} has no JPEG size marker`);
}

const photoRefs = (): string[] => {
  const found = new Set<string>();
  for (const rel of SOURCES) {
    const text = readFileSync(join(ROOT, rel), "utf8");
    for (const m of text.matchAll(/\/stock-v4\/([a-z0-9-]+)-\d+\.jpg/g)) {
      found.add(m[1]);
    }
  }
  return [...found].sort();
};

describe("stock-v4 AI photo sets", () => {
  const names = photoRefs();

  it("finds the AI photos the site actually references", () => {
    expect(names.length).toBeGreaterThanOrEqual(18);
    expect(names).toContain("gangotri-dham");
    expect(names).toContain("bangkok-wat-arun");
    expect(names).not.toContain("taj-mahal");
  });

  it.each(photoRefs())("%s ships 480/960/1600 at 3:4", (name) => {
    for (const [w, h] of [
      [480, 640],
      [960, 1280],
      [1600, 2133],
    ]) {
      const file = join(ROOT, "public/stock-v4", `${name}-${w}.jpg`);
      expect(existsSync(file), `${name}-${w}.jpg missing`).toBe(true);
      const size = jpegSize(file);
      expect(size.width).toBe(w);
      // 2133 is 1600 x 4/3 rounded down; allow the single-pixel rounding.
      expect(Math.abs(size.height - h)).toBeLessThanOrEqual(1);
    }
  });

  it.each(photoRefs())("%s has an AI credit entry", (name) => {
    const entry = IMAGE_CREDITS.find((c) => c.file === `/stock-v4/${name}-960.jpg`);
    expect(entry, `${name} missing from IMAGE_CREDITS`).toBeTruthy();
    expect(entry?.artist).toBe("AI-generated image (Gemini)");
  });
});

describe("destinations montage", () => {
  it("ships the mp4 and its poster", () => {
    const video = join(ROOT, "public/destinations-montage.mp4");
    expect(existsSync(video), "destinations-montage.mp4 missing").toBe(true);
    expect(readFileSync(video).byteLength).toBeGreaterThan(1_000_000);
    expect(existsSync(join(ROOT, "public/destinations-flyover-poster.jpg"))).toBe(true);
  });

  it("mounts muted, looping, inline with lazy preload and a play control", () => {
    const source = readFileSync(join(ROOT, "src/components/MontageSection.tsx"), "utf8");
    for (const attr of ["muted", "loop", "playsInline", 'preload="none"', "poster=", "aria-pressed"]) {
      expect(source).toContain(attr);
    }
    expect(source).toContain("IntersectionObserver");
  });
});
