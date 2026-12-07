import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const CSS = readFileSync(join(ROOT, "src/app/console.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const PANEL = readFileSync(join(ROOT, "src/components/ZarvisPanel.tsx"), "utf8");

type Media = { max?: number; min?: number };
type Rule = { selector: string; body: string; media: Media };

function matchingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error("unbalanced braces in console.css");
}

function walk(text: string, media: Media, out: Rule[]): void {
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf("{", i);
    if (open === -1) break;
    const prelude = text.slice(i, open).replace(/\s+/g, " ").trim();
    const close = matchingBrace(text, open);
    const inner = text.slice(open + 1, close);
    if (prelude.startsWith("@media")) {
      const max = /max-width:\s*(\d+)px/.exec(prelude);
      const min = /min-width:\s*(\d+)px/.exec(prelude);
      walk(inner, { ...media, ...(max ? { max: Number(max[1]) } : {}), ...(min ? { min: Number(min[1]) } : {}) }, out);
    } else if (prelude && !prelude.startsWith("@")) {
      out.push({ selector: prelude, body: inner, media });
    }
    i = close + 1;
  }
}

const RULES: Rule[] = [];
walk(CSS, {}, RULES);

function decl(selector: string, prop: string, viewport: number): string | undefined {
  let found: string | undefined;
  for (const rule of RULES) {
    const { max, min } = rule.media;
    if (max !== undefined && viewport > max) continue;
    if (min !== undefined && viewport < min) continue;
    if (!rule.selector.split(",").map((s) => s.trim()).includes(selector)) continue;
    const match = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+);`).exec(rule.body);
    if (match) found = match[1].trim();
  }
  return found;
}

describe("Zarvis panel: chat mode layout", () => {
  const actions = '.ai-panel--zarvis[data-mode="chat"] .zarvis-actions';
  const transcript = '.ai-panel--zarvis[data-mode="chat"] .zarvis-transcript';

  it("hides the voice action row on phones so only the form's Send button survives", () => {
    expect(decl(actions, "display", 390)).toBe("none");
    expect(decl(actions, "display", 1280)).toBeUndefined();
  });

  it("drops the empty transcript's reserved height on phones", () => {
    expect(decl(transcript, "min-height", 390)).toBe("0");
    expect(decl(transcript, "min-height", 1280)).toBeUndefined();
  });

  it("keeps the panel dark", () => {
    const bg = decl(".ai-panel--zarvis", "background-color", 390);
    expect(bg).toMatch(/--ai-dark/);
  });

  it("exposes the current mode on the panel element", () => {
    expect(PANEL).toMatch(/data-mode=\{mode\}/);
  });

  it("keeps Send inside the compose form only", () => {
    expect(PANEL.match(/type="submit"/g) ?? []).toHaveLength(1);
    expect(PANEL).not.toMatch(/Sending…/);
  });
});
