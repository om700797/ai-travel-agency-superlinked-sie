"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PlanRequest, Region, TravelPlan } from "@/lib/types";
import { DESTINATIONS } from "@/data/destinations";
import { ORIGINS } from "@/data/origins";
import { readPlannerSeed, seedDate } from "@/lib/zarvisPlannerSeed";
import { intlLocale } from "@/i18n";
import { useLocaleContext } from "@/i18n/LocaleProvider";

const TRAVELLER_TYPES = [
  { key: "family", labelKey: "plan.wizard.trip.family" },
  { key: "senior", labelKey: "plan.wizard.trip.senior" },
  { key: "honeymoon", labelKey: "plan.wizard.trip.honeymoon" },
  { key: "budget", labelKey: "plan.wizard.trip.budget" },
  { key: "student", labelKey: "plan.wizard.trip.student" },
  { key: "pilgrimage", labelKey: "plan.wizard.trip.pilgrimage" },
  { key: "solo", labelKey: "plan.wizard.trip.solo" },
];

const MODES = [
  { key: "any", labelKey: "plan.wizard.mode.any" },
  { key: "flight", labelKey: "plan.wizard.mode.flight" },
  { key: "train", labelKey: "plan.wizard.mode.train" },
  { key: "car", labelKey: "plan.wizard.mode.car" },
  { key: "bus", labelKey: "plan.wizard.mode.bus" },
];

const REGIONS: { key: Region; label: string; noteKey: string }[] = [
  { key: "India", label: "India", noteKey: "plan.wizard.indiaNote" },
  { key: "World", label: "World", noteKey: "plan.wizard.worldNote" },
];

import { Icon } from "@/components/Icon";

const MODE_ICON = {
  flight: "plane",
  train: "train",
  bus: "bus",
  cab: "car",
  bike: "car",
  stay: "bed",
  food: "compass",
  sight: "compass",
} as const;

export default function PlanWizard({
  initialDestination,
  initialOrigin,
  initialMode,
}: {
  initialDestination?: string;
  initialOrigin?: string;
  initialMode?: string;
}) {
  const startDest = DESTINATIONS.find((d) => d.slug === initialDestination);
  const startOrigin = ORIGINS.some((o) => o.slug === initialOrigin) ? (initialOrigin as string) : "delhi";
  const startMode = MODES.some((m) => m.key === initialMode) ? (initialMode as string) : "any";
  const [origin, setOrigin] = useState(startOrigin);
  const [destination, setDestination] = useState(startDest?.slug ?? "shimla");
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 21);
    return d.toISOString().slice(0, 10);
  });
  const [nights, setNights] = useState(4);
  const [travellers, setTravellers] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [roundTrip, setRoundTrip] = useState(true);
  const [mode, setMode] = useState(startMode);
  const [region, setRegion] = useState<Region>(startDest?.region ?? "India");
  const [travellerType, setTravellerType] = useState("family");
  const [autoDownloaded, setAutoDownloaded] = useState<string | null>(null);
  const downloadedFor = useRef<string | null>(null);
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // A trip card captured by SIE in Zarvis seeds the form once on arrival.
  useEffect(() => {
    const seed = readPlannerSeed();
    if (!seed) return;
    const wanted = seed.destination?.toLowerCase();
    const named = wanted
      ? DESTINATIONS.find((d) => d.slug === wanted || d.name.toLowerCase() === wanted || d.name.toLowerCase().includes(wanted))
      : undefined;
    if (named) {
      setDestination(named.slug);
      setRegion(named.region);
    }
    const from = ORIGINS.find(
      (o) => o.slug === seed.origin?.toLowerCase() || o.name.toLowerCase() === seed.origin?.toLowerCase(),
    );
    if (from) setOrigin(from.slug);
    const when = seedDate(seed.month);
    if (when) setDate(when);
    if (seed.days) setNights(seed.days);
    if (seed.travelers) {
      setTravellers(seed.travelers);
      setRooms(Math.max(1, Math.ceil(seed.travelers / 2)));
    }
  }, []);

  const dest = useMemo(() => DESTINATIONS.find((d) => d.slug === destination), [destination]);
  const { t, locale } = useLocaleContext();

  const regionDestinations = useMemo(
    () =>
      DESTINATIONS.filter((d) => d.region === region).slice().sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    [region],
  );

  const pickRegion = (next: Region) => {
    setRegion(next);
    if (dest && dest.region !== next) {
      const first = DESTINATIONS.filter((d) => d.region === next).sort((a, b) =>
        a.name.localeCompare(b.name),
      )[0];
      if (first) setDestination(first.slug);
    }
  };

  const submit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    setLoading(true);
    setError("");
    const body: PlanRequest = {
      origin: origin as PlanRequest["origin"],
      destination,
      date,
      nights: Math.max(1, Number(nights)),
      travellers: Math.max(1, Number(travellers)),
      rooms: Math.max(1, Number(rooms)),
      roundTrip,
      mode: mode as PlanRequest["mode"],
      travellerType,
    };
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? t("plan.wizard.failed"));
      setPlan(data.plan as TravelPlan);
      requestAnimationFrame(() => document.getElementById("plan-result")?.scrollIntoView({ behavior: "smooth" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("plan.wizard.failed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!plan || downloadedFor.current === plan.id) return;
    downloadedFor.current = plan.id;
    const link = document.createElement("a");
    link.href = `/api/itinerary/${plan.id}/download`;
    link.download = `itinerary-${plan.id}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setAutoDownloaded(plan.id);
  }, [plan]);

  return (
    <div className="planner">
      <form className="planner-form" onSubmit={submit}>
        <div className="planner-region" role="group" aria-label={t("plan.wizard.whereAria")}>
          {REGIONS.map((r) => (
            <button
              key={r.key}
              type="button"
              className={`planner-region__chip${region === r.key ? " is-active" : ""}`}
              onClick={() => pickRegion(r.key)}
            >
              <strong>{r.label}</strong>
              <span>{t(r.noteKey)}</span>
            </button>
          ))}
        </div>
        <div className="planner-grid">
          <label>
            <span>{t("plan.wizard.from")}</span>
            <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
              {ORIGINS.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.name}, {o.state}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("plan.wizard.destination")}</span>
            <select value={destination} onChange={(e) => setDestination(e.target.value)}>
              {regionDestinations.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name} · {d.region === "India" ? d.state : d.country}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("plan.wizard.startDate")}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label>
            <span>{t("plan.wizard.nights")}</span>
            <input type="number" min={1} max={21} value={nights} onChange={(e) => setNights(Number(e.target.value))} />
          </label>
          <label>
            <span>{t("plan.wizard.travellers")}</span>
            <input type="number" min={1} max={20} value={travellers} onChange={(e) => setTravellers(Number(e.target.value))} />
          </label>
          <label>
            <span>{t("plan.wizard.rooms")}</span>
            <input type="number" min={1} max={10} value={rooms} onChange={(e) => setRooms(Number(e.target.value))} />
          </label>
        </div>

        <div className="planner-chips" role="group" aria-label={t("plan.wizard.tripTypeAria")}>
          {TRAVELLER_TYPES.map((type) => (
            <button
              type="button"
              key={type.key}
              className={`chip ${travellerType === type.key ? "chip--on" : ""}`}
              aria-pressed={travellerType === type.key}
              onClick={() => setTravellerType(type.key)}
            >
              {t(type.labelKey)}
            </button>
          ))}
        </div>

        <div className="planner-chips" role="group" aria-label={t("plan.wizard.modeAria")}>
          {MODES.map((m) => (
            <button
              type="button"
              key={m.key}
              className={`chip ${mode === m.key ? "chip--on" : ""}`}
              aria-pressed={mode === m.key}
              onClick={() => setMode(m.key)}
            >
              {t(m.labelKey)}
            </button>
          ))}
          <label className="chip-toggle">
            <input type="checkbox" checked={roundTrip} onChange={(e) => setRoundTrip(e.target.checked)} />
            {t("plan.wizard.roundTrip")}
          </label>
        </div>

        <div className="planner-foot">
          <p className="planner-hint">
            {dest
              ? `${dest.tagline}. ${dest.bestTime}. ${dest.visa ?? "No visa needed for Indian passports."}`
              : t("plan.wizard.pickDestination")}
          </p>
          <button className="btn btn--gold" type="submit" disabled={loading}>
            {loading ? t("plan.wizard.building") : t("plan.wizard.build")}
          </button>
        </div>
        {error ? <p className="form-error">{error}</p> : null}
      </form>

      {plan ? (
        <div id="plan-result" className="plan-result">
          <div className="plan-summary">
            <div>
              <p className="eyebrow">{plan.id}</p>
              <h2>
                {plan.originName} → {plan.destinationName}
              </h2>
              <p className="muted">
                {t("plan.result.facts", {
                  nights: plan.request.nights,
                  travellers: plan.request.travellers,
                  trip: plan.request.roundTrip ? t("plan.result.roundTrip") : t("plan.result.oneWay"),
                })}{" "}
                ·{" "}
                {new Date(plan.date).toLocaleDateString(intlLocale(locale), {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className="plan-total plan-total--note">
              <span>{t("plan.result.eyebrow")}</span>
              <strong>{t("plan.result.headline")}</strong>
              <em>{t("plan.result.subline")}</em>
              <p className="plan-total__small">{t("plan.result.note")}</p>
            </div>
          </div>

          <ol className="plan-steps">
            {plan.legs.map((leg) => (
              <li key={leg.key} className="plan-step">
                <div className="plan-step__head">
                  <span className="plan-step__num">{String(leg.step).padStart(2, "0")}</span>
                  <div>
                    <h3>{leg.title}</h3>
                    <p className="muted">
                      {leg.from} → {leg.to}
                    </p>
                  </div>
                </div>
                <p className="plan-step__desc">{leg.description}</p>
                {leg.advice.length ? (
                  <ul className="plan-step__advice">
                    {leg.advice.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ) : null}
                <div className="plan-offers">
                  {leg.offers.map((offer) => (
                    <div key={offer.id} className="plan-offer">
                      <div className="plan-offer__mode" aria-hidden>
                        <Icon name={MODE_ICON[offer.mode as keyof typeof MODE_ICON] ?? "compass"} size={14} />
                      </div>
                      <div className="plan-offer__body">
                        <p className="plan-offer__title">{offer.title}</p>
                        <p className="plan-offer__detail">{offer.detail}</p>
                        <p className="plan-offer__meta">{offer.operator}</p>
                      </div>
                      {offer.links.length ? (
                        <div className="plan-offer__links">
                          {offer.links.map((l) => (
                            <a
                              key={l.url}
                              className="plan-link"
                              href={l.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {l.label}
                              <span aria-hidden>↗</span>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <div className="plan-offer__links plan-offer__links--none">{t("plan.result.adviceOnly")}</div>
                      )}
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ol>

          <section className="plan-checklist" aria-labelledby="plan-checklist">
            <h3 id="plan-checklist">{t("plan.result.checklist")}</h3>
            <ul className="plan-notes">
              {plan.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="plan-costs">
            <h3>{t("plan.result.method")}</h3>
            <ul className="plan-notes">
              {plan.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </section>

          <div className="plan-actions">
            <Link className="btn btn--gold" href={`/itinerary/${plan.id}`}>
              {t("plan.result.openItinerary")}
            </Link>
            <a className="btn btn--ghost" href={`/api/itinerary/${plan.id}/download`}>
              {t("plan.result.download")}
            </a>
            {dest ? (
              <Link className="btn btn--ghost" href={`/destinations/${dest.slug}`}>
                {t("plan.result.readGuide", { city: dest.name })}
              </Link>
            ) : null}
          </div>
          {autoDownloaded === plan.id ? (
            <p className="plan-actions__note" role="status">
              {t("plan.result.downloading")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
