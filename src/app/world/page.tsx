import type { Metadata } from "next";
import { AreaGrid, PlacesCrumb } from "@/components/PlacesDirectory";
import { PLACES_TOTAL, WORLD_REGIONS } from "@/data/places";
import { getT } from "@/i18n/server";

export const metadata: Metadata = {
  title: "World destinations — by country and city",
  description:
    "World destinations by country, city and place, with one factual line per place and an official tourism site where one is known.",
};

export default async function WorldPage() {
  const { t } = await getT();

  return (
    <main className="places-page">
      <div className="shell">
        <PlacesCrumb items={[{ href: "/", label: t("places.home") }, { label: t("header.world") }]} label={t("places.breadcrumb")} />

        <header className="page-head places-head">
          <p className="eyebrow">{t("places.worldEyebrow")}</p>
          <h1>{t("places.worldTitle")}</h1>
          <p>{t("places.worldLede")}</p>
          <p className="places-head__stats">
            {t("places.countCountries", { count: PLACES_TOTAL.worldCountries })} ·{" "}
            {t("places.countCities", { count: PLACES_TOTAL.worldCities })} ·{" "}
            {t("places.countPlaces", { count: PLACES_TOTAL.places })}
          </p>
        </header>

        {WORLD_REGIONS.map((region) => (
          <section key={region.slug} className="places-section" aria-labelledby={`region-${region.slug}`}>
            <div className="places-section__head">
              <h2 id={`region-${region.slug}`}>{region.name}</h2>
              <span>{t("places.countCountries", { count: region.countries.length })}</span>
            </div>
            <AreaGrid areas={region.countries} hrefFor={(country) => `/world/${country.slug}`} t={t} />
          </section>
        ))}
      </div>
    </main>
  );
}
