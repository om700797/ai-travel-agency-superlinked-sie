"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { INDIA_STATES, WORLD_REGIONS } from "@/data/places";
import { TRAVEL_CATEGORIES } from "@/data/travelFor";
import { useLocaleContext } from "@/i18n/LocaleProvider";

type Chip = { key: string; href: string };

const CHIPS: Chip[] = [
  { key: "home.planChipHoneymoon", href: "/travel-for/honeymoon" },
  { key: "home.planChipCharDham", href: "/pilgrimages#pilgrimage-char-dham" },
  { key: "home.planChipSeniors", href: "/travel-for/seniors" },
  { key: "home.planChipFamily", href: "/travel-for/families" },
];

export function PlanMyTrip() {
  const { locale, t } = useLocaleContext();
  const router = useRouter();
  const [where, setWhere] = useState("");
  const [month, setMonth] = useState("");
  const [who, setWho] = useState("");
  const [hint, setHint] = useState("");

  const countries = useMemo(() => WORLD_REGIONS.flatMap((region) => region.countries), []);

  const monthLabel = useMemo(() => {
    if (!month) return "";
    const [year, m] = month.split("-").map(Number);
    if (!year || !m) return "";
    return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      month: "long",
      year: "numeric",
    }).format(new Date(year, m - 1, 1));
  }, [month, locale]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const target = where || (who ? `/travel-for/${who}` : "");
    if (!target) {
      setHint(t("home.planNeedPick"));
      return;
    }
    setHint("");
    router.push(target);
  };

  return (
    <section className="section home-plan" aria-labelledby="home-plan-title">
      <div className="shell">
        <div className="tf-rail__head home-plan__head">
          <h2 id="home-plan-title">{t("home.planTitle")}</h2>
          <p className="tf-rail__lede">{t("home.planLede")}</p>
        </div>

        <form className="home-pill" onSubmit={submit} noValidate>
          <label className="home-pill__field">
            <span className="home-pill__label">{t("home.planWhere")}</span>
            <span className="home-pill__control">
              <Icon name="pin" size={16} />
              <select
                className="home-pill__input"
                value={where}
                onChange={(event) => {
                  setWhere(event.target.value);
                  setHint("");
                }}
              >
                <option value="">{t("home.planWhereAny")}</option>
                <optgroup label={t("home.planWhereIndia")}>
                  {INDIA_STATES.map((state) => (
                    <option key={state.slug} value={`/india/${state.slug}`}>
                      {state.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t("home.planWhereWorld")}>
                  {countries.map((country) => (
                    <option key={country.slug} value={`/world/${country.slug}`}>
                      {country.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </span>
          </label>

          <label className="home-pill__field">
            <span className="home-pill__label">{t("home.planWhen")}</span>
            <span className="home-pill__control">
              <Icon name="calendar" size={16} />
              <input
                className="home-pill__input"
                type="month"
                value={month}
                onChange={(event) => {
                  setMonth(event.target.value);
                  setHint("");
                }}
                aria-describedby="home-plan-month-note"
                placeholder={t("home.planWhenHint")}
              />
            </span>
          </label>

          <label className="home-pill__field">
            <span className="home-pill__label">{t("home.planWho")}</span>
            <span className="home-pill__control">
              <Icon name="users" size={16} />
              <select
                className="home-pill__input"
                value={who}
                onChange={(event) => {
                  setWho(event.target.value);
                  setHint("");
                }}
              >
                <option value="">{t("home.planWhoAny")}</option>
                {TRAVEL_CATEGORIES.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {t(`travelFor.cat.${category.slug}.name`)}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <button className="home-pill__go btn btn--gold" type="submit">
            {t("home.planGo")} <Icon name="arrow" size={16} />
          </button>
        </form>

        <p className="home-plan__state" id="home-plan-month-note" aria-live="polite">
          {hint ? (
            <span className="home-plan__hint">{hint}</span>
          ) : monthLabel ? (
            t("home.planMonthNote", { month: monthLabel })
          ) : (
            t("home.planNote")
          )}
        </p>

        <div className="home-plan__chips">
          <span className="home-plan__chips-label">{t("home.planChipsLabel")}</span>
          <ul className="tf-rail__scroller">
            {CHIPS.map((chip) => (
              <li key={chip.href}>
                <Link className="tf-rail__chip" href={chip.href}>
                  <Icon name="compass" size={14} />
                  {t(chip.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
