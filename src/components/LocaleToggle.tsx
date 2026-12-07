"use client";

import { useLocaleContext } from "@/i18n/LocaleProvider";

export function LocaleToggle() {
  const { locale, t, setLocale } = useLocaleContext();
  const next = locale === "en" ? "hi" : "en";
  const label = locale === "en" ? t("lang.toHindi") : t("lang.toEnglish");

  return (
    <button
      type="button"
      className="lang-toggle"
      data-locale={locale}
      aria-label={`${t("lang.shortHi")} / ${t("lang.shortEn")} — ${label}`}
      title={label}
      onClick={() => setLocale(next)}
    >
      <span className={locale === "hi" ? "lang-toggle__part is-active" : "lang-toggle__part"}>
        {t("lang.shortHi")}
      </span>
      <span className="lang-toggle__sep" aria-hidden="true">
        /
      </span>
      <span className={locale === "en" ? "lang-toggle__part is-active" : "lang-toggle__part"}>
        {t("lang.shortEn")}
      </span>
    </button>
  );
}
