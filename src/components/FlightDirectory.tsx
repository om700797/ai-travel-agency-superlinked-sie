"use client";

import { SiteDirectory } from "@/components/SiteDirectory";
import { FLIGHT_SITE_COUNT, FLIGHT_SITE_REGIONS } from "@/data/flightSites";

export function FlightDirectory({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  return (
    <SiteDirectory
      id="flight-directory"
      regions={FLIGHT_SITE_REGIONS}
      count={FLIGHT_SITE_COUNT}
      messagePrefix="flights.directory"
      headingLevel={headingLevel}
    />
  );
}
