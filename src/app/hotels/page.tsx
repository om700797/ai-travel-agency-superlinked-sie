import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { HotelsDirectory } from "@/components/HotelsDirectory";
import { DESTINATIONS } from "@/data/destinations";
import { getT } from "@/i18n/server";

export const metadata: Metadata = {
  title: "Hotels",
  description: "Where our travellers stay: hill-tested hotels across India and world destinations.",
};

export default async function HotelsPage() {
  const { t } = await getT();
  const rows = DESTINATIONS.slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((dest) => ({ slug: dest.slug, name: dest.name, region: dest.region, count: dest.hotels.length }));

  return (
    <div className="provider-page">
      <section className="provider-page__head">
        <div className="shell">
          <p className="w-eyebrow">
            <Icon name="compass" size={14} />
            Hotels · where you sleep
          </p>
          <h1>Stays on our routes</h1>
          <p className="provider-page__lede">
            Hill-tested hotels for every destination are in the planner — open a destination below and view stay options. Each hotel&apos;s price is on its own site.
          </p>
        </div>
      </section>

      <section className="provider-page__group" aria-label="Stays by destination">
        <div className="shell">
          <h2>By destination</h2>
          <ul className="provider-grid">
            {rows.map((row) => (
              <li className="provider-card" key={row.slug}>
                <Link href={`/destinations/${row.slug}`}>
                  <strong>{row.name}</strong>
                  <span>
                    {row.region} · {row.count} stay options
                  </span>
                  <em className="price--note">
                    {t("price.note")}
                    <Icon name="arrow" size={13} />
                  </em>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="provider-page__group" aria-label="Hotel directory">
        <div className="shell">
          <HotelsDirectory />
        </div>
      </section>

      <section className="provider-page__related">
        <div className="shell">
          <h2>Other services</h2>
          <div className="provider-related">
            {[
              { href: "/flights", label: "Flights" },
              { href: "/cars", label: "Cars" },
              { href: "/buses", label: "Buses" },
              { href: "/bike-ride", label: "Bike/Ride" },
              { href: "/packages", label: "Packages" },
              { href: "/documents", label: "Documents" },
            ].map((link) => (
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
