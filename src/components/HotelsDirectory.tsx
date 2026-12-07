"use client";

import { SiteDirectory } from "@/components/SiteDirectory";
import { HOTEL_SITE_COUNT, HOTEL_SITE_REGIONS } from "@/data/hotelSites";

export function HotelsDirectory({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  return (
    <SiteDirectory
      id="hotel-directory"
      regions={HOTEL_SITE_REGIONS}
      count={HOTEL_SITE_COUNT}
      messagePrefix="hotels.directory"
      headingLevel={headingLevel}
    />
  );
}
