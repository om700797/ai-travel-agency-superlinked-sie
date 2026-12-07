"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { CURRENCY_LIST, DEFAULT_FROM, DEFAULT_TO, currencyName } from "@/data/currencies";
import { useLocaleContext } from "@/i18n/LocaleProvider";
import {
  convert,
  crossRate,
  fetchRates,
  formatAmount,
  formatRate,
  formatUpdatedAt,
  isFresh,
  readCachedRates,
  writeCachedRates,
  type RateTable,
} from "@/lib/rates";

type Status = "idle" | "loading" | "ready" | "error";

function CurrencyPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
}) {
  const { t } = useLocaleContext();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return CURRENCY_LIST;
    return CURRENCY_LIST.filter(
      (currency) =>
        currency.code.toLowerCase().includes(needle) ||
        currency.name.toLowerCase().includes(needle),
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (code: string) => {
    onChange(code);
    setOpen(false);
    setQuery("");
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, matches.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const pick = matches[active] ?? matches[0];
      if (pick) choose(pick.code);
    }
  };

  return (
    <div className="fx-picker" ref={rootRef}>
      <span className="fx-picker__label" id={`${uid}-label`}>
        {label}
      </span>
      <button
        type="button"
        className="fx-picker__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${uid}-label ${uid}-value`}
        onClick={() => {
          setOpen((current) => !current);
          setQuery("");
          setActive(0);
        }}
      >
        <span className="fx-picker__code" id={`${uid}-value`}>
          {value}
        </span>
        <span className="fx-picker__name">{currencyName(value)}</span>
        <Icon name="chevron" size={14} />
      </button>

      {open ? (
        <div className="fx-picker__menu">
          <input
            ref={searchRef}
            type="search"
            className="fx-picker__search"
            value={query}
            placeholder={t("fx.searchPlaceholder")}
            aria-label={t("fx.searchAria", { label })}
            aria-controls={`${uid}-list`}
            autoComplete="off"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onSearchKeyDown}
          />
          <ul className="fx-picker__list" id={`${uid}-list`} role="listbox" aria-label={label}>
            {matches.map((currency, index) => (
              <li
                key={currency.code}
                role="option"
                aria-selected={currency.code === value}
                className={
                  index === active ? "fx-picker__option is-active" : "fx-picker__option"
                }
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(currency.code)}
              >
                <span className="fx-picker__code">{currency.code}</span>
                <span className="fx-picker__name">{currency.name}</span>
              </li>
            ))}
            {matches.length === 0 ? (
              <li className="fx-picker__empty" role="presentation">
                No currency found
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function CurrencyConverter() {
  const { t } = useLocaleContext();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [table, setTable] = useState<RateTable | null>(null);
  const [amountText, setAmountText] = useState("1");
  const [from, setFrom] = useState(DEFAULT_FROM);
  const [to, setTo] = useState(DEFAULT_TO);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const panelId = useId();

  useEffect(() => {
    mountedRef.current = true;
    const cached = readCachedRates();
    if (cached) {
      setTable(cached);
      setStatus("ready");
    }
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async (force = false) => {
    const cached = readCachedRates();
    if (!force && isFresh(cached)) {
      setTable(cached);
      setStatus("ready");
      return;
    }
    setStatus("loading");
    try {
      const fresh = await fetchRates();
      if (!mountedRef.current) return;
      writeCachedRates(fresh);
      setTable(fresh);
      setStatus("ready");
    } catch {
      if (!mountedRef.current) return;
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (open && status === "idle") void load();
  }, [open, status, load]);

  // On phones the panel is a sheet over the page; mark the page behind it so
  // it is hidden and inert there (CSS only applies the rule under 640px).
  useEffect(() => {
    document.documentElement.classList.toggle("fx-sheet", open);
    return () => document.documentElement.classList.remove("fx-sheet");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (popRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  const amount = amountText.trim() === "" ? Number.NaN : Number(amountText.replace(/,/g, ""));
  const rate = table ? crossRate(table, from, to) : null;
  const converted = table && Number.isFinite(amount) ? convert(table, amount, from, to) : null;
  const updated = table ? formatUpdatedAt(table.updatedAtUtc) : "";

  return (
    <div className="fx">
      <button
        ref={triggerRef}
        type="button"
        className="fx-trigger"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={t("fx.label")}
        onClick={() => {
          setOpen((current) => !current);
          if (!open) void load();
        }}
      >
        <span className="fx-trigger__icon" aria-hidden="true">
          <Icon name="swap" size={16} />
        </span>
        <span className="fx-trigger__label">{t("fx.label")}</span>
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="fx-scrim"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <div ref={popRef} className="fx-pop" id={panelId} role="dialog" aria-label={t("fx.title")}>
            <div className="fx-pop__head">
              <h2 className="fx-pop__title">{t("fx.title")}</h2>
              <button
                type="button"
                className="fx-pop__close"
                aria-label={t("fx.close")}
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="fx-field">
              <label htmlFor={`${panelId}-amount`}>{t("fx.amount")}</label>
              <input
                id={`${panelId}-amount`}
                className="fx-amount"
                type="text"
                inputMode="decimal"
                value={amountText}
                autoComplete="off"
                onChange={(event) => setAmountText(event.target.value.replace(/[^0-9.,]/g, ""))}
              />
            </div>

            <div className="fx-row">
              <CurrencyPicker label={t("fx.from")} value={from} onChange={setFrom} />
              <button
                type="button"
                className="fx-swap"
                aria-label={t("fx.swap", { from, to })}
                onClick={() => {
                  setFrom(to);
                  setTo(from);
                }}
              >
                <Icon name="swap" size={16} />
              </button>
              <CurrencyPicker label={t("fx.to")} value={to} onChange={setTo} />
            </div>

            <div className="fx-out" aria-live="polite">
              {status === "error" ? (
                <div className="fx-error" role="alert">
                  <p>{t("fx.error")}</p>
                  <button type="button" className="fx-retry" onClick={() => void load(true)}>
                    {t("fx.retry")}
                  </button>
                </div>
              ) : status === "ready" && table ? (
                <>
                  <p className="fx-rate">
                    <span className="fx-live">{t("fx.live")}</span>
                    <span>
                      1 {from} = {rate === null ? "—" : formatRate(rate)} {to}
                    </span>
                  </p>
                  <p className="fx-result">
                    {Number.isFinite(amount) ? formatAmount(amount, from) : "—"} ={" "}
                    {converted === null ? "—" : formatAmount(converted, to)}
                  </p>
                  {updated ? (
                    <p className="fx-updated">
                      {t("fx.updated", { date: updated })}
                      <button
                        type="button"
                        className="fx-refresh"
                        aria-label={t("fx.refresh")}
                        title={t("fx.refresh")}
                        onClick={() => void load(true)}
                      >
                        <Icon name="refresh" size={13} />
                      </button>
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="fx-loading">{t("fx.loading")}</p>
              )}
            </div>

            <div className="fx-fineprint">
              <p className="fx-note">{t("fx.note1")}</p>
              <p className="fx-note">{t("fx.note2")}</p>
              <p className="fx-credit">
                <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">
                  {t("fx.credit")}
                </a>
              </p>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}