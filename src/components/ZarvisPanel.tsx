"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { savePlannerSeed } from "@/lib/zarvisPlannerSeed";
import { PhotoImage } from "@/components/PhotoImage";
import { ZARVIS } from "@/config/ai";
import { DESTINATIONS } from "@/data/destinations";
import { PACKAGES } from "@/data/fixtures";
import { useDialogPanel } from "@/lib/useDialogPanel";

type Status = "idle" | "connecting" | "live" | "error";
type Line = { who: "you" | "zarvis"; text: string };

type SieField = { value: string | number; score: number; source: "sie" | "rule" };
type SieTrip = {
  tripCard: {
    destination?: SieField | null;
    origin?: SieField | null;
    travel_month?: SieField | null;
    trip_days?: SieField | null;
    traveler_count?: SieField | null;
    budget?: SieField | null;
    interests?: SieField[];
  };
  matches: Array<{ name: string; score: number; href: string; region: string; description: string }>;
  confident: boolean;
  models: { extract: string; rerank: string };
  latency: { extractMs: number; rerankMs: number };
};

type AgentReply = {
  reply?: string;
  action?: { name: string; args: Record<string, unknown> } | null;
  blocked?: string | null;
  model?: string;
  latencyMs?: number;
};

type TokenPayload = {
  token: string;
  websocketUrl: string;
  setup: Record<string, unknown>;
  model: string;
};

const WORKLET = `class PcmTap extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel) this.port.postMessage(new Float32Array(channel));
    return true;
  }
}
registerProcessor("pcm-tap", PcmTap);`;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function pcm16ToFloat(bytes: Uint8Array): Float32Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const samples = new Float32Array(Math.floor(bytes.byteLength / 2));
  for (let i = 0; i < samples.length; i += 1) samples[i] = view.getInt16(i * 2, true) / 0x8000;
  return samples;
}

function floatToPcm16(input: Float32Array): Uint8Array {
  const bytes = new Uint8Array(input.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < input.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, input[i]!));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return bytes;
}

/** Words a traveller uses for a destination that the directory spells longer. */
const DESTINATION_ALIASES: Record<string, string> = {
  ladakh: "leh-ladakh",
  leh: "leh-ladakh",
  chardham: "chardham",
  "char dham": "chardham",
};

const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

type Captured = { from: string; when: string; people: string };

/** Reads only what the traveller actually said — empty fields stay empty. */
function readCaptured(text: string): Captured {
  const lower = text.toLowerCase();
  const from = lower.match(/\bfrom\s+([a-z][a-z'-]{2,20}(?:\s+[a-z][a-z'-]{2,20})?)/)?.[1] ?? "";
  const month = MONTH_NAMES.find((name) => lower.includes(name)) ?? "";
  const relative = lower.match(/\b(next|this)\s+(week|weekend|month)\b/)?.[0] ?? "";
  const people =
    lower.match(/\b(\d{1,2})\s*(?:people|persons|pax|adults|travellers|travelers|log|members)\b/)?.[1] ?? "";
  const when = month ? month.charAt(0).toUpperCase() + month.slice(1) : relative;
  return {
    from: from ? from.replace(/\b\w/g, (letter) => letter.toUpperCase()) : "",
    when,
    people,
  };
}

function findDestination(text: string) {
  const lower = text.toLowerCase();
  const direct = DESTINATIONS.find((entry) => lower.includes(entry.name.toLowerCase()));
  if (direct) return direct;
  /* "Spiti" should reach "Spiti Valley": match on the name's first long word. */
  const partial = DESTINATIONS.find((entry) => {
    const lead = entry.name.toLowerCase().split(/[\s-]+/)[0];
    return lead.length >= 5 && lower.includes(lead);
  });
  if (partial) return partial;
  const alias = Object.keys(DESTINATION_ALIASES).find((word) => lower.includes(word));
  if (!alias) return null;
  return DESTINATIONS.find((entry) => entry.slug === DESTINATION_ALIASES[alias]) ?? null;
}

function findPackages(text: string) {
  const words = new Set(text.toLowerCase().split(/[^a-z]+/).filter((word) => word.length >= 4));
  if (words.size === 0) return [];
  return PACKAGES.filter((trip) => {
    const place = trip.destination.toLowerCase().split(/[\s-]+/)[0];
    if (place.length >= 4 && words.has(place)) return true;
    return trip.title.toLowerCase().split(/[^a-z]+/).some((word) => word.length >= 5 && words.has(word));
  }).slice(0, 3);
}

function SieFieldRow({ label, field }: { label: string; field?: SieField | null }) {
  if (!field) return null;
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {String(field.value)}
        <small className="zr-score">
          {field.score.toFixed(2)} · {field.source}
        </small>
      </dd>
    </div>
  );
}

export function ZarvisPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [sie, setSie] = useState<SieTrip | null>(null);
  const [sieNote, setSieNote] = useState<string | null>(null);
  const [actions, setActions] = useState<string[]>([]);
  const router = useRouter();

  const closeRef = useRef<HTMLButtonElement | null>(null);
  const barsRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const outCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const inCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nodeRef = useRef<AudioNode | null>(null);
  const playHeadRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const mutedRef = useRef(false);
  const activeRef = useRef(false);
  const frameRef = useRef(0);

  useDialogPanel(open, onClose, closeRef);
  useEffect(() => setMounted(true), []);

  const stop = useCallback(() => {
    activeRef.current = false;
    cancelAnimationFrame(frameRef.current);
    wsRef.current?.close();
    wsRef.current = null;
    sourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
    });
    sourcesRef.current.clear();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    nodeRef.current?.disconnect();
    nodeRef.current = null;
    void inCtxRef.current?.close();
    void outCtxRef.current?.close();
    inCtxRef.current = null;
    outCtxRef.current = null;
    gainRef.current = null;
    playHeadRef.current = 0;
    setSpeaking(false);
    setStatus((current) => (current === "error" ? current : "idle"));
  }, []);

  useEffect(() => stop, [stop]);

  useEffect(() => {
    if (!open) stop();
  }, [open, stop]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/zarvis-token")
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

  const appendTranscription = useCallback((who: Line["who"], text: string) => {
    if (!text) return;
    setLines((current) => {
      const next = [...current];
      const last = next[next.length - 1];
      if (last && last.who === who) next[next.length - 1] = { who, text: last.text + text };
      else next.push({ who, text });
      return next.slice(-24);
    });
  }, []);

  const playChunk = useCallback((data: string) => {
    const ctx = outCtxRef.current;
    const gain = gainRef.current;
    if (!ctx || !gain) return;
    const samples = pcm16ToFloat(base64ToBytes(data));
    if (samples.length === 0) return;
    const buffer = ctx.createBuffer(1, samples.length, ZARVIS.outputSampleRate);
    const channel = new Float32Array(samples.length);
    channel.set(samples);
    buffer.copyToChannel(channel, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    const startAt = Math.max(ctx.currentTime + 0.02, playHeadRef.current);
    source.start(startAt);
    playHeadRef.current = startAt + buffer.duration;
    sourcesRef.current.add(source);
    setSpeaking(true);
    source.onended = () => {
      sourcesRef.current.delete(source);
      if (sourcesRef.current.size === 0) setSpeaking(false);
    };
  }, []);

  const handleMessage = useCallback(
    (raw: unknown) => {
      if (typeof raw !== "string") return;
      let payload: Record<string, unknown>;
      try {
        payload = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return;
      }
      const serverContent = payload.serverContent as
        | {
            interrupted?: boolean;
            inputTranscription?: { text?: string };
            outputTranscription?: { text?: string };
            modelTurn?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
          }
        | undefined;

      if (payload.setupComplete) setStatus("live");

      if (serverContent?.interrupted) {
        sourcesRef.current.forEach((source) => {
          try {
            source.stop();
          } catch {
            /* already stopped */
          }
        });
        sourcesRef.current.clear();
        playHeadRef.current = 0;
        setSpeaking(false);
      }

      if (serverContent?.inputTranscription?.text) appendTranscription("you", serverContent.inputTranscription.text);
      if (serverContent?.outputTranscription?.text) {
        appendTranscription("zarvis", serverContent.outputTranscription.text);
      }

      for (const part of serverContent?.modelTurn?.parts ?? []) {
        const inline = part.inlineData;
        if (inline?.data && (inline.mimeType ?? "").startsWith("audio/pcm")) playChunk(inline.data);
      }

      const goAway = payload.goAway as { timeLeft?: string } | undefined;
      if (goAway) {
        setError("The Zarvis session is about to end — press Start again.");
      }
    },
    [appendTranscription, playChunk],
  );

  const start = useCallback(async () => {
    setError(null);
    setLines([]);
    setStatus("connecting");
    activeRef.current = true;

    try {
      const response = await fetch("/api/zarvis-token", { method: "POST" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
        setStatus("error");
        setError(
          payload?.error?.code === "not_configured"
            ? "Zarvis is not configured yet (GEMINI_API_KEY is not set on the server)."
            : payload?.error?.message ?? "Zarvis could not start.",
        );
        return;
      }
      const data = (await response.json()) as TokenPayload;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      const outCtx = new AudioContext({ sampleRate: ZARVIS.outputSampleRate });
      outCtxRef.current = outCtx;
      const gain = outCtx.createGain();
      gain.gain.value = 1;
      gain.connect(outCtx.destination);
      gainRef.current = gain;
      await outCtx.resume();

      const inCtx = new AudioContext({ sampleRate: ZARVIS.inputSampleRate });
      inCtxRef.current = inCtx;
      await inCtx.resume();
      const source = inCtx.createMediaStreamSource(stream);
      const analyser = inCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      let tap: AudioNode;
      try {
        const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
        await inCtx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        tap = new AudioWorkletNode(inCtx, "pcm-tap");
        (tap as AudioWorkletNode).port.onmessage = (event: MessageEvent<Float32Array>) => {
          const socket = wsRef.current;
          if (!socket || socket.readyState !== WebSocket.OPEN || mutedRef.current) return;
          const pcm = floatToPcm16(event.data);
          socket.send(
            JSON.stringify({
              realtimeInput: {
                audio: { mimeType: `audio/pcm;rate=${ZARVIS.inputSampleRate}`, data: toBase64(pcm) },
              },
            }),
          );
        };
        source.connect(tap);
      } catch {
        const fallback = inCtx.createScriptProcessor(4096, 1, 1);
        fallback.onaudioprocess = (event) => {
          const socket = wsRef.current;
          if (!socket || socket.readyState !== WebSocket.OPEN || mutedRef.current) return;
          socket.send(
            JSON.stringify({
              realtimeInput: {
                audio: {
                  mimeType: `audio/pcm;rate=${ZARVIS.inputSampleRate}`,
                  data: toBase64(floatToPcm16(event.inputBuffer.getChannelData(0))),
                },
              },
            }),
          );
        };
        source.connect(fallback);
        fallback.connect(inCtx.destination);
        tap = fallback;
      }
      nodeRef.current = tap;

      const frequencies = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        if (!activeRef.current) return;
        analyser.getByteFrequencyData(frequencies);
        const bars = barsRef.current?.children;
        if (bars) {
          for (let i = 0; i < bars.length; i += 1) {
            const level = frequencies[Math.floor((i / bars.length) * (frequencies.length / 2))] ?? 0;
            (bars[i] as HTMLElement).style.setProperty("--bar", String(Math.max(8, (level / 255) * 100)));
          }
        }
        frameRef.current = requestAnimationFrame(draw);
      };
      frameRef.current = requestAnimationFrame(draw);

      const ws = new WebSocket(`${data.websocketUrl}?access_token=${encodeURIComponent(data.token)}`);
      wsRef.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ setup: data.setup }));
      ws.onmessage = async (event) => {
        handleMessage(typeof event.data === "string" ? event.data : await (event.data as Blob).text());
      };
      ws.onerror = () => {
        if (!activeRef.current) return;
        setStatus("error");
        setError("Could not open the live connection. Press Start again.");
      };
      ws.onclose = () => {
        if (!activeRef.current) return;
        setStatus("idle");
        setSpeaking(false);
      };
    } catch (failure) {
      setStatus("error");
      setError(
        failure instanceof DOMException && failure.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow the mic in your browser and press Start again."
          : "Zarvis could not start. Press Start again.",
      );
      stop();
      setStatus("error");
    }
  }, [handleMessage, stop]);

  const toggleMute = useCallback(() => {
    setMuted((current) => {
      mutedRef.current = !current;
      return !current;
    });
  }, []);

  const [mode, setMode] = useState<"voice" | "chat">("voice");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [override, setOverride] = useState<Captured>({ from: "", when: "", people: "" });

  const chooseMode = useCallback(
    (next: "voice" | "chat") => {
      setMode(next);
      if (next === "chat" && activeRef.current) {
        stop();
        setStatus("idle");
      }
    },
    [stop],
  );

  const appendAction = useCallback((text: string) => {
    setActions((current) => [...current, text].slice(-10));
  }, []);

  /** One real SIE call: extract the typed trip card and rerank the catalogue. */
  const runSie = useCallback(async (text: string): Promise<SieTrip | null> => {
    try {
      const response = await fetch("/api/sie/trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 700) }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (SieTrip & { error?: { code?: string; message?: string } })
        | null;
      if (!response.ok || !payload?.tripCard) {
        const code = payload?.error?.code;
        setSieNote(
          code === "not_configured"
            ? "SIE is not configured on this server, so no trip fields were captured. Add SIE_API_KEY."
            : `SIE error: ${payload?.error?.message ?? `HTTP ${response.status}`}. Nothing was guessed.`,
        );
        return null;
      }
      setSie(payload);
      setSieNote(null);
      return payload;
    } catch {
      setSieNote("The SIE request did not reach the server. Nothing was guessed.");
      return null;
    }
  }, []);

  const executeAction = useCallback(
    async (action: { name: string; args: Record<string, unknown> }) => {
      const text = (key: string) => String(action.args[key] ?? "").trim();
      switch (action.name) {
        case "navigate": {
          const path = text("path");
          appendAction(`Opening ${path}`);
          window.setTimeout(() => router.push(path), 650);
          break;
        }
        case "click": {
          const label = text("label");
          appendAction(`Clicked ${label}`);
          window.setTimeout(() => {
            const elements = Array.from(document.querySelectorAll<HTMLElement>("a, button"));
            const target = elements.find(
              (element) =>
                (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().toLowerCase() === label.toLowerCase(),
            );
            target?.click();
          }, 650);
          break;
        }
        case "search": {
          const query = text("query");
          appendAction(`Searching destinations for “${query}”`);
          try {
            const response = await fetch("/api/sie/trip", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: query }),
            });
            const payload = (await response.json().catch(() => null)) as
              | { confident?: boolean; matches?: Array<{ name: string; href: string; score: number }> }
              | null;
            const best = payload?.matches?.[0];
            if (payload?.confident && best?.href) {
              appendAction(`Matched ${best.name} · ${best.score.toFixed(2)}`);
              router.push(best.href);
            } else {
              appendAction("No confident match — opening the destination list");
              router.push("/destinations");
            }
          } catch {
            router.push("/destinations");
          }
          break;
        }
        case "open_place": {
          const name = text("name").toLowerCase();
          const destination = DESTINATIONS.find(
            (entry) => entry.name.toLowerCase() === name || entry.name.toLowerCase().includes(name) || entry.slug === name,
          );
          if (destination) {
            appendAction(`Opening ${destination.name}`);
            router.push(`/destinations/${destination.slug}`);
          } else {
            appendAction(`No catalogue page for “${text("name")}” — opening destinations`);
            router.push("/destinations");
          }
          break;
        }
        case "fill_planner": {
          const seed = {
            destination: text("destination") || undefined,
            origin: text("origin") || undefined,
            month: text("month") || undefined,
            days: typeof action.args.days === "number" ? action.args.days : undefined,
            travelers: typeof action.args.travelers === "number" ? action.args.travelers : undefined,
            budget: typeof action.args.budget === "number" ? action.args.budget : undefined,
            interest: text("interest") || undefined,
          };
          savePlannerSeed(seed);
          appendAction(
            `Filling planner: ${[seed.destination, seed.month, seed.days ? `${seed.days} days` : ""].filter(Boolean).join(" · ") || "captured fields"}`,
          );
          window.setTimeout(() => router.push("/plan"), 650);
          break;
        }
        case "scroll_to": {
          const section = text("section");
          appendAction(`Scrolling to ${section}`);
          window.setTimeout(() => {
            const target =
              section === "top"
                ? document.body
                : (document.getElementById(section) ?? document.getElementById(`home-${section}`) ?? document.body);
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 450);
          break;
        }
        default:
          appendAction("That action is not available on this site");
      }
    },
    [appendAction, router],
  );

  const sendChat = useCallback(async () => {
    const content = draft.trim();
    if (!content || busy) return;
    setDraft("");
    setError(null);
    const history = [
      ...lines.map((line) => ({ role: line.who === "you" ? ("user" as const) : ("assistant" as const), content: line.text })),
      { role: "user" as const, content },
    ];
    setLines((current) => [...current, { who: "you" as const, text: content }].slice(-24));
    setBusy(true);
    try {
      const lower = content.toLowerCase();
      const wantsTrip =
        /\b(din|days?|night|nights?|trip|plan|jana|jaana|ghoomna|budget|log|people|person|travell?ers?|month|honeymoon)\b|₹|\b\d{3,}\b/i.test(
          content,
        ) || DESTINATIONS.some((destination) => lower.includes(destination.name.toLowerCase()));
      const trip = wantsTrip ? await runSie(content) : null;
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          messages: history,
          agent: true,
          sie: trip
            ? { tripCard: trip.tripCard, matches: trip.matches, confident: trip.confident, models: trip.models, latency: trip.latency }
            : null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (AgentReply & { error?: { code?: string; message?: string } })
        | null;
      const reply = typeof payload?.reply === "string" ? payload.reply.trim() : "";
      if (!response.ok) {
        setError(payload?.error?.message ?? "Zarvis did not answer. Try the question again.");
        return;
      }
      if (reply) setLines((current) => [...current, { who: "zarvis" as const, text: reply }].slice(-24));
      if (payload?.blocked) setError(payload.blocked);
      if (payload?.action) await executeAction(payload.action);
    } catch {
      setError("The connection dropped. Try again.");
    } finally {
      setBusy(false);
    }
  }, [busy, draft, executeAction, lines, runSie]);

  const heardText = useMemo(() => lines.filter((line) => line.who === "you").map((line) => line.text).join(" "), [lines]);

  // In voice mode the same SIE extract runs on what was heard, so the trip
  // card fills while the conversation is still going.
  useEffect(() => {
    if (mode !== "voice" || status !== "live" || !open) return;
    const text = heardText.slice(-400).trim();
    if (text.length < 8) return;
    const timer = window.setTimeout(() => {
      void runSie(text);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [heardText, mode, open, runSie, status]);

  if (!mounted || !open) return null;

  const live = status === "live";
  const heard = lines.filter((line) => line.who === "you").map((line) => line.text).join(" ");
  const parsed = readCaptured(heard);
  const captured: Captured = {
    from: override.from || parsed.from,
    when: override.when || parsed.when,
    people: override.people || parsed.people,
  };
  const matched = findDestination(heard);
  const trips = findPackages(heard);
  const matches = matched
    ? [matched, ...DESTINATIONS.filter((entry) => entry.slug !== matched.slug && entry.region === matched.region).slice(0, 2)]
    : [];
  const foundPlace = matched?.name ?? trips[0]?.destination ?? "";
  const capturedCount = [captured.from, captured.when, captured.people, foundPlace].filter(Boolean).length;
  const steps = [
    { label: "Conversation started", detail: lines.length > 0 ? (lines.length === 1 ? "1 line" : `${lines.length} lines`) : "Waiting", done: lines.length > 0 },
    {
      label: "Trip details captured",
      detail: capturedCount > 0 ? `${capturedCount} of 4 fields` : "Nothing yet",
      done: capturedCount > 0,
    },
    { label: "Destination matched", detail: foundPlace || "Say where you want to go", done: Boolean(matched || trips.length) },
    {
      label: "Plan page ready",
      detail: matched ? "Open the destination" : trips.length > 0 ? "Open the package" : "Locked",
      done: Boolean(matched || trips.length),
      href: matched ? `/destinations/${matched.slug}` : trips.length > 0 ? `/packages/${trips[0].slug}` : undefined,
    },
  ];

  return createPortal(
    <div
      className="ai-scrim ai-scrim--wide"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="ai-panel ai-panel--zarvis"
        data-panel
        data-mode={mode}
        role="dialog"
        aria-modal="true"
        aria-labelledby="zarvis-title"
      >
        <header className="ai-panel__head ai-panel__head--dark zarvis-head">
          <span className="ai-panel__mark ai-panel__mark--orb" aria-hidden>
            <span />
          </span>
          <div className="ai-panel__titles">
            <h2 id="zarvis-title">Zarvis</h2>
            <p>Voice travel assistant · planning only · English</p>
          </div>
          <span className={`zarvis-pill${live ? " is-live" : ""}${configured === false ? " is-off" : ""}`} role="status">
            <span aria-hidden />
            {configured === false ? "Not configured" : live ? (muted ? "Muted" : "Live") : status === "connecting" ? "Connecting" : "Ready"}
          </span>
          <button type="button" className="ai-close" onClick={onClose} ref={closeRef} aria-label="Close Zarvis">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="zarvis-body">
          <aside className="zarvis-console">
            <div className={`zarvis-stage${live ? " is-live" : ""}${speaking ? " is-speaking" : ""}`}>
              <div className="zarvis-orb" aria-hidden>
                <span className="zarvis-orb__core">
                  <Icon name={mode === "voice" ? "sound" : "compass"} size={30} />
                </span>
                <span className="zarvis-orb__ring" />
                <span className="zarvis-orb__ring zarvis-orb__ring--2" />
              </div>
              <div className="zarvis-wave" ref={barsRef} aria-hidden>
                {Array.from({ length: 22 }, (_, index) => (
                  <span key={index} style={{ ["--bar" as string]: "8" }} />
                ))}
              </div>
              <p className="zarvis-state" role="status">
                {configured === false && "Zarvis is not configured yet — it will work once GEMINI_API_KEY is set on the server."}
                {configured !== false && mode === "chat" && (busy ? "Writing a reply…" : "Type below — Zarvis answers in text.")}
                {configured !== false && mode === "voice" && status === "idle" && "Press Start — Zarvis listens and answers in English."}
                {configured !== false && mode === "voice" && status === "connecting" && "Connecting…"}
                {configured !== false && mode === "voice" && status === "live" && (muted ? "Muted — not listening." : "Listening… ask away.")}
                {configured !== false && mode === "voice" && status === "error" && "Stopped. See the reason below."}
              </p>
            </div>

            <div className="zarvis-mode" role="group" aria-label="Conversation mode">
              <button type="button" aria-pressed={mode === "voice"} onClick={() => chooseMode("voice")}>
                <Icon name="sound" size={16} />
                Voice
              </button>
              <button type="button" aria-pressed={mode === "chat"} onClick={() => chooseMode("chat")}>
                <Icon name="compass" size={16} />
                Chat
              </button>
            </div>

            <div className="zarvis-actions">
              {mode === "chat" ? null : configured === false ? (
                <button type="button" className="btn btn--primary btn--sm" disabled>
                  Not configured
                </button>
              ) : live ? (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => {
                    stop();
                    setStatus("idle");
                  }}
                >
                  <Icon name="close" size={16} />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => void start()}
                  disabled={status === "connecting" || configured === null}
                >
                  <Icon name="spark" size={16} />
                  {status === "connecting" ? "Connecting…" : "Start"}
                </button>
              )}
              {mode === "chat" ? null : (
                <button type="button" className="zarvis-mute" aria-pressed={muted} onClick={toggleMute} disabled={!live}>
                  {muted ? "Unmute" : "Mute"}
                </button>
              )}
            </div>

            {error ? <p className="ai-notice ai-notice--dark">{error}</p> : null}

            <nav className="zarvis-quick" aria-label="Quick actions">
              <h3>Quick actions</h3>
              <div className="zarvis-quick__grid">
                <Link href="/plan">
                  <Icon name="spark" size={18} />
                  Plan a trip
                </Link>
                <Link href="/destinations">
                  <Icon name="pin" size={18} />
                  Destinations
                </Link>
                <Link href="/buses">
                  <Icon name="bus" size={18} />
                  Bus sites
                </Link>
                <Link href="/trains">
                  <Icon name="train" size={18} />
                  Train sites
                </Link>
                <Link href="/hotels">
                  <Icon name="bed" size={18} />
                  Hotel sites
                </Link>
                <Link href="/packages">
                  <Icon name="compass" size={18} />
                  Packages
                </Link>
              </div>
            </nav>
          </aside>

          <div className="zarvis-main">
            <div className="zarvis-transcript" aria-live="polite" aria-label="Conversation transcript">
              {lines.length === 0 ? (
                <div className="zr-empty">
                  <p className="zr-empty__title">Say the trip out loud, or type it.</p>
                  <p className="zr-empty__body">
                    Try “Manali from Delhi in December for 2 people”. The trip card fills itself from what you say, and the
                    matching destinations come from this site — never invented.
                  </p>
                </div>
              ) : (
                lines.map((line, index) => (
                  <p key={index} className={`zr-turn zr-turn--${line.who}`}>
                    <span className="zr-turn__who">{line.who === "you" ? "You" : "Zarvis"}</span>
                    <span className="zr-turn__text">{line.text}</span>
                  </p>
                ))
              )}
            </div>

            <form
              className="zarvis-compose"
              onSubmit={(event) => {
                event.preventDefault();
                void sendChat();
              }}
            >
              <label className="zarvis-compose__field">
                <span className="sr-only">Your question for Zarvis</span>
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendChat();
                    }
                  }}
                  rows={2}
                  placeholder={mode === "voice" ? "Or type it — where, and when?" : "Where do you want to go, and when?"}
                />
              </label>
              <button type="submit" className="btn btn--primary btn--sm" disabled={!draft.trim() || busy}>
                <Icon name="arrow" size={16} />
                Send
              </button>
            </form>

            <p className="ai-foot ai-foot--dark">
              The mic only turns on when you press Start. Booking happens on official provider sites — we only share links.
            </p>
          </div>

          <aside className="zarvis-side">
            <section className="zr-card zr-card--sie" aria-labelledby="zr-sie-title">
              <header className="zr-card__head">
                <h3 id="zr-sie-title">SIE trip capture</h3>
                <span className="zr-badge">SIE extract · {sie?.models.extract ?? "gliner_multi-v2.1"}</span>
              </header>
              {sieNote ? <p className="zr-card__empty">{sieNote}</p> : null}
              {!sie && !sieNote ? (
                <p className="zr-card__empty">
                  Type or say a trip in Hindi, Hinglish or English. Real SIE extract fills these fields with confidence.
                </p>
              ) : null}
              {sie ? (
                <>
                  <dl className="zr-fields">
                    <SieFieldRow label="To" field={sie.tripCard.destination} />
                    <SieFieldRow label="From" field={sie.tripCard.origin} />
                    <SieFieldRow label="When" field={sie.tripCard.travel_month} />
                    <SieFieldRow label="Days" field={sie.tripCard.trip_days} />
                    <SieFieldRow label="People" field={sie.tripCard.traveler_count} />
                    <SieFieldRow label="Budget" field={sie.tripCard.budget} />
                    {(sie.tripCard.interests ?? []).map((interest) => (
                      <SieFieldRow key={interest.value} label="Interest" field={interest} />
                    ))}
                  </dl>
                  <p className="zr-latency">
                    extract {sie.latency.extractMs} ms · rerank {sie.latency.rerankMs} ms
                  </p>
                  <div className="zr-matches">
                    <header className="zr-matches__head">
                      <span className="zr-badge">SIE score · {sie.models.rerank}</span>
                    </header>
                    {sie.confident ? (
                      <ul>
                        {sie.matches.slice(0, 4).map((match) => (
                          <li key={match.href}>
                            <Link href={match.href}>{match.name}</Link>
                            <span className="zr-score">{match.score.toFixed(2)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="zr-card__empty">
                        No confident match in the catalogue — tell me the place and I will ask SIE again.
                      </p>
                    )}
                  </div>
                </>
              ) : null}
            </section>

            <section className="zr-card" aria-labelledby="zr-actions-title">
              <header className="zr-card__head">
                <h3 id="zr-actions-title">Zarvis actions</h3>
                <span className="zr-pill">{actions.length ? "Live" : "Ready"}</span>
              </header>
              {actions.length === 0 ? (
                <p className="zr-card__empty">Every page Zarvis opens or button it presses appears here as a step.</p>
              ) : (
                <ol className="zr-steps">
                  {actions.map((action, index) => (
                    <li key={`${action}-${index}`}>{action}</li>
                  ))}
                </ol>
              )}
            </section>

            <section className="zr-card" aria-labelledby="zr-trip-title">
              <header className="zr-card__head">
                <h3 id="zr-trip-title">Captured trip</h3>
                <span className={`zr-pill${saved ? " zr-pill--ok" : ""}`}>{saved ? "Saved" : capturedCount > 0 ? "Capturing" : "Empty"}</span>
              </header>
              {capturedCount === 0 && !editing ? (
                <p className="zr-card__empty">Nothing captured yet. Name a destination, a month or a group size and it appears here.</p>
              ) : null}
              <dl className="zr-fields">
                <div>
                  <dt>To</dt>
                  <dd>{foundPlace || "—"}</dd>
                </div>
                <div>
                  <dt>From</dt>
                  <dd>
                    {editing ? (
                      <input
                        value={override.from}
                        placeholder={parsed.from || "City"}
                        onChange={(event) => {
                          setOverride((current) => ({ ...current, from: event.target.value }));
                          setSaved(false);
                        }}
                      />
                    ) : (
                      captured.from || "—"
                    )}
                  </dd>
                </div>
                <div>
                  <dt>When</dt>
                  <dd>
                    {editing ? (
                      <input
                        value={override.when}
                        placeholder={parsed.when || "Month"}
                        onChange={(event) => {
                          setOverride((current) => ({ ...current, when: event.target.value }));
                          setSaved(false);
                        }}
                      />
                    ) : (
                      captured.when || "—"
                    )}
                  </dd>
                </div>
                <div>
                  <dt>People</dt>
                  <dd>
                    {editing ? (
                      <input
                        value={override.people}
                        placeholder={parsed.people || "2"}
                        onChange={(event) => {
                          setOverride((current) => ({ ...current, people: event.target.value }));
                          setSaved(false);
                        }}
                      />
                    ) : (
                      captured.people || "—"
                    )}
                  </dd>
                </div>
              </dl>
              <div className="zr-card__actions">
                <button type="button" className="zr-btn" onClick={() => setEditing((current) => !current)}>
                  {editing ? "Done" : "Edit"}
                </button>
                <button
                  type="button"
                  className="zr-btn zr-btn--primary"
                  onClick={() => {
                    try {
                      window.localStorage.setItem(
                        "zarvis-trip",
                        JSON.stringify({
                          ...captured,
                          destination: matched?.slug ?? (trips[0] ? `package:${trips[0].slug}` : ""),
                        }),
                      );
                      setSaved(true);
                    } catch {
                      setError("This browser did not let the trip be saved. Copy the details instead.");
                    }
                  }}
                  disabled={capturedCount === 0}
                >
                  Save
                </button>
              </div>
              <p className="zr-card__note">Saved on this device only — no account, no server copy.</p>
            </section>

            <section className="zr-card" aria-labelledby="zr-flow-title">
              <header className="zr-card__head">
                <h3 id="zr-flow-title">Trip flow</h3>
              </header>
              <ol className="zr-flow">
                {steps.map((step) => (
                  <li key={step.label} className={step.done ? "is-done" : undefined}>
                    <span className="zr-flow__dot" aria-hidden>
                      {step.done ? <Icon name="check" size={12} /> : null}
                    </span>
                    <span className="zr-flow__body">
                      <strong>{step.label}</strong>
                      <span>{step.detail}</span>
                    </span>
                    {step.href ? (
                      <Link href={step.href} className="zr-flow__link">
                        Open
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>

            <section className="zr-card zr-card--matches" aria-labelledby="zr-match-title">
              <header className="zr-card__head">
                <h3 id="zr-match-title">Matching destinations</h3>
                <span className="zr-pill">{matches.length + trips.length > 0 ? `${matches.length + trips.length} found` : "None yet"}</span>
              </header>
              {matches.length + trips.length === 0 ? (
                <p className="zr-card__empty">
                  No destination named yet. Say “Goa” or “Spiti”, or{" "}
                  <Link href="/destinations">open the directory</Link>.
                </p>
              ) : (
                <ul className="zr-matches">
                  {matches.map((entry) => (
                    <li key={entry.slug}>
                      <Link href={`/destinations/${entry.slug}`} className="zr-match">
                        <span className="zr-match__media">
                          <PhotoImage
                            src={entry.image}
                            alt={`${entry.name} — ${entry.tagline}`}
                            sizes="96px"
                            focus={entry.imageFocus ?? "50% 50%"}
                          />
                        </span>
                        <span className="zr-match__body">
                          <strong>{entry.name}</strong>
                          <span className="zr-match__meta">
                            {entry.region} · {entry.days} days · {entry.bestTime}
                          </span>
                        </span>
                        <Icon name="arrow" size={16} />
                      </Link>
                    </li>
                  ))}
                  {trips.map((trip) => (
                    <li key={trip.slug}>
                      <Link href={`/packages/${trip.slug}`} className="zr-match">
                        <span className="zr-match__media">
                          <PhotoImage
                            src={trip.image ?? "/stock-v4/hero-himalaya-480.jpg"}
                            alt={trip.imageAlt ?? trip.title}
                            sizes="96px"
                            focus="50% 45%"
                          />
                        </span>
                        <span className="zr-match__body">
                          <strong>{trip.title}</strong>
                          <span className="zr-match__meta">
                            Package · {trip.destination} · {trip.nights} nights
                          </span>
                        </span>
                        <Icon name="arrow" size={16} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <p className="zr-card__note">Directory pages only. No price or rating is made up — official links live on each page.</p>
            </section>
          </aside>
        </div>
      </section>
    </div>,
    document.getElementById("ai-root") ?? document.body,
  );
}
