import { ZARVIS_AGENT, ZARVIS_AGENT_SYSTEM } from "@/config/ai";
import type { ChatMessage } from "@/lib/aiGuard";

/**
 * Gemini function calling for text-mode Zarvis. The model picks one public
 * UI action per turn; this module validates it against a whitelist before the
 * browser ever sees it. Booking, payment, login and account actions are not
 * in the tool list and are rejected here.
 */

export type ZarvisActionName =
  | "navigate"
  | "click"
  | "search"
  | "fill_planner"
  | "scroll_to"
  | "open_place";

export type ZarvisAction = {
  name: ZarvisActionName;
  args: Record<string, unknown>;
};

export const ZARVIS_TOOLS = [
  {
    name: "navigate",
    description: "Open a public page of the site. Use a path that starts with /.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: { type: "STRING", description: "Site path such as /india, /world/uae, /plan, /pilgrimages" },
      },
      required: ["path"],
    },
  },
  {
    name: "click",
    description: "Press a visible public button or link by its accessible name.",
    parameters: {
      type: "OBJECT",
      properties: {
        label: { type: "STRING", description: "Accessible name, e.g. Home, Open menu, Plan a trip" },
      },
      required: ["label"],
    },
  },
  {
    name: "search",
    description: "Search the site's real destination catalogue.",
    parameters: {
      type: "OBJECT",
      properties: { query: { type: "STRING", description: "Place or trip words to search" } },
      required: ["query"],
    },
  },
  {
    name: "fill_planner",
    description: "Fill the trip planner fields with the captured trip card.",
    parameters: {
      type: "OBJECT",
      properties: {
        destination: { type: "STRING" },
        origin: { type: "STRING" },
        month: { type: "STRING" },
        days: { type: "NUMBER" },
        travelers: { type: "NUMBER" },
        budget: { type: "NUMBER" },
        interest: { type: "STRING" },
      },
    },
  },
  {
    name: "scroll_to",
    description: "Scroll the current page to a section.",
    parameters: {
      type: "OBJECT",
      properties: { section: { type: "STRING", description: "top, contents, india, world, services, guides, insurance" } },
      required: ["section"],
    },
  },
  {
    name: "open_place",
    description: "Open a destination page by the place name.",
    parameters: {
      type: "OBJECT",
      properties: { name: { type: "STRING", description: "Destination or place name, e.g. Agra" } },
      required: ["name"],
    },
  },
] as const;

/** Only these accessible names may be pressed. */
export const CLICK_WHITELIST = [
  "Home",
  "Open menu",
  "Close menu",
  "India",
  "World",
  "Plan a trip",
  "Destinations",
  "Pilgrimages",
  "Insurance",
  "Credits",
  "Currency converter",
  "Search",
] as const;

export const SCROLL_SECTIONS = ["top", "contents", "india", "world", "services", "guides", "insurance"] as const;

const PATH_RE =
  /^\/(?:india|world|destinations|plan|itinerary|pilgrimages|insurance|credits|travel-for|buses|flights|cars|trains|documents|packages|wonders|rates|book)?(?:\/[\w-]+)*\/?$/;

export function isAllowedPath(path: string): boolean {
  if (!PATH_RE.test(path)) return false;
  // Booking and payment pages are official-provider redirects, never a Zarvis action.
  return !/^\/(book|checkout|pay|login|account)(\/|$)/.test(path);
}

const BLOCKED_WORDS = /\b(book|booking|pay|payment|buy|purchase|login|log in|sign in|sign up|account|checkout|refund)\b/i;

export type ActionCheck =
  | { ok: true; action: ZarvisAction }
  | { ok: false; code: "not_allowed" | "bad_args"; message: string };

function asText(value: unknown, max = 80): string | null {
  return typeof value === "string" && value.trim() && value.trim().length <= max ? value.trim() : null;
}

function asNumber(value: unknown, min: number, max: number): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
}

/** Validate one model-chosen action; anything outside the whitelist is refused. */
export function checkAction(name: unknown, rawArgs: unknown): ActionCheck {
  if (typeof name !== "string") return { ok: false, code: "bad_args", message: "The action has no name." };
  const args = (rawArgs && typeof rawArgs === "object" ? rawArgs : {}) as Record<string, unknown>;
  const serialized = JSON.stringify(args);
  if (BLOCKED_WORDS.test(serialized)) {
    return {
      ok: false,
      code: "not_allowed",
      message: "Booking, payment, login and account actions need the owner's confirmation, so I stopped.",
    };
  }

  switch (name) {
    case "navigate": {
      const path = asText(args.path, 120);
      if (!path || !isAllowedPath(path)) {
        return { ok: false, code: "not_allowed", message: `I cannot open "${String(args.path ?? "")}" — only public site pages.` };
      }
      return { ok: true, action: { name: "navigate", args: { path } } };
    }
    case "click": {
      const label = asText(args.label, 40);
      if (!label || !(CLICK_WHITELIST as readonly string[]).includes(label)) {
        return { ok: false, code: "not_allowed", message: `"${String(args.label ?? "")}" is not a public control I may press.` };
      }
      return { ok: true, action: { name: "click", args: { label } } };
    }
    case "search": {
      const query = asText(args.query, 80);
      if (!query) return { ok: false, code: "bad_args", message: "The search needs a query." };
      return { ok: true, action: { name: "search", args: { query } } };
    }
    case "scroll_to": {
      const section = asText(args.section, 20)?.toLowerCase();
      if (!section || !(SCROLL_SECTIONS as readonly string[]).includes(section)) {
        return { ok: false, code: "not_allowed", message: "That section is not on the whitelist." };
      }
      return { ok: true, action: { name: "scroll_to", args: { section } } };
    }
    case "open_place": {
      const place = asText(args.name, 60);
      if (!place) return { ok: false, code: "bad_args", message: "The place name is missing." };
      return { ok: true, action: { name: "open_place", args: { name: place } } };
    }
    case "fill_planner": {
      const filled: Record<string, string | number> = {};
      const destination = asText(args.destination, 60);
      const origin = asText(args.origin, 60);
      const month = asText(args.month, 20);
      const interest = asText(args.interest, 60);
      const days = asNumber(args.days, 1, 30);
      const travelers = asNumber(args.travelers, 1, 20);
      const budget = asNumber(args.budget, 1, 10_000_000);
      if (destination) filled.destination = destination;
      if (origin) filled.origin = origin;
      if (month) filled.month = month;
      if (interest) filled.interest = interest;
      if (days !== null) filled.days = Math.round(days);
      if (travelers !== null) filled.travelers = Math.round(travelers);
      if (budget !== null) filled.budget = Math.round(budget);
      if (Object.keys(filled).length === 0) {
        return { ok: false, code: "bad_args", message: "The planner needs at least one trip field." };
      }
      return { ok: true, action: { name: "fill_planner", args: filled } };
    }
    default:
      return { ok: false, code: "not_allowed", message: "That action is not available." };
  }
}

export type SieContext = {
  tripCard?: Record<string, unknown>;
  matches?: Array<{ name?: string; score?: number; href?: string }>;
  confident?: boolean;
  models?: Record<string, string>;
  latency?: Record<string, number>;
};

/** Compact, factual SIE block for the model. Never asks it to invent fields. */
export function siePromptBlock(sie: SieContext | null): string {
  if (!sie) return "SIE: no result for this turn. Do not claim trip fields were extracted.";
  const card = sie.tripCard ?? {};
  const fields = Object.entries(card)
    .map(([key, value]) => {
      if (value && typeof value === "object" && "value" in (value as Record<string, unknown>)) {
        const field = value as { value: unknown; score?: number; source?: string };
        return `${key}=${String(field.value)} (score ${typeof field.score === "number" ? field.score.toFixed(2) : "n/a"}, ${field.source ?? "sie"})`;
      }
      return null;
    })
    .filter(Boolean);
  const matches = (sie.matches ?? [])
    .slice(0, 5)
    .map((match) => `${match.name ?? "?"} ${typeof match.score === "number" ? match.score.toFixed(2) : ""} ${match.href ?? ""}`.trim());
  return [
    `SIE extract (${sie.models?.extract ?? "urchade/gliner_multi-v2.1"}): ${fields.length ? fields.join("; ") : "no fields"}`,
    `SIE rerank (${sie.models?.rerank ?? "Qwen/Qwen3-Reranker-4B"}): confident=${Boolean(sie.confident)}; ${matches.length ? matches.join(" | ") : "no matches"}`,
    "Use only these values. If confident=false, say there is no confident match and ask the traveller.",
  ].join("\n");
}

export type AgentReply = {
  reply: string;
  action: ZarvisAction | null;
  model: string;
  latencyMs: number;
  blocked?: string;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        functionCall?: { name?: string; args?: Record<string, unknown> };
      }>;
    };
    finishReason?: string;
  }>;
  error?: { message?: string };
};

/** One real Gemini call with the tool declarations; throws on transport failure. */
export async function callZarvisAgent(messages: ChatMessage[], sie: SieContext | null): Promise<AgentReply> {
  const key = process.env[ZARVIS_AGENT.apiKeyEnv];
  if (!key) throw new Error("GEMINI_API_KEY is not set");

  const started = Date.now();
  const contents = messages.slice(-8).map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));
  // Gemini expects alternating user/model turns, so the SIE context joins the
  // last turn when it is already the user's instead of opening a second one.
  const sieText = siePromptBlock(sie);
  const last = contents[contents.length - 1];
  if (last?.role === "user") last.parts.push({ text: sieText });
  else contents.push({ role: "user", parts: [{ text: sieText }] });

  const response = await fetch(`${ZARVIS_AGENT.endpoint}/${ZARVIS_AGENT.model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: ZARVIS_AGENT_SYSTEM }] },
      contents,
      tools: [{ functionDeclarations: ZARVIS_TOOLS }],
      generationConfig: {
        temperature: ZARVIS_AGENT.temperature,
        maxOutputTokens: ZARVIS_AGENT.maxOutputTokens,
      },
    }),
    signal: AbortSignal.timeout(ZARVIS_AGENT.timeoutMs),
  });

  const payload = (await response.json().catch(() => null)) as GeminiResponse | null;
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `Gemini returned ${response.status}`);
  }

  const parts = payload?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((part) => part.text ?? "").join(" ").trim();
  const call = parts.find((part) => part.functionCall)?.functionCall;
  let action: ZarvisAction | null = null;
  let blocked: string | undefined;
  if (call) {
    const checked = checkAction(call.name, call.args);
    if (checked.ok) action = checked.action;
    else blocked = checked.message;
  }

  return {
    reply: text || (action ? "" : "I can help with pages, places and trip planning on this site."),
    action,
    model: ZARVIS_AGENT.model,
    latencyMs: Date.now() - started,
    blocked,
  };
}
