"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { INDIA_STATES, WORLD_REGIONS } from "@/data/places";
import type { TFunction } from "@/i18n";

type MenuProps = {
  t: TFunction;
  onNavigate?: () => void;
};

/* Desktop: two triggers that open a mega panel. The panel lists countries
   (grouped by region) and, under each, their cities — each city jumps to the
   city block on that country's page. India lists states, and each state opens
   its own page, so the drill-down continues there. */

export function PlacesMegaMenu({ t, onNavigate }: MenuProps) {
  const [open, setOpen] = useState<"world" | "india" | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const go = () => {
    setOpen(null);
    onNavigate?.();
  };

  return (
    <div className="places-menu" ref={rootRef}>
      <button
        type="button"
        className="nav-places-trigger"
        aria-expanded={open === "world"}
        aria-controls="places-world-panel"
        onClick={() => setOpen(open === "world" ? null : "world")}
      >
        {t("header.world")}
        <Icon name="chevron" size={14} />
      </button>
      <button
        type="button"
        className="nav-places-trigger"
        aria-expanded={open === "india"}
        aria-controls="places-india-panel"
        onClick={() => setOpen(open === "india" ? null : "india")}
      >
        {t("header.india")}
        <Icon name="chevron" size={14} />
      </button>

      {open === "world" && (
        <div className="places-mega" id="places-world-panel" role="group" aria-label={t("header.world")}>
          <div className="places-mega__top">
            <Link href="/world" onClick={go}>
              {t("places.menuAllWorld")}
              <Icon name="arrow" size={16} />
            </Link>
            <p>{t("places.worldLede")}</p>
          </div>
          <div className="places-mega__cols">
            {WORLD_REGIONS.map((region) => (
              <div key={region.slug} className="places-mega__col">
                <p className="places-mega__region">{region.name}</p>
                <ul>
                  {region.countries.map((country) => (
                    <li key={country.slug}>
                      <Link href={`/world/${country.slug}`} onClick={go}>
                        {country.name}
                      </Link>
                      <span className="places-mega__cities">
                        {country.cities.map((city) => (
                          <Link key={city.slug} href={`/world/${country.slug}#city-${city.slug}`} onClick={go}>
                            {city.name}
                          </Link>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {open === "india" && (
        <div
          className="places-mega places-mega--india"
          id="places-india-panel"
          role="group"
          aria-label={t("header.india")}
        >
          <div className="places-mega__top">
            <Link href="/india" onClick={go}>
              {t("places.menuAllIndia")}
              <Icon name="arrow" size={16} />
            </Link>
            <p>{t("places.indiaLede")}</p>
          </div>
          <div className="places-mega__cols places-mega__cols--india">
            {INDIA_STATES.map((state) => (
              <div key={state.slug} className="places-mega__col">
                <p className="places-mega__region">
                  <Link href={`/india/${state.slug}`} onClick={go}>
                    {state.name}
                  </Link>
                </p>
                <ul>
                  {state.cities.map((city) => (
                    <li key={city.slug}>
                      <Link href={`/india/${state.slug}/${city.slug}`} onClick={go}>
                        {city.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* Phone: the same two trees as native accordions, one level at a time. A
   country/state row opens its cities; a city is a link to its page. */

export function PlacesAccordion({ t, onNavigate }: MenuProps) {
  return (
    <div className="places-acc">
      <details className="places-acc__group">
        <summary>
          {t("header.world")}
          <Icon name="chevron" size={16} />
        </summary>
        <div className="places-acc__body">
          <Link className="places-acc__all" href="/world" onClick={onNavigate}>
            {t("places.menuAllWorld")}
          </Link>
          {WORLD_REGIONS.map((region) => (
            <div key={region.slug} className="places-acc__region">
              <p>{region.name}</p>
              {region.countries.map((country) => (
                <details key={country.slug} className="places-acc__sub">
                  <summary>
                    {country.name}
                    <Icon name="chevron" size={14} />
                  </summary>
                  <div className="places-acc__links">
                    <Link href={`/world/${country.slug}`} onClick={onNavigate}>
                      {country.name} — {t("places.countCities", { count: country.cities.length })}
                    </Link>
                    {country.cities.map((city) => (
                      <Link key={city.slug} href={`/world/${country.slug}#city-${city.slug}`} onClick={onNavigate}>
                        {city.name}
                      </Link>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          ))}
        </div>
      </details>

      <details className="places-acc__group">
        <summary>
          {t("header.india")}
          <Icon name="chevron" size={16} />
        </summary>
        <div className="places-acc__body">
          <Link className="places-acc__all" href="/india" onClick={onNavigate}>
            {t("places.menuAllIndia")}
          </Link>
          {INDIA_STATES.map((state) => (
            <details key={state.slug} className="places-acc__sub">
              <summary>
                {state.name}
                <Icon name="chevron" size={14} />
              </summary>
              <div className="places-acc__links">
                <Link href={`/india/${state.slug}`} onClick={onNavigate}>
                  {state.name} — {t("places.countCities", { count: state.cities.length })}
                </Link>
                {state.cities.map((city) => (
                  <Link key={city.slug} href={`/india/${state.slug}/${city.slug}`} onClick={onNavigate}>
                    {city.name}
                  </Link>
                ))}
              </div>
            </details>
          ))}
        </div>
      </details>
    </div>
  );
}
