/**
 * The AI-generated destination photos are pre-sized: every file under
 * /stock-v4/ exists at 480, 960 and 1600 px wide (3:4), and the 2880×3840
 * originals are never published or requested.
 */
export const PHOTO_WIDTHS = [480, 960, 1600] as const;

export const AI_PHOTO_CREDIT = "AI-generated image (Gemini)";

export function isPhotoSet(src: string | undefined): boolean {
  return Boolean(src?.startsWith("/stock-v4/"));
}

/** Nearest pre-sized file for a requested width; never wider than 1600. */
export function photoVariant(src: string, width: number): string {
  const base = src.replace(/-\d+\.jpg$/, "");
  const size = PHOTO_WIDTHS.find((w) => w >= width) ?? PHOTO_WIDTHS[PHOTO_WIDTHS.length - 1];
  return `${base}-${size}.jpg`;
}

/** next/image loader that serves those files, so the browser gets a real srcset. */
export function photoLoader({ src, width }: { src: string; width: number }): string {
  return photoVariant(src, width);
}

/** Undefined for photos that are not in the pre-sized set, so they keep the default optimiser. */
export function loaderFor(src: string | undefined) {
  return isPhotoSet(src) ? photoLoader : undefined;
}
