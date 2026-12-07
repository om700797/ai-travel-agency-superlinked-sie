/**
 * Travel insurance partner.
 *
 * Empty on purpose: no partner is signed, so nothing about plans, prices or
 * ratings is written anywhere, and the insurance page renders no partner link.
 * Set this to the partner's official https URL when one is verified; a non-https
 * value is ignored, so a typo cannot become a live link.
 */
export const INSURANCE_PARTNER_URL = "";

export function insurancePartnerUrl(): string | null {
  const url = INSURANCE_PARTNER_URL.trim();
  if (!url.startsWith("https://") || url.length <= "https://".length) return null;
  return url;
}
