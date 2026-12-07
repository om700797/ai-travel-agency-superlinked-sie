"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { LEG_MODES, LEG_OFFERS, SAMPLE_LEG_ROUTE } from "@/data/fixtures";
import type { LegModeKey } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { useLocaleContext } from "@/i18n/LocaleProvider";

type Phase = "idle" | "loading" | "results" | "empty";

const today = new Date().toISOString().slice(0, 10);

export function LegFinder() {
  const { t } = useLocaleContext();
  const id = useId();
  const [mode, setMode] = useState<LegModeKey>("flight");
  const [from, setFrom] = useState(SAMPLE_LEG_ROUTE.from);
  const [to, setTo] = useState(SAMPLE_LEG_ROUTE.to);
  const [date, setDate] = useState(today);
  const [guests, setGuests] = useState("2");
  const [phase, setPhase] = useState<Phase>("idle");
  const [searched, setSearched] = useState(`${SAMPLE_LEG_ROUTE.from} → ${SAMPLE_LEG_ROUTE.to}`);

  const isHotel = mode === "hotel";
  const matchesSample = isHotel
    ? to.trim().toLowerCase() === SAMPLE_LEG_ROUTE.to.toLowerCase()
    : from.trim().toLowerCase() === SAMPLE_LEG_ROUTE.from.toLowerCase() &&
      to.trim().toLowerCase() === SAMPLE_LEG_ROUTE.to.toLowerCase();

  function pickMode(key: LegModeKey) {
    setMode(key);
    setPhase("idle");
  }

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const route = isHotel
      ? `${to.trim() || "—"} stays`
      : `${from.trim() || "—"} → ${to.trim() || "—"}`;
    setSearched(route);
    setPhase("loading");
    window.setTimeout(() => {
      setPhase(matchesSample ? "results" : "empty");
    }, 450);
  }

  const offers = LEG_OFFERS[mode];
  const modeName = LEG_MODES.find((item) => item.key === mode)?.name.toLowerCase() ?? "legs";
  const unit = isHotel
    ? guests === "1"
      ? "room"
      : "rooms"
    : guests === "1"
      ? "guest"
      : "guests";

  return (
    <section className="w-legs" id="services" aria-labelledby={`${id}-title`}>
      <div className="shell">
        <div className="w-legs__head">
          <p className="w-eyebrow">
            <Icon name="spark" size={14} />
            Find the right leg
          </p>
          <h2 className="w-h2" id={`${id}-title`}>
            One route, every mode — <em>compared honestly.</em>
          </h2>
          <p className="w-lede">
            Compare sample operators and timings side by side before you book. We do not invent any live
            fare, rate or availability here — the price sits on each provider&apos;s own site.
          </p>
        </div>

        <div className="w-legs__panel">
          <div className="w-tabs" role="tablist" aria-label="Travel mode">
            {LEG_MODES.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                id={`${id}-tab-${item.key}`}
                aria-selected={mode === item.key}
                aria-controls={`${id}-panel`}
                tabIndex={mode === item.key ? 0 : -1}
                className="w-tab"
                onClick={() => pickMode(item.key)}
              >
                <Icon name={item.icon} size={18} />
                {item.name}
              </button>
            ))}
          </div>

          <form className="w-search" onSubmit={search} aria-label={`Search ${modeName}`}>
            {!isHotel ? (
              <div className="w-field">
                <label htmlFor={`${id}-from`}>From</label>
                <input
                  id={`${id}-from`}
                  name="from"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                  placeholder="Delhi"
                  autoComplete="off"
                  required
                />
              </div>
            ) : null}
            <div className="w-field">
              <label htmlFor={`${id}-to`}>{isHotel ? "City" : "To"}</label>
              <input
                id={`${id}-to`}
                name="to"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder="Mumbai"
                autoComplete="off"
                required
              />
            </div>
            <div className="w-field">
              <label htmlFor={`${id}-date`}>{isHotel ? "Check-in" : "Date"}</label>
              <input
                id={`${id}-date`}
                name="date"
                type="date"
                value={date}
                min={today}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
            <div className="w-field">
              <label htmlFor={`${id}-guests`}>{isHotel ? "Rooms" : "Guests"}</label>
              <select
                id={`${id}-guests`}
                name="guests"
                value={guests}
                onChange={(event) => setGuests(event.target.value)}
              >
                {[1, 2, 3, 4, 6, 8, 12].map((count) => (
                  <option key={count} value={count}>
                    {count} {isHotel ? (count === 1 ? "room" : "rooms") : count === 1 ? "guest" : "guests"}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn btn--neon w-search__go" type="submit">
              Compare {modeName}
              <Icon name="arrow" size={16} />
            </button>
          </form>

          <div
            className="w-legs__body"
            id={`${id}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${mode}`}
            aria-live="polite"
            aria-busy={phase === "loading"}
          >
            {phase === "idle" ? (
              <div className="w-note">
                <Icon name="compass" size={18} />
                <p>
                  {isHotel
                    ? `Showing sample stays in ${SAMPLE_LEG_ROUTE.to}.`
                    : `Showing sample ${modeName} for ${SAMPLE_LEG_ROUTE.from} → ${SAMPLE_LEG_ROUTE.to}.`}{" "}
                  Press compare to list this exact search.
                </p>
              </div>
            ) : null}

            {phase === "loading" ? (
              <div className="w-results" aria-label="Loading sample fares">
                {[0, 1, 2].map((row) => (
                  <div className="w-result w-result--skeleton" key={row}>
                    <span className="w-skel w-skel--lg" />
                    <span className="w-skel" />
                    <span className="w-skel w-skel--sm" />
                  </div>
                ))}
              </div>
            ) : null}

            {phase === "results" ? (
              <>
                <p className="w-results__caption">
                  {offers.length} {isHotel ? "sample stays in" : `sample ${modeName} for`}{" "}
                  <strong>{isHotel ? to.trim() || "—" : searched}</strong> · {date} · {guests}{" "}
                  {unit}
                </p>
                <ul className="w-results">
                  {offers.map((offer) => (
                    <li className={`w-result${offer.best ? " is-best" : ""}`} key={offer.id}>
                      {offer.best ? <span className="w-result__tag">Best eligible sample</span> : null}
                      <div className="w-result__main">
                        <p className="w-result__operator">{offer.operator}</p>
                        <p className="w-result__timing">
                          <span>{offer.timing}</span>
                          <span className="w-dot" aria-hidden="true" />
                          <span>{offer.duration}</span>
                        </p>
                      </div>
                      <div className="w-result__meta">
                        <p>{offer.fees}</p>
                        <p>{offer.note}</p>
                      </div>
                      <p className="w-result__price w-result__price--note">
                        {t("price.note")}
                      </p>
                    </li>
                  ))}
                </ul>
                <p className="w-results__foot">
                  Timings and operators are samples, not live inventory. Check the price on the provider&apos;s
                  site. <Link href="/packages">Add this leg to a package</Link> or write to the desk —
                  the official booking link comes from there.
                </p>
              </>
            ) : null}

            {phase === "empty" ? (
              <div className="w-empty">
                <span className="w-empty__glow" aria-hidden="true" />
                <Icon name="globe" size={26} />
                <h3>No sample {modeName} for {searched} yet.</h3>
                <p>
                  The comparison table currently holds{" "}
                  {isHotel
                    ? `${SAMPLE_LEG_ROUTE.to} stays`
                    : `${SAMPLE_LEG_ROUTE.from} → ${SAMPLE_LEG_ROUTE.to}`}
                  . For other routes, check the options on the provider&apos;s own site.
                </p>
                <div className="w-empty__actions">
                  <button
                    type="button"
                    className="btn btn--ghost-light"
                    onClick={() => {
                      setFrom(SAMPLE_LEG_ROUTE.from);
                      setTo(SAMPLE_LEG_ROUTE.to);
                      setPhase("results");
                    }}
                  >
                    Show the sample route
                  </button>
                  <Link className="btn btn--neon" href="/packages">
                    Browse packages
                    <Icon name="arrow" size={16} />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
