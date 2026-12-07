import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AiSuggestions } from "@/components/AiSuggestions";
import { destinationBySlug } from "@/data/destinations";
import { heroAspect } from "@/data/heroAspect";
import { readPlan } from "@/lib/store";
import { withoutMeasurements } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const plan = await readPlan(id);
  return { title: plan ? `${plan.destinationName} itinerary - ${plan.id}` : "Itinerary not found" };
}

export default async function ItineraryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await readPlan(id);
  if (!plan) notFound();

  const dest = destinationBySlug(plan.request.destination);
  const days = plan.request.nights + 1;
  const itinerary = dest?.itinerary ?? [];

  return (
    <main className="itinerary-page">
      <header className="itin-head">
        {dest ? (
          <div
            className="dest-head__media"
            style={
              {
                "--hero-aspect": String(heroAspect(dest.image) ?? 3 / 2),
                "--hero-focus": dest.imageFocus ?? "50% 50%",
              } as CSSProperties
            }
          >
            <Image
              src={dest.image}
              alt={`${dest.name}`}
              fill
              priority
              sizes="100vw"
            />
          </div>
        ) : null}
        <div className="shell dest-head__body">
          <p className="eyebrow">Itinerary · {plan.id}</p>
          <h1>
            {plan.originName} to {plan.destinationName}
          </h1>
          <p className="dest-head__sub">
            {days} days · {plan.request.nights} nights · departing{" "}
            {new Date(plan.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            {plan.request.roundTrip ? " · round trip" : " · one way"}
          </p>
          <p className="dest-head__links">
            <a className="text-link" href={`/api/itinerary/${plan.id}/download`}>
              Download itinerary
            </a>
            <Link className="text-link" href={`/plan?to=${plan.request.destination}`}>
              Change the plan
            </Link>
          </p>
          <p className="itin-disclaimer">
            <strong>Nothing is booked here</strong> — this page is a plan only. Tickets, rooms and
            seats are booked on each provider&apos;s official site, and a booking exists only once
            that provider has issued it.
          </p>
        </div>
      </header>

      <section className="itin-steps">
        <div className="section-head">
          <p className="eyebrow">Step by step</p>
          <h2>Your route, in order</h2>
        </div>
        <ol className="plan-steps">
          {plan.legs.map((leg) => (
            <li key={leg.key} className="plan-step">
              <div className="plan-step__head">
                <span className="plan-step__num">{String(leg.step).padStart(2, "0")}</span>
                <div>
                  <h3>{leg.title}</h3>
                  <p className="muted">
                    {leg.from === leg.to ? `In ${leg.to}` : `${leg.from} → ${leg.to}`}
                  </p>
                </div>
              </div>
              <p className="plan-step__desc">{leg.description}</p>
              {(leg.advice ?? []).length ? (
                <ul className="plan-step__advice">
                  {(leg.advice ?? []).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ) : null}
              <ul className="itin-offers">
                {leg.offers.map((offer) => (
                  <li key={offer.id}>
                    <span>{offer.title}</span>
                    <span className="itin-offers__links">
                      {(offer.links ?? []).map((l) => (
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
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {itinerary.length ? (
        <section className="itin-days">
          <div className="section-head">
            <p className="eyebrow">What you actually do</p>
            <h2>Day plan</h2>
          </div>
          <div className="itin-day-grid">
            {itinerary.map((day, i) => (
              <article key={day.title} className="itin-day">
                <span className="itin-day__num">Day {i + 1}</span>
                <h3>{day.title}</h3>
                <p>{withoutMeasurements(day.detail)}</p>
              </article>
            ))}
            <article className="itin-day itin-day--3d" aria-label="3D preview of the destination">
              {dest ? (
                <div className="scene3d">
                  <div className="scene3d__layer">
                    <Image src={dest.image} alt={`${dest.name} 3D preview`} fill sizes="(max-width: 700px) 100vw, 30vw" />
                  </div>
                  {dest.image === "/stock-v3/kedarnath-mandir.jpg" ? (
                    <div className="scene3d__badge">3D view · Kedarnath</div>
                  ) : (
                    <div className="scene3d__badge">3D view · {dest.name}</div>
                  )}
                </div>
              ) : null}
              <p className="muted small">Tilt-and-parallax preview. Drag-free: hover or tap to see the depth.</p>
            </article>
          </div>
        </section>
      ) : null}

      <section className="itin-costs">
        <div className="section-head">
          <p className="eyebrow">Before you book</p>
          <h2>What to settle first</h2>
        </div>
        <ul className="plan-notes">
          {(plan.checklist ?? []).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <ul className="plan-notes">
          {(plan.notes ?? []).map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>

      <section className="itin-refine">
        <div className="section-head">
          <p className="eyebrow">Change one thing</p>
          <h2>Refine this trip</h2>
        </div>
        <p className="muted">
          Rebuild the same route with different dates, another starting city or a different
          leg. Each choice opens the planner with this destination already filled in.
        </p>
        <ul className="itin-refine__links">
          <li>
            <Link className="btn btn--ghost btn--sm" href={`/plan?to=${plan.request.destination}`}>
              Change dates and nights
            </Link>
          </li>
          <li>
            <Link className="btn btn--ghost btn--sm" href={`/plan?to=${plan.request.destination}&mode=train`}>
              Try the train
            </Link>
          </li>
          <li>
            <Link className="btn btn--ghost btn--sm" href={`/plan?to=${plan.request.destination}&from=mumbai`}>
              Start from Mumbai
            </Link>
          </li>
        </ul>
        <AiSuggestions
          heading="Ask about this itinerary"
          note="The question opens in the assistant with this destination in the wording. The assistant answers only when its server key is configured."
          suggestions={[
            {
              label: "Why this order of stops?",
              prompt: `Explain why the ${plan.destinationName} itinerary orders the stops the way it does, and what I would change for a slower pace.`,
            },
            {
              label: "What should I confirm first?",
              prompt: `For a ${days}-day ${plan.destinationName} trip, which permits, documents and bookings should I confirm first on official sites?`,
            },
            {
              label: "Make it cheaper without inventing prices",
              prompt: `Which choices in a ${plan.destinationName} itinerary usually reduce cost, and where should I compare on official sites? Do not quote prices.`,
            },
          ]}
        />
      </section>

      <div className="itin-footer">
        <p>Keep this page bookmarked; the download is a printable copy of the same route.</p>
        <a className="btn btn--gold" href={`/api/itinerary/${plan.id}/download`}>
          Download itinerary
        </a>
      </div>
    </main>
  );
}
