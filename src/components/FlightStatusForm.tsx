"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

type Endpoint = {
  airport: string | null;
  iata: string | null;
  scheduled: string | null;
  terminal: string | null;
  gate: string | null;
  delayMinutes: number | null;
};

type Flight = {
  flightDate: string | null;
  status: string | null;
  airline: string | null;
  flightNumber: string | null;
  departure: Endpoint;
  arrival: Endpoint;
};

type ApiError = { error?: { code?: string; message?: string } };

const STATUS_LABELS: Record<string, string> = {
  scheduled: "Scheduled",
  active: "In the air",
  landed: "Landed",
  cancelled: "Cancelled",
  incident: "Incident",
  diverted: "Diverted",
};

function day(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function endpointLine(place: Endpoint) {
  return place.airport ?? place.iata ?? "—";
}

export function FlightStatusForm() {
  const [mode, setMode] = useState<"flight" | "route">("flight");
  const [flight, setFlight] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flights, setFlights] = useState<Flight[] | null>(null);
  const [queriedAt, setQueriedAt] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query =
      mode === "flight"
        ? `flight=${encodeURIComponent(flight.trim().toUpperCase())}`
        : `from=${encodeURIComponent(from.trim().toUpperCase())}&to=${encodeURIComponent(to.trim().toUpperCase())}`;

    setBusy(true);
    setError(null);
    setFlights(null);
    setQueriedAt(null);

    try {
      const response = await fetch(`/api/flight-status?${query}`, { cache: "no-store" });
      const body = (await response.json()) as ApiError & { flights?: Flight[]; fetchedAt?: string };
      if (!response.ok) {
        setError(body.error?.message ?? "Lookup failed. Try again shortly.");
        return;
      }
      setFlights(body.flights ?? []);
      setQueriedAt(body.fetchedAt ?? null);
    } catch {
      setError("Lookup failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flight-status">
      <div className="flight-status__tabs" role="tablist" aria-label="Search by">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "flight"}
          className={mode === "flight" ? "is-active" : ""}
          onClick={() => setMode("flight")}
        >
          Flight number
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "route"}
          className={mode === "route" ? "is-active" : ""}
          onClick={() => setMode("route")}
        >
          Airport pair
        </button>
      </div>

      <form className="flight-status__form" onSubmit={onSubmit}>
        {mode === "flight" ? (
          <label className="flight-status__field">
            <span>Flight number</span>
            <input
              name="flight"
              value={flight}
              onChange={(event) => setFlight(event.target.value)}
              placeholder="AI101"
              autoComplete="off"
              maxLength={8}
              required
            />
          </label>
        ) : (
          <>
            <label className="flight-status__field">
              <span>From (IATA)</span>
              <input
                name="from"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                placeholder="DEL"
                autoComplete="off"
                maxLength={3}
                required
              />
            </label>
            <label className="flight-status__field">
              <span>To (IATA)</span>
              <input
                name="to"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder="BOM"
                autoComplete="off"
                maxLength={3}
                required
              />
            </label>
          </>
        )}
        <button type="submit" className="btn btn--primary flight-status__submit" disabled={busy}>
          {busy ? "Checking…" : "Check status"}
          <Icon name="arrow" size={16} />
        </button>
      </form>

      {error ? (
        <p className="flight-status__error" role="alert">
          <Icon name="alert" size={16} />
          {error}
        </p>
      ) : null}

      {flights ? (
        flights.length === 0 ? (
          <p className="flight-status__empty">
            No flight matched that search. Check the number and try again.
          </p>
        ) : (
          <div className="flight-status__results">
            {flights.map((item, index) => (
              <article className="flight-card" key={`${item.flightNumber ?? "flight"}-${index}`}>
                <header>
                  <div>
                    <strong>{item.airline ?? "Airline"}</strong>
                    <span className="flight-card__number">{item.flightNumber ?? ""}</span>
                  </div>
                  <span className={`flight-card__status flight-card__status--${item.status ?? "unknown"}`}>
                    {STATUS_LABELS[item.status ?? ""] ?? item.status ?? "Unknown"}
                  </span>
                </header>
                <div className="flight-card__route">
                  <div>
                    <span className="flight-card__code">{item.departure.iata ?? "—"}</span>
                    <span>{endpointLine(item.departure)}</span>
                    <span className="flight-card__time">{day(item.departure.scheduled)}</span>
                  </div>
                  <Icon name="plane" size={18} />
                  <div>
                    <span className="flight-card__code">{item.arrival.iata ?? "—"}</span>
                    <span>{endpointLine(item.arrival)}</span>
                    <span className="flight-card__time">{day(item.arrival.scheduled)}</span>
                  </div>
                </div>
                {item.departure.delayMinutes ? (
                  <p className="flight-card__meta">
                    Departure delay: {item.departure.delayMinutes} minutes
                  </p>
                ) : null}
                {item.departure.terminal || item.departure.gate ? (
                  <p className="flight-card__meta">
                    Terminal {item.departure.terminal ?? "—"} · Gate {item.departure.gate ?? "—"}
                  </p>
                ) : null}
              </article>
            ))}
            {queriedAt ? (
              <p className="flight-status__stamp">
                Checked {new Date(queriedAt).toLocaleString("en-IN")} · data from Aviationstack
              </p>
            ) : null}
          </div>
        )
      ) : null}
    </div>
  );
}
