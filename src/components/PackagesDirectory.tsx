"use client";

import { SiteDirectory } from "@/components/SiteDirectory";
import { PACKAGE_SITE_COUNT, PACKAGE_SITE_REGIONS } from "@/data/packageSites";

export function PackagesDirectory({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  return (
    <SiteDirectory
      id="package-directory"
      regions={PACKAGE_SITE_REGIONS}
      count={PACKAGE_SITE_COUNT}
      messagePrefix="packages.directory"
      headingLevel={headingLevel}
    />
  );
}
