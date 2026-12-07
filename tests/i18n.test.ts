import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import {
  DEFAULT_LOCALE,
  LOCALES,
  catalogFor,
  createTranslator,
  enMessages,
  formatCurrency,
  formatShortDate,
  hiMessages,
  intlLocale,
} from "@/i18n";

const catalogs = { en: enMessages, hi: hiMessages };

/** Placeholder names used by a message, with plural arguments reduced to their key. */
function placeholders(template: string): string[] {
  const found: string[] = [];
  const pattern = /\{\s*(\w+)\s*(?:,\s*plural\s*,)?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(template)) !== null) {
    found.push(match[1]);
  }
  return [...new Set(found)].sort();
}

describe("i18n catalog", () => {
  it("keeps the source locale non-empty and default to English", () => {
    expect(DEFAULT_LOCALE).toBe("en");
    expect(Object.keys(enMessages).length).toBeGreaterThan(50);
    for (const [key, value] of Object.entries(enMessages)) {
      expect(value.trim(), `en:${key}`).not.toBe("");
    }
  });

  it("has no missing keys in any locale (missing-keys check)", () => {
    const sourceKeys = Object.keys(enMessages).sort();
    for (const locale of LOCALES) {
      const keys = Object.keys(catalogs[locale]);
      const missing = sourceKeys.filter((key) => !(key in catalogs[locale]));
      const extra = keys.filter((key) => !(key in enMessages));
      expect(missing, `${locale} is missing keys`).toEqual([]);
      expect(extra, `${locale} has keys that en does not`).toEqual([]);
    }
  });

  it("has no empty translations", () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(catalogs[locale])) {
        expect(value.trim(), `${locale}:${key}`).not.toBe("");
      }
    }
  });

  it("uses the same placeholders in every locale", () => {
    for (const [key, source] of Object.entries(enMessages)) {
      const expected = placeholders(source);
      for (const locale of LOCALES) {
        expect(placeholders(catalogs[locale][key]), `${locale}:${key}`).toEqual(expected);
      }
    }
  });

  it("offers one/other plural forms wherever a plural is used", () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(catalogs[locale])) {
        if (!value.includes(", plural,")) continue;
        expect(value, `${locale}:${key} needs one`).toMatch(/one\s*\{/);
        expect(value, `${locale}:${key} needs other`).toMatch(/other\s*\{/);
      }
    }
  });

  it("resolves Hindi and English copy through the translator", () => {
    expect(createTranslator("en")("header.flights")).toBe("Flights");
    expect(createTranslator("hi")("header.flights")).toBe("फ़्लाइट");
    expect(createTranslator("hi")("pkg.starts", { city: "Delhi" })).toBe("Delhi से शुरू");
  });

  it("picks plural forms per locale", () => {
    const en = createTranslator("en");
    const hi = createTranslator("hi");
    expect(en("dest.eyebrow", { count: 1 })).toBe("1 destination · each with its own page");
    expect(en("dest.eyebrow", { count: 24 })).toBe("24 destinations · each with its own page");
    expect(hi("dest.eyebrow", { count: 24 })).toBe("24 डेस्टिनेशन · हर एक का अपना पेज");
    expect(hi("bus.resultCount", { count: 1 })).toBe("1 साइट मिली");
  });

  it("falls back to English and then to the key, never to an empty string", () => {
    const hi = createTranslator("hi");
    expect(hi("console.mode.flight")).toBe("फ़्लाइट");
    expect(hi("missing.key.entirely")).toBe("missing.key.entirely");
    expect(catalogFor("hi")["footer.desk"]).toBe("डेस्क");
  });

  it("formats prices and dates with Intl per locale", () => {
    expect(intlLocale("hi")).toBe("hi-IN");
    expect(formatCurrency(12000, "en")).toBe("₹12,000");
    expect(formatCurrency(12000, "hi")).toBe("₹12,000");
    const date = new Date("2026-12-19T00:00:00Z");
    expect(formatShortDate(date, "en")).toContain("2026");
    expect(formatShortDate(date, "hi")).not.toBe(formatShortDate(date, "en"));
  });

  it("has a catalog for every key the source uses", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(join(process.cwd(), "src"));

    const used = new Set<string>();
    for (const file of files) {
      if (file.includes(`${sep}i18n${sep}`)) continue;
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/\bt\(\s*"([a-z][\w.]*)"/g)) used.add(match[1]);
    }

    expect(used.size).toBeGreaterThan(50);
    const missing = [...used].filter((key) => !(key in enMessages)).sort();
    expect(missing, "keys used in src but absent from en.json").toEqual([]);

    for (const locale of LOCALES) {
      const raw = JSON.parse(readFileSync(join(process.cwd(), "src/i18n/messages", `${locale}.json`), "utf8"));
      expect(Object.keys(raw).length, `${locale}.json`).toBe(Object.keys(enMessages).length);
    }
  });
});
