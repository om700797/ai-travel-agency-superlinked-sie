import { describe, expect, it, vi } from "vitest";
import { CURRENCY_LIST, DEFAULT_FROM, DEFAULT_TO, currencyName } from "@/data/currencies";
import {
  RATES_ENDPOINT,
  RATES_TTL_MS,
  convert,
  crossRate,
  fetchRates,
  formatAmount,
  formatRate,
  formatUpdatedAt,
  isFresh,
  type RateTable,
} from "@/lib/rates";

const table: RateTable = {
  base: "USD",
  rates: { USD: 1, INR: 83, EUR: 0.9, JPY: 150 },
  updatedAtUtc: "Fri, 28 Nov 2026 00:00:01 +0000",
  fetchedAt: 1_000,
};

describe("currency list", () => {
  it("starts with INR and defaults to USD -> INR", () => {
    expect(CURRENCY_LIST[0].code).toBe("INR");
    expect(DEFAULT_FROM).toBe("USD");
    expect(DEFAULT_TO).toBe("INR");
  });

  it("has unique ISO codes with names", () => {
    const codes = CURRENCY_LIST.map((currency) => currency.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.length).toBeGreaterThan(140);
    for (const currency of CURRENCY_LIST) {
      expect(currency.code).toMatch(/^[A-Z]{3}$/);
      expect(currency.name.length).toBeGreaterThan(2);
    }
    expect(currencyName("INR")).toBe("Indian Rupee");
    expect(currencyName("ZZZ")).toBe("ZZZ");
  });
});

describe("rate maths", () => {
  it("derives a cross rate by division of the base rates", () => {
    expect(crossRate(table, "USD", "INR")).toBe(83);
    expect(crossRate(table, "EUR", "INR")).toBeCloseTo(83 / 0.9, 10);
    expect(crossRate(table, "USD", "USD")).toBe(1);
    expect(crossRate(table, "USD", "XXX")).toBeNull();
  });

  it("converts the entered amount", () => {
    expect(convert(table, 10, "USD", "INR")).toBe(830);
    expect(convert(table, 830, "INR", "USD")).toBeCloseTo(10, 10);
    expect(convert(table, Number.NaN, "USD", "INR")).toBeNull();
  });

  it("keeps a cached table for one hour", () => {
    expect(RATES_TTL_MS).toBe(60 * 60 * 1000);
    expect(isFresh(table, 1_000 + RATES_TTL_MS - 1)).toBe(true);
    expect(isFresh(table, 1_000 + RATES_TTL_MS)).toBe(false);
    expect(isFresh(null)).toBe(false);
  });

  it("formats rates, amounts and the update time", () => {
    expect(formatRate(83)).toContain("83");
    expect(formatRate(0.000123)).toMatch(/0\.0001/);
    expect(formatAmount(830, "INR")).toContain("INR");
    expect(formatAmount(830, "INR")).toContain("830");
    expect(formatUpdatedAt("Fri, 28 Nov 2026 00:00:01 +0000")).not.toBe("");
    expect(formatUpdatedAt("not a date")).toBe("");
  });
});

describe("live rate fetch", () => {
  const stub = (impl: (url: string) => Promise<unknown>) => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", (url: string) => {
      calls.push(url);
      return impl(url);
    });
    return calls;
  };

  const jsonResponse = (body: unknown, ok = true, status = 200) => ({
    ok,
    status,
    json: async () => body,
  });

  it("asks the same-origin rates route and returns only what it sent", async () => {
    const calls = stub(async () =>
      jsonResponse({
        base: "INR",
        rates: { INR: 1, USD: 0.0119 },
        updatedAtUtc: "Fri, 29 Nov 2026 00:00:01 +0000",
        fetchedAt: 1_796_000_000_000,
      }),
    );

    const table = await fetchRates();

    expect(calls).toHaveLength(1);
    expect(RATES_ENDPOINT).toBe("/api/rates");
    expect(calls[0].startsWith(`${RATES_ENDPOINT}?t=`)).toBe(true);
    expect(table.base).toBe("INR");
    expect(table.rates).toEqual({ INR: 1, USD: 0.0119 });
    expect(table.updatedAtUtc).toBe("Fri, 29 Nov 2026 00:00:01 +0000");
    vi.unstubAllGlobals();
  });

  it("rejects instead of inventing a rate when the network call fails", async () => {
    stub(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(fetchRates()).rejects.toThrow("Failed to fetch");
    vi.unstubAllGlobals();
  });

  it("rejects on an HTTP error status", async () => {
    stub(async () => jsonResponse({}, false, 503));
    await expect(fetchRates()).rejects.toThrow("503");
    vi.unstubAllGlobals();
  });

  it("rejects a payload with no usable INR rate", async () => {
    stub(async () => jsonResponse({ base: "INR", rates: { USD: 1 } }));
    await expect(fetchRates()).rejects.toThrow("no usable table");
    vi.unstubAllGlobals();
  });
});
