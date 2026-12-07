export type DirectorySite = {
  name: string;
  url: string;
  country?: string;
};

export type DirectoryRegion = {
  id: string;
  label: string;
  sites: DirectorySite[];
};

const SECOND_LEVEL = new Set(["co", "com", "gov", "org", "net", "gob", "ac", "edu", "or", "ne", "mil"]);

/**
 * Registered-looking domain: "www.redbus.in" -> "redbus.in", "tickets.paytm.com" ->
 * "paytm.com". Used only to spot a site we already list elsewhere.
 */
export function siteDomain(url: string): string {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const takeThree = SECOND_LEVEL.has(parts[parts.length - 2]);
  return parts.slice(takeThree ? -3 : -2).join(".");
}

const normalise = (value: string): string => value.toLowerCase().replace(/\s+/g, " ").trim();

/** Regions with only the sites whose name, country or region matches the query. */
export function filterDirectoryRegions(
  regions: DirectoryRegion[],
  query: string,
): DirectoryRegion[] {
  const needle = normalise(query);
  if (!needle) return regions;
  return regions
    .map((region) => ({
      ...region,
      sites: region.sites.filter(
        (site) =>
          normalise(site.name).includes(needle) ||
          normalise(site.country ?? "").includes(needle) ||
          normalise(region.label).includes(needle),
      ),
    }))
    .filter((region) => region.sites.length > 0);
}
