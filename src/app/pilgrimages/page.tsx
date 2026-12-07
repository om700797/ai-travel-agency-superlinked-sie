import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { ACTIVE_FAITHS, pilgrimagesByFaith } from "@/data/pilgrimages";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("pilgrimages.title"),
    description: t("pilgrimages.lede"),
  };
}

export default async function PilgrimagesPage() {
  const { t } = await getT();

  return (
    <main className="places-page pilgrim-page">
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("places.breadcrumb")}>
            <Link href="/">{t("places.home")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{t("header.pilgrimages")}</span>
          </nav>
          <p className="eyebrow" style={{ marginTop: "var(--s-4)" }}>
            {t("pilgrimages.eyebrow")}
          </p>
          <h1>{t("pilgrimages.title")}</h1>
          <p className="lede">{t("pilgrimages.lede")}</p>
          <p className="pilgrim-disclaimer">{t("pilgrimages.disclaimer")}</p>
        </div>
      </section>

      {ACTIVE_FAITHS.map((faith) => (
        <section className="section pilgrim-faith" key={faith}>
          <div className="shell">
            <header className="pilgrim-faith__head">
              <h2>{t(`pilgrimages.faith.${faith}`)}</h2>
              <span className="pilgrim-faith__rule" aria-hidden="true" />
            </header>
            <div className="pilgrim-grid">
              {pilgrimagesByFaith(faith).map((pilgrimage) => (
                <article
                  className="pilgrim-card"
                  key={pilgrimage.slug}
                  id={`pilgrimage-${pilgrimage.slug}`}
                >
                  <h3 className="pilgrim-card__title">{pilgrimage.name}</h3>
                  <p className="pilgrim-card__loc">
                    <Icon name="pin" size={13} />
                    {pilgrimage.location}
                  </p>
                  <p className="pilgrim-card__desc">{pilgrimage.description}</p>
                  {pilgrimage.sites ? (
                    <ul className="pilgrim-card__sites" aria-label={t("pilgrimages.sitesLabel")}>
                      {pilgrimage.sites.map((site) => (
                        <li key={site}>{site}</li>
                      ))}
                    </ul>
                  ) : null}
                  {pilgrimage.note ? (
                    <p className="pilgrim-card__note">{pilgrimage.note}</p>
                  ) : null}
                  {pilgrimage.links || pilgrimage.officialUrl ? (
                    <div className="pilgrim-card__foot">
                      {pilgrimage.links?.map((link) => (
                        <Link
                          className="pilgrim-card__link"
                          href={link.href}
                          key={link.href}
                        >
                          {link.label}
                          <Icon name="chevron" size={12} style={{ transform: "rotate(-90deg)" }} />
                        </Link>
                      ))}
                      {pilgrimage.officialUrl ? (
                        <a
                          className="pilgrim-card__official"
                          href={pilgrimage.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${pilgrimage.name} — ${t("places.officialSite")}`}
                        >
                          <Icon name="arrow" size={15} />
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}
