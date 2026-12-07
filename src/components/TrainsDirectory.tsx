"use client";

import { SiteDirectory } from "@/components/SiteDirectory";
import { TRAIN_SITE_COUNT, TRAIN_SITE_REGIONS } from "@/data/trainSites";

export function TrainsDirectory({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  return (
    <SiteDirectory
      id="train-directory"
      regions={TRAIN_SITE_REGIONS}
      count={TRAIN_SITE_COUNT}
      messagePrefix="trains.directory"
      headingLevel={headingLevel}
    />
  );
}
