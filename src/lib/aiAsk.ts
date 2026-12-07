/** Opens Mercury with a question already in the composer. */
export const MERCURY_ASK_EVENT = "safar:mercury-ask";

export function askMercury(prompt: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>(MERCURY_ASK_EVENT, { detail: prompt }));
}
