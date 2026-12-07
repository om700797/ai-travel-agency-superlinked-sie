"use client";

import { SiteDirectory } from "@/components/SiteDirectory";
import { BUS_SITE_COUNT, BUS_SITE_REGIONS } from "@/data/busSites";

export function MoreBusSites({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  return (
    <SiteDirectory
      regions={BUS_SITE_REGIONS}
      count={BUS_SITE_COUNT}
      messagePrefix="bus"
      headingLevel={headingLevel}
    />
  );
}
