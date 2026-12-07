import Link from "next/link";
import { Icon } from "@/components/Icon";
import { AttractionVideoCard } from "@/components/AttractionVideo";
import { PhotoImage } from "@/components/PhotoImage";
import { attractionVideo } from "@/data/attractionVideos";
import { areaOfficial, cityOfficial, hostOf, placeOfficial, type Official } from "@/data/officialSites";
import { countPlaces, type Area, type City, type Place } from "@/data/places";
import type { TFunction } from "@/i18n";

type Crumb = { href?: string; label: string };

export function PlacesCrumb({ items, label }: { items: Crumb[]; label: string }) {
  return (
    <nav className="places-crumb" aria-label={label}>
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="places-crumb__item">
          {index > 0 ? <Icon name="chevron" size={14} /> : null}
          {item.href ? <Link href={item.href}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

/* A place without a photo gets a drawn plate instead of its first letter: a
   champagne pin over a hairline rule on pale paper. Nothing is invented — the
   icon carries no information, the card's own title does. */
function CardMedia({ photo, name }: { photo?: string | null; name?: string }) {
  if (photo) {
    return (
      <span className="places-card__media">
        <PhotoImage src={photo} alt="" sizes="(max-width: 760px) 92vw, 320px" />
      </span>
    );
  }
  return (
    <span className="places-card__media places-card__media--plate">
      {name ? <span className="places-card__plate-name">{name}</span> : null}
    </span>
  );
}

function AreaCard({
  area,
  href,
  eyebrow,
  t,
}: {
  area: Area;
  href: string;
  eyebrow?: string;
  t: TFunction;
}) {
  const official = areaOfficial(area);
  return (
    <div className="places-card">
      <Link
        className="places-card__nav"
        href={href}
        aria-label={area.photo ? undefined : area.name}
        aria-hidden={area.photo ? true : undefined}
        tabIndex={area.photo ? -1 : undefined}
      >
        <CardMedia photo={area.photo} name={area.name} />
      </Link>
      <span className="places-card__body">
        {eyebrow ? <span className="places-card__eyebrow">{eyebrow}</span> : null}
        {area.photo ? (
          <Link className="places-card__title places-card__nav-title" href={href}>
            {area.name}
          </Link>
        ) : null}
        <span className="places-card__meta">
          <Link className="places-card__dir" href={href}>
            {t("places.countCities", { count: area.cities.length })} ·{" "}
            {t("places.countPlaces", { count: countPlaces(area) })}
          </Link>
          {" · "}
          <a className="places-card__official" href={official.url} target="_blank" rel="noopener noreferrer">
            {official.host}
            <span className="visually-hidden"> — {t("places.officialSite")}</span>
          </a>
        </span>
      </span>
    </div>
  );
}

export function AreaGrid({
  areas,
  hrefFor,
  eyebrow,
  t,
}: {
  areas: Area[];
  hrefFor: (area: Area) => string;
  eyebrow?: string;
  t: TFunction;
}) {
  return (
    <div className="places-grid">
      {areas.map((area) => (
        <AreaCard key={area.slug} area={area} href={hrefFor(area)} eyebrow={eyebrow} t={t} />
      ))}
    </div>
  );
}

export function CityGrid({ state, t }: { state: Area; t: TFunction }) {
  return (
    <div className="places-grid places-grid--cities">
      {state.cities.map((city) => {
        const official = cityOfficial(state, city);
        return (
          <div key={city.slug} className="places-card">
            <Link
              className="places-card__nav"
              href={`/india/${state.slug}/${city.slug}`}
              aria-label={city.photo ? undefined : city.name}
              aria-hidden={city.photo ? true : undefined}
              tabIndex={city.photo ? -1 : undefined}
            >
              <CardMedia photo={city.photo} name={city.name} />
            </Link>
            <span className="places-card__body">
              {city.photo ? (
                <Link className="places-card__title places-card__nav-title" href={`/india/${state.slug}/${city.slug}`}>
                  {city.name}
                </Link>
              ) : null}
              <span className="places-card__meta">
                <Link className="places-card__dir" href={`/india/${state.slug}/${city.slug}`}>
                  {t("places.countPlaces", { count: city.places.length })}
                </Link>
                {" · "}
                <a className="places-card__official" href={official.url} target="_blank" rel="noopener noreferrer">
                  {official.host}
                  <span className="visually-hidden"> — {t("places.officialSite")}</span>
                </a>
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function OfficialLink({
  url,
  name,
  t,
  showHost = false,
}: {
  url: string;
  name: string;
  t: TFunction;
  showHost?: boolean;
}) {
  return (
    <a
      className="places-official"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name} — ${t("places.officialSite")}`}
    >
      {showHost ? <span>{hostOf(url)}</span> : null}
      <Icon name="arrow" size={16} />
    </a>
  );
}

/* Every place gets the same video strip under its line. Where a real video is
   confirmed the player mounts in place; where none has been confirmed yet the
   strip says so plainly and offers the official site instead. Inventing an ID
   or pasting a search link is not an option, so the honest state is visible. */
function PlaceVideoSlot({
  video,
  poster,
  name,
  t,
}: {
  video?: ReturnType<typeof attractionVideo>;
  poster?: string | null | undefined;
  name: string;
  t: TFunction;
}) {
  if (video) return <AttractionVideoCard video={video} poster={poster ?? undefined} />;
  return (
    <div className="place-video place-video--pending">
      <span className="place-video__pending-text">{t("places.videoPending", { name })}</span>
    </div>
  );
}

export function PlaceList({
  places,
  area,
  city,
  t,
  idPrefix,
  videoPoster,
}: {
  places: Place[];
  area: Area;
  city: City;
  t: TFunction;
  idPrefix: string;
  videoPoster?: string | null;
}) {
  if (places.length === 0) return <p className="places-empty">{t("places.empty")}</p>;
  return (
    <ul className="place-list">
      {places.map((place) => {
        const video = attractionVideo(city.slug, place.slug);
        const official = placeOfficial(area, city, place);
        return (
          <li key={place.slug} id={`${idPrefix}-${place.slug}`} className="place-item">
            <span className="place-item__row">
              <span className="place-item__copy">
                <span className="place-item__name">{place.name}</span>
                <span className="place-item__desc">{place.description}</span>
              </span>
              <a
                className="place-item__official"
                href={official.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${place.name} — ${t("places.officialSite")}: ${official.host}`}
              >
                {official.host} <Icon name="arrow" size={14} />
              </a>
            </span>
            <PlaceVideoSlot
              video={video}
              poster={videoPoster ?? city.photo}
              name={place.name}
              t={t}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function CityBlock({ city, area, t }: { city: City; area: Area; t: TFunction }) {
  const official = cityOfficial(area, city);
  return (
    <section className="places-city" aria-labelledby={`city-${city.slug}`}>
      <div className="places-city__head">
        <h2 id={`city-${city.slug}`}>{city.name}</h2>
        <span className="places-city__meta">
          <a className="places-city__official" href={official.url} target="_blank" rel="noopener noreferrer">
            {official.host}
            <span className="visually-hidden"> — {t("places.officialSite")}</span>
            <Icon name="arrow" size={14} />
          </a>
          {" · "}
          {t("places.countPlaces", { count: city.places.length })}
        </span>
      </div>
      <PlaceList
        places={city.places}
        area={area}
        city={city}
        t={t}
        idPrefix={`world-${city.slug}`}
        videoPoster={city.photo}
      />
    </section>
  );
}
