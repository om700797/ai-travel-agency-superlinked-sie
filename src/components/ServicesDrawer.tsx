"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { MoreBusSites } from "@/components/MoreBusSites";
import { SERVICE_GROUPS } from "@/data/services";
import { useLocaleContext } from "@/i18n/LocaleProvider";

type Props = {
  open: boolean;
  onClose: () => void;
};

const DIRECTORY_PATHS: Record<string, string> = {
  cab: "/cars#cab-directory",
  flights: "/flights#flight-directory",
  hotels: "/hotels#hotel-directory",
  train: "/trains#train-directory",
};

export function ServicesDrawer({ open, onClose }: Props) {
  const { t } = useLocaleContext();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("services-open");
    const background = Array.from(
      document.querySelectorAll<HTMLElement>(".site-header, main, .site-footer"),
    );
    const previousInert = background.map((element) => element.inert);
    background.forEach((element) => {
      element.inert = true;
    });
    closeRef.current?.focus();

    const focusable = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.offsetParent !== null);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const inside = active ? panelRef.current?.contains(active) : false;
      if (event.shiftKey && (!inside || active === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || active === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove("services-open");
      background.forEach((element, index) => {
        element.inert = previousInert[index];
      });
      window.removeEventListener("keydown", onKeyDown);
      if (previouslyFocused?.isConnected && previouslyFocused.offsetParent !== null) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  const groupText = (key: string, field: "label" | "note", fallback: string) => {
    const messageKey = `services.group.${key}.${field}`;
    const message = t(messageKey);
    return message === messageKey ? fallback : message;
  };

  if (!mounted || !open) return null;

  const portalTarget = document.getElementById("services-root") ?? document.body;

  return createPortal(
    <div className="services-drawer is-open">
      <button
        type="button"
        className="services-drawer__backdrop"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        ref={panelRef}
        className="services-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("services.dialogLabel")}
      >
        <div className="services-drawer__head">
          <div>
            <p className="eyebrow">{t("services.eyebrow")}</p>
            <h2>{t("services.title")}</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="services-drawer__close"
            aria-label={t("services.close")}
            onClick={onClose}
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="services-drawer__body">
          <Link className="services-drawer__guide" href="/plan" onClick={onClose}>
            <span>{t("services.planLink")}</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link className="services-drawer__guide" href="/guide" onClick={onClose}>
            <span>{t("services.guideLink")}</span>
            <span aria-hidden="true">→</span>
          </Link>
          {SERVICE_GROUPS.map((group) => (
            <section key={group.key} className="services-group" aria-labelledby={`svc-${group.key}`}>
              <div className="services-group__title">
                <span className="services-group__icon" data-icon={group.icon} aria-hidden="true">
                  <Icon name={group.icon} size={16} />
                </span>
                <h3 id={`svc-${group.key}`}>{groupText(group.key, "label", group.label)}</h3>
              </div>
              <p className="services-group__note">{groupText(group.key, "note", group.note)}</p>

              {group.countries.map((country) => (
                <div key={country.country} className="services-country">
                  <h4>{country.country}</h4>
                  <ul>
                    {country.links.map((link) => (
                      <li key={`${country.country}-${link.name}-${link.url}`}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${link.name} — opens in a new tab`}
                        >
                          <span className="services-link__name">{link.name}</span>
                          <Icon name="arrow" size={13} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {group.key === "bus" ? <MoreBusSites headingLevel={3} /> : null}
              {group.key === "cab" ||
              group.key === "flights" ||
              group.key === "hotels" ||
              group.key === "train" ? (
                <a
                  className="services-drawer__guide services-group__directory"
                  href={DIRECTORY_PATHS[group.key]}
                  onClick={onClose}
                >
                  <span>{t(`${group.key}.directory.drawerLink`)}</span>
                  <span aria-hidden="true">→</span>
                </a>
              ) : null}
            </section>
          ))}
          <Link
            className="services-drawer__guide services-group__directory"
            href="/packages#package-directory"
            onClick={onClose}
          >
            <span>{t("packages.directory.drawerLink")}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <p className="services-drawer__foot">{t("services.foot")}</p>
      </aside>
    </div>,
    portalTarget,
  );
}
