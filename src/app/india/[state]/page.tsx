import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CityGrid, PlacesCrumb } from "@/components/PlacesDirectory";
import { Icon } from "@/components/Icon";
import { areaOfficial } from "@/data/officialSites";
import { countPlaces, INDIA_STATES, indiaStateBySlug } from "@/data/places";
import { getT } from "@/i18n/server";

type StatePageProps = { params: Promise<{ state: string }> };

export function generateStaticParams() {
  return INDIA_STATES.map((state) => ({ state: state.slug }));
}

export async function generateMetadata({ params }: StatePageProps): Promise<Metadata> {
  const { state: slug } = await params;
  const state = indiaStateBySlug(slug);
  if (!state) return { title: "State not found" };
  return {
    title: `${state.name} — cities and places`,
    description: `Cities and real places in ${state.name}, one factual line each, with official tourism links.`,
  };
}

export default async function StatePage({ params }: StatePageProps) {
  const { state: slug } = await params;
  const state = indiaStateBySlug(slug);
  if (!state) notFound();

  const { t } = await getT();
  const official = areaOfficial(state);

  return (
    <main className="places-page">
      <div className="shell">
        <PlacesCrumb
          items={[
            { href: "/", label: t("places.home") },
            { href: "/india", label: t("header.india") },
            { label: state.name },
          ]}
          label={t("places.breadcrumb")}
        />

        <header className="page-head places-head">
          <p className="eyebrow">{t("header.india")}</p>
          <h1>{state.name}</h1>
          <a
            className="places-head__stats places-head__stats--linked"
            href={official.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${state.name} — ${t("places.officialSite")}: ${official.host}`}
          >
            {t("places.countCities", { count: state.cities.length })} ·{" "}
            {t("places.countPlaces", { count: countPlaces(state) })}
            <span className="places-head__host">
              {official.host} <Icon name="arrow" size={14} />
            </span>
          </a>
        </header>

        <section className="places-section" aria-labelledby="state-cities">
          <div className="places-section__head">
            <h2 id="state-cities">{t("places.citiesLabel")}</h2>
            <span>{t("places.countCities", { count: state.cities.length })}</span>
          </div>
          <CityGrid state={state} t={t} />
        </section>
      </div>
    </main>
  );
}
