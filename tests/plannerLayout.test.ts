import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The home planner row (From / To / When / People) must never let the native
 * date field run into the People box. jsdom has no layout engine, so this test
 * packs the row from the numbers console.css declares — the same numbers the
 * browser lays out with — and checks the resulting boxes for overlap.
 */

const CSS = readFileSync(join(process.cwd(), "src/app/console.css"), "utf8");

/** A native `input[type=date]` needs this much room before the digits cover
 *  its calendar button (measured in Chromium at 1rem). */
const DATE_WIDGET_MIN = 168;
const GAP = 12; // .console__bar gap: var(--s3)
const CONSOLE_PAD = 16; // .console padding: var(--s4)
const CONSOLE_BORDER = 1;

function rule(selector: string, from = 0): string {
  const start = CSS.indexOf(`${selector} {`, from);
  if (start === -1) throw new Error(`missing rule ${selector}`);
  const end = CSS.indexOf("}", start);
  return CSS.slice(start + selector.length + 2, end);
}

/** Parses the `flex: <grow> <shrink> <basis>` shorthand. */
function flexBasis(block: string): { grow: number; shrink: number; basis: number } {
  const m = block.match(/flex:\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(px|%)/);
  if (!m) throw new Error("missing flex shorthand");
  expect(m[4]).toBe("px");
  return { grow: Number(m[1]), shrink: Number(m[2]), basis: Number(m[3]) };
}

function px(block: string, prop: string): number {
  const m = block.match(new RegExp(`(?:^|[;{\\s])${prop}\\s*:\\s*(-?[\\d.]+)px`));
  if (!m) throw new Error(`missing ${prop}`);
  return Number(m[1]);
}

/** Shell width from globals.css: min(1220px, 100% - 40px), minus the console's own chrome. */
function barWidth(viewport: number): number {
  return Math.min(1220, viewport - 40) - CONSOLE_PAD * 2 - CONSOLE_BORDER * 2;
}

type Item = { label: string; basis: number; grow: number };
type Box = Item & { x: number; right: number };

/** One pass of the flex algorithm: place items in a row, wrap what does not fit, grow the rest. */
function packRows(items: Item[], rowWidth: number): Box[][] {
  const rows: Item[][] = [];
  let row: Item[] = [];
  let used = 0;
  for (const item of items) {
    const need = row.length === 0 ? item.basis : used + GAP + item.basis;
    if (need > rowWidth && row.length > 0) {
      rows.push(row);
      row = [item];
      used = item.basis;
    } else {
      row.push(item);
      used = need;
    }
  }
  rows.push(row);

  return rows.map((r) => {
    const fixed = r.reduce((sum, i) => sum + i.basis, 0) + GAP * (r.length - 1);
    const free = Math.max(0, rowWidth - fixed);
    const growTotal = r.reduce((sum, i) => sum + i.grow, 0);
    let x = 0;
    return r.map((i) => {
      const width = i.grow > 0 && growTotal > 0 ? i.basis + (free * i.grow) / growTotal : i.basis;
      const box: Box = { ...i, x, right: x + width };
      x = box.right + GAP;
      return box;
    });
  });
}

describe("home planner row", () => {
  it("never lets a native field shrink below the date widget width", () => {
    const narrow = rule(".console__field--narrow");
    const { grow, shrink } = flexBasis(narrow);
    expect(grow).toBe(0);
    expect(shrink).toBe(0);
    expect(px(narrow, "min-width")).toBeGreaterThanOrEqual(DATE_WIDGET_MIN);
  });

  it("wraps the bar and keeps each control inside its own column", () => {
    expect(rule(".console__bar")).toMatch(/flex-wrap:\s*wrap/);
    const field = rule(".console__field");
    expect(field).toMatch(/min-width:\s*0/);
    expect(field).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });

  it("stacks both native fields full width on phones", () => {
    const media = CSS.indexOf("@media (max-width: 620px)");
    expect(media).toBeGreaterThan(-1);
    const block = CSS.slice(media, CSS.indexOf("\n}\n", media));
    expect(block).toMatch(/\.console__field\s*\{[^}]*flex:\s*1 1 100%/);
    expect(block).toMatch(/\.console__field--narrow\s*\{[^}]*flex:\s*1 1 100%/);
  });

  for (const viewport of [1280, 820, 390]) {
    it(`keeps When and People in non-overlapping boxes at ${viewport}px`, () => {
      const narrow = flexBasis(rule(".console__field--narrow"));
      const items: Item[] = [
        { label: "From", basis: 160, grow: 1 },
        { label: "To", basis: 160, grow: 1 },
        { label: "When", basis: narrow.basis, grow: narrow.grow },
        { label: "People", basis: narrow.basis, grow: narrow.grow },
      ];

      const width = barWidth(viewport);
      const rows = packRows(items, width);
      const boxes = rows.flat();

      for (const row of rows) {
        for (let i = 0; i < row.length; i++) {
          for (let j = i + 1; j < row.length; j++) {
            const overlap = Math.min(row[i].right, row[j].right) - Math.max(row[i].x, row[j].x);
            expect(overlap, `${row[i].label} vs ${row[j].label}`).toBeLessThanOrEqual(0.5);
          }
        }
      }

      for (const box of boxes) {
        expect(box.right).toBeLessThanOrEqual(width + 0.5);
      }

      const when = boxes.find((b) => b.label === "When")!;
      const people = boxes.find((b) => b.label === "People")!;
      expect(when.right - when.x).toBeGreaterThanOrEqual(DATE_WIDGET_MIN);
      expect(people.right - people.x).toBeGreaterThanOrEqual(DATE_WIDGET_MIN);
    });
  }
});
