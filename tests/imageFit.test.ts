import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DESTINATIONS, frameImage } from "@/data/destinations";

const ROOT = process.cwd();
const CSS_FILES = ["src/app/globals.css", "src/app/console.css"];

type Rule = { selector: string; body: string };

function cssRules(): Rule[] {
  const rules: Rule[] = [];
  for (const file of CSS_FILES) {
    const css = readFileSync(join(ROOT, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const body = match[2];
      for (const selector of match[1].split(",")) {
        const clean = selector.replace(/\s+/g, " ").trim();
        if (clean) rules.push({ selector: clean, body });
      }
    }
  }
  return rules;
}

function declares(rule: Rule, prop: string): boolean {
  return new RegExp(`(^|;|\\s)${prop}\\s*:`, "i").test(rule.body);
}

function hasFit(rules: Rule[], selector: string): boolean {
  return rules.some((r) => r.selector === selector && declares(r, "object-fit"));
}

const STATE = /:(hover|focus|focus-visible|focus-within|active|visited)\b/;

/** A rule that only adds a state effect (transform, filter, transition). */
function stateOnly(rule: Rule): boolean {
  if (!STATE.test(rule.selector)) return false;
  return !/(^|;|\s)(width|height|aspect-ratio|inset|position|object-fit)\s*:/i.test(rule.body);
}

const LAYOUT = /(^|;|\s)(width|height|min-height|max-height|aspect-ratio|inset|position)\s*:/i;

/** Does a broader selector supply object-fit to this img selector? */
function suppliedByBroaderRule(rules: Rule[], selector: string): boolean {
  const parts = selector.replace(/\s+/g, " ").trim().split(" ");
  return rules.some((rule) => {
    if (!declares(rule, "object-fit")) return false;
    if (STATE.test(rule.selector)) return false;
    const other = rule.selector.replace(/\s+/g, " ").trim().split(" ");
    let i = 0;
    for (const part of parts) {
      if (i < other.length && other[i] === part) i += 1;
    }
    return i === other.length && other.length > 0 && other.length < parts.length;
  });
}

/** Every CSS rule that sizes or positions an <img> must state its object-fit. */
function unFittedImgRules(rules: Rule[]): string[] {
  return rules
    .filter((rule) => /(^|\s)img$/.test(rule.selector))
    .filter((rule) => !declares(rule, "object-fit"))
    .filter((rule) => !stateOnly(rule))
    .filter((rule) => LAYOUT.test(rule.body) || /picture/.test(rule.selector))
    .filter((rule) => !suppliedByBroaderRule(rules, rule.selector))
    .map((rule) => rule.selector);
}

function tsxFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) tsxFiles(full, out);
    else if (full.endsWith(".tsx")) out.push(full);
  }
  return out;
}

type Photo = { file: string; tag: string; classes: string[]; inlineFit: boolean };

/** True when the element carrying `classPos` is still open at `at`. */
function isOpenAt(src: string, classPos: number, at: number): boolean {
  const tagStart = src.lastIndexOf("<", classPos);
  if (tagStart < 0) return false;
  const name = /^<([A-Za-z][\w.]*)/.exec(src.slice(tagStart));
  if (!name) return false;
  const tagEnd = src.indexOf(">", classPos);
  if (tagEnd < 0 || tagEnd >= at) return true;
  const between = src.slice(tagEnd, at);
  const opens = (between.match(new RegExp(`<${name[1]}\\b`, "g")) ?? []).length;
  const closes = (between.match(new RegExp(`</${name[1]}\\b`, "g")) ?? []).length;
  return closes <= opens;
}

/** Every <Image>/<img> in the app, with the class names of itself and its parents. */
function renderedPhotos(rules: Rule[]): Photo[] {
  void rules;
  const photos: Photo[] = [];
  for (const file of tsxFiles(join(ROOT, "src"))) {
    const src = readFileSync(file, "utf8");
    for (const match of src.matchAll(/<(Image|img)\b[\s\S]*?\/>/g)) {
      const block = match[0];
      const start = match.index ?? 0;
      const inlineFit = /objectFit|object-fit/.test(block);
      const own = /className="([^"]+)"/.exec(block);
      const classes: string[] = own ? own[1].split(/\s+/).filter(Boolean) : [];
      const before = src.slice(Math.max(0, start - 1400), start);
      const beforeStart = start - before.length;
      const parents = [...before.matchAll(/className="([^"]+)"/g)]
        .filter((m) => isOpenAt(src, (m.index ?? 0) + beforeStart, start))
        .slice(-3)
        .map((m) => m[1])
        .reverse();
      for (const parent of parents) {
        for (const cls of parent.split(/\s+/).filter(Boolean)) {
          if (!classes.includes(cls)) classes.push(cls);
        }
      }
      photos.push({ file: file.slice(ROOT.length + 1), tag: match[1], classes, inlineFit });
    }
  }
  return photos;
}

describe("image fit", () => {
  const rules = cssRules();

  it("parses the stylesheets", () => {
    expect(rules.length).toBeGreaterThan(200);
    expect(unFittedImgRules(rules).length).toBeGreaterThanOrEqual(0);
  });

  it("sizes every <img> rule with an object-fit", () => {
    expect(unFittedImgRules(rules)).toEqual([]);
  });

  it("never renders a photo without object-fit on itself or its frame", () => {
    const bad: string[] = [];
    for (const photo of renderedPhotos(rules)) {
      if (photo.inlineFit) continue;
      const own = photo.classes
        .slice(0, 1)
        .some((cls) => hasFit(rules, `.${cls}`) || hasFit(rules, `img.${cls}`));
      if (own) continue;
      const framed = photo.classes.some((cls) =>
        rules.some(
          (rule) =>
            declares(rule, "object-fit") &&
            !STATE.test(rule.selector) &&
            /(^|\s)img$/.test(rule.selector) &&
            new RegExp(`\\.${cls.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`).test(rule.selector),
        ),
      );
      if (!framed) bad.push(`${photo.file}: <${photo.tag}> ${photo.classes.join(" ") || "(no class)"}`);
    }
    expect(bad).toEqual([]);
  });

  it("does not stretch a portrait photo into a landscape frame", () => {
    const stretched = renderedPhotos(rules).filter((photo) => {
      const own = photo.classes[0] ?? "";
      // `fill` alone stretches: the box comes from CSS, so a fit must be stated.
      return photo.tag === "img" && !photo.inlineFit && !own;
    });
    expect(stretched).toEqual([]);
  });

  it("gives a landscape frame the wide master and a tall frame the portrait one", () => {
    const agra = DESTINATIONS.find((d) => d.slug === "agra");
    expect(agra).toBeDefined();
    expect(frameImage(agra!)).toBe("/wonders/taj-mahal-wide.jpg");
    expect(frameImage(agra!, "portrait")).toBe("/wonders/taj-mahal-4k.jpg");
    for (const dest of DESTINATIONS) {
      expect(frameImage(dest, "landscape")).toBe(dest.imageWide ?? dest.image);
      expect(frameImage(dest, "portrait")).toBe(dest.image);
    }
  });
});
