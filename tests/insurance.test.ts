/**
 * Travel insurance page: official sources only, no price and no rating.
 *
 * These checks guard the rule the page was built on: every link is an official
 * https domain, no insurer is named, nothing quotes a price or a rating, and the
 * "coming soon" button is gone. The partner field stays empty in the config.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  INSURANCE_CLAIMS,
  INSURANCE_COVERS,
  INSURANCE_CHECKS,
  INSURANCE_EXCLUSIONS,
  INSURANCE_OFFICIAL_LINKS,
  INSURANCE_TRIPS,
} from "../src/data/insurance";

const ROOT = process.cwd();

const ALLOWED_OFFICIAL_HOSTS = new Set([
  "irdai.gov.in",
  "bimabharosa.irdai.gov.in",
  "policyholder.gov.in",
]);

const read = (path: string) => readFileSync(join(ROOT, path), "utf8");
const catalog = (locale: "en" | "hi") => JSON.parse(read(`src/i18n/messages/${locale}.json`)) as Record<string, string>;

const en = catalog("en");
const hi = catalog("hi");

const copy = (record: Record<string, string>) => Object.entries(record)
  .filter(([key]) => key.startsWith("insurance."))
  .map(([key, value]) => `${key}: ${value}`)
  .join("\n");

describe("travel insurance official links", () => {
  it("are https and only on the regulator's own domains", () => {
    expect(INSURANCE_OFFICIAL_LINKS.length).toBeGreaterThanOrEqual(2);
    for (const link of INSURANCE_OFFICIAL_LINKS) {
      expect(link.url.startsWith("https://"), link.url).toBe(true);
      const host = new URL(link.url).hostname;
      expect(ALLOWED_OFFICIAL_HOSTS.has(host), `${link.key} ${host}`).toBe(true);
    }
  });

  it("include IRDAI, Bima Bharosa and the policyholder portal once each", () => {
    const keys = INSURANCE_OFFICIAL_LINKS.map((link) => link.key).sort();
    expect(keys).toEqual(["bimabharosa", "irdai", "policyholder"]);
    const urls = new Set(INSURANCE_OFFICIAL_LINKS.map((link) => link.url));
    expect(urls.size).toBe(INSURANCE_OFFICIAL_LINKS.length);
  });

  it("name no insurer and no partner link", () => {
    const source = read("src/app/insurance/page.tsx");
    expect(source).not.toMatch(/insurancePartnerUrl|INSURANCE_PARTNER_URL/);
    expect(source).not.toMatch(/https:\/\/(?!irdai\.gov\.in|bimabharosa\.irdai\.gov\.in|policyholder\.gov\.in)/);
    expect(source).not.toContain("disabled");
  });

  it("keep the partner URL field empty in the config", () => {
    const config = read("src/config/insurance.ts");
    expect(config).toMatch(/INSURANCE_PARTNER_URL\s*=\s*""/);
  });
});

describe("travel insurance copy", () => {
  it("has every section in English and Hindi", () => {
    const keys = [
      "insurance.title",
      "insurance.lede",
      "insurance.disclaimer",
      "insurance.coversTitle",
      "insurance.exclusionsTitle",
      "insurance.checkTitle",
      "insurance.checkNote",
      "insurance.claimsTitle",
      "insurance.tripsTitle",
      "insurance.linksTitle",
      "insurance.linksNote",
      "insurance.homeTitle",
      "insurance.homeBody",
      "insurance.homeLink",
    ];
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy();
      expect(hi[key], `hi ${key}`).toBeTruthy();
    }
    for (const item of INSURANCE_COVERS) {
      expect(en[`insurance.cover.${item}`], `en cover ${item}`).toBeTruthy();
      expect(hi[`insurance.cover.${item}`], `hi cover ${item}`).toBeTruthy();
    }
    for (const item of INSURANCE_EXCLUSIONS) {
      expect(en[`insurance.exclusion.${item}`], `en exclusion ${item}`).toBeTruthy();
      expect(hi[`insurance.exclusion.${item}`], `hi exclusion ${item}`).toBeTruthy();
    }
    for (const item of INSURANCE_CHECKS) {
      for (const part of ["title", "body"]) {
        expect(en[`insurance.check.${item}.${part}`], `en check ${item} ${part}`).toBeTruthy();
        expect(hi[`insurance.check.${item}.${part}`], `hi check ${item} ${part}`).toBeTruthy();
      }
    }
    for (const item of INSURANCE_CLAIMS) {
      expect(en[`insurance.claim.${item}`], `en claim ${item}`).toBeTruthy();
      expect(hi[`insurance.claim.${item}`], `hi claim ${item}`).toBeTruthy();
    }
    for (const item of INSURANCE_TRIPS) {
      for (const part of ["label", "title", "body"]) {
        expect(en[`insurance.trip.${item}.${part}`], `en trip ${item} ${part}`).toBeTruthy();
        expect(hi[`insurance.trip.${item}.${part}`], `hi trip ${item} ${part}`).toBeTruthy();
      }
    }
    for (const link of INSURANCE_OFFICIAL_LINKS) {
      for (const part of ["name", "body"]) {
        expect(en[`insurance.link.${link.key}.${part}`], `en link ${link.key} ${part}`).toBeTruthy();
        expect(hi[`insurance.link.${link.key}.${part}`], `hi link ${link.key} ${part}`).toBeTruthy();
      }
    }
  });

  it("quotes no price, rating, review or count in either language", () => {
    const forbidden = [
      /₹/,
      /\brs\.?\s?\d/i,
      /\$\s?\d/,
      /\bpremium\b/i,
      /\bper\s+(day|trip|person)\b/i,
      /\bstarting at\b/i,
      /\b\d(?:\.\d)?\s*\/\s*5\b/,
      /\b\d(?:\.\d)?\s*stars?\b/i,
      /\breviews?\b/i,
      /\bbest\b/i,
      /\bcheapest\b/i,
      /^\s*\d+\s+(policies|plans|insurers|customers)\b/im,
    ];
    for (const [locale, record] of [["en", en], ["hi", hi]] as const) {
      const text = copy(record);
      for (const pattern of forbidden) {
        expect(pattern.test(text), `${locale} copy matches ${pattern}`).toBe(false);
      }
    }
  });

  it("has no coming-soon wording left", () => {
    expect(copy(en)).not.toMatch(/coming soon/i);
    expect(copy(hi)).not.toMatch(/जल्द आ रहा/);
    expect(read("src/app/insurance/page.tsx")).not.toMatch(/comingSoon/i);
  });
});
