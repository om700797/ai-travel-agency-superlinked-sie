import { SIEClient } from "@superlinked/sie-sdk";
import { DESTINATIONS } from "@/data/destinations";

/**
 * Superlinked SIE (Search Inference Engine) — server only.
 *
 * Two real calls make up the Zarvis trip flow:
 * 1. extract(): a multilingual GLiNER model turns a Hindi / Hinglish /
 *    English sentence into typed trip fields, each with the entity score.
 * 2. score(): the Qwen3 reranker matches the sentence against this site's own
 *    destination catalogue and returns a ranked list with scores.
 *
 * Nothing here invents a result: when the key is missing the caller gets a
 * 503 `not_configured`, and when the best score is under the threshold the
 * caller gets `confident: false` instead of a guess.
 */

export const SIE_MODELS = {
  extract: "urchade/gliner_multi-v2.1",
  rerank: "Qwen/Qwen3-Reranker-4B",
} as const;

/**
 * Qwen3-Reranker is instruction-aware; this tells it what a good destination
 * match is for a trip request. Sent as `ScoreOptions.instruction`.
 */
export const SIE_RERANK_INSTRUCTION =
  "Given a traveller's trip request, rank the travel destinations on this site that best match the place, month, trip length and interests asked for.";

export const SIE_LABELS = [
  "destination",
  "origin",
  "travel_month",
  "trip_days",
  "traveler_count",
  "budget",
  "interest",
] as const;

/** A reranker score under this is not a match; the UI asks instead of guessing. */
export const SIE_MATCH_THRESHOLD = 0.35;

export const SIE_TIMEOUT_MS = 25_000;

export type SieLabel = (typeof SIE_LABELS)[number];

export type SieEntity = { text: string; label: string; score: number };

export type TripField<T> = {
  value: T;
  /** Entity confidence reported by SIE; 0 when the value came from a rule. */
  score: number;
  source: "sie" | "rule";
};

export type TripCard = {
  destination: TripField<string> | null;
  origin: TripField<string> | null;
  travel_month: TripField<string> | null;
  trip_days: TripField<number> | null;
  traveler_count: TripField<number> | null;
  budget: TripField<number> | null;
  interests: TripField<string>[];
};

export type SieMatch = {
  slug: string;
  name: string;
  region: string;
  description: string;
  href: string;
  score: number;
  rank: number;
};

export type SieError = {
  code: "not_configured" | "sie_error" | "bad_request";
  message: string;
};

export function isSieConfigured(): boolean {
  return Boolean(process.env.SIE_API_KEY?.trim());
}

let client: SIEClient | null = null;

/** One client per server process; the key is read from the environment. */
export function sieClient(): SIEClient {
  const apiKey = process.env.SIE_API_KEY?.trim();
  if (!apiKey) throw new Error("SIE_API_KEY is not set");
  if (!client) client = new SIEClient(undefined, { apiKey, timeoutMs: SIE_TIMEOUT_MS });
  return client;
}

/* ------------------------------------------------------------ parsing */

const MONTHS: Record<string, string> = {
  jan: "January",
  january: "January",
  feb: "February",
  february: "February",
  mar: "March",
  march: "March",
  apr: "April",
  april: "April",
  may: "May",
  jun: "June",
  june: "June",
  jul: "July",
  july: "July",
  aug: "August",
  august: "August",
  sep: "September",
  sept: "September",
  september: "September",
  oct: "October",
  october: "October",
  nov: "November",
  november: "November",
  dec: "December",
  december: "December",
  // Hindi / Hinglish spellings a traveller actually types or says.
  जनवरी: "January",
  फरवरी: "February",
  मार्च: "March",
  अप्रैल: "April",
  मई: "May",
  जून: "June",
  जुलाई: "July",
  अगस्त: "August",
  सितंबर: "September",
  सितम्बर: "September",
  अक्टूबर: "October",
  अक्तूबर: "October",
  नवंबर: "November",
  नवम्बर: "November",
  दिसंबर: "December",
  दिसम्बर: "December",
  janwari: "January",
  disambar: "December",
};

export function normalizeMonth(value: string): string | null {
  const lower = value.toLowerCase().trim();
  for (const [key, month] of Object.entries(MONTHS)) {
    if (lower === key) return month;
  }
  const found = Object.keys(MONTHS)
    .sort((a, b) => b.length - a.length)
    .find((key) => lower.includes(key));
  return found ? MONTHS[found]! : null;
}

function numberFrom(value: string): number | null {
  const cleaned = value.replace(/[,_₹$]/g, "").trim().toLowerCase();
  const lakh = cleaned.match(/^(\d+(?:\.\d+)?)\s*(?:lakh|lac)\b/);
  if (lakh) return Math.round(Number(lakh[1]) * 100_000);
  const k = cleaned.match(/^(\d+(?:\.\d+)?)\s*k\b/);
  if (k) return Math.round(Number(k[1]) * 1000);
  const digits = cleaned.match(/\d+(?:\.\d+)?/);
  return digits ? Number(digits[0]) : null;
}

/** Month as written in the text, so "December" outranks a stray English word. */
export function monthInText(text: string): string | null {
  const lower = text.toLowerCase();
  const keys = Object.keys(MONTHS).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (new RegExp(`(^|[^a-z\\u0900-\\u097f])${key}([^a-z\\u0900-\\u097f]|$)`, "i").test(lower)) {
      return MONTHS[key]!;
    }
  }
  return null;
}

export function daysInText(text: string): number | null {
  const match = text.match(/(\d{1,2})\s*(?:days?|nights?|din|raat|रात|दिन)/i);
  return match ? Number(match[1]) : null;
}

export function travelersInText(text: string): number | null {
  const match = text.match(
    /(\d{1,2})\s*(?:people|persons?|pax|adults?|travell?ers?|log|members?|guests?|लोग|लोगों|व्यक्ति|यात्री)/i,
  );
  return match ? Number(match[1]) : null;
}

export function budgetInText(text: string): number | null {
  const match = text.match(
    /(?:budget|बजट)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lac|हज़ार|हजार)?/i,
  );
  if (!match) return null;
  const base = Number(match[1]!.replace(/,/g, ""));
  if (!Number.isFinite(base)) return null;
  const unit = match[2]?.toLowerCase();
  if (unit === "k") return base * 1000;
  if (unit === "lakh" || unit === "lac") return base * 100_000;
  if (unit === "हज़ार" || unit === "हजार") return base * 1000;
  return base >= 1000 ? base : null;
}

function pickEntity(entities: SieEntity[], label: SieLabel): SieEntity | null {
  return entities
    .filter((entity) => entity.label.toLowerCase() === label && entity.text.trim())
    .sort((a, b) => b.score - a.score)[0] ?? null;
}

/**
 * Turn SIE entities into the trip card. An entity keeps its own score; a
 * value the text makes obvious but SIE did not tag is filled by a rule and
 * marked score 0 / source "rule", so the panel never shows a made-up
 * confidence.
 */
export function buildTripCard(text: string, entities: SieEntity[]): TripCard {
  const card: TripCard = {
    destination: null,
    origin: null,
    travel_month: null,
    trip_days: null,
    traveler_count: null,
    budget: null,
    interests: [],
  };

  const destination = pickEntity(entities, "destination");
  if (destination) card.destination = { value: destination.text.trim(), score: destination.score, source: "sie" };

  const origin = pickEntity(entities, "origin");
  if (origin) card.origin = { value: origin.text.trim(), score: origin.score, source: "sie" };

  const monthEntity = pickEntity(entities, "travel_month");
  const month = (monthEntity && normalizeMonth(monthEntity.text)) || monthInText(text);
  if (month) {
    card.travel_month = {
      value: month,
      score: monthEntity ? monthEntity.score : 0,
      source: monthEntity && normalizeMonth(monthEntity.text) ? "sie" : "rule",
    };
  }

  const daysEntity = pickEntity(entities, "trip_days");
  const days = (daysEntity && numberFrom(daysEntity.text)) ?? daysInText(text);
  if (days && days > 0 && days <= 60) {
    card.trip_days = { value: Math.round(days), score: daysEntity ? daysEntity.score : 0, source: daysEntity ? "sie" : "rule" };
  }

  const peopleEntity = pickEntity(entities, "traveler_count");
  const people = (peopleEntity && numberFrom(peopleEntity.text)) ?? travelersInText(text);
  if (people && people > 0 && people <= 40) {
    card.traveler_count = {
      value: Math.round(people),
      score: peopleEntity ? peopleEntity.score : 0,
      source: peopleEntity ? "sie" : "rule",
    };
  }

  const budgetEntity = pickEntity(entities, "budget");
  const budget = (budgetEntity && numberFrom(budgetEntity.text)) ?? budgetInText(text);
  if (budget && budget > 0) {
    card.budget = { value: Math.round(budget), score: budgetEntity ? budgetEntity.score : 0, source: budgetEntity ? "sie" : "rule" };
  }

  card.interests = entities
    .filter((entity) => entity.label.toLowerCase() === "interest" && entity.text.trim())
    .map((entity) => ({ value: entity.text.trim(), score: entity.score, source: "sie" as const }));

  return card;
}

/* -------------------------------------------------------------- calls */

export type ExtractOutcome = {
  card: TripCard;
  entities: SieEntity[];
  model: string;
  latencyMs: number;
};

export async function extractTrip(text: string): Promise<ExtractOutcome> {
  const started = performance.now();
  const result = await sieClient().extract(SIE_MODELS.extract, { text }, { labels: [...SIE_LABELS] });
  const entities: SieEntity[] = (result.entities ?? []).map((entity) => ({
    text: entity.text,
    label: entity.label,
    score: entity.score,
  }));
  return {
    card: buildTripCard(text, entities),
    entities,
    model: result.model ?? SIE_MODELS.extract,
    latencyMs: Math.round(performance.now() - started),
  };
}

export type CatalogueItem = { id: string; text: string; slug: string; name: string; region: string; description: string; href: string };

/** The site's own destination catalogue, one line per destination. */
export function destinationCatalogue(): CatalogueItem[] {
  return DESTINATIONS.map((destination) => ({
    id: destination.slug,
    text: `${destination.name}, ${destination.state || destination.country}. ${destination.tagline}. ${destination.summary}`,
    slug: destination.slug,
    name: destination.name,
    region: destination.region,
    description: destination.tagline,
    href: `/destinations/${destination.slug}`,
  }));
}

export type RankOutcome = {
  query: string;
  matches: SieMatch[];
  confident: boolean;
  threshold: number;
  model: string;
  latencyMs: number;
};

export async function rankDestinations(query: string, limit = 5): Promise<RankOutcome> {
  const catalogue = destinationCatalogue();
  const started = performance.now();
  const result = await sieClient().score(
    SIE_MODELS.rerank,
    { text: query },
    catalogue.map((item) => ({ id: item.id, text: item.text })),
    { instruction: SIE_RERANK_INSTRUCTION },
  );
  const latencyMs = Math.round(performance.now() - started);
  const byId = new Map(catalogue.map((item) => [item.id, item]));
  const matches: SieMatch[] = (result.scores ?? [])
    .map((entry) => {
      const item = byId.get(entry.itemId);
      if (!item) return null;
      return {
        slug: item.slug,
        name: item.name,
        region: item.region,
        description: item.description,
        href: item.href,
        score: entry.score,
        rank: entry.rank,
      };
    })
    .filter((match): match is SieMatch => match !== null)
    .slice(0, Math.max(1, Math.min(limit, 10)));
  return {
    query,
    matches,
    confident: matches.length > 0 && matches[0]!.score >= SIE_MATCH_THRESHOLD,
    threshold: SIE_MATCH_THRESHOLD,
    model: result.model ?? SIE_MODELS.rerank,
    latencyMs,
  };
}
