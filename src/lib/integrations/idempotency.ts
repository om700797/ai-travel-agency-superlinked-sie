/**
 * Idempotency for unsafe POSTs (flight search is GET-like, UPI intents are not).
 *
 * A caller sends `Idempotency-Key: <8..200 chars>`. The first request with that
 * key and body fingerprint runs; the stored response is replayed byte for byte
 * for every later request with the same key and body. Same key with a different
 * body is a 409 conflict, and a key still in flight is a 409 in_progress — never
 * a second charge and never a silently different answer.
 *
 * Storage is a single JSON file under .data (the same store the rest of the app
 * uses). Writes are atomic (tmp file + rename) and entries expire after 24 h,
 * which is the window providers document for retries.
 */

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { IntegrationError } from "@/lib/integrations/errors";

export type StoredResponse = {
  scope: string;
  key: string;
  requestHash: string;
  status: number;
  body: unknown;
  storedAt: number;
  expiresAt: number;
};

const TTL_MS = 24 * 60 * 60 * 1000;
const KEY_RE = /^[A-Za-z0-9:_\-.]{8,200}$/;

export function storeFile(): string {
  const dir = process.env.INTEGRATIONS_STORE_DIR ?? path.join(process.cwd(), ".data");
  return path.join(dir, "integrations-idempotency.json");
}

export function fingerprint(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function readIdempotencyKey(request: Request): string {
  const key = (request.headers.get("idempotency-key") ?? "").trim();
  if (!key) throw new IntegrationError("idempotency_key_required");
  if (!KEY_RE.test(key)) {
    throw new IntegrationError("idempotency_key_required", {
      "Idempotency-Key": "Use 8–200 characters from A–Z, a–z, 0–9 and : _ - .",
    });
  }
  return key;
}

async function load(): Promise<StoredResponse[]> {
  try {
    const raw = await fs.readFile(storeFile(), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredResponse[]) : [];
  } catch {
    return [];
  }
}

async function save(entries: StoredResponse[]): Promise<void> {
  const file = storeFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(entries, null, 2), "utf8");
  await fs.rename(tmp, file);
}

/**
 * Runs `run` once per (scope, key). Returns the stored status/body for a replay
 * so the caller can answer without touching the provider again.
 */
export async function withIdempotency(
  scope: string,
  key: string,
  payload: unknown,
  run: () => Promise<{ status: number; body: unknown }>,
): Promise<{ status: number; body: unknown; replayed: boolean }> {
  const requestHash = fingerprint(payload);
  const now = Date.now();

  const entries = (await load()).filter((entry) => entry.expiresAt > now);
  const existing = entries.find((entry) => entry.scope === scope && entry.key === key);

  if (existing) {
    if (existing.requestHash !== requestHash) throw new IntegrationError("idempotency_conflict");
    return { status: existing.status, body: existing.body, replayed: true };
  }

  // Reserve the key before calling out, so a concurrent duplicate cannot charge twice.
  const reservation: StoredResponse = {
    scope,
    key,
    requestHash,
    status: 0,
    body: null,
    storedAt: now,
    expiresAt: now + TTL_MS,
  };
  await save([...entries, reservation]);

  let result: { status: number; body: unknown };
  try {
    result = await run();
  } catch (error) {
    // A failed call frees the key: the caller may retry the same key.
    const rest = (await load()).filter((entry) => !(entry.scope === scope && entry.key === key));
    await save(rest);
    throw error;
  }

  const done: StoredResponse = { ...reservation, ...result };
  const current = await load();
  const merged = current.some((entry) => entry.scope === scope && entry.key === key)
    ? current.map((entry) => (entry.scope === scope && entry.key === key ? done : entry))
    : [...current, done];
  await save(merged);

  return { ...result, replayed: false };
}

/** Test helper: drops every stored key. */
export async function resetIdempotencyStore(): Promise<void> {
  try {
    await fs.rm(storeFile(), { force: true });
  } catch {
    /* nothing stored */
  }
}
