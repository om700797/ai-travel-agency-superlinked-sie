import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CityBlock, PlacesCrumb } from "@/components/PlacesDirectory";
import { Icon } from "@/components/Icon";
import { areaOfficial } from "@/data/officialSites";
import { countPlaces, WORLD_COUNTRIES, worldCountryBySlug } from "@/data/places";
import { getT } from "@/i18n/server";

type CountryPageProps = { params: Promise<{ country: string }> };

export function generateStaticParams() {
  return WORLD_COUNTRIES.map((country) => ({ country: country.slug }));
}

export async function generateMetadata({ params }: CountryPageProps): Promise<Metadata> {
  const { country: slug } = await params;
  const country = worldCountryBySlug(slug);
  if (!country) return { title: "Country not found" };
  return {
    title: `${country.name} — cities and places`,
    description: `Cities and real places in ${country.name}, one factual line each, with official tourism links where known.`,
  };
}

export default async function CountryPage({ params }: CountryPageProps) {
  const { country: slug } = await params;
  const country = worldCountryBySlug(slug);
  if (!country) notFound();

  const { t } = await getT();
  const official = areaOfficial(country);

  return (
    <main className="places-page">
      <div className="shell">
        <PlacesCrumb
          items={[
            { href: "/", label: t("places.home") },
            { href: "/world", label: t("header.world") },
            { label: country.name },
          ]}
          label={t("places.breadcrumb")}
        />

        <header className="page-head places-head">
          <p className="eyebrow">{t("header.world")}</p>
          <h1>{country.name}</h1>
          <a
            className="places-head__stats places-head__stats--linked"
            href={official.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${country.name} — ${t("places.officialSite")}: ${official.host}`}
          >
            {t("places.countCities", { count: country.cities.length })} ·{" "}
            {t("places.countPlaces", { count: countPlaces(country) })}
            <span className="places-head__host">
              {official.host} <Icon name="arrow" size={14} />
            </span>
          </a>
        </header>

        {country.cities.length > 1 ? (
          <nav className="places-jump" aria-label={t("places.jumpCities")}>
            {country.cities.map((city) => (
              <a key={city.slug} className="places-jump__link" href={`#city-${city.slug}`}>
                {city.name}
                <span className="places-jump__count">
                  {t("places.countPlaces", { count: city.places.length })}
                </span>
              </a>
            ))}
          </nav>
        ) : null}

        {country.cities.map((city) => (
          <CityBlock key={city.slug} city={city} area={country} t={t} />
        ))}
      </div>
    </main>
  );
}
