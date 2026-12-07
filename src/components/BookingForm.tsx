"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatDate, nightsLabel } from "@/lib/format";
import { useLocaleContext } from "@/i18n/LocaleProvider";
import { validateEmail, validatePhone } from "@/lib/validation";
import { Icon } from "@/components/Icon";
import type { Booking, TravelPackage } from "@/lib/types";

interface FormState {
  name: string;
  email: string;
  phone: string;
  travellers: string;
  city: string;
  departure: string;
  notes: string;
  consent: boolean;
}

const emptyForm: FormState = {
  name: "",
  email: "",
  phone: "",
  travellers: "2",
  city: "",
  departure: "",
  notes: "",
  consent: false,
};

export function BookingForm({ pkg }: { pkg: TravelPackage }) {
  const { t } = useLocaleContext();
  const [values, setValues] = useState<FormState>(emptyForm);
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);
  const travellers = Math.max(1, Math.min(12, Number(values.travellers) || 1));

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function toggleAddon(key: string) {
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (values.name.trim().length < 2) next.name = "Enter the lead traveller's full name.";
    if (!validateEmail(values.email)) next.email = "Enter a valid email address.";
    if (!validatePhone(values.phone)) next.phone = "Phone number must be 10–15 digits.";
    if (!values.city.trim()) next.city = "Enter your departure city.";
    if (!values.departure) {
      next.departure = "Choose your travel date.";
    } else if (values.departure < todayIso) {
      next.departure = "Choose today's date or later.";
    }
    if (!values.travellers || Number(values.travellers) < 1 || Number(values.travellers) > 12) {
      next.travellers = "Travellers must be between 1 and 12.";
    }
    if (!values.consent) next.consent = "Please allow us to contact you; the request can only be sent with your consent.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageSlug: pkg.slug,
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          travellers: Number(values.travellers),
          departure: values.departure,
          city: values.city.trim(),
          addons: selected,
          notes: values.notes.trim(),
          consent: values.consent,
        }),
      });

      const data = (await response.json()) as {
        booking?: Booking;
        error?: string;
        fields?: Record<string, string>;
      };

      if (!response.ok || !data.booking) {
        setServerError(data.error ?? "The request could not be sent. Please try again in a little while.");
        if (data.fields) setErrors((current) => ({ ...current, ...data.fields }));
        return;
      }

      setBooking(data.booking);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setServerError("Network problem — check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (booking) {
    const chosen = pkg.addons.filter((addon) => booking.addons.includes(addon.key));
    return (
      <div className="success-wrap">
        <div className="success-icon">
          <Icon name="check" size={30} />
        </div>
        <p className="eyebrow" style={{ justifyContent: "center" }}>
          Request received
        </p>
        <h1>Your planning request is noted.</h1>
        <p>
          {pkg.title} is on your list. This is a planning request, not a booking: nothing is reserved, held or
          charged here, and seats, rooms and rates are confirmed only on each provider&apos;s official site.
        </p>

        <div className="ref-box">
          <span>Request reference</span>
          <strong>{booking.reference}</strong>
        </div>

        <div className="success-next">
          <h2>What happens next</h2>
          <ol>
            <li>We read your dates for {formatDate(booking.departure)} and map each leg to its official provider.</li>
            <li>You book each leg yourself on that provider&apos;s own site, at its own current rate.</li>
            <li>No payment is taken on this site, and no fare, seat or room is promised by it.</li>
          </ol>
          <div className="summary-lines" style={{ marginTop: "var(--s-4)" }}>
            <div>
              <span>{nightsLabel(pkg.nights, pkg.days)} · {booking.travellers} traveller(s)</span>
            </div>
            {chosen.map((addon) => (
              <div key={addon.key}>
                <span>{addon.name}</span>
              </div>
            ))}
            <div>
              <span>{t("price.note")}</span>
            </div>
          </div>
        </div>

        <div className="success-actions" style={{ marginTop: "var(--s-5)" }}>
          <Link className="btn btn--primary" href="/guide">
            <Icon name="compass" size={17} />
            Read the planning guide
          </Link>
          <Link className="btn btn--ghost" href="/packages">
            See more trips
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="book-layout">
      <form className="booking-form" onSubmit={handleSubmit} noValidate>
        <div className="form-card">
          <h2>Lead traveller</h2>
          <p className="hint">These details are used only for this booking request.</p>

          {serverError ? (
            <div className="form-alert form-alert--error" role="alert">
              <Icon name="alert" size={17} />
              <span>{serverError}</span>
            </div>
          ) : null}

          <div className="form-grid">
            <div className="field field--full">
              <label htmlFor="book-name">Full name</label>
              <input
                id="book-name"
                autoComplete="name"
                value={values.name}
                onChange={(event) => update("name", event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "book-name-error" : undefined}
                placeholder="As written on your passport or Aadhaar"
              />
              {errors.name ? (
                <span className="field-error" id="book-name-error">
                  {errors.name}
                </span>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="book-email">Email</label>
              <input
                id="book-email"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={(event) => update("email", event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "book-email-error" : undefined}
                placeholder="you@example.com"
              />
              {errors.email ? (
                <span className="field-error" id="book-email-error">
                  {errors.email}
                </span>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="book-phone">Phone</label>
              <input
                id="book-phone"
                type="tel"
                autoComplete="tel"
                value={values.phone}
                onChange={(event) => update("phone", event.target.value)}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "book-phone-error" : undefined}
                placeholder="+91 98200 00000"
              />
              {errors.phone ? (
                <span className="field-error" id="book-phone-error">
                  {errors.phone}
                </span>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="book-travellers">Travellers</label>
              <input
                id="book-travellers"
                type="number"
                min={1}
                max={12}
                inputMode="numeric"
                value={values.travellers}
                onChange={(event) => update("travellers", event.target.value)}
                aria-invalid={Boolean(errors.travellers)}
                aria-describedby={errors.travellers ? "book-travellers-error" : undefined}
              />
              {errors.travellers ? (
                <span className="field-error" id="book-travellers-error">
                  {errors.travellers}
                </span>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="book-city">Departure city</label>
              <input
                id="book-city"
                autoComplete="address-level2"
                value={values.city}
                onChange={(event) => update("city", event.target.value)}
                aria-invalid={Boolean(errors.city)}
                aria-describedby={errors.city ? "book-city-error" : undefined}
                placeholder="Mumbai"
              />
              {errors.city ? (
                <span className="field-error" id="book-city-error">
                  {errors.city}
                </span>
              ) : null}
            </div>

            <div className="field field--full">
              <label htmlFor="book-date">Travel date</label>
              <input
                id="book-date"
                type="date"
                min={todayIso}
                value={values.departure}
                onChange={(event) => update("departure", event.target.value)}
                aria-invalid={Boolean(errors.departure)}
                aria-describedby={errors.departure ? "book-date-error" : "book-date-help"}
              />
              {errors.departure ? (
                <span className="field-error" id="book-date-error">
                  {errors.departure}
                </span>
              ) : (
                <span className="field-help" id="book-date-help">
                  Flexible? Enter the earliest date — the desk will suggest alternate dates.
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="form-card">
          <h2>Which legs do you need</h2>
          <p className="hint">
            Nothing is ticked by default. Each add-on&apos;s price is confirmed on its provider&apos;s site.
          </p>
          <div style={{ marginTop: "var(--s-4)" }}>
            {pkg.addons.map((addon) => (
              <label className="addon" key={addon.key}>
                <input
                  type="checkbox"
                  checked={selected.includes(addon.key)}
                  onChange={() => toggleAddon(addon.key)}
                />
                <span className="addon-main">
                  <strong>{addon.name}</strong>
                  <span>
                    {addon.service === "flight"
                      ? "Flight"
                      : addon.service === "bus"
                        ? "Bus"
                        : addon.service === "cab"
                          ? "Cab"
                          : addon.service === "hotel"
                            ? "Hotel"
                            : "Activity"}{" "}
                    · per {addon.unit}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="form-card">
          <h2>Anything else?</h2>
          <div className="form-grid">
            <div className="field field--full">
              <label htmlFor="book-notes">
                Notes <span>(meals, mobility, room sharing, visa history)</span>
              </label>
              <textarea
                id="book-notes"
                value={values.notes}
                onChange={(event) => update("notes", event.target.value)}
                placeholder="Pure vegetarian meals for four people; one traveller needs a ground-floor room."
              />
            </div>
            <div className="field field--full">
              <label className="check" htmlFor="book-consent">
                <input
                  id="book-consent"
                  type="checkbox"
                  checked={values.consent}
                  onChange={(event) => update("consent", event.target.checked)}
                  aria-invalid={Boolean(errors.consent)}
                  aria-describedby={errors.consent ? "book-consent-error" : undefined}
                />
                <span>
                  I agree to be contacted about this booking and accept the cancellation terms
                  shared before payment.
                </span>
              </label>
              {errors.consent ? (
                <span className="field-error" id="book-consent-error">
                  {errors.consent}
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn--primary"
            style={{ width: "100%", marginTop: "var(--s-5)" }}
            disabled={submitting}
          >
            {submitting ? "Sending…" : "Send booking request"}
            {submitting ? <span className="spin" aria-hidden="true">◌</span> : <Icon name="arrow" size={17} />}
          </button>
          <p className="book-note">
            No card needed. You are not charged until the desk confirms seats and sends a payment link.
          </p>
        </div>
      </form>

      <aside className="summary-card" aria-label="Booking summary">
        <div className="summary-media">
          {pkg.image ? (
            <Image
              src={pkg.image}
              alt={pkg.imageAlt ?? pkg.title}
              fill
              sizes="(max-width: 900px) 100vw, 330px"
              style={{ objectFit: "cover" }}
            />
          ) : null}
        </div>
        <div className="summary-body">
          <h3>{pkg.title}</h3>
          <p className="summary-meta">
            {nightsLabel(pkg.nights, pkg.days)} · from {pkg.startCity} · {pkg.region}
          </p>

          <div className="summary-lines">
            <div>
              <span>
                {travellers} traveller{travellers > 1 ? "s" : ""}
              </span>
            </div>
            {pkg.addons
              .filter((addon) => selected.includes(addon.key))
              .map((addon) => (
                <div key={addon.key}>
                  <span>{addon.name}</span>
                </div>
              ))}
            <div>
              <span>{t("price.note")}</span>
            </div>
          </div>

          <p className="trust-note">
            <Icon name="lock" size={15} />
            Your contact details are used only for this request and stored on our booking desk.
          </p>
          <p className="trust-note">
            <Icon name="shield" size={15} />
            Final fare is confirmed before any payment link is sent.
          </p>
        </div>
      </aside>
    </div>
  );
}
