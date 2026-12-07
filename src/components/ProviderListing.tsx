import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";

export type ProviderEntry = {
  name: string;
  note?: string;
  href?: string;
  unverified?: boolean;
};

export type ProviderGroup = {
  heading: string;
  note?: string;
  entries?: ProviderEntry[];
  subgroups?: { heading: string; entries: ProviderEntry[] }[];
};

export type ProviderPageData = {
  eyebrow: string;
  title: string;
  lede: string;
  groups: ProviderGroup[];
  related: { href: string; label: string }[];
};

function ProviderGrid({ entries }: { entries: ProviderEntry[] }) {
  return (
    <ul className="provider-grid">
      {entries.map((entry) => (
        <li className="provider-card" key={entry.name}>
          {entry.href ? (
            <a
              href={entry.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${entry.name}${entry.note ? `, ${entry.note}` : ""} — opens in a new tab`}
            >
              <strong>{entry.name}</strong>
              {entry.note ? <span>{entry.note}</span> : null}
              <Icon name="arrow" size={13} />
            </a>
          ) : (
            <div>
              <strong>{entry.name}</strong>
              {entry.note ? <span>{entry.note}</span> : null}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ProviderListing({
  data,
  afterGroups,
  afterGroupsLabel = "More bus sites",
}: {
  data: ProviderPageData;
  afterGroups?: ReactNode;
  afterGroupsLabel?: string;
}) {
  return (
    <div className="provider-page">
      <section className="provider-page__head">
        <div className="shell">
          <p className="w-eyebrow">
            <Icon name="compass" size={14} />
            {data.eyebrow}
          </p>
          <h1>{data.title}</h1>
          <p className="provider-page__lede">{data.lede}</p>
          <p className="provider-page__notice">
            Live booking is coming soon (provider integration required). Until then these pages show the
            provider list and their official entry points — no live fare or availability.
          </p>
        </div>
      </section>

      {data.groups.map((group) => (
        <section className="provider-page__group" key={group.heading} aria-label={group.heading}>
          <div className="shell">
            <h2>{group.heading}</h2>
            {group.note ? <p className="provider-page__groupnote">{group.note}</p> : null}
            {group.subgroups
              ? group.subgroups.map((subgroup) => (
                  <div className="provider-page__subgroup" key={subgroup.heading}>
                    <h3>{subgroup.heading}</h3>
                    <ProviderGrid entries={subgroup.entries} />
                  </div>
                ))
              : <ProviderGrid entries={group.entries ?? []} />}
          </div>
        </section>
      ))}

      {afterGroups ? (
        <section className="provider-page__group" aria-label={afterGroupsLabel}>
          <div className="shell">{afterGroups}</div>
        </section>
      ) : null}

      <section className="provider-page__related">
        <div className="shell">
          <h2>Baaki services</h2>
          <div className="provider-related">
            {data.related.map((link) => (
              <Link key={link.href} href={link.href} className="provider-related__chip">
                {link.label}
                <Icon name="arrow" size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
