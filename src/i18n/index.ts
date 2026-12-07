import { en, hi, type Messages } from "./messages";

export type Locale = "en" | "hi";

export const LOCALES: Locale[] = ["en", "hi"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "ait-locale";
export const LOCALE_STORAGE_KEY = "ait-locale";
export const LANGUAGE_NAMES: Record<Locale, string> = { en: "English", hi: "हिन्दी" };

const catalogs: Record<Locale, Messages> = { en, hi };

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "hi";
}

/** BCP 47 tag for Intl formatters. */
export function intlLocale(locale: Locale): string {
  return locale === "hi" ? "hi-IN" : "en-IN";
}

export type TFunction = (key: string, vars?: Record<string, string | number>) => string;

type Vars = Record<string, string | number>;

function findClosingBrace(template: string, start: number): number {
  let depth = 0;
  for (let index = start; index < template.length; index += 1) {
    const char = template[index];
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function pluralCategory(locale: Locale, value: number): string {
  try {
    return new Intl.PluralRules(intlLocale(locale)).select(value);
  } catch {
    return value === 1 ? "one" : "other";
  }
}

/** Parses `one {...} other {...}` bodies of a plural argument. */
function pluralBranches(body: string): { selector: string; text: string }[] {
  const branches: { selector: string; text: string }[] = [];
  let index = 0;
  while (index < body.length) {
    const brace = body.indexOf("{", index);
    if (brace === -1) break;
    const selector = body.slice(index, brace).trim().replace(/=$/, "");
    const close = findClosingBrace(body, brace);
    if (close === -1) break;
    branches.push({ selector, text: body.slice(brace + 1, close) });
    index = close + 1;
  }
  return branches;
}

function evaluateArgument(body: string, vars: Vars, locale: Locale): string {
  const plural = /^\s*(\w+)\s*,\s*plural\s*,\s*([\s\S]*)$/.exec(body);
  if (plural) {
    const [, key, branches] = plural;
    const raw = Number(vars[key] ?? 0);
    const category = pluralCategory(locale, raw);
    const options = pluralBranches(branches);
    const chosen =
      options.find((option) => option.selector === category) ??
      options.find((option) => option.selector === "other");
    if (!chosen) return String(raw);
    const number = new Intl.NumberFormat(intlLocale(locale)).format(raw);
    return formatMessage(chosen.text.replace(/#/g, number), vars, locale);
  }

  const name = body.trim();
  const value = vars[name];
  return value === undefined ? "" : String(value);
}

/**
 * Small ICU subset: {name} interpolation and {name, plural, one {...} other {...}}.
 * Enough for this catalog, no runtime dependency.
 */
export function formatMessage(template: string, vars: Vars, locale: Locale): string {
  let output = "";
  let index = 0;
  while (index < template.length) {
    const char = template[index];
    if (char !== "{") {
      output += char;
      index += 1;
      continue;
    }
    const close = findClosingBrace(template, index);
    if (close === -1) {
      output += template.slice(index);
      break;
    }
    output += evaluateArgument(template.slice(index + 1, close), vars, locale);
    index = close + 1;
  }
  return output;
}

/** Falls back to English, then to the key itself, so a gap never renders empty. */
export function translate(locale: Locale, key: string, vars: Vars = {}): string {
  const template = catalogs[locale]?.[key] ?? catalogs[DEFAULT_LOCALE][key];
  if (template === undefined) return key;
  return formatMessage(template, vars, locale);
}

export function createTranslator(locale: Locale): TFunction {
  return (key, vars) => translate(locale, key, vars);
}

export function catalogFor(locale: Locale): Messages {
  return catalogs[locale] ?? catalogs[DEFAULT_LOCALE];
}

export { en as enMessages, hi as hiMessages };
export type { Messages };

/** Locale-aware number/currency/date helpers used by the pages. */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

export function formatCurrency(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatShortDate(value: Date | string, locale: Locale): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
