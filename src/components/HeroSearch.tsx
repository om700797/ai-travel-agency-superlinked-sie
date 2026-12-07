"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ORIGINS } from "@/data/origins";
import { DESTINATIONS } from "@/data/destinations";
import { Icon } from "@/components/Icon";

const TABS = [
  { key: "flight", label: "Flights", icon: "plane" },
  { key: "hotel", label: "Hotels", icon: "bed" },
  { key: "car", label: "Cabs", icon: "car" },
  { key: "bus", label: "Buses", icon: "bus" },
  { key: "package", label: "Packages", icon: "compass" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const defaultDate = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

export function HeroSearch() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("flight");
  const [origin, setOrigin] = useState("delhi");
  const [destination, setDestination] = useState("shimla");
  const [depart, setDepart] = useState(() => defaultDate(21));
  const [returnDate, setReturnDate] = useState(() => defaultDate(25));
  const [travellers, setTravellers] = useState(2);
  const [error, setError] = useState("");

  const sortedDestinations = DESTINATIONS.slice().sort((a, b) => a.name.localeCompare(b.name));
  const showFrom = tab !== "hotel";
  const showReturn = tab === "flight" || tab === "hotel";
  const today = defaultDate(0);

  const buildHref = () => {
    if (tab === "package") {
      return `/packages?from=${origin}&to=${destination}`;
    }
    const params = new URLSearchParams({
      to: destination,
      date: depart,
      pax: String(travellers),
      mode: tab === "hotel" ? "any" : tab,
    });
    if (showFrom) params.set("origin", origin);
    if (tab === "flight" || tab === "hotel") params.set("return", returnDate);
    return `/plan?${params.toString()}`;
  };

  const validate = () => {
    if (depart < today) return "The departure date cannot be in the past.";
    if (showReturn && returnDate < depart) {
      return "The return date cannot be before the departure date.";
    }
    if (showFrom && origin === destination) {
      return "Choose different origin and destination cities.";
    }
    return "";
  };

  return (
    <form
      className="hero-search"
      role="search"
      aria-label="Search flights, hotels, cabs, buses and packages in one place"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const message = validate();
        setError(message);
        if (!message) router.push(buildHref());
      }}
    >
      <div className="hero-search__tabs" role="tablist" aria-label="What would you like to book?">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`hero-search__tab${tab === t.key ? " is-active" : ""}`}
            onClick={() => {
              setTab(t.key);
              setError("");
            }}
          >
            <span className="hero-search__tab-icon" data-icon={t.icon} aria-hidden="true">
              <Icon name={t.icon} size={16} />
            </span>
            {t.label}
          </button>
        ))}
      </div>
      <div className="hero-search__fields">
        {showFrom ? (
          <label className="hero-search__field">
            <span>From</span>
            <select
              name="origin"
              value={origin}
              onChange={(e) => {
                setOrigin(e.target.value);
                setError("");
              }}
            >
              {ORIGINS.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="hero-search__field">
          <span>{tab === "hotel" ? "City" : "Destination"}</span>
          <select
            name="destination"
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value);
              setError("");
            }}
          >
            {sortedDestinations.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="hero-search__field">
          <span>{tab === "hotel" ? "Check-in" : "Departure"}</span>
          <input
            type="date"
            name="depart"
            value={depart}
            min={today}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "hero-search-error" : undefined}
            onChange={(e) => {
              setDepart(e.target.value);
              setError("");
            }}
          />
        </label>
        {showReturn ? (
          <label className="hero-search__field">
            <span>{tab === "hotel" ? "Check-out" : "Return"}</span>
            <input
              type="date"
              name="return"
              value={returnDate}
              min={depart}
              onChange={(e) => {
                setReturnDate(e.target.value);
                setError("");
              }}
            />
          </label>
        ) : null}
        <label className="hero-search__field">
          <span>{tab === "hotel" ? "Guests" : "Travellers"}</span>
          <select
            name="travellers"
            value={travellers}
            onChange={(e) => setTravellers(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} {tab === "hotel" ? "guest(s)" : "traveller(s)"}
              </option>
            ))}
          </select>
        </label>
        <button className="hero-search__submit" type="submit">
          <Icon name="compass" size={16} />
          Search
        </button>
      </div>
      {error ? (
        <p className="hero-search__error" id="hero-search-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
