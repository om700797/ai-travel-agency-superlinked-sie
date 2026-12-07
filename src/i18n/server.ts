import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, createTranslator, isLocale, type Locale, type TFunction } from "@/i18n";

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getT(): Promise<{ locale: Locale; t: TFunction }> {
  const locale = await getLocale();
  return { locale, t: createTranslator(locale) };
}

/** Translation helper for server components that already know the locale. */
export function serverT(locale: Locale): TFunction {
  return createTranslator(locale);
}
