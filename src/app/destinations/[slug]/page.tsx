import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DESTINATIONS, destinationBySlug, frameImage } from "@/data/destinations";
import { heroAspect, showsWholePhoto } from "@/data/heroAspect";
import { AI_PHOTO_CREDIT, isPhotoSet } from "@/data/photoSets";
import { PhotoImage } from "@/components/PhotoImage";
import { WONDERS } from "@/data/wonders";
import { blurProps } from "@/data/blurData";
import { getT } from "@/i18n/server";

export function generateStaticParams() {
  return DESTINATIONS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const dest = destinationBySlug(slug);
  if (!dest) return { title: "Destination not found" };
  return {
    title: `${dest.name} guide - hotels, itinerary and how to reach`,
    description: dest.summary,
  };
}

export default async function DestinationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dest = destinationBySlug(slug);
  if (!dest) notFound();

  const { t } = await getT();
  const nameKey = `dest.name.${dest.slug}`;
  const translatedName = t(nameKey);
  const name = translatedName === nameKey ? dest.name : translatedName;
  const others = DESTINATIONS.filter((d) => d.slug !== dest.slug && d.region === dest.region).slice(0, 4);
  const wonder = WONDERS.find((w) => w.destinationSlug === dest.slug);
  const whole = showsWholePhoto(dest.image) && !isPhotoSet(dest.image);
  const photoSet = isPhotoSet(dest.image);
  const wide = dest.imageWide;
  const wideAspect = wide ? heroAspect(wide) ?? 16 / 9 : 16 / 9;
  const alt = `${dest.name}, ${dest.state}`;
  const wideSrcSet = wide
    ? getImageProps({ src: wide, alt, width: 2560, height: 1440, sizes: "100vw" }).props.srcSet
    : undefined;
  const portraitProps = wide
    ? getImageProps({ src: dest.image, alt, width: 2560, height: 3840, sizes: "100vw" }).props
    : undefined;
  const { srcSet: portraitSrcSet, ...portraitImg } = portraitProps ?? {};
  const frameClass = [
    "dest-head__media",
    whole ? "dest-head__media--whole" : "",
    photoSet ? "dest-head__media--photo" : "",
    wide ? "dest-head__media--wide" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main className="dest-page">
      <section className="dest-head" aria-labelledby="dest-title">
        <div
          className={frameClass}
          style={
            {
              "--hero-aspect": String(heroAspect(dest.image) ?? 3 / 2),
              "--hero-aspect-wide": String(wideAspect),
              "--hero-focus": dest.imageFocus ?? "50% 50%",
            } as CSSProperties
          }
        >
          {wide ? (
            /* One photo per breakpoint: the landscape plate from 768px up, the
               portrait upload on phones. Each source keeps next/image's own
               responsive srcset, and the browser fetches only the one it paints. */
            <picture>
              <source media="(min-width: 768px)" srcSet={wideSrcSet} sizes="100vw" />
              <img
                {...portraitImg}
                className="w-cover"
                srcSet={portraitSrcSet}
                sizes="100vw"
                alt={`${dest.name}, ${dest.state}`}
                decoding="async"
                fetchPriority="high"
              />
            </picture>
          ) : (
            <PhotoImage
              src={dest.image}
              alt={`${dest.name}, ${dest.state}`}
              sizes="100vw"
              priority
              focus={dest.imageFocus ?? "50% 50%"}
              fit={whole ? "contain" : "cover"}
              blurDataURL={blurProps(dest.image).blurDataURL}
            />
          )}
        </div>
        <div className="shell dest-head__body">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/destinations">Destinations</Link>
            <span>/</span>
            <span>{dest.region}</span>
          </nav>
          <p className="dest-head__credit">{dest.imageCredit}</p>
          <p className="eyebrow">
            {dest.state} · {dest.region}
          </p>
          <h1 id="dest-title">{name}</h1>
          <p className="dest-head__tag">{dest.tagline}</p>
          <ul className="dest-head__chips">
            <li>{dest.days}-day circuit</li>
            {dest.altitude ? <li>{dest.altitude}</li> : null}
            <li>{dest.bestTime}</li>
          </ul>
          <p className="dest-head__links">
            <Link className="text-link" href={`/plan?to=${dest.slug}`}>
              {t("dest.detail.plan")}
            </Link>
            <Link className="text-link" href="#hotels">
              {t("dest.detail.hotels")}
            </Link>
            {wonder ? (
              <Link className="text-link" href={`/wonders/${wonder.slug}`}>
                {t("dest.detail.wonder")}
              </Link>
            ) : null}
          </p>
        </div>
      </section>

      <section className="dest-intro">
        <div>
          <h2>What this trip really is</h2>
          <p className="lede">{dest.summary}</p>
          <ul className="tick-list">
            {dest.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
        <aside className="dest-facts">
          <h3>Useful facts</h3>
          <dl>
            <div>
              <dt>Airport</dt>
              <dd>
                {dest.airportCode} · {dest.airportName}
              </dd>
            </div>
            <div>
              <dt>Railhead</dt>
              <dd>{dest.stationName ?? "No railhead — road or air only"}</dd>
            </div>
            <div>
              <dt>Airport to town</dt>
              <dd>{dest.airportToTownKm} km</dd>
            </div>
            <div>
              <dt>Best time</dt>
              <dd>{dest.bestTime}</dd>
            </div>
            {dest.visa ? (
              <div>
                <dt>Visa</dt>
                <dd>{dest.visa}</dd>
              </div>
            ) : null}
            {dest.currency ? (
              <div>
                <dt>Currency</dt>
                <dd>{dest.currency}</dd>
              </div>
            ) : null}
            {dest.language ? (
              <div>
                <dt>Language</dt>
                <dd>{dest.language}</dd>
              </div>
            ) : null}
          </dl>
        </aside>
      </section>

      <section className="dest-days">
        <div className="section-head">
          <p className="eyebrow">Day by day</p>
          <h2>The shape of {dest.days} days</h2>
        </div>
        <ol className="day-list">
          {dest.itinerary.map((day, i) => (
            <li key={day.title}>
              <span className="day-list__num">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3>{day.title}</h3>
                <p>{day.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="dest-hotels" id="hotels">
        <div className="section-head">
          <p className="eyebrow">Where to stay · the area to pick</p>
          <h2>Pick the area first, then the stay</h2>
        </div>
        <div className="hotel-table">
          {dest.hotels.map((hotel) => (
            <article key={hotel.name} className="hotel-row">
              <div className="hotel-row__body">
                <h3>{hotel.name}</h3>
                <p className="muted">{hotel.area}</p>
              </div>
              <div className="hotel-row__price price--note">
                <strong>{t("price.note")}</strong>
              </div>
            </article>
          ))}
        </div>
        <p className="muted small">
          Rate, room type and availability are shown on the hotel&apos;s own site. We do not print a made-up
          per-night figure here.
        </p>
      </section>

      <section className="dest-meals">
        <div className="section-head">
          <p className="eyebrow">Food</p>
          <h2>What to eat here</h2>
        </div>
        <div className="meal-grid">
          {dest.meals.map((meal) => (
            <article key={meal.label} className="meal-card">
              <h3>{meal.label}</h3>
              <p className="muted">{meal.note}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="dest-cta">
        <div>
          <h2>Build the {dest.name} journey</h2>
          <p>
            {dest.region === "World"
              ? "Flight, visa line, first-night hotel and airport transfer in one journey plan."
              : "First mile from home, train or flight, hotel and local cab — with the official link for each."}
          </p>
        </div>
        <Link className="btn btn--gold" href={`/plan?to=${dest.slug}`}>
          Plan {dest.name} →
        </Link>
      </section>

      <section className="dest-more">
        <div className="section-head">
          <p className="eyebrow">Also in this region</p>
          <h2>Keep going</h2>
        </div>
        <div className="dest-grid dest-grid--small">
          {others.map((other) => (
            <Link key={other.slug} href={`/destinations/${other.slug}`} className="dest-card dest-card--small">
              <div className="dest-card__media">
                <PhotoImage
                  src={frameImage(other)}
                  alt={other.name}
                  sizes="(max-width: 700px) 100vw, 25vw"
                  focus={other.imageFocus ?? "50% 50%"}
                />
              </div>
              <div className="dest-card__body">
                <h3>{other.name}</h3>
                <p className="muted">{other.tagline}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
