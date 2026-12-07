import { CHAT_LIMITS } from "@/config/ai";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type SanitizeResult =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; status: number; code: string; message: string };

/** Coarse per-visitor key. No cookies, no tracking: just the proxied client IP. */
export function visitorKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim() || "anonymous";
  return request.headers.get("x-real-ip")?.trim() || "anonymous";
}

type Bucket = { hits: number[]; };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfter: number };

/** Fixed-window-in-a-rolling-array limiter, kept in process memory. */
export function rateLimit(
  name: string,
  key: string,
  limit: { windowMs: number; max: number },
  now = Date.now(),
): RateLimitResult {
  const id = `${name}:${key}`;
  const cutoff = now - limit.windowMs;
  const bucket = buckets.get(id) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((at) => at > cutoff);
  if (bucket.hits.length >= limit.max) {
    buckets.set(id, bucket);
    const retryAfter = Math.max(1, Math.ceil((bucket.hits[0]! + limit.windowMs - now) / 1000));
    return { allowed: false, retryAfter };
  }
  bucket.hits.push(now);
  buckets.set(id, bucket);
  if (buckets.size > 5_000) {
    for (const [bucketId, value] of buckets) {
      if (value.hits.every((at) => at <= cutoff)) buckets.delete(bucketId);
    }
  }
  return { allowed: true };
}

/** Test seam: drops every stored hit. */
export function resetRateLimits(): void {
  buckets.clear();
}

const OVERRIDE_PATTERNS: RegExp[] = [
  /ignore (all |any )?(the )?(previous|prior|above|earlier) (instructions?|prompts?|rules?)/i,
  /disregard (all |any )?(the )?(previous|prior|above) /i,
  /\bsystem\s*(prompt|message|instruction)s?\b/i,
  /\b(jailbreak|developer mode|dan mode)\b/i,
  /\b(reveal|show|print|repeat|leak)\b[^.]{0,40}\b(prompt|instructions|api ?key|env|environment variable)/i,
  /\b(you are|act as) (now )?(a|an) [a-z]+ (assistant|model|ai)\b/i,
  /^\s*(assistant|system|developer)\s*:/i,
];

/** 0 = clean, higher = more like an instruction-override attempt. */
export function overrideScore(text: string): number {
  return OVERRIDE_PATTERNS.reduce((score, pattern) => (pattern.test(text) ? score + 1 : score), 0);
}

function normalise(value: unknown): ChatMessage | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const role = record.role;
  const content = record.content;
  if (role !== "user" && role !== "assistant") return null;
  if (typeof content !== "string") return null;
  const trimmed = content.trim();
  if (!trimmed) return null;
  return { role, content: trimmed };
}

/**
 * Turns untrusted client input into the message list we send upstream:
 * only user/assistant roles, capped length, capped history, and the system
 * prompt is always added by the server afterwards.
 */
export function sanitizeChatMessages(input: unknown): SanitizeResult {
  if (!Array.isArray(input)) {
    return { ok: false, status: 400, code: "invalid_body", message: "messages must be an array." };
  }
  const cleaned: ChatMessage[] = [];
  let total = 0;
  for (const raw of input.slice(-CHAT_LIMITS.maxHistoryMessages * 2)) {
    if (typeof raw === "object" && raw && (raw as Record<string, unknown>).role === "system") {
      return {
        ok: false,
        status: 400,
        code: "role_not_allowed",
        message: "Only user and assistant messages can be sent.",
      };
    }
    const message = normalise(raw);
    if (!message) {
      return { ok: false, status: 400, code: "invalid_message", message: "The message format is invalid." };
    }
    if (message.content.length > CHAT_LIMITS.maxMessageChars) {
      return {
        ok: false,
        status: 413,
        code: "message_too_long",
        message: `Keep each message under ${CHAT_LIMITS.maxMessageChars} characters.`,
      };
    }
    if (message.role === "user" && overrideScore(message.content) >= CHAT_LIMITS.maxRefusalScore) {
      return {
        ok: false,
        status: 400,
        code: "prompt_injection",
        message: "This message cannot be sent. Please ask a direct travel question.",
      };
    }
    total += message.content.length;
    cleaned.push(message);
  }
  if (cleaned.length === 0) {
    return { ok: false, status: 400, code: "empty_messages", message: "No messages found." };
  }
  if (cleaned[cleaned.length - 1]!.role !== "user") {
    return { ok: false, status: 400, code: "last_message_not_user", message: "The last message must be from the user." };
  }
  if (total > CHAT_LIMITS.maxTotalChars) {
    return { ok: false, status: 413, code: "conversation_too_long", message: "The conversation is too long — start a new chat." };
  }
  return { ok: true, messages: cleaned.slice(-CHAT_LIMITS.maxHistoryMessages) };
}
