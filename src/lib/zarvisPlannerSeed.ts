"use client";

/**
 * Trip fields captured by SIE are handed to the planner through a small
 * on-device seed. Nothing is sent to a server and nothing is booked; the
 * planner reads it once, then it expires.
 */

export const PLANNER_SEED_KEY = "zarvis-planner-seed";
const TTL_MS = 6 * 60 * 60 * 1000;

export type PlannerSeed = {
  destination?: string;
  origin?: string;
  month?: string;
  days?: number;
  travelers?: number;
  budget?: number;
  interest?: string;
  at: number;
};

export function savePlannerSeed(seed: Omit<PlannerSeed, "at">): void {
  try {
    window.localStorage.setItem(PLANNER_SEED_KEY, JSON.stringify({ ...seed, at: Date.now() }));
  } catch {
    /* storage can be blocked; the panel says so */
  }
}

export function readPlannerSeed(): PlannerSeed | null {
  try {
    const raw = window.localStorage.getItem(PLANNER_SEED_KEY);
    if (!raw) return null;
    const seed = JSON.parse(raw) as PlannerSeed;
    if (!seed || typeof seed.at !== "number" || Date.now() - seed.at > TTL_MS) return null;
    return seed;
  } catch {
    return null;
  }
}

/** 15th of the next occurrence of the month, as an ISO date; null if unknown. */
export function seedDate(month?: string): string | null {
  if (!month) return null;
  const months = [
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
  const index = months.indexOf(month.trim().toLowerCase());
  if (index < 0) return null;
  const now = new Date();
  const year = index < now.getMonth() || (index === now.getMonth() && now.getDate() > 15) ? now.getFullYear() + 1 : now.getFullYear();
  return `${year}-${String(index + 1).padStart(2, "0")}-15`;
}
