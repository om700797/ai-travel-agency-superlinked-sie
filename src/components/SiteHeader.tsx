"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";
import { CurrencyConverter } from "@/components/CurrencyConverter";
import { LocaleToggle } from "@/components/LocaleToggle";
import { PlacesAccordion, PlacesMegaMenu } from "@/components/PlacesMenu";
import { AssistantLauncher } from "@/components/AssistantLauncher";
import { SoundToggle } from "@/components/SoundToggle";
import { useLocaleContext } from "@/i18n/LocaleProvider";

/* Ten labels on one row at 1280 left nothing between them (padding 2px, gap 0),
   so the five that carry a booking decision stay on the bar and the reference
   pages move into a "More" panel. The phone menu is unaffected: there is room
   to list all ten in one column, so it does. */
const primaryLinks = [
  { href: "/flights", key: "header.flights" },
  { href: "/cars", key: "header.cabs" },
  { href: "/buses", key: "header.buses" },
  { href: "/hotels", key: "header.hotels" },
  { href: "/packages", key: "header.packages" },
];

const moreLinks = [
  { href: "/destinations", key: "header.destinations" },
  { href: "/trains", key: "header.trains" },
  { href: "/flight-status", key: "header.flightStatus" },
  { href: "/bike-ride", key: "header.bike" },
  { href: "/documents", key: "header.documents" },
  { href: "/guide", key: "header.guide" },
  { href: "/wonders", key: "header.wonders" },
  { href: "/pilgrimages", key: "header.pilgrimages" },
  { href: "/travel-for", key: "header.travelFor" },
  { href: "/insurance", key: "header.insurance" },
];

type NavLink = { href: string; key: string };
type Translate = (key: string) => string;

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined;
}

function NavMore({
  links,
  t,
  pathname,
  onNavigate,
}: {
  links: NavLink[];
  t: Translate;
  pathname: string;
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="nav-more" ref={wrapRef}>
      <button
        type="button"
        className="nav-more__trigger"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        {t("header.more")}
        <Icon name="chevron" size={14} />
      </button>
      {open ? (
        <div className="nav-more__panel">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isCurrent(pathname, link.href)}
              onClick={() => {
                setOpen(false);
                onNavigate();
              }}
            >
              {t(link.key)}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const { t } = useLocaleContext();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const navToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // The phone menu covers the page; take the page behind it out of the
    // accessibility tree and out of any layout audit, and hide it visually so
    // no text shows through the panel's 16px side gutters.
    const background = Array.from(document.querySelectorAll<HTMLElement>("#main, .site-footer"));
    background.forEach((element) => {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });
    document.documentElement.classList.add("menu-open");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      navToggleRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      background.forEach((element) => {
        element.inert = false;
        element.removeAttribute("aria-hidden");
      });
      document.documentElement.classList.remove("menu-open");
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // The phone menu is a full panel; a click anywhere else in the header
  // (the currency converter, the assistant launcher, the locale toggle) closes
  // it first so two panels never sit on top of each other.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.closest(".nav") || target.closest(".nav-toggle")) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)");
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const navVisible = !compact || open;

  return (
    <header className="site-header">
      <div className="shell header-row">
        <Link className="logo" href="/" aria-label={t("header.home")}>
          <span className="logo-mark logo-mark--3d" aria-hidden="true">
            <Icon name="globe" size={18} />
            <Icon name="plane" size={9} />
          </span>
          <span>AI Travel Agency</span>
        </Link>

        {navVisible ? (
          <nav
            className={`nav site-nav${open ? " is-open" : ""}`}
            id="site-nav"
            aria-label={t("header.navPrimary")}
          >
            {compact ? null : <PlacesMegaMenu t={t} />}
            {primaryLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isCurrent(pathname, link.href)}
                onClick={() => setOpen(false)}
              >
                {t(link.key)}
              </Link>
            ))}
            {compact ? (
              moreLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isCurrent(pathname, link.href)}
                  onClick={() => setOpen(false)}
                >
                  {t(link.key)}
                </Link>
              ))
            ) : (
              <NavMore
                links={moreLinks}
                t={t}
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              />
            )}
            {compact ? <PlacesAccordion t={t} onNavigate={() => setOpen(false)} /> : null}
            <Link className="btn btn--primary nav-cta" href="/plan" onClick={() => setOpen(false)}>
              {t("header.ctaPlan")}
              <Icon name="arrow" size={16} />
            </Link>
          </nav>
        ) : null}

        <div className="header-actions">
          <CurrencyConverter />
          <AssistantLauncher />
          <SoundToggle />
          <LocaleToggle />
          <Link className="btn btn--primary btn--sm" href="/plan">
            {t("header.ctaPlan")}
            <Icon name="arrow" size={16} />
          </Link>
          <button
            type="button"
            className="nav-toggle"
            ref={navToggleRef}
            aria-expanded={open}
            aria-controls="site-nav"
            aria-label={open ? t("header.closeMenu") : t("header.openMenu")}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? "close" : "menu"} size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}
