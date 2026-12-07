"use client";

export const SOUND_STORAGE_KEY = "ata-click-sound";

type Listener = (enabled: boolean) => void;

let enabled = false;
let hydrated = false;
let context: AudioContext | null = null;
let output: GainNode | null = null;
let noise: AudioBuffer | null = null;
const listeners = new Set<Listener>();

const CLICK_VOLUME = 0.06;

function notify() {
  for (const listener of listeners) listener(enabled);
}

export function hydrateSoundPref() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(SOUND_STORAGE_KEY);
  } catch {
    stored = null;
  }
  enabled = stored !== "off";
  notify();
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(next: boolean) {
  enabled = next;
  hydrated = true;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, next ? "on" : "off");
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  notify();
}

export function subscribeSound(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (context) {
    if (context.state === "suspended") void context.resume();
    return context;
  }
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor({ latencyHint: "interactive" });
  output = context.createGain();
  output.gain.value = CLICK_VOLUME;
  output.connect(context.destination);

  const frames = Math.floor(context.sampleRate * 0.02);
  noise = context.createBuffer(1, frames, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 2;
  }
  return context;
}

/**
 * A soft two-layer tick: a short filtered noise transient for the "tap" and a
 * quiet sine body for warmth. Generated with Web Audio only — no sound files.
 */
export function playClick(strength = 1) {
  if (!enabled || typeof window === "undefined") return;
  const audio = getContext();
  if (!audio || !output || !noise) return;
  const now = audio.currentTime;
  const level = Math.min(1.6, Math.max(0.4, strength));
  const detune = 0.94 + Math.random() * 0.12;

  const source = audio.createBufferSource();
  source.buffer = noise;
  const band = audio.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 2600 * detune;
  band.Q.value = 1.1;
  const burst = audio.createGain();
  burst.gain.setValueAtTime(0.5 * level, now);
  burst.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
  source.connect(band).connect(burst).connect(output);
  source.start(now);
  source.stop(now + 0.05);

  const body = audio.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(1330 * detune, now);
  body.frequency.exponentialRampToValueAtTime(760 * detune, now + 0.055);
  const tone = audio.createGain();
  tone.gain.setValueAtTime(0.0001, now);
  tone.gain.exponentialRampToValueAtTime(0.5 * level, now + 0.006);
  tone.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
  body.connect(tone).connect(output);
  body.start(now);
  body.stop(now + 0.1);
}

const TARGETS = "a, button, [role='button'], summary, label, input[type='submit'], input[type='button']";

function shouldPlay(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const hit = target.closest(TARGETS);
  if (!hit) return false;
  if (hit.closest("[data-silent]")) return false;
  if (hit instanceof HTMLButtonElement && hit.disabled) return false;
  if (hit instanceof HTMLAnchorElement && hit.getAttribute("aria-disabled") === "true") return false;
  return true;
}

/** One global listener: pointerdown covers mouse and touch in the user gesture. */
export function attachClickSound() {
  if (typeof document === "undefined") return () => {};

  const onPointerDown = (event: PointerEvent) => {
    if (!enabled) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (!shouldPlay(event.target)) return;
    playClick(1);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!enabled || event.repeat) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    if (!shouldPlay(event.target)) return;
    playClick(0.9);
  };

  document.addEventListener("pointerdown", onPointerDown, { passive: true });
  document.addEventListener("keydown", onKeyDown);
  return () => {
    document.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("keydown", onKeyDown);
  };
}
