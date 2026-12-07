"use client";

import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { JourneyConsole } from "@/components/JourneyConsole";
import { PhotoImage } from "@/components/PhotoImage";
import { INDIA_STATES, WORLD_REGIONS } from "@/data/places";
import { loaderFor } from "@/data/photoSets";
import { useLocaleContext } from "@/i18n/LocaleProvider";

/**
 * The hero opens on the Taj Mahal, front on, from the photo already on disk.
 * It is the India-first frame the site is known for; the world stays one
 * chapter away in the contents below. The photo runs full width with no text
 * over it — the headline, lede and caption sit under the frame.
 */
const HERO = {
  photo: "/wonders/taj-mahal-front.jpg",
  altKey: "home.unifiedPhotoAlt",
  captionKey: "home.unifiedCaption",
} as const;

const INDIA_CITIES = INDIA_STATES.flatMap((state) =>
  state.cities
    .filter((city) => city.photo)
    .map((city) => ({
      state: state.name,
      stateSlug: state.slug,
      city: city.name,
      slug: city.slug,
      photo: city.photo as string,
    })),
);

const WORLD_CITIES = WORLD_REGIONS.flatMap((region) =>
  region.countries.flatMap((country) =>
    country.cities
      .filter((city) => city.photo)
      .map((city) => ({
        region: region.name,
        country: country.name,
        countrySlug: country.slug,
        city: city.name,
        citySlug: city.slug,
        photo: city.photo as string,
      })),
  ),
);

const INDIA_CHAPTER = INDIA_CITIES.slice(0, 6);
const WORLD_CHAPTER = WORLD_CITIES.slice(0, 6);

export function HomeRegionHero() {
  const { t } = useLocaleContext();

  return (
    <>
      <section className="cx-hero home-hero" aria-label={t("home.heroLabel")}>
        <div className="shell">
          <figure className="home-hero__stage">
            <div className="home-hero__frame home-hero__frame--stage">
              <PhotoImage
                src={HERO.photo}
                alt={t(HERO.altKey)}
                sizes="100vw"
                focus="50% 62%"
                priority
              />
            </div>
            <figcaption className="home-hero__stage-caption">
              <span>{t(HERO.captionKey)}</span>
            </figcaption>
          </figure>
          <div className="home-hero__copy">
            <p className="cx-eyebrow">{t("home.unifiedEyebrow")}</p>
            <h1 className="home-hero__title" aria-label={t("home.unifiedTitleLabel")}>
              {t("home.unifiedTitleBefore")}
              <em>{t("home.unifiedTitleEm")}</em>
              {t("home.unifiedTitleAfter")}
            </h1>
            <p className="cx-lede">{t("home.unifiedLede")}</p>
            <div className="home-hero__actions">
              <Link className="btn btn--gold home-hero__cta" href="/plan">
                {t("home.planHero")} <Icon name="arrow" size={16} />
              </Link>
              <Link className="home-hero__alt" href="/destinations">
                {t("home.unifiedBrowse")} <Icon name="arrow" size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="home-trust">
        <div className="shell">
          <ul className="home-trust__list">
            {["home.trustOfficial", "home.trustNoPrices", "home.trustPlanning"].map((key) => (
              <li key={key} className="home-trust__item">
                <Icon name="check" size={14} />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="section home-safar" aria-labelledby="home-safar-title">
        <div className="shell">
          <header className="home-sec-head">
            <p className="eyebrow">{t("home.stripEyebrow")}</p>
            <h2 id="home-safar-title">{t("home.stripTitle")}</h2>
            <p className="home-sec-head__lede">{t("home.stripLede")}</p>
          </header>
          <JourneyConsole />
        </div>
      </section>

      <section className="section home-contents" aria-labelledby="home-contents-title">
        <div className="shell">
          <header className="home-contents__head">
            <p className="eyebrow">{t("home.chaptersEyebrow")}</p>
            <h2 id="home-contents-title">{t("home.chaptersTitle")}</h2>
            <p className="home-contents__lede">{t("home.chaptersLede")}</p>
          </header>

          <div className="home-contents__grid">
            <article className="home-chapter" id="browse-india" aria-labelledby="home-chapter-india">
              <header className="home-chapter__head">
                <span className="home-chapter__num" aria-hidden="true">
                  01
                </span>
                <div className="home-chapter__heading">
                  <h3 id="home-chapter-india">{t("home.regionIndia")}</h3>
                  <p className="home-chapter__lede">{t("home.chapterIndiaLede")}</p>
                </div>
              </header>
              <ul className="home-chapter__grid">
                {INDIA_CHAPTER.map((city) => (
                  <li key={`${city.stateSlug}-${city.slug}`}>
                    <Link
                      className="home-tile"
                      href={`/india/${city.stateSlug}/${city.slug}`}
                      aria-label={t("places.openCity", { name: city.city })}
                    >
                      <span className="home-tile__media">
                        <Image
                          src={city.photo}
                          alt=""
                          fill
                          sizes="(max-width: 900px) 42vw, 150px"
                          loader={loaderFor(city.photo)}
                          style={{ objectFit: "cover" }}
                        />
                      </span>
                      <span className="home-tile__meta">{city.state}</span>
                      <span className="home-tile__name">{city.city}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="tf-rail__scroller home-chapter__chips">
                {INDIA_STATES.map((state) => (
                  <li key={state.slug}>
                    <Link className="tf-rail__chip" href={`/india/${state.slug}`}>
                      <Icon name="pin" size={14} />
                      {state.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="home-chapter__more" href="/india">
                {t("home.chapterIndiaMore")}
                <Icon name="arrow" size={14} />
              </Link>
            </article>

            <article className="home-chapter" id="browse-world" aria-labelledby="home-chapter-world">
              <header className="home-chapter__head">
                <span className="home-chapter__num" aria-hidden="true">
                  02
                </span>
                <div className="home-chapter__heading">
                  <h3 id="home-chapter-world">{t("home.regionWorld")}</h3>
                  <p className="home-chapter__lede">{t("home.chapterWorldLede")}</p>
                </div>
              </header>
              <ul className="home-chapter__grid">
                {WORLD_CHAPTER.map((city) => (
                  <li key={`${city.countrySlug}-${city.citySlug}`}>
                    <Link
                      className="home-tile"
                      href={`/world/${city.countrySlug}#city-${city.citySlug}`}
                      aria-label={t("places.openCity", { name: city.city })}
                    >
                      <span className="home-tile__media">
                        <Image
                          src={city.photo}
                          alt=""
                          fill
                          sizes="(max-width: 900px) 42vw, 150px"
                          loader={loaderFor(city.photo)}
                          style={{ objectFit: "cover" }}
                        />
                      </span>
                      <span className="home-tile__meta">{city.country}</span>
                      <span className="home-tile__name">{city.city}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="tf-rail__scroller home-chapter__chips">
                {WORLD_REGIONS.flatMap((region) => region.countries).map((country) => (
                  <li key={country.slug}>
                    <Link className="tf-rail__chip" href={`/world/${country.slug}`}>
                      <Icon name="globe" size={14} />
                      {country.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="home-chapter__more" href="/world">
                {t("home.chapterWorldMore")}
                <Icon name="arrow" size={14} />
              </Link>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
