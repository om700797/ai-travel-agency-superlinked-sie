import Image from "next/image";
import Link from "next/link";
import {
  CATEGORIES,
  DHAM_STOPS,
  FOOD_STOPS,
  PACKAGES,
  SERVICES,
} from "@/data/fixtures";
import { LegFinder } from "@/components/LegFinder";
import { Icon } from "@/components/Icon";
import { DESTINATIONS, frameImage } from "@/data/destinations";
import { AI_PHOTO_CREDIT, isPhotoSet } from "@/data/photoSets";
import { PhotoImage } from "@/components/PhotoImage";
import { getT } from "@/i18n/server";

const chardham = PACKAGES.find((trip) => trip.slug === "chardham-yatra-by-road")!;
const fallbackPhoto = "/stock-v3/hero-himalaya.jpg";

const WHY_POINTS = [
  {
    icon: "check" as const,
    title: "Every leg on one page",
    body: "Cab, train or flight, transfers, hotel and local sightseeing — all leg by leg, each with an official site link, and the itinerary to download as one file.",
  },
  {
    icon: "file" as const,
    title: "One plan, every leg listed",
    body: "The planner puts cab, rail, stay and food in order, and keeps each leg's official link in one place — no made-up estimate.",
  },
  {
    icon: "shield" as const,
    title: "Documents stay masked",
    body: "Aadhaar, PAN, passport and visa live in one vault that shows only the last 4 digits on screen; this demo build keeps everything in this browser, not on a server.",
  },
  {
    icon: "compass" as const,
    title: "Official links, below the photo",
    body: "Each leg's official booking link is written in plain text with its title — never painted over the photo, no invented fare or fake discount.",
  },
];

const tribes = CATEGORIES.filter((cat) => cat.slug !== "chardham" && cat.slug !== "custom");
const custom = CATEGORIES.find((cat) => cat.slug === "custom")!;

const stats = [
  { value: "12", label: "traveller types, each with its own chapter" },
  { value: String(PACKAGES.length), label: "curated packages across India and the world" },
  { value: String(DESTINATIONS.length), label: "destinations, each with its own page" },
  { value: "6", label: "documents, including bank and selfie" },
];

const PLAN_STEPS = [
  { n: "01", title: "Home to terminal", body: "Cab, bike taxi or city bus, with distance." },
  { n: "02", title: "Rail, road or air", body: "Flights with airline names, trains by class, overnight buses." },
  { n: "03", title: "Arrival transfer", body: "From airport or station to hotel, prepaid taxi or shuttle." },
  { n: "04", title: "Stay", body: "3, 4 and 5 star hotels, with area and amenities." },
  { n: "05", title: "Sightseeing", body: "A full-day cab for the local circuit, day by day." },
  { n: "06", title: "Food", body: "Breakfast, a thali and a cafe meal — the day's food." },
  { n: "07", title: "Back home", body: "Round trip together, return options not separate." },
];

const topDestinations = ["agra", "chardham", "jaipur", "goa", "thailand", "dubai"]
  .map((slug) => DESTINATIONS.find((d) => d.slug === slug))
  .filter((d): d is NonNullable<typeof d> => Boolean(d));

const steps = [
  {
    title: "Not just the city — tell us the traveller",
    body: "Chardham for parents, a first Dubai job, a Bali honeymoon, twelve people for Spiti — the package list already speaks your language.",
  },
  {
    title: "Legs, food and stay in one list",
    body: "Flights, trains, buses, cabs, hotels and activities each get their own line and their own official site. Nothing is quoted or charged here.",
  },
  {
    title: "Papers in one place",
    body: "Aadhaar, PAN, passport and visa live in this device's masked vault, so each number is typed only once.",
  },
];

const docChips = [
  { icon: "idcard" as const, name: "Aadhaar", note: "Only the last 4 digits are shown" },
  { icon: "file" as const, name: "PAN", note: "Only the format is checked" },
  { icon: "globe" as const, name: "Passport", note: "With expiry date" },
  { icon: "shield" as const, name: "Visa", note: "Type and validity" },
  { icon: "file" as const, name: "Bank account", note: "For refunds and payouts" },
  { icon: "camera" as const, name: "Selfie", note: "Camera only, not the gallery" },
];

const serviceIcons: Record<string, "plane" | "bus" | "car" | "bed" | "star" | "compass"> = {
  flight: "plane",
  bus: "bus",
  cab: "car",
  hotel: "bed",
  activities: "compass",
};

const GUIDE_JUMP = [
  { href: "#popular", label: "Popular places" },
  { href: "#why", label: "Why here" },
  { href: "#how", label: "How it works" },
  { href: "#plan", label: "7-leg planner" },
  { href: "#chardham", label: "Chardham" },
  { href: "#travellers", label: "Traveller types" },
  { href: "#food", label: "Food" },
  { href: "#documents", label: "Documents" },
];

export default async function GuidePage() {
  const { t } = await getT();
  return (
    <div className="home guide-page">
      <header className="guide-head">
        <div className="shell">
          <p className="guide-head__eyebrow">Guide · one desk, the whole journey</p>
          <h1 className="guide-head__title">The whole journey map on one page.</h1>
          <p className="guide-head__lede">
            Destinations, how it works, the 7-leg planner, Chardham Yatra, a chapter for each traveller type, food budgets and masked documents — all below, in one place. The home page has only search; the detail is here.
          </p>
          <nav className="guide-jump" aria-label="Guide sections">
            {GUIDE_JUMP.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <section className="s-popular" id="popular" aria-label="Popular destinations">
        <div className="shell">
          <div className="s-popular__head">
            <h2>Popular destinations</h2>
            <Link className="w-link" href="/destinations">
              All {DESTINATIONS.length} destinations
              <Icon name="arrow" size={15} />
            </Link>
          </div>
          <div className="s-popular__grid">
            {topDestinations.map((dest) => (
              <Link className="s-dest" href={`/destinations/${dest.slug}`} key={dest.slug}>
                  <span className="s-dest__media">
                    <PhotoImage
                      src={frameImage(dest)}
                      alt={dest.name}
                      sizes="(max-width: 640px) 50vw, (max-width: 900px) 33vw, 220px"
                      focus={dest.imageFocus ?? "50% 50%"}
                    />
                    {isPhotoSet(frameImage(dest)) ? (
                      <span className="photo-credit">{AI_PHOTO_CREDIT}</span>
                    ) : null}
                  </span>
                  <span className="s-dest__body">
                    <strong>{dest.name}</strong>
                    <em>{dest.region} · {dest.days} days</em>
                    <span className="s-dest__price">{dest.bestTime}</span>
                  </span>
                </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="s-why" id="why" aria-label="Why book here">
        <div className="shell">
          <h2>Why book here</h2>
          <div className="s-why__grid">
            {WHY_POINTS.map((point) => (
              <div className="s-why__item" key={point.title}>
                <span className="s-why__icon" data-icon={point.icon} aria-hidden="true">
                  <Icon name={point.icon} size={18} />
                </span>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="w-how" id="how">
        <div className="shell">
          <div className="w-extras__head">
            <p className="w-eyebrow">How it works</p>
            <h2 className="w-h2">
              Three steps, then <em>the decision is yours.</em>
            </h2>
          </div>
          <ol className="w-steps">
            {steps.map((step, index) => (
              <li className="w-step" key={step.title}>
                <span className="w-step__num">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="w-step__title">{step.title}</h3>
                <p className="w-step__body">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="w-stats" aria-label="Catalogue at a glance">
        <div className="shell w-stats__grid">
          {stats.map((stat) => (
            <div className="w-stat" key={stat.label}>
              <p className="w-stat__value">{stat.value}</p>
              <p className="w-stat__label">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="w-levels" aria-label="India level or world level">
        <div className="shell">
          <div className="w-plan__head">
            <div>
              <p className="w-eyebrow w-eyebrow--gold">Where next</p>
              <h2 className="w-h2">
                Travelling in India? <em>Or around the world?</em>
              </h2>
            </div>
            <p className="w-lede">
              Choose a level and open the full destination list — each place has its own page: day plan, where to stay, food, and how to get there.
            </p>
          </div>
          <div className="w-levels__grid">
            <Link className="w-level" href="/destinations#india">
              <span className="w-level__media">
                <PhotoImage
                  src="/stock-v4/gangotri-dham-960.jpg"
                  alt="Gangotri temple beside the Bhagirathi river"
                  sizes="(max-width: 800px) 100vw, 50vw"
                  focus="55% 55%"
                />
              </span>
              <span className="w-level__body">
                <span className="w-level__eyebrow">
                  {DESTINATIONS.filter((d) => d.region === "India").length} destinations · rail, road and air
                </span>
                <span className="w-level__title">Travelling in India</span>
                <span className="w-level__go">Open India destinations →</span>
              </span>
            </Link>
            <Link className="w-level" href="/destinations#world">
              <span className="w-level__media">
                <PhotoImage
                  src="/stock-v4/bangkok-wat-arun-960.jpg"
                  alt="Wat Arun prang on the Chao Phraya river in Bangkok"
                  sizes="(max-width: 800px) 100vw, 50vw"
                  focus="50% 45%"
                />
              </span>
              <span className="w-level__body">
                <span className="w-level__eyebrow">11 destinations · with visa notes</span>
                <span className="w-level__title">Travelling around the world</span>
                <span className="w-level__go">Open world destinations →</span>
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section className="w-plan" id="plan">
        <div className="shell">
          <div className="w-plan__head">
            <div>
              <p className="w-eyebrow w-eyebrow--gold">Home to home · one plan</p>
              <h2 className="w-h2">
                From home to hotel room, <em>seven steps.</em>
              </h2>
            </div>
            <p className="w-lede">
              Tell us where you live and where you want to wake up. We put every leg in order and number each one, so you don&apos;t have to hunt down each operator&apos;s own booking page.
            </p>
          </div>

          <ol className="w-plan__steps">
            {PLAN_STEPS.map((step) => (
              <li className="w-plan__step" key={step.n}>
                <span className="w-plan__num">{step.n}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="w-plan__cta">
            <Link className="btn btn--gold" href="/plan">
              Build my journey
              <Icon name="arrow" size={16} />
            </Link>
            <Link className="w-link" href="/destinations">
              Or start from a destination
              <Icon name="arrow" size={15} />
            </Link>
          </div>

          <div className="w-plan__dest">
            {topDestinations.map((dest) => (
              <Link className="w-plan__dest-card" href={`/destinations/${dest.slug}`} key={dest.slug}>
                <span className="w-plan__dest-media">
                  <Image src={frameImage(dest)} alt={dest.name} fill sizes="(max-width: 900px) 100vw, 1180px" />
                </span>
                <span className="w-plan__dest-body">
                  <strong>{dest.name}</strong>
                  <em>{dest.region} · {dest.days} days</em>
                  <span>Stay, day plan and how to get there</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <LegFinder />

      <section className="w-raj" id="chardham">
        <div className="shell w-raj__grid">
          <div className="w-raj__media">
            <div className="w-raj__arch">
              <Image
                className="w-cover"
                src="/stock-v3/kedarnath-mandir.jpg"
                alt="Kedarnath temple with snow-covered Himalayan peaks behind it"
                fill
                sizes="(max-width: 900px) 100vw, 1180px"
                style={{ objectPosition: "50% 42%" }}
              />
              <span className="w-raj__arch-shade" aria-hidden="true" />
            </div>
            <p className="w-credit">Kedarnath temple · photo Karunamay Mukhopadhyay, CC BY-SA 4.0</p>
          </div>

          <div className="w-raj__copy">
            <p className="w-eyebrow w-eyebrow--gold">
              <Icon name="spark" size={14} />
              Chardham collection · 2027
            </p>
            <h2 className="w-h2">
              <em>Chardham</em> Yatra
            </h2>
            <p className="w-lede">
              The royal version of the four dhams: Yamunotri, Gangotri, Kedarnath and Badrinath, stays chosen to suit the altitude, darshan slots booked before you leave, and a helicopter shuttle where the legs drop away. The same circuit, at a calmer pace.
            </p>

            <ol className="w-dhams">
              {DHAM_STOPS.map((stop, index) => (
                <li className="w-dham" key={stop.name}>
                  <span className="w-dham__num">{String(index + 1).padStart(2, "0")}</span>
                  <span className="w-dham__name">{stop.name}</span>
                  <span className="w-dham__alt">{stop.altitude}</span>
                  <span className="w-dham__note">{stop.note}</span>
                </li>
              ))}
            </ol>

            <div className="w-raj__foot">
              <div>
                <p className="w-price w-price--note">{t("price.note")}</p>
                <p className="w-small">
                  {chardham.nights} nights · {chardham.days} days · Kedarnath helicopter add-on ·
                  pure-veg food for the whole trip
                </p>
              </div>
              <Link className="btn btn--gold" href={`/packages/${chardham.slug}`}>
                View the full route
                <Icon name="arrow" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="w-tribes" id="travellers">
        <div className="shell">
          <div className="w-tribes__head">
            <p className="w-eyebrow">Packages for every kind of traveller</p>
            <h2 className="w-h2">
              This time, <em>what kind of traveller are you?</em>
            </h2>
            <p className="w-lede">
              A full chapter for each category, not just a thumbnail: what it&apos;s for, which trips fit, and what changes at booking. Start wherever you recognise yourself.
            </p>
          </div>
        </div>

        <div className="w-tribes__list">
          {tribes.map((cat, index) => {
            const trips = PACKAGES.filter((trip) => trip.categories.includes(cat.slug));
            const photoTrip = trips.find((trip) => trip.image) ?? null;
            const photo = cat.image ?? photoTrip?.image ?? fallbackPhoto;
            const matched = trips.find((trip) => cat.image && trip.image === cat.image);
            const alt =
              matched?.imageAlt ?? `Representative photo for ${cat.name.toLowerCase()} trips`;
            return (
              <article className="w-tribe" key={cat.slug}>
                <div className={`w-tribe__row${index % 2 === 1 ? " is-flip" : ""}`}>
                  <div className="w-tribe__media">
                    <Image
                      className="w-cover"
                      src={photo}
                      alt={alt}
                      fill
                      sizes="(max-width: 900px) 100vw, 48vw"
                    />
                    <span className="w-tribe__num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="w-tribe__copy">
                    <p className="w-tribe__kicker">
                      Chapter {String(index + 1).padStart(2, "0")} · {trips.length}{" "}
                      {trips.length === 1 ? "trip" : "trips"}
                    </p>
                    <h3 className="w-tribe__title">{cat.name}</h3>
                    <p className="w-tribe__blurb">{cat.blurb}</p>
                    <ul className="w-tribe__list-trips">
                      {trips.slice(0, 3).map((trip) => (
                        <li key={trip.slug}>
                          <Link href={`/packages/${trip.slug}`}>
                            <span className="w-tribe__trip-name">{trip.title}</span>
                            <span className="w-tribe__trip-meta">{trip.nights}N</span>
                          </Link>
                        </li>
                      ))}
                      {trips.length === 0 ? (
                        <li>
                          <span className="w-tribe__trip-name">
                            No fixed trip yet — the planner builds two routes and lets you compare them.
                          </span>
                        </li>
                      ) : null}
                    </ul>
                    <Link className="w-link" href={`/packages?category=${cat.slug}`}>
                      Open the full {cat.name.toLowerCase()} chapter
                      <Icon name="arrow" size={15} />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="shell">
          <div className="w-custom">
            <div>
              <p className="w-eyebrow w-eyebrow--gold">None of these? Good.</p>
              <h3 className="w-custom__title">{custom.name}</h3>
              <p className="w-custom__body">{custom.blurb}</p>
            </div>
            <Link className="btn btn--neon" href="/packages?category=custom">
              Start with dates and a budget
              <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="w-food" id="food">
        <div className="shell w-food__grid">
          <div className="w-food__media">
            <Image
              className="w-cover"
              src="/stock-v3/indian-thali.jpg"
              alt="North Indian thali — dal, sabzi, rice and roti"
              fill
              sizes="(max-width: 900px) 92vw, 42vw"
            />
            <div className="w-food__badge">
              <Icon name="utensils" size={18} />
              <span>Every hill route has a checked veg kitchen</span>
            </div>
          </div>
          <div className="w-food__copy">
            <p className="w-eyebrow">Food on the road</p>
            <h2 className="w-h2">
              Dal, thali, Jain plate — <em>set before you land.</em>
            </h2>
            <p className="w-lede">
              Food is part of the quote, not an afterthought. Tell us veg, Jain, halal or a children&apos;s plate — that kitchen is briefed for the whole route, including Chardham&apos;s 5 a.m. starts.
            </p>
            <ul className="w-meals">
              {FOOD_STOPS.map((meal) => (
                <li className="w-meal" key={meal.key}>
                  <div>
                    <p className="w-meal__name">{meal.name}</p>
                    <p className="w-meal__detail">{meal.detail}</p>
                  </div>
                  <p className="w-meal__price w-meal__price--note">{t("price.note")}</p>
                </li>
              ))}
            </ul>
            <p className="w-small">
              Food is planned, not sold. Each place&apos;s menu and rate are on its own site.
            </p>
          </div>
        </div>
      </section>

      <section className="w-extras" aria-labelledby="extras-title">
        <div className="shell">
          <div className="w-extras__head">
            <p className="w-eyebrow">Every leg, its own official site</p>
            <h2 className="w-h2" id="extras-title">
              Everything in the trip, <em>connected from the start.</em>
            </h2>
          </div>
          <ul className="w-extras__grid">
            {SERVICES.map((service) => (
              <li className="w-extra" key={service.key}>
                <span className="w-extra__icon" data-icon={serviceIcons[service.key] ?? "compass"}>
                  <Icon name={serviceIcons[service.key] ?? "compass"} size={20} />
                </span>
                <h3 className="w-extra__name">{service.name}</h3>
                <p className="w-extra__blurb">{service.blurb}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="w-vault" id="documents">
        <div className="shell">
          <div className="w-vault__panel">
            <div className="w-vault__copy">
              <p className="w-eyebrow w-eyebrow--gold">Document vault</p>
              <h2 className="w-h2">
                Aadhaar, PAN, passport, visa — <em>filed once.</em>
              </h2>
              <p className="w-lede">
                Fill the vault for yourself and the whole group. Numbers stay masked on screen, the expiry date shows with each number, and if a form asks, one tap copies it.
              </p>
              <div className="w-vault__actions">
                <Link className="btn btn--neon" href="/documents">
                  Open vault
                  <Icon name="arrow" size={16} />
                </Link>
                <span className="w-small">Masked view · remove any file at any time</span>
              </div>
            </div>
            <ul className="w-docs">
              {docChips.map((doc) => (
                <li className="w-doc" key={doc.name}>
                  <span className="w-doc__icon">
                    <Icon name={doc.icon} size={20} />
                  </span>
                  <span className="w-doc__name">{doc.name}</span>
                  <span className="w-doc__note">{doc.note}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="w-vault__warn">
            <Icon name="alert" size={15} />
            This is demo storage. Until encrypted storage arrives, do not upload a real Aadhaar, PAN or passport file.
          </p>
        </div>
      </section>

      <section className="w-final">
        <div className="shell">
          <div className="w-final__panel">
            <span className="w-final__glow" aria-hidden="true" />
            <p className="w-eyebrow w-eyebrow--gold">The desk is open</p>
            <h2 className="w-h2">
              Trip not fixed? <em>Tell us who&apos;s going.</em>
            </h2>
            <p className="w-lede">
              Choose who&apos;s going — the planner builds the route, adds each leg&apos;s official link and gives you the itinerary to download. No payment is taken on this site.
            </p>
            <div className="w-final__actions">
              <Link className="btn btn--neon" href="/plan">
                <Icon name="compass" size={16} />
                Start the planner
              </Link>
            </div>
            <p className="w-small">Contact details will be added soon.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
