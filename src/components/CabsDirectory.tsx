"use client";

import { SiteDirectory } from "@/components/SiteDirectory";
import { CAB_SITE_COUNT, CAB_SITE_REGIONS } from "@/data/cabSites";

export function CabsDirectory({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  return (
    <SiteDirectory
      id="cab-directory"
      regions={CAB_SITE_REGIONS}
      count={CAB_SITE_COUNT}
      messagePrefix="cars.directory"
      headingLevel={headingLevel}
    />
  );
}
