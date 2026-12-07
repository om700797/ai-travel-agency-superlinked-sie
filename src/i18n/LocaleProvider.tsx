"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  createTranslator,
  type Locale,
  type TFunction,
} from "@/i18n";

type LocaleContextValue = {
  locale: Locale;
  t: TFunction;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

const persist = (locale: Locale) => {
  try {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* storage blocked — the cookie is best effort, the session still works */
  }
};

export function LocaleProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const pending = useRef<Locale | null>(null);

  const setLocale = useCallback(
    (next: Locale) => {
      if (!LOCALES.includes(next)) return;
      pending.current = next;
      persist(next);
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
      }
      setLocaleState(next);
      router.refresh();
    },
    [router],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, t: createTranslator(locale), setLocale }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocaleContext(): LocaleContextValue {
  const value = useContext(LocaleContext);
  return (
    value ?? {
      locale: DEFAULT_LOCALE,
      t: createTranslator(DEFAULT_LOCALE),
      setLocale: () => {},
    }
  );
}
