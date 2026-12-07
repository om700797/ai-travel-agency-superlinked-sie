"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { CHAT_LIMITS } from "@/config/ai";
import { useDialogPanel } from "@/lib/useDialogPanel";

type Turn = { role: "user" | "assistant"; content: string; error?: boolean };

const SITE_PATHS = new Set([
  "/flights",
  "/trains",
  "/buses",
  "/cars",
  "/bike-ride",
  "/hotels",
  "/packages",
  "/destinations",
  "/plan",
  "/guide",
  "/documents",
  "/credits",
]);

const STARTERS = [
  "Which page should I check for the Chardham yatra?",
  "Where is the Bali honeymoon package?",
  "What visa documents do I need for Dubai?",
  "How do I get to Manali by bus?",
];

/** Renders assistant text, turning known site paths into internal links. */
function RichText({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\/destinations\/[a-z0-9-]+|\/[a-z-]+)/g;
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const [path] = match;
    const index = match.index ?? 0;
    if (!SITE_PATHS.has(path) && !path.startsWith("/destinations/")) continue;
    if (index > lastIndex) nodes.push(text.slice(lastIndex, index));
    nodes.push(
      <Link key={`${path}-${index}`} href={path} className="ai-link">
        {path}
      </Link>,
    );
    lastIndex = index + path.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return <>{nodes}</>;
}

/** Reads the server's `{ error: { message } }` body, or a plain-text guess. */
async function errorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: { message?: string } };
    return payload.error?.message ?? "Something went wrong. Please try again.";
  } catch {
    return "Something went wrong. Please try again.";
  }
}

export function MercuryChat({
  open,
  onClose,
  seed,
}: {
  open: boolean;
  onClose: () => void;
  seed?: { id: number; text: string } | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useDialogPanel(open, onClose, closeRef);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !seed) return;
    setDraft(seed.text);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open, seed]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, busy]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/chat")
      .then((response) => response.json())
      .then((data: { configured?: boolean }) => {
        if (active) setConfigured(Boolean(data.configured));
      })
      .catch(() => {
        if (active) setConfigured(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || busy) return;
      const history = [...turns.filter((turn) => !turn.error).map(({ role, content: value }) => ({ role, content: value })), { role: "user" as const, content }];
      setTurns((current) => [...current, { role: "user", content }]);
      setDraft("");
      setBusy(true);

      const controller = new AbortController();
      abortRef.current = controller;
      let received = 0;
      const append = (delta: string) => {
        received += delta.length;
        setTurns((current) => {
          const next = [...current];
          const last = next[next.length - 1];
          if (last && last.role === "assistant" && !last.error) {
            next[next.length - 1] = { ...last, content: last.content + delta };
          } else {
            next.push({ role: "assistant", content: delta });
          }
          return next;
        });
      };
      const failTurn = (message: string) =>
        setTurns((current) => [...current, { role: "assistant", content: message, error: true }]);
      const aborted = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

      /** Plain JSON request: used when the stream cannot be read end to end. */
      const askJson = async () => {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ messages: history, stream: false }),
          signal: controller.signal,
        });
        if (!response.ok) {
          failTurn(await errorMessage(response));
          return;
        }
        const payload = (await response.json().catch(() => null)) as { reply?: unknown } | null;
        const reply = typeof payload?.reply === "string" ? payload.reply : "";
        if (!reply) {
          failTurn("No reply received. Please try again.");
          return;
        }
        append(reply);
      };

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
          signal: controller.signal,
        });

        if (!response.ok) {
          failTurn(await errorMessage(response));
          return;
        }

        const streaming = Boolean(response.body) && Boolean(response.headers.get("content-type")?.includes("text/event-stream"));
        if (!streaming) {
          // A non-streamed JSON body from the server is still a valid answer.
          const payload = (await response.json().catch(() => null)) as { reply?: unknown } | null;
          const reply = typeof payload?.reply === "string" ? payload.reply : "";
          if (reply) {
            append(reply);
            return;
          }
          throw new Error("non-stream reply missing text");
        }

        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let boundary = buffer.indexOf("\n\n");
          while (boundary !== -1) {
            const frame = buffer.slice(0, boundary).trim();
            buffer = buffer.slice(boundary + 2);
            boundary = buffer.indexOf("\n\n");
            if (!frame.startsWith("data:")) continue;
            const payload = JSON.parse(frame.slice(5).trim()) as {
              delta?: string;
              done?: boolean;
              error?: { message?: string };
            };
            if (payload.delta) append(payload.delta);
            if (payload.error) {
              failTurn(payload.error.message ?? "No reply received.");
            }
          }
        }
      } catch (error) {
        if (aborted(error)) return;
        if (received > 0) {
          failTurn("The reply stopped midway. Please try again.");
          return;
        }
        // Nothing arrived yet: retry once as one plain JSON reply.
        try {
          await askJson();
        } catch (fallbackError) {
          if (aborted(fallbackError)) return;
          failTurn("Could not connect to the network. Please try again.");
        }
      } finally {
        setBusy(false);
        abortRef.current = null;
        inputRef.current?.focus();
      }
    },
    [busy, turns],
  );

  if (!mounted || !open) return null;

  return createPortal(
    <div className="ai-scrim" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        className="ai-panel ai-panel--chat"
        data-panel
        role="dialog"
        aria-modal="true"
        aria-labelledby="mercury-title"
      >
        <header className="ai-panel__head">
          <span className="ai-panel__mark" aria-hidden>
            <Icon name="spark" size={18} />
          </span>
          <div className="ai-panel__titles">
            <h2 id="mercury-title">Mercury</h2>
            <p>Safar&apos;s travel assistant · English</p>
          </div>
          <button type="button" className="ai-close" onClick={onClose} ref={closeRef} aria-label="Close chat">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="ai-log" ref={logRef} role="log" aria-live="polite" aria-relevant="text">
          {turns.length === 0 ? (
            <div className="ai-intro">
              <p>
                Hello. Ask me anything about flights, trains, buses, cabs, hotels, packages, destinations or visas.
                I will answer in English and point you to the right page on this site.
              </p>
              <div className="ai-starters">
                {STARTERS.map((starter) => (
                  <button key={starter} type="button" onClick={() => void send(starter)}>
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {turns.map((turn, index) => (
            <div
              key={`${turn.role}-${index}`}
              className={`ai-turn ai-turn--${turn.role}${turn.error ? " is-error" : ""}`}
            >
              <p>{turn.role === "assistant" && !turn.error ? <RichText text={turn.content} /> : turn.content}</p>
            </div>
          ))}

          {busy ? (
            <div className="ai-typing" aria-label="Mercury is typing">
              <span />
              <span />
              <span />
            </div>
          ) : null}
        </div>

        {configured === false ? (
          <p className="ai-notice">Mercury is not configured yet — it will work once MERCURY_API_KEY is set on the server.</p>
        ) : null}

        <form
          className="ai-compose"
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
        >
          <label className="sr-only" htmlFor="mercury-input" hidden>
            Type your travel question
          </label>
          <textarea
            id="mercury-input"
            aria-label="Type your travel question"
            ref={inputRef}
            value={draft}
            rows={2}
            maxLength={CHAT_LIMITS.maxMessageChars}
            placeholder="Type your question…"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(draft);
              }
            }}
          />
          <div className="ai-compose__row">
            <span className="ai-count">
              {draft.length}/{CHAT_LIMITS.maxMessageChars}
            </span>
            <button type="submit" className="btn btn--primary btn--sm" disabled={busy || configured === false || draft.trim().length === 0}>
              {busy ? "Please wait…" : configured === false ? "Not configured" : "Ask"}
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </form>

        <p className="ai-foot">
          Booking happens on official provider sites — we only share links. Open the page for prices and
          availability.
        </p>
      </section>
    </div>,
    document.getElementById("ai-root") ?? document.body,
  );
}
