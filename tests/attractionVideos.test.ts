import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allAttractionVideos, attractionVideo, embedSrc } from "@/data/attractionVideos";

const SOURCE = readFileSync("src/data/places.ts", "utf8");

describe("attraction video registry", () => {
  const videos = allAttractionVideos();

  it("keeps the confirmed landmark films", () => {
    expect(attractionVideo("agra", "taj-mahal")?.videoId).toBe("KZzgvng_5GE");
    expect(attractionVideo("dubai", "burj-khalifa")?.videoId).toBe("enVn-8GKu6c");
  });

  it("uses real 11-character YouTube ids, with no duplicates", () => {
    const ids = videos.map((v) => v.videoId);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{11}$/);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points every entry at a matching public watch page", () => {
    for (const v of videos) {
      expect(v.watch).toBe(`https://www.youtube.com/watch?v=${v.videoId}`);
      expect(v.publisher.length).toBeGreaterThan(2);
      expect(v.note.length).toBeGreaterThan(20);
    }
  });

  it("only names places that exist in the directory", () => {
    for (const v of videos) expect(SOURCE, v.placeSlug).toContain(`"${v.placeSlug}"`);
  });

  it("embeds without cookies and never autoplays before a click", () => {
    const src = embedSrc("KZzgvng_5GE");
    expect(src.startsWith("https://www.youtube-nocookie.com/embed/KZzgvng_5GE?")).toBe(true);
    expect(src).toContain("controls=1");
    expect(src).toContain("playsinline=1");
  });

  it("returns nothing for an unknown place, so no player is invented", () => {
    expect(attractionVideo("agra", "mehtab-bagh")).toBeUndefined();
    expect(attractionVideo("dubai", "dubai-mall")).toBeUndefined();
  });
});

describe("blocked embed fallback", () => {
  const player = readFileSync("src/components/AttractionVideo.tsx", "utf8");

  it("offers the plain YouTube link when the player stays silent", () => {
    // A frame that never answers is not playback; the viewer must still get the
    // video in one click, from a plain link.
    expect(player).toMatch(/state === "silent"[\s\S]{0,400}attraction-video__fallback/);
    expect(player).toMatch(/href=\{video\.watch\}/);
  });

  it("never reports playback without the player's own answer", () => {
    expect(player).toMatch(/playerState === 1\) setState\("playing"\)/);
  });
});
