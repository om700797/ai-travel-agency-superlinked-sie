import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  SIE_MATCH_THRESHOLD,
  SIE_MODELS,
  SIE_RERANK_INSTRUCTION,
  buildTripCard,
  daysInText,
  destinationCatalogue,
  monthInText,
  normalizeMonth,
  travelersInText,
  budgetInText,
  type SieEntity,
} from "@/lib/sie";
import { CLICK_WHITELIST, checkAction, isAllowedPath, siePromptBlock } from "@/lib/zarvisAgent";
import { POST as sieTripPost } from "@/app/api/sie/trip/route";

/**
 * The two JSON files in tests/fixtures are response-shape fixtures taken from
 * the SDK's own types (ExtractResult / ScoreResult), not live captures. They
 * exist only so the parser is tested against the exact shape the SDK returns;
 * no runtime code imports them.
 */
const extractFixture = JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/sie-extract.shape.fixture.json"), "utf8")) as {
  entities: SieEntity[];
};

describe("SIE trip card parsing", () => {
  it("maps the extract fixture to typed fields with the entity scores", () => {
    const card = buildTripCard("mujhe december me 5 din ke liye Jaipur jana hai, 4 log, budget 50000", extractFixture.entities);
    expect(card.destination).toEqual({ value: "Jaipur", score: 0.94, source: "sie" });
    expect(card.travel_month).toEqual({ value: "December", score: 0.88, source: "sie" });
    expect(card.trip_days).toEqual({ value: 5, score: 0.81, source: "sie" });
    expect(card.traveler_count).toEqual({ value: 4, score: 0.79, source: "sie" });
    expect(card.budget).toEqual({ value: 50000, score: 0.86, source: "sie" });
    expect(card.origin).toBeNull();
  });

  it("keeps the highest-scoring entity when SIE returns duplicates", () => {
    const card = buildTripCard("Jaipur", [
      { text: "Jaipur", label: "destination", score: 0.4 },
      { text: "Jaipur city", label: "destination", score: 0.91 },
    ]);
    expect(card.destination?.value).toBe("Jaipur city");
    expect(card.destination?.score).toBe(0.91);
  });

  it("fills obvious values from the text with score 0 and source rule, never a fake confidence", () => {
    const card = buildTripCard("4 days in Udaipur for 3 log in February", []);
    expect(card.trip_days).toEqual({ value: 4, score: 0, source: "rule" });
    expect(card.traveler_count).toEqual({ value: 3, score: 0, source: "rule" });
    expect(card.travel_month).toEqual({ value: "February", score: 0, source: "rule" });
    expect(card.destination).toBeNull();
  });

  it("reads Hindi and Hinglish months", () => {
    expect(normalizeMonth("दिसंबर")).toBe("December");
    expect(normalizeMonth("Disambar")).toBe("December");
    expect(normalizeMonth("अक्तूबर")).toBe("October");
    expect(normalizeMonth("someday")).toBeNull();
    expect(monthInText("मुझे दिसंबर में जाना है")).toBe("December");
    expect(monthInText("not a month")).toBeNull();
  });

  it("parses days, people and budgets in Indian units", () => {
    expect(daysInText("5 din ka trip")).toBe(5);
    expect(daysInText("3 nights")).toBe(3);
    expect(travelersInText("4 log hain")).toBe(4);
    expect(travelersInText("6 people")).toBe(6);
    expect(budgetInText("budget 50000")).toBe(50000);
    expect(budgetInText("₹1.5 lakh")).toBe(150000);
    expect(budgetInText("₹50k")).toBe(50000);
    expect(budgetInText("hello")).toBeNull();
  });

  it("keeps multiple interests", () => {
    const card = buildTripCard("food and forts", [
      { text: "food", label: "interest", score: 0.8 },
      { text: "forts", label: "interest", score: 0.7 },
    ]);
    expect(card.interests.map((interest) => interest.value)).toEqual(["food", "forts"]);
  });

  it("does not accept impossible numbers", () => {
    const card = buildTripCard("99 days and 100 people", []);
    expect(card.trip_days).toBeNull();
    expect(card.traveler_count).toBeNull();
  });
});

describe("SIE destination catalogue", () => {
  it("uses the site's own destinations and real routes", () => {
    const catalogue = destinationCatalogue();
    expect(catalogue.length).toBeGreaterThan(10);
    for (const item of catalogue.slice(0, 5)) {
      expect(item.href).toBe(`/destinations/${item.slug}`);
      expect(item.text).toContain(item.name);
    }
  });

  it("keeps the confidence threshold a real number between 0 and 1", () => {
    expect(SIE_MATCH_THRESHOLD).toBeGreaterThan(0);
    expect(SIE_MATCH_THRESHOLD).toBeLessThan(1);
  });
});

describe("Zarvis action whitelist", () => {
  it("allows public paths and refuses booking or account paths", () => {
    for (const path of ["/", "/india", "/world/uae", "/destinations/agra", "/plan", "/pilgrimages"]) {
      expect(isAllowedPath(path), path).toBe(true);
    }
    for (const path of ["/book/agra", "/checkout", "/login", "/api/chat", "https://example.com"]) {
      expect(isAllowedPath(path), path).toBe(false);
    }
  });

  it("accepts a whitelisted click and rejects an unknown one", () => {
    expect(checkAction("click", { label: "Open menu" }).ok).toBe(true);
    expect(checkAction("click", { label: "Delete account" }).ok).toBe(false);
    expect(CLICK_WHITELIST.some((label) => /book|pay|login/i.test(label))).toBe(false);
  });

  it("stops booking and payment requests even when wrapped in fill_planner", () => {
    const result = checkAction("fill_planner", { destination: "Agra", interest: "book and pay now" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("not_allowed");
  });

  it("validates planner numbers instead of passing strings through", () => {
    const result = checkAction("fill_planner", { destination: "Jaipur", days: "5", travelers: 999 });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.action.args.days).toBe(5);
      expect(result.action.args.travelers).toBeUndefined();
    }
  });

  it("formats the SIE context without inventing fields", () => {
    const block = siePromptBlock({
      tripCard: { destination: { value: "Jaipur", score: 0.94, source: "sie" } },
      matches: [{ name: "Agra", score: 0.2, href: "/destinations/agra" }],
      confident: false,
      models: { extract: "urchade/gliner_multi-v2.1", rerank: "Qwen/Qwen3-Reranker-4B" },
    });
    expect(block).toContain("destination=Jaipur (score 0.94, sie)");
    expect(block).toContain("confident=false");
    expect(block).toContain("no confident match");
  });
});

describe("SIE models", () => {
  it("uses the reranker that SIE Serverless actually serves", () => {
    // BAAI/bge-reranker-v2-m3 is not deployed on SIE Serverless: score()
    // answers "Model ... not found". Qwen3-Reranker-4B is the documented one.
    expect(SIE_MODELS.rerank).toBe("Qwen/Qwen3-Reranker-4B");
    expect(SIE_MODELS.extract).toBe("urchade/gliner_multi-v2.1");
    expect(SIE_RERANK_INSTRUCTION.length).toBeGreaterThan(40);
  });

  it("documents the exact score() request the code sends", () => {
    const scoreFixture = JSON.parse(
      readFileSync(join(process.cwd(), "tests/fixtures/sie-score.shape.fixture.json"), "utf8"),
    ) as { _request: { model: string; instruction?: string } };
    expect(scoreFixture._request.model).toBe(SIE_MODELS.rerank);
    expect(scoreFixture._request.instruction).toBe(SIE_RERANK_INSTRUCTION);
  });
});

describe("POST /api/sie/trip matches the documented status codes", () => {
  const post = (body: string) =>
    sieTripPost(
      new Request("http://localhost/api/sie/trip", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      }),
    );

  it("answers bad JSON with 400 invalid_json before looking at the key", async () => {
    const res = await post("{oops");
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("invalid_json");
  });

  it("answers an empty sentence with 400 bad_request", async () => {
    const res = await post(JSON.stringify({ text: "   " }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("bad_request");
  });

  it("answers 503 not_configured for a valid sentence when SIE_API_KEY is unset", async () => {
    const previous = process.env.SIE_API_KEY;
    delete process.env.SIE_API_KEY;
    try {
      const res = await post(JSON.stringify({ text: "5 days in Jaipur in December for 4 people" }));
      expect(res.status).toBe(503);
      expect(((await res.json()) as { error: { code: string } }).error.code).toBe("not_configured");
    } finally {
      if (previous === undefined) delete process.env.SIE_API_KEY;
      else process.env.SIE_API_KEY = previous;
    }
  });
});
