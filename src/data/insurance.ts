/**
 * Travel insurance page content.
 *
 * Facts and reading only: no plan, premium, rating or insurer comparison lives
 * here, and no insurer is named because no insurer site has been verified.
 * Official sources are the regulator and its grievance and education portals.
 */

export type InsuranceLink = {
  key: "irdai" | "bimabharosa" | "policyholder";
  url: string;
};

export const INSURANCE_OFFICIAL_LINKS: InsuranceLink[] = [
  { key: "irdai", url: "https://irdai.gov.in/" },
  { key: "bimabharosa", url: "https://bimabharosa.irdai.gov.in/" },
  { key: "policyholder", url: "https://policyholder.gov.in/" },
];

export const INSURANCE_COVERS = ["medical", "evacuation", "cancellation", "baggage", "accident", "delay"] as const;

export const INSURANCE_EXCLUSIONS = ["condition", "visa", "documents"] as const;

export const INSURANCE_CHECKS = [
  "exclusions",
  "medical",
  "cancellation",
  "existing",
  "waiting",
  "documents",
] as const;

export const INSURANCE_CLAIMS = ["call", "papers", "police", "liability", "deadline", "grievance"] as const;

export const INSURANCE_TRIPS = ["india", "abroad"] as const;
