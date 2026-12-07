import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
// Load order is the cascade order: console.css is imported after globals.css.
const CSS_FILES = ["src/app/globals.css", "src/app/console.css"];

type Decl = { file: string; selector: string; body: string; index: number };

function stylesheets(): { css: string; decls: Decl[]; tokens: Map<string, string> }[] {
  return CSS_FILES.map((file) => {
    const css = readFileSync(join(ROOT, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const tokens = new Map<string, string>();
    for (const block of css.matchAll(/:root\s*\{([^{}]*)\}/g)) {
      for (const decl of block[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
        tokens.set(decl[1], decl[2].trim());
      }
    }
    const decls: Decl[] = [];
    for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const body = match[2];
      for (const selector of match[1].split(",")) {
        const clean = selector.replace(/\s+/g, " ").trim();
        if (clean && !clean.startsWith("@")) decls.push({ file, selector: clean, body, index: match.index ?? 0 });
      }
    }
    return { css, decls, tokens };
  });
}

const SHEETS = stylesheets();
const ALL_DECLS = SHEETS.flatMap((sheet) => sheet.decls);

function resolve(value: string, seen: string[] = []): string {
  const trimmed = value.trim();
  const variable = /^var\(\s*(--[\w-]+)/.exec(trimmed);
  if (variable) {
    if (seen.includes(variable[1])) throw new Error(`token cycle at ${variable[1]}`);
    // Later stylesheets win, mirroring the cascade for :root custom properties.
    const owner = [...SHEETS].reverse().find((sheet) => sheet.tokens.has(variable[1]));
    if (!owner) throw new Error(`token ${variable[1]} is not defined`);
    return resolve(owner.tokens.get(variable[1])!, [...seen, variable[1]]);
  }
  return trimmed;
}

function rgb(value: string): { r: number; g: number; b: number } {
  const colour = resolve(value);
  const hex = /^#([0-9a-f]{6})$/i.exec(colour);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const short = /^#([0-9a-f]{3})$/i.exec(colour);
  if (short) {
    const [r, g, b] = short[1].split("");
    return { r: parseInt(r + r, 16), g: parseInt(g + g, 16), b: parseInt(b + b, 16) };
  }
  const fn = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(colour);
  if (fn) return { r: Number(fn[1]), g: Number(fn[2]), b: Number(fn[3]) };
  throw new Error(`cannot read colour "${value}" -> "${colour}"`);
}

function luminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: string, b: string): number {
  const l1 = luminance(rgb(a));
  const l2 = luminance(rgb(b));
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Last declaration of `prop` for `selector`, in file load order. */
function lastValue(selector: string, prop: string): string {
  const pattern = new RegExp(`(^|;|\\s)${prop}\\s*:`, "i");
  const owner = [...ALL_DECLS]
    .filter((decl) => decl.selector === selector && pattern.test(decl.body))
    .at(-1);
  if (!owner) throw new Error(`${selector} never declares ${prop}`);
  const match = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i").exec(owner.body);
  return match![1].trim();
}

/** (ids, classes/attributes/pseudo-classes, elements) as one comparable weight. */
function specificity(selector: string): number {
  const ids = (selector.match(/#[\w-]+/g) ?? []).length;
  const classes = (selector.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length;
  const elements = (selector.match(/(^|[\s>+~])[a-z][\w-]*/g) ?? []).length;
  return ids * 10_000 + classes * 100 + elements;
}

/** The declaration that actually wins for `prop` among rules that can match the node. */
function cascadeColor(candidates: string[], prop = "color"): { selector: string; value: string } {
  let best: { selector: string; value: string; weight: number; order: number } | null = null;
  for (const [order, decl] of ALL_DECLS.entries()) {
    if (!candidates.includes(decl.selector)) continue;
    const match = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i").exec(decl.body);
    if (!match) continue;
    const weight = specificity(decl.selector);
    if (!best || weight > best.weight || (weight === best.weight && order > best.order)) {
      best = { selector: decl.selector, value: match[1].trim(), weight, order };
    }
  }
  if (!best) throw new Error(`no ${prop} rule for ${candidates.join(" | ")}`);
  return { selector: best.selector, value: best.value };
}

describe("assistant panel contrast", () => {
  // Lightest paint inside each surface, so a pass here holds everywhere on it.
  const zarvisBody = "var(--ai-dark-glow)";
  const zarvisHead = "var(--ai-dark-head)";
  const mercuryBg = "var(--ai-light-bg)";
  const mercuryHead = "var(--ai-light-head)";

  const zarvisTitle = cascadeColor(["h1", "h2", ".ai-panel__titles h2", ".ai-panel__head--dark .ai-panel__titles h2"]);
  const zarvisSubtitle = cascadeColor(["p", ".ai-panel__titles p", ".ai-panel__head--dark .ai-panel__titles p"]);
  const mercuryTitle = cascadeColor(["h1", "h2", ".ai-panel__titles h2", ".ai-panel--chat .ai-panel__titles h2"]);
  const mercurySubtitle = cascadeColor(["p", ".ai-panel__titles p", ".ai-panel--chat .ai-panel__titles p"]);

  it("would be ink-on-ink with the global heading rule alone, so the head rule must exist", () => {
    expect(contrast("var(--ink)", zarvisHead)).toBeLessThan(4.5);
    expect(specificity(zarvisTitle.selector)).toBeGreaterThan(specificity("h2"));
  });

  it("paints the Zarvis title and subtitle from the dark-head tokens", () => {
    expect(resolve(zarvisTitle.value)).toBe(resolve("var(--ai-dark-ink)"));
    expect(resolve(zarvisSubtitle.value)).toBe(resolve("var(--ai-dark-ink-soft)"));
  });

  it("keeps every Zarvis text above 4.5:1 on the dark HUD", () => {
    const pairs: [string, string, string][] = [
      ["title", zarvisTitle.value, zarvisHead],
      ["subtitle", zarvisSubtitle.value, zarvisHead],
      ["close button", lastValue(".ai-panel__head--dark .ai-close", "color"), zarvisHead],
      ["status line", lastValue(".zarvis-state", "color"), zarvisBody],
      ["empty state", lastValue(".zarvis-empty", "color"), zarvisBody],
      ["not-configured notice", lastValue(".ai-notice--dark", "color"), zarvisBody],
      ["mute toggle", lastValue(".zarvis-mute", "color"), zarvisBody],
      ["transcript", lastValue(".zarvis-line", "color"), zarvisBody],
      ["transcript label", lastValue(".zarvis-line span", "color"), zarvisBody],
      ["footer", lastValue(".ai-foot--dark", "color"), lastValue(".ai-foot--dark", "background")],
    ];
    const failing = pairs.map(([name, fg, bg]) => ({ name, ratio: contrast(fg, bg) })).filter((p) => p.ratio < 4.5);
    expect(failing).toEqual([]);
  });

  it("keeps every Mercury text above 4.5:1 on the light card", () => {
    const pairs: [string, string, string][] = [
      ["title", mercuryTitle.value, mercuryHead],
      ["subtitle", mercurySubtitle.value, mercuryHead],
      ["close button", lastValue(".ai-panel--chat .ai-close", "color"), mercuryBg],
      ["intro copy", lastValue(".ai-intro p", "color"), mercuryBg],
      ["starter chip", lastValue(".ai-starters button", "color"), lastValue(".ai-starters button", "background")],
      ["assistant turn", lastValue(".ai-panel", "color"), lastValue(".ai-turn--assistant", "background")],
      ["user turn", lastValue(".ai-turn--user", "color"), lastValue(".ai-turn--user", "background")],
      ["error turn", lastValue(".ai-turn.is-error", "color"), lastValue(".ai-turn.is-error", "background")],
      ["notice", lastValue(".ai-notice", "color"), lastValue(".ai-notice", "background")],
      ["composer hint", lastValue(".ai-count", "color"), lastValue(".ai-compose", "background")],
      ["footer", lastValue(".ai-foot", "color"), lastValue(".ai-foot", "background")],
    ];
    const failing = pairs.map(([name, fg, bg]) => ({ name, ratio: contrast(fg, bg) })).filter((p) => p.ratio < 4.5);
    expect(failing).toEqual([]);
  });
});

describe("mobile menu contrast", () => {
  const panelBg = lastValue(".nav.is-open", "background");
  const linkColour = lastValue(".nav a:not(.btn)", "color");

  it("paints the open panel with the chrome background, not the old white", () => {
    expect(resolve(panelBg)).toBe(resolve("var(--chrome-bg)"));
  });

  it("inherits light text in the panel so no rule can leave ink on black", () => {
    expect(contrast(lastValue(".nav.is-open", "color"), panelBg)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the panel links at 4.5:1 or better on that panel", () => {
    expect(contrast(linkColour, panelBg)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps every item the panel renders above 4.5:1", () => {
    const pairs: [string, string, string][] = [
      ["menu link", linkColour, panelBg],
      ["active menu link", lastValue('.nav a[aria-current="page"]:not(.btn)', "color"), panelBg],
      ["Services trigger", lastValue(".nav.is-open .nav-services", "color"), panelBg],
      ["site name", lastValue(".logo", "color"), lastValue(".site-header", "background")],
      ["tagline", lastValue(".logo small", "color"), lastValue(".site-header", "background")],
      ["language toggle", lastValue(".lang-toggle", "color"), lastValue(".site-header", "background")],
      ["language toggle parts", lastValue(".lang-toggle__part", "color"), lastValue(".site-header", "background")],
      ["language separator", lastValue(".lang-toggle__sep", "color"), lastValue(".site-header", "background")],
    ];
    const failing = pairs
      .map(([name, fg, bg]) => ({ name, ratio: contrast(fg, bg) }))
      .filter((pair) => pair.ratio < 4.5);
    expect(failing).toEqual([]);
  });

  it("keeps pink buttons and retry text readable on their fill", () => {
    expect(contrast(lastValue(".fx-retry", "color"), lastValue(".fx-retry", "background"))).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(lastValue(".header-actions .btn--primary", "color"), lastValue(".header-actions .btn--primary", "background")),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
