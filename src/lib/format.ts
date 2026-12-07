export function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function nightsLabel(nights: number, days: number): string {
  return `${nights}N / ${days}D`;
}

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function maskNumber(last4: string): string {
  return `•••• ${last4}`;
}

/**
 * Planning output never repeats a distance or a travel time. Those are route
 * measurements, and the only current source for them is the provider's own
 * site. Real geography stays on the destination pages; plan surfaces drop it.
 */
export function withoutMeasurements(text: string): string {
  return text
    .replace(/\((?=[^)]*\d[^)]*(?:km|kms|mi|mins?|minutes?|hrs?|hours?)\b)[^)]*\)/gi, "")
    .replace(/\b\d[\d,.]*\s?(?:kms?|mi|hrs?|hours?|mins?|minutes?)\b/gi, "")
    .replace(/\b\d[\d,]*\s?(?:m|metres?|meters?|fts?|feet)\b/gi, "")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/,\s*(?=,|\.|$)/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+\./g, ".")
    .trim()
    .replace(/^([a-z])/, (first) => first.toUpperCase());
}
