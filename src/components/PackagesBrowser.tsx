"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "@/data/fixtures";
import { PackageCard } from "@/components/PackageCard";
import { Icon } from "@/components/Icon";
import type { Region, TravelPackage } from "@/lib/types";

type Status = "loading" | "ready" | "error";
type SortKey = "recommended" | "nights-asc" | "nights-desc";

export function PackagesBrowser({
  initialCategory,
  initialQuery,
  initialRegion,
}: {
  initialCategory?: string;
  initialQuery?: string;
  initialRegion?: string;
}) {
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState(initialQuery ?? "");
  const [category, setCategory] = useState(
    CATEGORIES.some((item) => item.slug === initialCategory) ? (initialCategory as string) : "all",
  );
  const [region, setRegion] = useState<"All" | Region>(
    initialRegion === "India" || initialRegion === "World" ? initialRegion : "All",
  );
  const [sort, setSort] = useState<SortKey>("recommended");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");

    fetch("/api/packages", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Request failed");
        return response.json();
      })
      .then((data: { packages?: TravelPackage[] }) => {
        setPackages(data.packages ?? []);
        setStatus("ready");
      })
      .catch((error: Error) => {
        if (error.name !== "AbortError") setStatus("error");
      });

    return () => controller.abort();
  }, [attempt]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = packages.filter((pkg) => {
      if (category !== "all" && !pkg.categories.includes(category)) return false;
      if (region !== "All" && pkg.region !== region) return false;
      if (needle) {
        const haystack = `${pkg.title} ${pkg.destination} ${pkg.startCity} ${pkg.summary} ${pkg.categories.join(" ")}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    switch (sort) {
      case "nights-asc":
        return list.sort((a, b) => a.nights - b.nights);
      case "nights-desc":
        return list.sort((a, b) => b.nights - a.nights);
      default:
        return list;
    }
  }, [packages, category, region, query, sort]);

  const activeCount =
    (category !== "all" ? 1 : 0) + (region !== "All" ? 1 : 0) + (query.trim() ? 1 : 0);

  function clearAll() {
    setCategory("all");
    setRegion("All");
    setQuery("");
    setSort("recommended");
  }

  const hasFilters = activeCount > 0;

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category !== "all") params.set("category", category);
    if (region !== "All") params.set("region", region);
    if (sort !== "recommended") params.set("sort", sort);
    const search = params.toString();
    const next = `${window.location.pathname}${search ? `?${search}` : ""}`;
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [query, category, region, sort]);

  return (
    <div className="browse-wrap">
      <form
        className="browse-search"
        role="search"
        aria-label="Search packages"
        onSubmit={(event) => {
          event.preventDefault();
          document.getElementById("results-heading")?.focus();
        }}
      >
        <label className="filter-label" htmlFor="pkg-search">
          Search
        </label>
        <div className="search-field">
          <Icon name="compass" size={17} />
          <input
            id="pkg-search"
            name="q"
            type="search"
            value={query}
            placeholder="Destination or trip name"
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </form>

      <aside
        className={`filters ${filtersOpen ? "is-open" : ""}`}
        id="filters-panel"
        aria-label="Filter packages"
      >
        <div className="filters-head">
          <h2>Filters</h2>
          {hasFilters ? (
            <button type="button" className="reset-btn" onClick={clearAll}>
              Clear all
            </button>
          ) : null}
        </div>

        <div className="filter-group">
          <h3>Where</h3>
          <div className="chip-list">
            {(["All", "India", "World"] as const).map((item) => (
              <button
                key={item}
                type="button"
                className="chip"
                aria-pressed={region === item}
                onClick={() => setRegion(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h3>Traveller type</h3>
          <div className="chip-list">
            <button
              type="button"
              className="chip"
              aria-pressed={category === "all"}
              onClick={() => setCategory("all")}
            >
              All types
            </button>
            {CATEGORIES.map((item) => (
              <button
                key={item.slug}
                type="button"
                className="chip"
                aria-pressed={category === item.slug}
                onClick={() => setCategory(item.slug)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="pkg-sort">
            Sort
          </label>
          <select
            id="pkg-sort"
            className="select"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
          >
            <option value="recommended">Recommended</option>
            <option value="nights-asc">Duration: shortest first</option>
            <option value="nights-desc">Duration: longest first</option>
          </select>
        </div>
      </aside>

      <section aria-labelledby="results-heading">
        <div className="results-bar">
          <p className="results-count" id="results-heading" aria-live="polite" tabIndex={-1}>
            {status === "ready" ? (
              <>
                <strong>{filtered.length}</strong> of {packages.length} packages
                {category !== "all"
                  ? ` · ${CATEGORIES.find((item) => item.slug === category)?.name ?? category}`
                  : ""}
              </>
            ) : status === "loading" ? (
              "Loading packages…"
            ) : (
              "Packages unavailable"
            )}
          </p>
          <button
            type="button"
            className="chip mobile-filter-toggle"
            aria-expanded={filtersOpen}
            aria-controls="filters-panel"
            onClick={() => setFiltersOpen((value) => !value)}
          >
            <Icon name="compass" size={16} />
            Filters{activeCount > 0 ? ` (${activeCount})` : ""}
          </button>
        </div>

        {status === "loading" ? (
          <div className="skeleton-grid" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div className="sk-card" key={item}>
                <div className="sk sk-media" />
                <div className="sk-body">
                  <div className="sk sk-line w40" />
                  <div className="sk sk-line w90" />
                  <div className="sk sk-line w70" />
                  <div className="sk sk-line w40" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="state-box error-state" role="alert">
            <span className="ico">
              <Icon name="alert" size={22} />
            </span>
            <h3>Packages did not load</h3>
            <p>The catalogue could not be fetched. Check your connection and try again.</p>
            <button type="button" className="btn btn--dark" onClick={() => setAttempt((value) => value + 1)}>
              Try again
              <Icon name="arrow" size={16} />
            </button>
          </div>
        ) : null}

        {status === "ready" && filtered.length === 0 ? (
          <div className="state-box">
            <span className="ico">
              <Icon name="compass" size={22} />
            </span>
            <h3>No trips match that combination</h3>
            <p>
              Try a different traveller type or search a nearby destination. Our desk can also build a
              custom route.
            </p>
            {hasFilters ? (
              <button type="button" className="btn btn--dark" onClick={clearAll}>
                Clear filters
              </button>
            ) : null}
          </div>
        ) : null}

        {status === "ready" && filtered.length > 0 ? (
          <div className="pkg-grid">
            {filtered.map((pkg) => (
              <PackageCard pkg={pkg} key={pkg.slug} />
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
