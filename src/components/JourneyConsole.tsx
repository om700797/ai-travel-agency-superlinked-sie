"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { DESTINATIONS } from "@/data/destinations";
import { ORIGINS } from "@/data/origins";
import { readPlannerSeed, seedDate } from "@/lib/zarvisPlannerSeed";
import { SERVICE_GROUPS, type ServiceKey } from "@/data/services";
import { blurProps } from "@/data/blurData";
import { AI_PHOTO_CREDIT, isPhotoSet, loaderFor } from "@/data/photoSets";
import { useLocaleContext } from "@/i18n/LocaleProvider";
import { formatShortDate } from "@/i18n";

type ModeKey = "flight" | "train" | "bus" | "cab" | "hotel";

type Mode = {
  key: ModeKey;
  icon: "plane" | "train" | "bus" | "car" | "bed";
  emoji: string;
  page: string;
};

const MODES: Mode[] = [
  { key: "flight", icon: "plane", emoji: "✈️", page: "/flights" },
  { key: "train", icon: "train", emoji: "🚆", page: "/trains" },
  { key: "bus", icon: "bus", emoji: "🚌", page: "/buses" },
  { key: "cab", icon: "car", emoji: "🚕", page: "/cars" },
  { key: "hotel", icon: "bed", emoji: "🏨", page: "/hotels" },
];

const GROUP_KEY: Record<ModeKey, ServiceKey> = {
  flight: "flights",
  train: "train",
  bus: "bus",
  cab: "cab",
  hotel: "hotels",
};

export function JourneyConsole() {
  const { locale, t } = useLocaleContext();
  const baseId = useId();
  const [origin, setOrigin] = useState("delhi");
  const [destination, setDestination] = useState("agra");
  const [mode, setMode] = useState<ModeKey>("flight");
  const [travellers, setTravellers] = useState(2);
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 21);
    return d.toISOString().slice(0, 10);
  });
  const [error, setError] = useState("");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  // Fill the console from a trip card SIE captured in Zarvis.
  useEffect(() => {
    const seed = readPlannerSeed();
    if (!seed) return;
    const wanted = seed.destination?.toLowerCase();
    const named = wanted
      ? DESTINATIONS.find((d) => d.slug === wanted || d.name.toLowerCase() === wanted || d.name.toLowerCase().includes(wanted))
      : undefined;
    if (named) setDestination(named.slug);
    const start = ORIGINS.find(
      (o) => o.slug === seed.origin?.toLowerCase() || o.name.toLowerCase() === seed.origin?.toLowerCase(),
    );
    if (start) setOrigin(start.slug);
    const when = seedDate(seed.month);
    if (when) setDate(when);
    if (seed.travelers) setTravellers(seed.travelers);
  }, []);

  const sorted = useMemo(
    () => DESTINATIONS.slice().sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );
  const dest = sorted.find((d) => d.slug === destination) ?? sorted[0];
  const portraitProps = useMemo(
    () =>
      dest.imageWide
        ? getImageProps({ src: dest.image, alt: "", width: 2560, height: 3840, sizes: "280px" }).props
        : null,
    [dest.image, dest.imageWide],
  );
  const from = ORIGINS.find((o) => o.slug === origin) ?? ORIGINS[0];
  const active = MODES.find((m) => m.key === mode) ?? MODES[0];
  const group = SERVICE_GROUPS.find((g) => g.key === GROUP_KEY[mode]) ?? SERVICE_GROUPS[0];
  const links =
    group.countries.find((c) => c.country === dest.country)?.links ??
    group.countries[0].links;
  const today = new Date().toISOString().slice(0, 10);

  const reach = (() => {
    switch (mode) {
      case "flight":
        return t("console.reach.flight", { code: dest.airportCode, name: dest.airportName });
      case "train":
        return dest.stationName
          ? t("console.reach.train", { station: dest.stationName })
          : t("console.reach.noRail");
      case "bus":
        return t("console.reach.bus");
      case "cab":
        return t("console.reach.cab", { km: dest.airportToTownKm });
      case "hotel":
        return t("console.reach.hotel", { state: dest.state, time: dest.bestTime });
    }
  })();

  const move = (event: React.KeyboardEvent, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + MODES.length) % MODES.length;
    setMode(MODES[next].key);
    tabs.current[next]?.focus();
  };

  return (
    <section className="console" aria-label={t("console.label")}>
      <div className="console__bar">
        <label className="console__field">
          <span>{t("console.from")}</span>
          <select
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            aria-label={t("console.fromAria")}
          >
            {ORIGINS.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </select>
        </label>

        <span className="console__track-line" aria-hidden="true">
          <Icon name="arrow" size={16} />
        </span>

        <label className="console__field">
          <span>{t("console.to")}</span>
          <select
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value);
              setError("");
            }}
            aria-label={t("console.toAria")}
          >
            {sorted.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <label className="console__field console__field--narrow">
          <span>{t("console.when")}</span>
          <input
            type="date"
            value={date}
            min={today}
            onChange={(e) => {
              setDate(e.target.value);
              setError("");
            }}
            aria-label={t("console.whenAria")}
          />
        </label>

        <label className="console__field console__field--narrow">
          <span>{t("console.travellers")}</span>
          <input
            type="number"
            min={1}
            max={20}
            value={travellers}
            onChange={(e) => setTravellers(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
            aria-label={t("console.travellersAria")}
          />
        </label>
      </div>

      <div className="strip" role="tablist" aria-label={t("console.modesAria")}>
        <span className="strip__rail" aria-hidden="true" />
        {MODES.map((m, index) => {
          const selected = m.key === mode;
          return (
            <button
              key={m.key}
              ref={(node) => {
                tabs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${m.key}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              className={`strip__node${selected ? " is-active" : ""}`}
              onClick={() => setMode(m.key)}
              onKeyDown={(e) => move(e, index)}
            >
              <span className="strip__dot" aria-hidden="true">
                <span className="strip__emoji">{m.emoji}</span>
              </span>
              <span className="strip__label">{t(`console.mode.${m.key}`)}</span>
            </button>
          );
        })}
        <span className="strip__end" aria-hidden="true">
          <Icon name="pin" size={16} />
        </span>
      </div>

      <div
        className="console__panel"
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active.key}`}
        tabIndex={0}
      >
        <div className="console__panel-head">
          <p className="console__route">
            {from.name} <span aria-hidden="true">→</span> {dest.name}
          </p>
          <p className="console__reach">
            <Icon name={active.icon} size={15} />
            {reach}
          </p>
          <p className="console__tripdate">
            <Icon name="calendar" size={15} />
            <time dateTime={date}>{t("console.tripDate", { date: formatShortDate(date, locale) })}</time>
          </p>
        </div>

        <p className="console__status" role="status" aria-live="polite">
          {t("console.status", { mode: t(`console.mode.${mode}`), from: from.name, to: dest.name })}
        </p>

        <ul className="console__links">
          {links.map((link) => (
            <li key={link.name}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${link.name} — opens in a new tab`}
              >
                <span>{link.name}</span>
                <Icon name="arrow" size={13} />
              </a>
            </li>
          ))}
        </ul>

        <div className="console__foot">
          <p>{t("console.foot")}</p>
          <div className="console__actions">
            <Link
              className="btn btn--gold btn--sm"
              href={`/plan?from=${origin}&to=${dest.slug}&mode=${mode === "hotel" ? "any" : mode}`}
            >
              {t("console.plan")}
            </Link>
            <Link className="btn btn--ghost btn--sm" href={active.page}>
              {t(`console.page.${active.key}`)}
            </Link>
          </div>
        </div>
      </div>

      <div className="console__aside">
        <span className="console__aside-media">
          {dest.imageWide ? (
            <picture>
              {/* The phone strip is a wide band and the desktop column is tall:
                  each shape gets the photo cut for it, never a stretched one. */}
              <source media="(min-width: 901px)" srcSet={portraitProps?.srcSet} sizes="280px" />
              <Image
                src={dest.imageWide}
                alt={`${dest.name}, ${dest.state}`}
                fill
                sizes="(max-width: 900px) 100vw, 30vw"
                {...blurProps(dest.imageWide)}
                style={{ objectPosition: dest.imageFocus ?? "50% 50%" }}
              />
            </picture>
          ) : (
            <Image
              src={dest.image}
              alt={`${dest.name}, ${dest.state}`}
              fill
              sizes="(max-width: 960px) 100vw, 30vw"
              loader={loaderFor(dest.image)}
              {...blurProps(dest.image)}
              style={{ objectPosition: dest.imageFocus ?? "50% 50%" }}
            />
          )}
        </span>
        <span className="console__aside-caption">
          {t("console.caption", { name: dest.name, days: dest.days })}
          {isPhotoSet(dest.image) ? (
            <span className="console__aside-credit">{AI_PHOTO_CREDIT}</span>
          ) : null}
        </span>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
