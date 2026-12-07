// Neutral warm shimmer used while a photo decodes. One shared placeholder keeps
// the payload tiny and avoids a layout jump before the real pixels arrive.
export const WARM_BLUR =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="10"><rect width="16" height="10" fill="#e6dcc4"/><rect y="4" width="16" height="6" fill="#cdbf9f"/></svg>',
  ).toString("base64");

export function blurProps(_src: string) {
  return { placeholder: "blur" as const, blurDataURL: WARM_BLUR };
}
