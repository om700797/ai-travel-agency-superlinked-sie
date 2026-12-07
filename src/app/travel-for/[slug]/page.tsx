import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { TRAVEL_CATEGORIES, resolvedPicks, travelCategoryBySlug } from "@/data/travelFor";
import { getT } from "@/i18n/server";

type CategoryPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return TRAVEL_CATEGORIES.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = travelCategoryBySlug(slug);
  if (!category) return { title: "Traveller guide not found" };
  const { t } = await getT();
  return {
    title: `${t(`travelFor.cat.${category.slug}.name`)} — ${t("travelFor.shortTitle")}`,
    description: t(`travelFor.cat.${category.slug}.tagline`),
  };
}

export default async function TravelCategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = travelCategoryBySlug(slug);
  if (!category) notFound();

  const { t } = await getT();
  const picks = resolvedPicks(category);
  const name = t(`travelFor.cat.${category.slug}.name`);

  return (
    <main className="places-page tf-page">
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("places.breadcrumb")}>
            <Link href="/">{t("places.home")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <Link href="/travel-for">{t("header.travelFor")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{name}</span>
          </nav>
          <p className="eyebrow tf-guide__eyebrow" style={{ marginTop: "var(--s-4)" }}>
            <Icon name={category.icon} size={14} />
            {t("travelFor.categoryLabel")}
          </p>
          <h1>{name}</h1>
          <p className="lede">{t(`travelFor.cat.${category.slug}.tagline`)}</p>
        </div>
      </section>

      <section className="section tf-guide" aria-labelledby="tf-tips-title">
        <div className="shell">
          <div className="tf-guide__grid">
            <div className="tf-guide__tips">
              <header className="tf-head">
                <h2 id="tf-tips-title">{t("travelFor.planningLabel")}</h2>
                <span className="pilgrim-faith__rule" aria-hidden="true" />
              </header>
              <ul className="tf-tips">
                {[0, 1, 2].map((index) => (
                  <li key={index}>
                    <span className="tf-tips__mark" aria-hidden="true" />
                    {t(`travelFor.cat.${category.slug}.tip.${index}`)}
                  </li>
                ))}
              </ul>
            </div>

            {category.insurance ? (
              <aside className="tf-ins" aria-labelledby="tf-ins-title">
                <h3 id="tf-ins-title">
                  <Icon name="shield" size={16} />
                  {t("travelFor.insuranceTitle")}
                </h3>
                <p>{t(`travelFor.cat.${category.slug}.insurance`)}</p>
                <Link className="tf-ins__link" href="/insurance">
                  {t("travelFor.insuranceLink")}
                  <Icon name="arrow" size={14} />
                </Link>
              </aside>
            ) : null}
          </div>
        </div>
      </section>

      {category.planSteps ? (
        <section className="section tf-plan" aria-labelledby="tf-plan-title">
          <div className="shell">
            <header className="tf-head">
              <h2 id="tf-plan-title">{t("travelFor.planLabel")}</h2>
              <span className="pilgrim-faith__rule" aria-hidden="true" />
            </header>
            <ol className="tf-plan__list">
              {Array.from({ length: category.planSteps }, (_, index) => (
                <li key={index}>
                  <span className="tf-plan__mark" aria-hidden="true">
                    <Icon name="check" size={13} />
                  </span>
                  <span className="tf-plan__body">
                    <span className="tf-plan__day">{t("travelFor.planStep", { number: index + 1 })}</span>
                    {t(`travelFor.cat.${category.slug}.plan.${index}`)}
                  </span>
                </li>
              ))}
            </ol>
            <p className="tf-plan__note">{t("travelFor.planNote")}</p>
          </div>
        </section>
      ) : null}

      <section className="section tf-picks-section" aria-labelledby="tf-picks-title">
        <div className="shell">
          <header className="tf-head">
            <h2 id="tf-picks-title">{t("travelFor.picksLabel")}</h2>
            <span className="pilgrim-faith__rule" aria-hidden="true" />
          </header>
          <ol className="tf-picks">
            {picks.map((pick, index) => (
              <li className="tf-pick" key={pick.key}>
                <span className="tf-pick__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="tf-pick__body">
                  <div className="tf-pick__top">
                    <h3 className="tf-pick__name">
                      <Link href={pick.href}>{pick.name}</Link>
                    </h3>
                    <span className="tf-pick__loc">
                      <Icon name="pin" size={13} />
                      {pick.location}
                    </span>
                  </div>
                  <p className="tf-pick__why">{pick.why}</p>
                  <p className="tf-pick__desc">{pick.description}</p>
                  <div className="tf-pick__links">
                    <Link className="tf-pick__link" href={pick.href}>
                      {t("travelFor.openPlace")}
                      <Icon name="chevron" size={12} style={{ transform: "rotate(-90deg)" }} />
                    </Link>
                    {pick.officialUrl ? (
                      <a
                        className="tf-pick__official"
                        href={pick.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${pick.name} — ${t("places.officialSite")}`}
                      >
                        <Icon name="arrow" size={15} />
                      </a>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <Link className="tf-back" href="/travel-for">
            <Icon name="chevron" size={14} style={{ transform: "rotate(90deg)" }} />
            {t("travelFor.allCategories")}
          </Link>
        </div>
      </section>
    </main>
  );
}
