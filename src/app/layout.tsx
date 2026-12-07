import type { Metadata } from "next";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/fraunces/latin-400.css";
import "@fontsource/fraunces/latin-400-italic.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource-variable/inter-tight/wght.css";
import "@fontsource/noto-sans-devanagari/devanagari-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-600.css";
import "./globals.css";
import "./console.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { getLocale } from "@/i18n/server";
import { createTranslator } from "@/i18n";

export const metadata: Metadata = {
  title: {
    default: "AI Travel Agency — Chardham, honeymoons, student treks and job trips",
    template: "%s · AI Travel Agency",
  },
  description:
    "India and world travel for every traveller type: Chardham yatra, honeymoons, family holidays, student treks, solo routes, group tours and Dubai job moves. Plan the trip here, then book on each provider's official site.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <LocaleProvider initialLocale={locale}>
          <a className="skip-link" href="#main">
            {t("header.skip")}
          </a>
          <div id="services-root" />
          <div id="ai-root" />
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </LocaleProvider>
      </body>
    </html>
  );
}
