import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { TRAVEL_CATEGORIES } from "@/data/travelFor";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("travelFor.title"),
    description: t("travelFor.lede"),
  };
}

export default async function TravelForPage() {
  const { t } = await getT();

  return (
    <main className="places-page tf-page">
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("places.breadcrumb")}>
            <Link href="/">{t("places.home")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{t("header.travelFor")}</span>
          </nav>
          <p className="eyebrow" style={{ marginTop: "var(--s-4)" }}>
            {t("travelFor.eyebrow")}
          </p>
          <h1>{t("travelFor.title")}</h1>
          <p className="lede">{t("travelFor.lede")}</p>
          <p className="pilgrim-disclaimer">{t("travelFor.disclaimer")}</p>
        </div>
      </section>

      <section className="section tf-index" aria-labelledby="tf-index-title">
        <div className="shell">
          <header className="tf-head">
            <h2 id="tf-index-title">{t("travelFor.listLabel")}</h2>
            <span className="pilgrim-faith__rule" aria-hidden="true" />
          </header>
          <ul className="tf-grid">
            {TRAVEL_CATEGORIES.map((category) => (
              <li key={category.slug}>
                <Link className="tf-card" href={`/travel-for/${category.slug}`}>
                  <span className="tf-card__icon" aria-hidden="true">
                    <Icon name={category.icon} size={18} />
                  </span>
                  <span className="tf-card__name">{t(`travelFor.cat.${category.slug}.name`)}</span>
                  <span className="tf-card__tag">{t(`travelFor.cat.${category.slug}.tagline`)}</span>
                  <span className="tf-card__go">
                    {t("travelFor.openCategory")}
                    <Icon name="arrow" size={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
