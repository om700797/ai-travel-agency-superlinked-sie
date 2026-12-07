import { NextResponse } from "next/server";
import {
  CHAT_LIMITS,
  CHAT_PROVIDER,
  CHAT_SYSTEM_PROMPT,
  NOT_CONFIGURED,
  ZARVIS_AGENT,
  isChatConfigured,
  isZarvisAgentConfigured,
} from "@/config/ai";
import { rateLimit, sanitizeChatMessages, visitorKey, type ChatMessage } from "@/lib/aiGuard";
import { callZarvisAgent, type SieContext } from "@/lib/zarvisAgent";

export const dynamic = "force-dynamic";

export const runtime = "nodejs";

function fail(status: number, code: string, message: string, headers?: HeadersInit) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

type Trace = {
  traceId: string;
  provider: string;
  model: string;
  messages: number;
  userChars: number;
  status: number;
  /** Raw status from the provider, kept in the log only (never sent to the caller). */
  upstreamStatus?: number;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
};

function trace(entry: Trace) {
  // Structured trace line: prompt shape, provider and cost signals only — no keys.
  console.log(`[ai:chat] ${JSON.stringify(entry)}`);
}

function traceId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** Rebuilds the upstream SSE stream into our own `{ delta }` event format. */
function pumpStream(
  upstream: ReadableStream<Uint8Array>,
  traceEntry: Trace,
  started: number,
): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let sent = 0;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstream.getReader();
      const send = (payload: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newline = buffer.indexOf("\n");
          while (newline !== -1) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            newline = buffer.indexOf("\n");
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            let parsed: unknown;
            try {
              parsed = JSON.parse(data);
            } catch {
              continue;
            }
            const choice = (parsed as { choices?: Array<{ delta?: { content?: string } }> }).choices?.[0];
            const delta = choice?.delta?.content;
            if (typeof delta === "string" && delta.length > 0) {
              sent += delta.length;
              send({ delta });
            }
            const usage = (parsed as { usage?: { prompt_tokens?: number; completion_tokens?: number } }).usage;
            if (usage) {
              traceEntry.promptTokens = usage.prompt_tokens;
              traceEntry.completionTokens = usage.completion_tokens;
            }
          }
        }
        send({ done: true, chars: sent, traceId: traceEntry.traceId });
        trace({ ...traceEntry, status: 200, latencyMs: Date.now() - started });
        controller.close();
      } catch (error) {
        const aborted = error instanceof Error && error.name === "AbortError";
        send({
          error: {
            code: aborted ? "timeout" : "upstream_error",
            message: aborted
              ? "Mercury did not reply in time. Please try again."
              : "No reply from Mercury. Please try again in a little while.",
          },
        });
        trace({ ...traceEntry, status: aborted ? 504 : 502, latencyMs: Date.now() - started });
        controller.close();
      } finally {
        reader.releaseLock();
      }
    },
  });
}

/** Wraps a complete (non-streamed) reply in the same event format. */
function pumpSingle(content: string, traceEntry: Trace, started: number): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (content) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: content })}\n\n`));
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ done: true, chars: content.length, traceId: traceEntry.traceId })}\n\n`),
      );
      trace({ ...traceEntry, status: 200, latencyMs: Date.now() - started });
      controller.close();
    },
  });
}

/** Keep only the SIE fields the model needs; drop anything else a caller sends. */
function sanitizeSie(input: unknown): SieContext | null {
  if (!input || typeof input !== "object") return null;
  const source = input as Record<string, unknown>;
  const context: SieContext = {};
  const card = source.tripCard;
  if (card && typeof card === "object") {
    const fields: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(card as Record<string, unknown>)) {
      if (value && typeof value === "object" && "value" in (value as Record<string, unknown>)) {
        const field = value as Record<string, unknown>;
        const safeValue = typeof field.value === "string" || typeof field.value === "number" ? field.value : null;
        if (safeValue === null) continue;
        fields[name] = {
          value: safeValue,
          score: typeof field.score === "number" ? field.score : 0,
          source: field.source === "sie" ? "sie" : "rule",
        };
      }
    }
    context.tripCard = fields;
  }
  if (Array.isArray(source.matches)) {
    context.matches = source.matches
      .slice(0, 5)
      .map((match) => {
        if (!match || typeof match !== "object") return null;
        const entry = match as Record<string, unknown>;
        return {
          name: typeof entry.name === "string" ? entry.name.slice(0, 80) : undefined,
          score: typeof entry.score === "number" ? entry.score : undefined,
          href: typeof entry.href === "string" && entry.href.startsWith("/") ? entry.href.slice(0, 120) : undefined,
        };
      })
      .filter((match): match is NonNullable<typeof match> => Boolean(match));
  }
  context.confident = source.confident === true;
  if (source.models && typeof source.models === "object") {
    const models = source.models as Record<string, unknown>;
    context.models = {
      extract: typeof models.extract === "string" ? models.extract : "urchade/gliner_multi-v2.1",
      rerank: typeof models.rerank === "string" ? models.rerank : "Qwen/Qwen3-Reranker-4B",
    };
  }
  if (source.latency && typeof source.latency === "object") {
    const latency = source.latency as Record<string, unknown>;
    context.latency = {
      extractMs: typeof latency.extractMs === "number" ? latency.extractMs : 0,
      rerankMs: typeof latency.rerankMs === "number" ? latency.rerankMs : 0,
    };
  }
  return context;
}

export async function POST(request: Request) {
  const started = Date.now();
  const id = traceId();

  const key = visitorKey(request);
  const limit = rateLimit("chat", key, CHAT_LIMITS.rateLimit);
  if (!limit.allowed) {
    return fail(429, "rate_limited", "Please wait — only a few questions are allowed per minute.", {
      "Retry-After": String(limit.retryAfter),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json", "The request body is not valid JSON.");
  }

  const parsed = sanitizeChatMessages((body as { messages?: unknown } | null)?.messages);
  if (!parsed.ok) {
    return fail(parsed.status, parsed.code, parsed.message);
  }

  const wantsAgent = (body as { agent?: unknown } | null)?.agent === true;
  if (wantsAgent) {
    if (!isZarvisAgentConfigured()) {
      return fail(503, NOT_CONFIGURED.code, "Zarvis needs GEMINI_API_KEY on the server to use its site tools.");
    }
    const sie = sanitizeSie((body as { sie?: unknown } | null)?.sie);
    try {
      const result = await callZarvisAgent(parsed.messages, sie);
      // Trace prompts and the chosen tool, never the key.
      console.log(
        `[ai:zarvis-agent] ${JSON.stringify({
          traceId: id,
          model: result.model,
          messages: parsed.messages.length,
          tool: result.action?.name ?? null,
          toolArgs: result.action?.args ?? null,
          blocked: result.blocked ?? null,
          latencyMs: result.latencyMs,
          status: 200,
        })}`,
      );
      return NextResponse.json(
        {
          reply: result.reply,
          action: result.action,
          blocked: result.blocked ?? null,
          model: result.model,
          latencyMs: result.latencyMs,
          traceId: id,
        },
        { headers: { "Cache-Control": "no-store", "X-Trace-Id": id } },
      );
    } catch (error) {
      const aborted = error instanceof Error && error.name === "TimeoutError";
      // Keep the upstream reason in the trace so Vercel logs explain the 502.
      // Redact the key itself in case a provider ever echoes request context.
      const key = process.env[ZARVIS_AGENT.apiKeyEnv];
      const raw = error instanceof Error ? error.message : String(error);
      const errorMessage = (key ? raw.split(key).join("[redacted]") : raw).slice(0, 400);
      console.log(
        `[ai:zarvis-agent] ${JSON.stringify({
          traceId: id,
          model: ZARVIS_AGENT.model,
          status: aborted ? 504 : 502,
          errorMessage,
        })}`,
      );
      return fail(
        aborted ? 504 : 502,
        aborted ? "timeout" : "provider_error",
        aborted ? "Zarvis did not reply in time. Please try again." : "Zarvis could not reach the model. Please try again.",
      );
    }
  }

  if (!isChatConfigured()) {
    return fail(503, NOT_CONFIGURED.code, NOT_CONFIGURED.message);
  }

  // JSON mode is the fallback path: the client asks for it when streaming fails,
  // or a caller can ask directly with `stream: false`.
  const wantsStream = (body as { stream?: unknown } | null)?.stream !== false;

  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: CHAT_SYSTEM_PROMPT },
    ...parsed.messages.map((message: ChatMessage) => ({ role: message.role, content: message.content })),
  ];

  const traceEntry: Trace = {
    traceId: id,
    provider: CHAT_PROVIDER.id,
    model: CHAT_PROVIDER.model,
    messages: messages.length - 1,
    userChars: parsed.messages.reduce((total, message) => total + message.content.length, 0),
    status: 0,
    latencyMs: 0,
  };

  const signal = AbortSignal.timeout(CHAT_PROVIDER.timeoutMs);

  let upstream: Response;
  try {
    upstream = await fetch(`${CHAT_PROVIDER.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env[CHAT_PROVIDER.apiKeyEnv]}`,
      },
      body: JSON.stringify({
        model: CHAT_PROVIDER.model,
        messages,
        stream: wantsStream && CHAT_PROVIDER.stream,
        temperature: CHAT_PROVIDER.temperature,
        max_completion_tokens: CHAT_PROVIDER.maxCompletionTokens,
      }),
      signal,
    });
  } catch (error) {
    const aborted = error instanceof Error && error.name === "TimeoutError";
    trace({ ...traceEntry, status: aborted ? 504 : 502, latencyMs: Date.now() - started });
    return fail(
      aborted ? 504 : 502,
      aborted ? "timeout" : "upstream_unreachable",
      aborted
        ? "Mercury did not reply in time. Please try again."
        : "Could not connect to Mercury. Please try again in a little while.",
    );
  }

  if (!upstream.ok) {
    // One rule for every provider failure (rate limit, auth, outage alike):
    // the visitor gets a clean 502, the upstream status goes to the trace only.
    trace({ ...traceEntry, status: 502, upstreamStatus: upstream.status, latencyMs: Date.now() - started });
    return fail(502, "provider_error", "Mercury did not respond. Please try again in a little while.");
  }

  const readCompletion = async () => {
    const payload = (await upstream.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    } | null;
    if (payload?.usage) {
      traceEntry.promptTokens = payload.usage.prompt_tokens;
      traceEntry.completionTokens = payload.usage.completion_tokens;
    }
    return payload?.choices?.[0]?.message?.content ?? "";
  };

  if (!wantsStream) {
    // JSON mode: the client's fallback when a stream cannot be read end to end.
    const content = await readCompletion();
    if (!content) {
      trace({ ...traceEntry, status: 502, latencyMs: Date.now() - started });
      return fail(502, "provider_error", "Mercury returned an empty reply. Please try again.");
    }
    trace({ ...traceEntry, status: 200, latencyMs: Date.now() - started });
    return NextResponse.json(
      { reply: content, chars: content.length, traceId: id },
      { headers: { "Cache-Control": "no-store", "X-Trace-Id": id } },
    );
  }

  if (!upstream.body) {
    trace({ ...traceEntry, status: 502, latencyMs: Date.now() - started });
    return fail(502, "provider_error", "Mercury returned an empty reply. Please try again.");
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream")) {
    // Provider ignored stream:true — forward the whole reply as one delta.
    const content = await readCompletion();
    if (!content) {
      trace({ ...traceEntry, status: 502, latencyMs: Date.now() - started });
      return fail(502, "provider_error", "Mercury returned an empty reply. Please try again.");
    }
    return new Response(pumpSingle(content, traceEntry, started), {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Trace-Id": id,
      },
    });
  }

  return new Response(pumpStream(upstream.body, traceEntry, started), {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Trace-Id": id,
    },
  });
}

export async function GET() {
  return NextResponse.json({
    configured: isChatConfigured() || isZarvisAgentConfigured(),
    provider: CHAT_PROVIDER.id,
    model: CHAT_PROVIDER.model,
    mercuryConfigured: isChatConfigured(),
    agentConfigured: isZarvisAgentConfigured(),
    agentModel: ZARVIS_AGENT.model,
    sieConfigured: Boolean(process.env.SIE_API_KEY?.trim()),
  });
}
