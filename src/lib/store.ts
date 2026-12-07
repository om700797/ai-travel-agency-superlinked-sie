import { promises as fs } from "node:fs";
import path from "node:path";
import type { Booking, PlanLink, PlanRequest, QuoteLeg, QuoteLegOffer, StoredDocument, TravelPlan } from "@/lib/types";
import { PLAN_SCHEMA_VERSION } from "@/lib/types";
import { withoutMeasurements } from "@/lib/format";

const dataDir = path.join(process.cwd(), ".data");
const uploadDir = path.join(dataDir, "uploads");

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(path.join(dataDir, file), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown) {
  await ensureDir(dataDir);
  const target = path.join(dataDir, file);
  const tmp = `${target}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, target);
}

export async function saveBooking(booking: Booking): Promise<void> {
  const bookings = await readJson<Booking[]>("bookings.json", []);
  bookings.push(booking);
  await writeJson("bookings.json", bookings);
}

export async function savePlan(plan: TravelPlan): Promise<void> {
  const plans = await readJson<TravelPlan[]>("plans.json", []);
  plans.unshift(plan);
  await writeJson("plans.json", plans.slice(0, 200));
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function linkFrom(value: unknown): PlanLink | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const url = text(raw.url);
  if (!url) return null;
  return { label: text(raw.label), url };
}

function offerFrom(value: unknown): QuoteLegOffer | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const mode = text(raw.mode) as QuoteLegOffer["mode"];
  if (!["cab", "bike", "bus", "train", "flight", "stay", "food", "sight"].includes(mode)) return null;
  return {
    id: text(raw.id),
    mode,
    title: text(raw.title),
    operator: text(raw.operator),
    detail: text(raw.detail),
    links: list(raw.links).map(linkFrom).filter((link): link is PlanLink => link !== null),
  };
}

/**
 * A stored sentence may not carry a claim the planner is not allowed to make:
 * a "best time"/"best route" ranking, a permit verdict, a booking promise or a
 * route measurement. Older generators baked those into the plan text, so every
 * string is re-checked on the way out, not only when it is written.
 */
const FORBIDDEN_PLAN_CLAIM =
  /\b(?:best (?:time|route|value|season)|one booking|single booking|no permit (?:needed|required)|permit is not required|visa ?free|rooms? (?:held|on hold)|held for|cheapest|fastest|recommended|top pick|savings?|\d[\d,.]*\s?(?:km|m|metres?|meters?|ft|feet|mins?|minutes?|hrs?|hours?))\b/i;

function publishable(value: unknown): string {
  const out = withoutMeasurements(text(value)).replace(/\s{2,}/g, " ").trim();
  return FORBIDDEN_PLAN_CLAIM.test(out) ? "" : out;
}

function publishableList(value: unknown): string[] {
  return list(value)
    .map(publishable)
    .filter((item) => item.length > 0);
}

function legFrom(value: unknown): QuoteLeg | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const offers = list(raw.offers).map(offerFrom).filter((offer): offer is QuoteLegOffer => offer !== null);
  return {
    step: typeof raw.step === "number" ? raw.step : 0,
    key: text(raw.key),
    title: text(raw.title),
    from: text(raw.from),
    to: text(raw.to),
    description: publishable(raw.description),
    advice: publishableList(raw.advice),
    offers,
  };
}

function requestFrom(value: unknown): PlanRequest | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const mode = text(raw.mode) as PlanRequest["mode"];
  if (!["any", "flight", "train", "bus", "car"].includes(mode)) return null;
  if (typeof raw.nights !== "number" || typeof raw.travellers !== "number") return null;
  return {
    origin: text(raw.origin) as PlanRequest["origin"],
    destination: text(raw.destination),
    date: text(raw.date),
    nights: raw.nights,
    travellers: raw.travellers,
    rooms: typeof raw.rooms === "number" ? raw.rooms : 1,
    roundTrip: raw.roundTrip === true,
    mode,
    travellerType: text(raw.travellerType),
  };
}

/**
 * Rebuild a stored plan from the fields the planner is allowed to publish.
 * Anything else that happens to sit in the JSON (an old fare, a rating, a
 * "held" flag or a badge) has no way through. Plans written before the
 * planning-only contract are refused outright.
 */
export function planFromStored(value: unknown): TravelPlan | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (raw.schemaVersion !== PLAN_SCHEMA_VERSION) return null;
  const request = requestFrom(raw.request);
  if (!request) return null;
  const id = text(raw.id);
  if (!id) return null;
  return {
    id,
    schemaVersion: PLAN_SCHEMA_VERSION,
    createdAt: text(raw.createdAt),
    request,
    originName: text(raw.originName),
    destinationName: text(raw.destinationName),
    destinationSlug: text(raw.destinationSlug),
    date: text(raw.date),
    legs: list(raw.legs).map(legFrom).filter((leg): leg is QuoteLeg => leg !== null),
    checklist: publishableList(raw.checklist),
    notes: publishableList(raw.notes),
  };
}

export async function readPlan(id: string): Promise<TravelPlan | null> {
  const plans = await readJson<unknown[]>("plans.json", []);
  const found = plans.find((plan) => plan && typeof plan === "object" && (plan as Record<string, unknown>).id === id);
  return found ? planFromStored(found) : null;
}

export async function listDocuments(): Promise<StoredDocument[]> {
  const docs = await readJson<StoredDocument[]>("documents.json", []);
  return docs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveDocument(doc: StoredDocument, file: { name: string; bytes: Uint8Array }): Promise<void> {
  await ensureDir(uploadDir);
  const safeName = `${doc.id}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  await fs.writeFile(path.join(uploadDir, safeName), file.bytes);
  const docs = await readJson<StoredDocument[]>("documents.json", []);
  docs.push(doc);
  await writeJson("documents.json", docs);
}

export async function removeDocument(id: string): Promise<boolean> {
  const docs = await readJson<StoredDocument[]>("documents.json", []);
  const target = docs.find((doc) => doc.id === id);
  if (!target) return false;
  await writeJson(
    "documents.json",
    docs.filter((doc) => doc.id !== id),
  );
  try {
    const files = await fs.readdir(uploadDir);
    await Promise.all(
      files
        .filter((name) => name.startsWith(id))
        .map((name) => fs.unlink(path.join(uploadDir, name))),
    );
  } catch {
    // upload folder may not exist yet
  }
  return true;
}
