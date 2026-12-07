import type { Metadata } from "next";
import { AreaGrid, PlacesCrumb } from "@/components/PlacesDirectory";
import { countPlaces, INDIA_STATES } from "@/data/places";
import { getT } from "@/i18n/server";

export const metadata: Metadata = {
  title: "India — states, cities and places",
  description:
    "India state by state: every state opens to its cities, and every city opens to the real places in it. No prices, no ratings.",
};

export default async function IndiaPage() {
  const { t } = await getT();
  const cities = INDIA_STATES.reduce((total, state) => total + state.cities.length, 0);
  const places = INDIA_STATES.reduce((total, state) => total + countPlaces(state), 0);

  return (
    <main className="places-page">
      <div className="shell">
        <PlacesCrumb items={[{ href: "/", label: t("places.home") }, { label: t("header.india") }]} label={t("places.breadcrumb")} />

        <header className="page-head places-head">
          <p className="eyebrow">{t("places.indiaEyebrow")}</p>
          <h1>{t("places.indiaTitle")}</h1>
          <p>{t("places.indiaLede")}</p>
          <p className="places-head__stats">
            {t("places.countStates", { count: INDIA_STATES.length })} ·{" "}
            {t("places.countCities", { count: cities })} · {t("places.countPlaces", { count: places })}
          </p>
        </header>

        <section className="places-section" aria-labelledby="india-states">
          <div className="places-section__head">
            <h2 id="india-states">{t("places.statesLabel")}</h2>
            <span>{t("places.countStates", { count: INDIA_STATES.length })}</span>
          </div>
          <AreaGrid areas={INDIA_STATES} hrefFor={(state) => `/india/${state.slug}`} t={t} />
        </section>
      </div>
    </main>
  );
}
