"use client";

import { useId, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { filterDirectoryRegions, type DirectoryRegion } from "@/data/siteDirectory";
import { useLocaleContext } from "@/i18n/LocaleProvider";

type SiteListProps = {
  region: DirectoryRegion;
  panelId: string;
};

function SiteList({ region, panelId }: SiteListProps) {
  return (
    <div className="bus-sites__panel" id={panelId} role="region" aria-label={region.label}>
      <ul>
        {region.sites.map((site) => (
          <li key={site.url}>
            <a
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${site.name}${site.country ? `, ${site.country}` : ""} — opens in a new tab`}
            >
              <span className="bus-sites__name">
                {site.name}
                {site.country ? <small>{site.country}</small> : null}
              </span>
              <Icon name="arrow" size={13} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Props = {
  regions: DirectoryRegion[];
  count: number;
  /** i18n key prefix: `${messagePrefix}.more`, `.lede`, `.note`, `.searchLabel`… */
  messagePrefix: string;
  id?: string;
  headingLevel?: 2 | 3;
};

/**
 * Shared region-wise directory: one search box, one accordion, lazy panels.
 * Used by the bus sites list and the flight directory.
 */
export function SiteDirectory({ regions: allRegions, count, messagePrefix, id, headingLevel = 2 }: Props) {
  const { t } = useLocaleContext();
  const uid = useId();
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([allRegions[0]?.id ?? ""]);
  const Title = (headingLevel === 2 ? "h2" : "h3") as "h2" | "h3";
  const RegionHeading = (headingLevel === 2 ? "h3" : "h4") as "h3" | "h4";
  const key = (field: string) => `${messagePrefix}.${field}`;

  const searching = query.trim().length > 0;
  const regions = useMemo(() => filterDirectoryRegions(allRegions, query), [allRegions, query]);
  const matches = regions.reduce((total, region) => total + region.sites.length, 0);

  const toggle = (regionId: string) => {
    setOpenIds((current) =>
      current.includes(regionId) ? current.filter((value) => value !== regionId) : [...current, regionId],
    );
  };

  return (
    <section className="bus-sites" id={id} aria-labelledby={`${uid}-title`}>
      <div className="bus-sites__head">
        <Title id={`${uid}-title`} className="bus-sites__title">
          {t(key("more"))}
        </Title>
        <p className="bus-sites__lede">
          {t(key("lede"), { count, regions: allRegions.length })}
        </p>
        <p className="bus-sites__note">{t(key("note"))}</p>
      </div>

      <div className="bus-sites__search">
        <label htmlFor={`${uid}-search`}>{t(key("searchLabel"))}</label>
        <div className="bus-sites__searchbox">
          <Icon name="search" size={16} />
          <input
            id={`${uid}-search`}
            type="search"
            value={query}
            placeholder={t(key("searchPlaceholder"))}
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <p className="bus-sites__count" aria-live="polite">
          {searching
            ? t(key("resultCount"), { count: matches })
            : t(key("regionCount"), { count: allRegions.length })}
        </p>
      </div>

      {regions.length === 0 ? (
        <p className="bus-sites__empty">{t(key("empty"))}</p>
      ) : searching ? (
        <div className="bus-sites__regions">
          {regions.map((region) => (
            <div className="bus-sites__region" key={region.id}>
              <p className="bus-sites__regionhead">
                {region.label}
                <span className="bus-sites__badge">{region.sites.length}</span>
              </p>
              <SiteList region={region} panelId={`${uid}-${region.id}`} />
            </div>
          ))}
        </div>
      ) : (
        <div className="bus-sites__regions">
          {regions.map((region) => {
            const open = openIds.includes(region.id);
            const panelId = `${uid}-${region.id}`;
            return (
              <div className="bus-sites__region" key={region.id}>
                <RegionHeading>
                  <button
                    type="button"
                    className="bus-sites__toggle"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggle(region.id)}
                  >
                    <span className="bus-sites__regionname">{region.label}</span>
                    <span className="bus-sites__badge">{region.sites.length}</span>
                    <Icon name="chevron" size={16} />
                  </button>
                </RegionHeading>
                {open ? (
                  <SiteList region={region} panelId={panelId} />
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
