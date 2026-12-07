import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PhotoImage } from "@/components/PhotoImage";
import { PlaceList, PlacesCrumb } from "@/components/PlacesDirectory";
import { INDIA_STATES, indiaCityBySlug } from "@/data/places";
import { AI_PHOTO_CREDIT, isPhotoSet } from "@/data/photoSets";
import { getT } from "@/i18n/server";

type CityPageProps = { params: Promise<{ state: string; city: string }> };

export function generateStaticParams() {
  return INDIA_STATES.flatMap((state) =>
    state.cities.map((city) => ({ state: state.slug, city: city.slug })),
  );
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { state: stateSlug, city: citySlug } = await params;
  const found = indiaCityBySlug(stateSlug, citySlug);
  if (!found) return { title: "City not found" };
  return {
    title: `${found.city.name} — places to see`,
    description: `The real places in ${found.city.name}, ${found.state.name}, one factual line each.`,
  };
}

export default async function CityPage({ params }: CityPageProps) {
  const { state: stateSlug, city: citySlug } = await params;
  const found = indiaCityBySlug(stateSlug, citySlug);
  if (!found) notFound();

  const { t } = await getT();
  const { state, city } = found;

  return (
    <main className="places-page">
      <div className="shell">
        <PlacesCrumb
          items={[
            { href: "/", label: t("places.home") },
            { href: "/india", label: t("header.india") },
            { href: `/india/${state.slug}`, label: state.name },
            { label: city.name },
          ]}
          label={t("places.breadcrumb")}
        />

        <header className="page-head places-head">
          <p className="eyebrow">{state.name}</p>
          <h1>{city.name}</h1>
          <p className="places-head__stats">{t("places.countPlaces", { count: city.places.length })}</p>
        </header>

        {city.photo ? (
          <figure className="places-photo">
            <span className="places-photo__frame">
              <PhotoImage src={city.photo} alt={`${city.name}, ${state.name}`} sizes="(max-width: 760px) 92vw, 960px" />
            </span>
            {isPhotoSet(city.photo) ? <figcaption>{AI_PHOTO_CREDIT}</figcaption> : null}
          </figure>
        ) : null}

        <section className="places-section" aria-labelledby="city-places">
          <div className="places-section__head">
            <h2 id="city-places">{t("places.placesLabel")}</h2>
            <span>{t("places.countPlaces", { count: city.places.length })}</span>
          </div>
          <PlaceList
            places={city.places}
            area={state}
            city={city}
            t={t}
            idPrefix={`india-${city.slug}`}
            videoPoster={city.photo}
          />
        </section>
      </div>
    </main>
  );
}
